import { Component, input, output } from '@angular/core';
import { FormArray, FormGroup } from '@angular/forms';
import { FormulaireQuestion } from '../formulaire-question/formulaire-question';

@Component({
  selector: 'app-liste-questions',
  imports: [FormulaireQuestion],
  templateUrl: './liste-questions.html',
  styleUrl: './liste-questions.scss',
})
export class ListeQuestions {
  questions = input.required<FormArray<FormGroup>>();
  ajouter = output<void>();
  supprimer = output<number>();
}