import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AbstractControl, FormArray, FormBuilder, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { ListeQuestions } from './liste-questions/liste-questions';
import { Difficulte, Quiz } from '../../shared/models/quiz.model';
import { QuizService } from '../../core/services/quiz.service';
import { AuthService } from '../../core/services/auth.service';
// TODO: dÃ©commenter quand le QuizService de Nour sera disponible
// import { Router } from '@angular/router';
// import { QuizService } from '../../core/services/quiz.service';

function minQuestions(control: AbstractControl): ValidationErrors | null {
  return (control as FormArray).length >= 5 ? null : { minQuestions: true };
}

function titreSansEspaces(control: AbstractControl): ValidationErrors | null {
  const v = (control.value ?? '') as string;
  return v.length > 0 && v.trim().length === 0 ? { espaces: true } : null;
}

function choixDistincts(control: AbstractControl): ValidationErrors | null {
  const valeurs = (control.value as string[])
    .map((v) => (v ?? '').trim().toLowerCase())
    .filter((v) => v !== '');
  return new Set(valeurs).size === valeurs.length ? null : { choixDupliques: true };
}

@Component({
  selector: 'app-creer-quiz',
  imports: [ReactiveFormsModule, ListeQuestions],
  templateUrl: './creer-quiz.html',
  styleUrl: './creer-quiz.scss',
})
export class CreerQuiz {
  private fb = inject(FormBuilder);
  private readonly quizService = inject(QuizService);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  // private quizService = inject(QuizService);
  // private router = inject(Router);

  categories = ['Computing', 'Mathematics', 'Science', 'History', 'Geography', 'General knowledge'];

  form = this.fb.group({
    titre: ['', [Validators.required, titreSansEspaces]],
    categorie: ['', Validators.required],
    difficulte: ['Facile', Validators.required],
    questions: this.fb.array<FormGroup>([], minQuestions),
  });

  constructor() {
    for (let i = 0; i < 5; i++) this.ajouterQuestion();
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

  ajouterQuestion() {
    this.questions.push(this.fb.group({
      enonce: ['', Validators.required],
      choix: this.fb.array(
        [0, 1, 2, 3].map(() => this.fb.control('', Validators.required)),
        choixDistincts
      ),
      bonneReponse: this.fb.control<number | null>(null, Validators.required),
    }));
  }

  supprimerQuestion(index: number) {
    this.questions.removeAt(index);
  }

  enregistrer() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();

    const quiz: Quiz = {
      id: Date.now(),
      titre: (v.titre ?? '').trim(),
      categorie: v.categorie ?? '',
      difficulte: v.difficulte as Difficulte,
      ownerId: this.auth.profile()?.id,
      published: false,
      questions: v.questions.map((q, i) => ({
        id: i + 1,
        texte: q['enonce'],
        choix: (q['choix'] as string[]).map((c) => c.trim()),
        bonneReponse: q['bonneReponse'] as number,
      })),
    };

    this.quizService.addQuiz(quiz);
    void this.router.navigate(['/teacher']);
    console.log('Quiz prÃªt Ã  enregistrer :', quiz);
  }
}
