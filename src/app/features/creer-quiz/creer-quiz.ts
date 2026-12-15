import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl, FormArray, FormBuilder, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { map, startWith } from 'rxjs';
import { I18nService } from '../../core/services/i18n.service';
import { QuizService } from '../../core/services/quiz.service';
import { Difficulte, ModeEvaluation, Quiz } from '../../shared/models/quiz.model';
import { ListeQuestions } from './liste-questions/liste-questions';

function minQuestions(control: AbstractControl): ValidationErrors | null {
  return (control as FormArray).length >= 5 ? null : { minQuestions: true };
}

function titreSansEspaces(control: AbstractControl): ValidationErrors | null {
  const value = String(control.value ?? '');
  return value.length > 0 && value.trim().length === 0 ? { espaces: true } : null;
}

function choixDistincts(control: AbstractControl): ValidationErrors | null {
  const values = (control.value as string[]).map((value) => value.trim().toLowerCase());
  return new Set(values).size === values.length ? null : { choixDupliques: true };
}

type QuizCree = Quiz & { mode: ModeEvaluation; code: string; auteur?: string };

export interface QuestionApercu {
  numero: number;
  enonce: string;
  bonneReponse: number | null;
  bonneReponseTexte: string;
  complete: boolean;
}

@Component({
  selector: 'app-creer-quiz',
  imports: [ReactiveFormsModule, ListeQuestions],
  templateUrl: './creer-quiz.html',
  styleUrl: './creer-quiz.scss',
})
export class CreerQuiz {
  private readonly fb = inject(FormBuilder);
  private readonly quizService = inject(QuizService);
  private readonly router = inject(Router);
  readonly i18n = inject(I18nService);
  readonly quizCree = signal<QuizCree | null>(null);
  readonly codeCopie = signal(false);
  readonly apercuActif = signal(false);
  readonly brouillonEnregistre = signal(false);

  readonly categories = [
    { valeur: 'Développement web', cle: 'cat.web' }, { valeur: 'Bases de données', cle: 'cat.bdd' },
    { valeur: 'Sécurité', cle: 'cat.securite' }, { valeur: 'Mathématiques', cle: 'cat.maths' },
    { valeur: 'Culture générale', cle: 'cat.culture' },
  ];
  readonly difficultes = [
    { valeur: 'Facile', cle: 'diff.facile' }, { valeur: 'Moyen', cle: 'diff.moyen' }, { valeur: 'Difficile', cle: 'diff.difficile' },
  ];
  readonly form = this.fb.group({
    titre: ['', [Validators.required, titreSansEspaces]], categorie: ['', Validators.required],
    difficulte: ['Facile', Validators.required], mode: ['test' as ModeEvaluation, Validators.required],
    questions: this.fb.array<FormGroup>([], minQuestions),
  });

  private readonly formValue = toSignal(
    this.form.valueChanges.pipe(
      startWith(this.form.getRawValue()),
      map(() => this.form.getRawValue()),
    ),
    { initialValue: this.form.getRawValue() },
  );

  readonly formValide = toSignal(
    this.form.statusChanges.pipe(
      startWith(this.form.status),
      map(() => this.form.valid),
    ),
    { initialValue: this.form.valid },
  );

  readonly questionsCount = computed(() => this.formValue().questions?.length ?? this.questions.length);
  readonly modeSelectionne = computed(() => this.formValue().mode ?? 'test');
  readonly progressionQuestions = computed(() => Math.min(100, Math.round((this.questionsCount() / 5) * 100)));

  readonly questionsApercu = computed<QuestionApercu[]>(() => {
    const rawQuestions = this.formValue().questions ?? [];
    return rawQuestions.map((question, index) => {
      const enonce = String(question['enonce'] ?? '').trim();
      const choix = (question['choix'] as string[] | undefined) ?? [];
      const bonneReponse = question['bonneReponse'] as number | null;
      const choixRemplis = choix.length === 4 && choix.every((c) => String(c ?? '').trim().length > 0);
      const choixUniques = new Set(choix.map((c) => String(c ?? '').trim().toLowerCase())).size === 4;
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

  constructor() { for (let index = 0; index < 5; index++) this.ajouterQuestion(); }
  get questions() { return this.form.controls.questions; }
  get titre() { return this.form.controls.titre; }
  get categorie() { return this.form.controls.categorie; }

  ajouterQuestion(): void {
    this.questions.push(this.fb.group({
      enonce: ['', Validators.required],
      choix: this.fb.array([0, 1, 2, 3].map(() => this.fb.control('', Validators.required)), choixDistincts),
      bonneReponse: this.fb.control<number | null>(null, Validators.required),
    }));
  }

  supprimerQuestion(index: number): void {
    this.questions.removeAt(index);
  }

  afficherApercu(): void { this.apercuActif.update((actif) => !actif); }

  enregistrerBrouillon(): void {
    try {
      localStorage.setItem('quizmaster.quiz-draft', JSON.stringify(this.form.getRawValue()));
      this.brouillonEnregistre.set(true);
    } catch {
      this.brouillonEnregistre.set(false);
    }
  }

  enregistrer(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const value = this.form.getRawValue();
    const quiz: QuizCree = {
      id: Date.now(), titre: (value.titre ?? '').trim(), categorie: value.categorie ?? '',
      difficulte: value.difficulte as Difficulte,
      mode: value.mode as ModeEvaluation,
      code: this.genererCode(),
      questions: value.questions.map((question, index) => ({
        id: index + 1, texte: String(question['enonce']).trim(),
        choix: (question['choix'] as string[]).map((choice) => choice.trim()),
        bonneReponse: question['bonneReponse'] as number,
      })),
    };
    // Le contrat partagé prévoit un retour de QuizService. Le service présent
    // dans cette branche retourne encore void : le quiz préparé sert de repli.
    const quizRetourne = this.quizService.addQuiz(quiz) as unknown as QuizCree | undefined;
    this.codeCopie.set(false);
    this.quizCree.set(quizRetourne ?? quiz);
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
    this.form.reset({ titre: '', categorie: '', difficulte: 'Facile', mode: 'test' });
    this.questions.clear();
    for (let index = 0; index < 5; index++) this.ajouterQuestion();
  }

  allerAuCatalogue(): void {
    void this.router.navigate(['/catalogue']);
  }

  private genererCode(): string {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let index = 0; index < 6; index++) {
      code += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
    return code;
  }
}
