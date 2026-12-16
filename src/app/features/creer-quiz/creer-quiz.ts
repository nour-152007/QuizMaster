import { isPlatformBrowser } from '@angular/common';
import { Component, DestroyRef, PLATFORM_ID, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl, FormArray, FormBuilder, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { map, startWith } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { I18nService } from '../../core/services/i18n.service';
import { QuizService } from '../../core/services/quiz.service';
import { Difficulte, ModeEvaluation, Quiz } from '../../shared/models/quiz.model';
import { ListeQuestions } from './liste-questions/liste-questions';

const DUREE_ACCUEIL_MS = 3000;
const DUREE_ANIMATION_SUPPRESSION_MS = 220;
type CodeAccesMode = 'auto' | 'personnalise';

function minQuestions(control: AbstractControl): ValidationErrors | null {
  return (control as FormArray).length >= 5 ? null : { minQuestions: true };
}

function titreSansEspaces(control: AbstractControl): ValidationErrors | null {
  const value = String(control.value ?? '');
  return value.length > 0 && value.trim().length === 0 ? { espaces: true } : null;
}

function choixDistincts(control: AbstractControl): ValidationErrors | null {
  const values = (control.value as string[]).map((value) => value.trim().toLocaleLowerCase());
  return new Set(values).size === values.length ? null : { choixDupliques: true };
}

export interface QuestionApercu {
  numero: number;
  enonce: string;
  bonneReponse: number | null;
  bonneReponseTexte: string;
  complete: boolean;
}

@Component({
  selector: 'app-creer-quiz',
  imports: [ReactiveFormsModule, RouterLink, ListeQuestions],
  templateUrl: './creer-quiz.html',
  styleUrl: './creer-quiz.scss',
})
export class CreerQuiz {
  private readonly fb = inject(FormBuilder);
  private readonly quizService = inject(QuizService);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  readonly i18n = inject(I18nService);
  readonly estConnecte = computed(() => this.auth.authenticated());
  readonly estProfesseur = computed(() => {
    const profile = this.auth.profile();
    return profile?.role === 'teacher' && profile.teacherApproved;
  });

  // Extrait automatiquement le prénom depuis le profil connecté sans valeur codée en dur.
  readonly prenomProfesseur = computed(() => {
    const nom = this.auth.profile()?.name?.trim() ?? '';
    return nom ? nom.split(/\s+/)[0] : '';
  });

  readonly afficherAccueil = signal(false);
  readonly quizCree = signal<Quiz | null>(null);
  readonly codeCopie = signal(false);
  readonly apercuActif = signal(false);
  readonly brouillonEnregistre = signal(false);
  readonly tentativePublicationInvalide = signal(false);
  readonly questionsEnSuppression = signal<ReadonlySet<FormGroup>>(new Set());

  private accueilDejaLance = false;
  private brouillonQuizId: number | null = null;
  private accueilTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly suppressionTimers = new Set<ReturnType<typeof setTimeout>>();

  readonly categories = [
    { valeur: 'Développement web', cle: 'cat.web' }, { valeur: 'Bases de données', cle: 'cat.bdd' },
    { valeur: 'Sécurité', cle: 'cat.securite' }, { valeur: 'Mathématiques', cle: 'cat.maths' },
    { valeur: 'Culture générale', cle: 'cat.culture' },
  ];
  readonly modes: Array<{ valeur: ModeEvaluation; cle: string; detailCle: string }> = [
    { valeur: 'test', cle: 'creer.mode_test', detailCle: 'creer.mode_test_detail' },
    { valeur: 'revision', cle: 'creer.mode_revision', detailCle: 'creer.mode_revision_detail' },
    { valeur: 'examen', cle: 'creer.mode_examen', detailCle: 'creer.mode_examen_detail' },
    { valeur: 'temps-limite', cle: 'creer.mode_temps_limite', detailCle: 'creer.mode_temps_limite_detail' },
  ];
  readonly difficultes = [
    { valeur: 'Facile', cle: 'diff.facile' }, { valeur: 'Moyen', cle: 'diff.moyen' }, { valeur: 'Difficile', cle: 'diff.difficile' },
  ];

  readonly form = this.fb.group({
    titre: ['', [Validators.required, titreSansEspaces]], categorie: ['', Validators.required],
    difficulte: ['Facile', Validators.required], mode: ['test' as ModeEvaluation, Validators.required],
    description: [''], dureeMinutes: [null as number | null], nombreTentativesMax: [null as number | null],
    dateOuverture: [''], dateFermeture: [''], afficherScoreImmediatement: [true], afficherCorrectionsApres: [true],
    codeAccesMode: ['auto' as CodeAccesMode, Validators.required],
    codeAcces: ['', [Validators.pattern(/^[A-Za-z0-9]{6}$/)]],
    questions: this.fb.array<FormGroup>([], minQuestions),
  });

  private readonly formValue = toSignal(
    this.form.valueChanges.pipe(
      startWith(this.form.getRawValue()),
      map(() => this.form.getRawValue()),
    ),
    { initialValue: this.form.getRawValue() },
  );

  private readonly formStatus = toSignal(
    this.form.statusChanges.pipe(startWith(this.form.status)),
    { initialValue: this.form.status },
  );

  readonly questionsCount = computed(() => this.formValue().questions?.length ?? this.questions.length);
  readonly modeSelectionne = computed(() => this.formValue().mode ?? 'test');
  readonly modeExamen = computed(() => this.modeSelectionne() === 'examen' || this.modeSelectionne() === 'temps-limite');
  readonly modeSelectionneLabel = computed(() => {
    const mode = this.modes.find((item) => item.valeur === this.modeSelectionne()) ?? this.modes[0];
    return this.i18n.translate(mode.cle);
  });
  readonly progressionQuestions = computed(() => Math.min(100, Math.round((this.questionsCount() / 5) * 100)));

  readonly datesInvalides = computed(() => {
    const { mode, dateOuverture, dateFermeture } = this.formValue();
    if (mode !== 'examen' || !dateOuverture || !dateFermeture) return false;
    const ouverture = Date.parse(dateOuverture);
    const fermeture = Date.parse(dateFermeture);
    return !Number.isFinite(ouverture) || !Number.isFinite(fermeture) || fermeture <= ouverture;
  });

  readonly codeAccesPersonnalise = computed(() => this.formValue().codeAccesMode === 'personnalise');
  readonly codeAccesValide = computed(() => {
    if (!this.codeAccesPersonnalise()) return true;
    const code = String(this.formValue().codeAcces ?? '').trim().toUpperCase();
    return /^[A-Z0-9]{6}$/.test(code) && this.quizService.codeAccesDisponible(code, this.brouillonQuizId ?? undefined);
  });
  readonly formValide = computed(() => this.formStatus() === 'VALID' && !this.datesInvalides() && this.codeAccesValide());

  readonly questionsApercu = computed<QuestionApercu[]>(() => {
    const rawQuestions = this.formValue().questions ?? [];
    return rawQuestions.map((question, index) => {
      const enonce = String(question['enonce'] ?? '').trim();
      const choix = (question['choix'] as string[] | undefined) ?? [];
      const bonneReponse = question['bonneReponse'] as number | null;
      const choixRemplis = choix.length === 4 && choix.every((c) => String(c ?? '').trim().length > 0);
      const choixUniques = new Set(choix.map((c) => String(c ?? '').trim().toLocaleLowerCase())).size === 4;
      const bonneReponseTexte = bonneReponse !== null && bonneReponse !== undefined
        ? String(choix[bonneReponse] ?? '').trim()
        : '';

      return {
        numero: index + 1,
        enonce,
        bonneReponse,
        bonneReponseTexte,
        complete: enonce.length > 0 && choixRemplis && choixUniques && bonneReponse !== null && bonneReponse !== undefined,
      };
    });
  });

  readonly questionsCompletes = computed(
    () => this.questionsApercu().filter((question) => question.complete).length,
  );

  constructor() {
    // Charge les quiz existants afin de vérifier aussi les codes des quiz de démonstration.
    this.quizService.loadQuizzes().subscribe();
    if (!this.restaurerBrouillon()) {
      for (let index = 0; index < 5; index++) this.ajouterQuestion();
    }

    effect(() => {
      if (this.estProfesseur() && !this.accueilDejaLance) {
        this.accueilDejaLance = true;
        this.lancerEcranBienvenue();
      } else if (!this.estProfesseur()) {
        this.annulerMinuterieAccueil();
        this.afficherAccueil.set(false);
        this.accueilDejaLance = false;
      }
    });

    this.destroyRef.onDestroy(() => {
      this.annulerMinuterieAccueil();
      for (const timer of this.suppressionTimers) clearTimeout(timer);
      this.suppressionTimers.clear();
    });
  }

  get questions() { return this.form.controls.questions; }
  get titre() { return this.form.controls.titre; }
  get categorie() { return this.form.controls.categorie; }
  choisirModeCode(mode: CodeAccesMode): void {
    this.form.controls.codeAccesMode.setValue(mode);
    if (mode === 'auto') this.form.controls.codeAcces.setValue('');
    this.form.controls.codeAcces.markAsTouched();
  }

  genererCodeAcces(): void {
    this.form.controls.codeAccesMode.setValue('personnalise');
    this.form.controls.codeAcces.setValue(this.quizService.genererCodeAcces());
    this.form.controls.codeAcces.markAsTouched();
  }

  ajouterQuestion(initial?: { enonce?: string; choix?: string[]; bonneReponse?: number | null }): void {
    const choixInit = initial?.choix && initial.choix.length === 4 ? initial.choix : ['', '', '', ''];
    this.questions.push(this.fb.group({
      enonce: [initial?.enonce ?? '', Validators.required],
      choix: this.fb.array(
        choixInit.map((valeur) => this.fb.control(valeur ?? '', Validators.required)),
        choixDistincts,
      ),
      bonneReponse: this.fb.control<number | null>(initial?.bonneReponse ?? null, Validators.required),
    }));
    this.brouillonEnregistre.set(false);
  }

  supprimerQuestion(index: number): void {
    const groupe = this.questions.at(index);
    if (groupe) {
      this.questionsEnSuppression.update((courants) => {
        const next = new Set(courants);
        next.delete(groupe);
        return next;
      });
    }
    this.questions.removeAt(index);
    this.brouillonEnregistre.set(false);
  }

  demanderSuppression(index: number): void {
    const groupe = this.questions.at(index);
    if (!groupe || this.questionsEnSuppression().has(groupe)) return;

    if (this.animationReduite()) {
      this.supprimerQuestion(index);
      return;
    }

    this.questionsEnSuppression.update((courants) => new Set([...courants, groupe]));
    const timer = setTimeout(() => {
      this.suppressionTimers.delete(timer);
      const currentIndex = this.questions.controls.indexOf(groupe);
      if (currentIndex !== -1) this.supprimerQuestion(currentIndex);
    }, DUREE_ANIMATION_SUPPRESSION_MS);
    this.suppressionTimers.add(timer);
  }

  afficherApercu(): void {
    this.apercuActif.update((actif) => !actif);
  }

  enregistrerBrouillon(): void {
    if (!this.estProfesseur()) return;

    if (this.isBrowser) {
      try {
        localStorage.setItem(this.cleBrouillon(), JSON.stringify(this.form.getRawValue()));
        this.brouillonEnregistre.set(true);
      } catch {
        this.brouillonEnregistre.set(false);
      }
    }

    if (this.form.valid && !this.datesInvalides() && this.codeAccesValide()) {
      const quizBrouillon = this.construireQuiz(false, this.brouillonQuizId ?? Date.now());
      if (this.brouillonQuizId !== null) {
        this.quizService.updateQuiz(quizBrouillon);
      } else {
        const cree = this.quizService.addQuiz(quizBrouillon);
        if (cree) this.brouillonQuizId = cree.id;
      }
    }
  }

  enregistrer(): void {
    if (!this.estProfesseur()) return;
    if (this.form.invalid || this.datesInvalides() || !this.codeAccesValide()) {
      this.form.markAllAsTouched();
      this.form.controls.codeAcces.markAsTouched();
      this.tentativePublicationInvalide.set(true);
      return;
    }

    this.tentativePublicationInvalide.set(false);
    const quizPrepare = this.construireQuiz(true, this.brouillonQuizId ?? Date.now());

    let quizPublie: Quiz | null | undefined;
    if (this.brouillonQuizId !== null) {
      this.quizService.updateQuiz({ ...quizPrepare, published: false, statut: 'brouillon' });
      quizPublie = this.quizService.publierQuiz(this.brouillonQuizId);
    } else {
      quizPublie = this.quizService.addQuiz(quizPrepare);
    }

    if (!quizPublie) return;
    this.effacerBrouillonLocal();
    this.brouillonQuizId = null;
    this.codeCopie.set(false);
    this.apercuActif.set(false);
    this.quizCree.set(quizPublie);
  }

  async copierCode(): Promise<void> {
    const code = this.quizCree()?.code;
    if (!code || typeof navigator === 'undefined' || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(code);
      this.codeCopie.set(true);
    } catch {
      this.codeCopie.set(false);
    }
  }

  creerUnAutreQuiz(): void {
    this.quizCree.set(null);
    this.codeCopie.set(false);
    this.apercuActif.set(false);
    this.brouillonEnregistre.set(false);
    this.tentativePublicationInvalide.set(false);
    this.brouillonQuizId = null;
    this.effacerBrouillonLocal();
    this.form.reset({
      titre: '',
      categorie: '',
      difficulte: 'Facile',
      mode: 'test',
      description: '',
      dureeMinutes: null,
      nombreTentativesMax: null,
      dateOuverture: '',
      dateFermeture: '',
      afficherScoreImmediatement: true,
      afficherCorrectionsApres: true,
      codeAccesMode: 'auto',
      codeAcces: '',
    });
    this.questions.clear();
    for (let index = 0; index < 5; index++) this.ajouterQuestion();
  }

  allerAuTableauDeBord(): void {
    void this.router.navigate(['/professeur/dashboard']);
  }

  allerAuCatalogue(): void {
    void this.router.navigate(['/catalogue']);
  }

  private lancerEcranBienvenue(): void {
    this.annulerMinuterieAccueil();
    this.afficherAccueil.set(true);
    this.accueilTimer = setTimeout(() => {
      this.afficherAccueil.set(false);
      this.accueilTimer = null;
    }, DUREE_ACCUEIL_MS);
  }

  private annulerMinuterieAccueil(): void {
    if (this.accueilTimer !== null) {
      clearTimeout(this.accueilTimer);
      this.accueilTimer = null;
    }
  }

  private animationReduite(): boolean {
    return this.isBrowser
      && typeof window.matchMedia === 'function'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  private cleBrouillon(): string {
    const userId = this.auth.profile()?.id ?? 'invite';
    return `quizmaster.quiz-draft.${userId}`;
  }

  private effacerBrouillonLocal(): void {
    if (!this.isBrowser) return;
    try {
      localStorage.removeItem(this.cleBrouillon());
    } catch {
      // Ignore storage removal errors
    }
  }

  private restaurerBrouillon(): boolean {
    if (!this.isBrowser) return false;
    try {
      const brut = localStorage.getItem(this.cleBrouillon());
      if (!brut) return false;
      const data = JSON.parse(brut) as Partial<{
        titre: string;
        categorie: string;
        difficulte: Difficulte;
        mode: ModeEvaluation;
        description: string;
        dureeMinutes: number | null;
        nombreTentativesMax: number | null;
        dateOuverture: string;
        dateFermeture: string;
        afficherScoreImmediatement: boolean;
        afficherCorrectionsApres: boolean;
        codeAccesMode: CodeAccesMode;
        codeAcces: string;
        questions: Array<{ enonce?: string; choix?: string[]; bonneReponse?: number | null }>;
      }>;
      if (!data || !Array.isArray(data.questions) || data.questions.length === 0) return false;

      this.form.patchValue({
        titre: data.titre ?? '',
        categorie: data.categorie ?? '',
        difficulte: data.difficulte ?? 'Facile',
        mode: this.modes.some((item) => item.valeur === data.mode) ? data.mode : 'test',
        description: data.description ?? '',
        dureeMinutes: data.dureeMinutes ?? null,
        nombreTentativesMax: data.nombreTentativesMax ?? null,
        dateOuverture: data.dateOuverture ?? '',
        dateFermeture: data.dateFermeture ?? '',
        afficherScoreImmediatement: data.afficherScoreImmediatement ?? true,
        afficherCorrectionsApres: data.afficherCorrectionsApres ?? true,
        codeAccesMode: data.codeAccesMode ?? 'auto',
        codeAcces: data.codeAcces ?? '',
      });
      this.questions.clear();
      for (const question of data.questions) {
        this.ajouterQuestion(question);
      }
      return true;
    } catch {
      return false;
    }
  }

  private construireQuiz(publie: boolean, id: number): Quiz {
    const value = this.form.getRawValue();
    return {
      id,
      titre: (value.titre ?? '').trim(),
      categorie: value.categorie ?? '',
      difficulte: value.difficulte as Difficulte,
      mode: value.mode as ModeEvaluation,
      description: (value.description ?? '').trim(),
      dureeMinutes: value.mode === 'examen' ? value.dureeMinutes : null,
      nombreTentativesMax: value.mode === 'examen' ? value.nombreTentativesMax : null,
      dateOuverture: value.mode === 'examen' && value.dateOuverture ? new Date(value.dateOuverture).toISOString() : null,
      dateFermeture: value.mode === 'examen' && value.dateFermeture ? new Date(value.dateFermeture).toISOString() : null,
      afficherScoreImmediatement: value.mode !== 'examen' || value.afficherScoreImmediatement === true,
      afficherCorrectionsApres: value.mode !== 'examen' || value.afficherCorrectionsApres === true,
      code: value.codeAccesMode === 'personnalise' ? String(value.codeAcces ?? '').trim().toUpperCase() : undefined,
      ownerId: this.auth.profile()?.id,
      published: publie,
      statut: publie ? 'publie' : 'brouillon',
      createdAt: new Date().toISOString(),
      questions: value.questions.map((question, index) => ({
        id: index + 1,
        texte: String(question['enonce'] ?? '').trim(),
        choix: (question['choix'] as string[]).map((choice) => choice.trim()),
        bonneReponse: question['bonneReponse'] as number,
      })),
    };
  }
}
