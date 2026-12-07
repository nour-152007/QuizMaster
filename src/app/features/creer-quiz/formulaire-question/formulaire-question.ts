import { Component, input, output } from '@angular/core';
import { FormArray, FormGroup, ReactiveFormsModule } from '@angular/forms';

@Component({
  selector: 'app-formulaire-question',
  imports: [ReactiveFormsModule],
  templateUrl: './formulaire-question.html',
  styleUrl: './formulaire-question.scss',
})
export class FormulaireQuestion {
  question = input.required<FormGroup>();
  numero = input.required<number>();
  supprimer = output<void>();

  get choix() {
    return this.question().get('choix') as FormArray;
  }
}