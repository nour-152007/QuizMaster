import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  AbstractControl,
  FormArray,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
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
  readonly questionsEnSuppression = signal<ReadonlySet<FormGroup>>(new Set());
  private readonly suppressionTimers = new Set<ReturnType<typeof setTimeout>>();

  readonly categories = [
    { valeur: 'Développement web', cle: 'cat.web' },
    { valeur: 'Bases de données', cle: 'cat.bdd' },
    { valeur: 'Sécurité', cle: 'cat.securite' },
    { valeur: 'Mathématiques', cle: 'cat.maths' },
    { valeur: 'Culture générale', cle: 'cat.culture' },
  ];
  readonly modes: Array<{ valeur: ModeEvaluation; cle: string; detailCle: string }> = [
    { valeur: 'test', cle: 'creer.mode_test', detailCle: 'creer.mode_test_detail' },
    { valeur: 'revision', cle: 'creer.mode_revision', detailCle: 'creer.mode_revision_detail' },
    { valeur: 'examen', cle: 'creer.mode_examen', detailCle: 'creer.mode_examen_detail' },
    { valeur: 'temps-limite', cle: 'creer.mode_temps_limite', detailCle: 'creer.mode_temps_limite_detail' },
  ];
  readonly difficultes = [
    { valeur: 'Facile', cle: 'diff.facile' },
    { valeur: 'Moyen', cle: 'diff.moyen' },
    { valeur: 'Difficile', cle: 'diff.difficile' },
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

  constructor() {
    for (let index = 0; index < 5; index++) this.ajouterQuestion();
  }

  get questions() {
    return this.form.controls.questions;
  }
  get titre() {
    return this.form.controls.titre;
  }
  get categorie() {
    return this.form.controls.categorie;
  }
  get modeExamen(): boolean {
    return this.form.controls.mode.value === 'examen';
  }

  get progressionQuestions(): number {
    return Math.min(100, this.questions.length * 20);
  }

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

  ajouterQuestion(): void {
    this.questions.push(
      this.fb.group({
        enonce: ['', Validators.required],
        choix: this.fb.array(
          [0, 1, 2, 3].map(() => this.fb.control('', Validators.required)),
          choixDistincts,
        ),
        bonneReponse: this.fb.control<number | null>(null, Validators.required),
      }),
    );
  }

  supprimerQuestion(index: number): void {
    const question = this.questions.at(index);
    if (question) {
      this.questionsEnSuppression.update((courantes) => {
        const prochaines = new Set(courantes);
        prochaines.delete(question);
        return prochaines;
      });
    }
    this.questions.removeAt(index);
  }

  demanderSuppression(index: number): void {
    const question = this.questions.at(index);
    if (!question || this.questionsEnSuppression().has(question)) return;

    this.questionsEnSuppression.update((courantes) => new Set([...courantes, question]));
    const timer = setTimeout(() => {
      this.suppressionTimers.delete(timer);
      const currentIndex = this.questions.controls.indexOf(question);
      if (currentIndex !== -1) this.supprimerQuestion(currentIndex);
    }, 180);
    this.suppressionTimers.add(timer);
  }

  enregistrer(): void {
    if (this.form.invalid || this.datesInvalides) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    const quiz: Quiz = {
      id: Date.now(),
      titre: (value.titre ?? '').trim(),
      categorie: value.categorie ?? '',
      difficulte: value.difficulte as Difficulte,
      mode: value.mode as ModeEvaluation,
      description: (value.description ?? '').trim(),
      dureeMinutes: value.mode === 'examen' ? value.dureeMinutes : null,
      nombreTentativesMax: value.mode === 'examen' ? value.nombreTentativesMax : null,
      dateOuverture: value.dateOuverture ? new Date(value.dateOuverture).toISOString() : null,
      dateFermeture: value.dateFermeture ? new Date(value.dateFermeture).toISOString() : null,
      afficherScoreImmediatement:
        value.mode !== 'examen' || value.afficherScoreImmediatement === true,
      afficherCorrectionsApres: value.mode !== 'examen' || value.afficherCorrectionsApres === true,
      ownerId: this.auth.profile()?.id,
      published: false,
      statut: 'brouillon',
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
