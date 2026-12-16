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
  private readonly auth = inject(AuthService);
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
  readonly difficultes = [
    { valeur: 'Facile', cle: 'diff.facile' },
    { valeur: 'Moyen', cle: 'diff.moyen' },
    { valeur: 'Difficile', cle: 'diff.difficile' },
  ];
  readonly form = this.fb.group({
    titre: ['', [Validators.required, titreSansEspaces]],
    categorie: ['', Validators.required],
    difficulte: ['Facile', Validators.required],
    mode: ['test' as ModeEvaluation, Validators.required],
    description: [''],
    dureeMinutes: [null as number | null, [Validators.min(1), Validators.max(300)]],
    nombreTentativesMax: [null as number | null, [Validators.min(1), Validators.max(20)]],
    dateOuverture: [''],
    dateFermeture: [''],
    afficherScoreImmediatement: [true],
    afficherCorrectionsApres: [true],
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

  get datesInvalides(): boolean {
    const { dateOuverture, dateFermeture } = this.form.getRawValue();
    if (!dateOuverture || !dateFermeture) return false;
    const ouverture = Date.parse(dateOuverture);
    const fermeture = Date.parse(dateFermeture);
    return !Number.isFinite(ouverture) || !Number.isFinite(fermeture) || fermeture <= ouverture;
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
    this.quizService.addQuiz(quiz);
    void this.router.navigate(['/professeur/dashboard']);
  }
}
