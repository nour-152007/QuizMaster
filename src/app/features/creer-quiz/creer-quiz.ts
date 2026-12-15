import { Component, inject, signal } from '@angular/core';
import { AbstractControl, FormArray, FormBuilder, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { I18nService } from '../../core/services/i18n.service';
import { QuizService } from '../../core/services/quiz.service';
import { Difficulte, Quiz } from '../../shared/models/quiz.model';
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
  readonly codeDejaUtilise = signal(false);
  readonly verificationEnCours = signal(false);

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
    difficulte: ['Facile', Validators.required], codeAcces: ['', Validators.maxLength(64)], questions: this.fb.array<FormGroup>([], minQuestions),
  });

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

  supprimerQuestion(index: number): void { this.questions.removeAt(index); }

  enregistrer(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const value = this.form.getRawValue();
    const quiz: Quiz = {
      id: Date.now(), titre: (value.titre ?? '').trim(), categorie: value.categorie ?? '',
      difficulte: value.difficulte as Difficulte,
      codeAcces: value.codeAcces?.trim() || undefined,
      questions: value.questions.map((question, index) => ({
        id: index + 1, texte: String(question['enonce']).trim(),
        choix: (question['choix'] as string[]).map((choice) => choice.trim()),
        bonneReponse: question['bonneReponse'] as number,
      })),
    };
    if (this.verificationEnCours()) return;
    this.codeDejaUtilise.set(false);
    this.verificationEnCours.set(true);
    this.quizService.codeExiste(quiz.codeAcces ?? '').subscribe((existe) => {
      this.verificationEnCours.set(false);
      if (existe) { this.codeDejaUtilise.set(true); return; }
      this.quizService.addQuiz(quiz);
      void this.router.navigate(['/catalogue']);
    });
  }
}
