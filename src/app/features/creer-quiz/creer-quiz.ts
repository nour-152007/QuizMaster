import { Component, inject } from '@angular/core';
import { AbstractControl, FormArray, FormBuilder, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { ListeQuestions } from './liste-questions/liste-questions';

// validateur personnalisé : au moins 5 questions
function minQuestions(control: AbstractControl): ValidationErrors | null {
  return (control as FormArray).length >= 5 ? null : { minQuestions: true };
}

@Component({
  selector: 'app-creer-quiz',
  imports: [ReactiveFormsModule, ListeQuestions],
  templateUrl: './creer-quiz.html',
  styleUrl: './creer-quiz.scss',
})
export class CreerQuiz {
  private fb = inject(FormBuilder);
  categories = ['Informatique', 'Mathématiques', 'Sciences', 'Histoire', 'Géographie', 'Culture générale'];
  form = this.fb.group({
    titre: ['', Validators.required],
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

  ajouterQuestion() {
    this.questions.push(this.fb.group({
      enonce: ['', Validators.required],
      choix: this.fb.array([0, 1, 2, 3].map(() => this.fb.control('', Validators.required))),
      bonneReponse: this.fb.control<number | null>(null, Validators.required),
    }));
  }

  supprimerQuestion(index: number) {
    this.questions.removeAt(index);
  }

  enregistrer() {
    if (this.form.invalid) return;
    console.log(this.form.getRawValue()); // plus tard : QuizService
  }
}