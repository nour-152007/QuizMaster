import { Component, inject, input, output } from '@angular/core';
import { FormArray, FormGroup } from '@angular/forms';
import { FormulaireQuestion } from '../formulaire-question/formulaire-question';
import { I18nService } from '../../../core/services/i18n.service';

@Component({
  selector: 'app-liste-questions',
  imports: [FormulaireQuestion],
  templateUrl: './liste-questions.html',
  styleUrl: './liste-questions.scss',
})
export class ListeQuestions {
  readonly i18n = inject(I18nService);
  questions = input.required<FormArray<FormGroup>>();
  questionsEnSuppression = input<ReadonlySet<FormGroup>>(new Set());
  ajouter = output<void>();
  supprimer = output<number>();
}
