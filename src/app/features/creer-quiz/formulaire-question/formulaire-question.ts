import { Component, inject, input, output } from '@angular/core';
import { FormArray, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { I18nService } from '../../../core/services/i18n.service';

@Component({
  selector: 'app-formulaire-question',
  imports: [ReactiveFormsModule],
  templateUrl: './formulaire-question.html',
  styleUrl: './formulaire-question.scss',
})
export class FormulaireQuestion {
  readonly i18n = inject(I18nService);
  question = input.required<FormGroup>();
  numero = input.required<number>();
  enSuppression = input(false);
  supprimer = output<void>();

  get choix() {
    return this.question().get('choix') as FormArray;
  }

  get enonce() {
    return this.question().get('enonce')!;
  }

  get bonneReponse() {
    return this.question().get('bonneReponse')!;
  }

  get indexBonneReponse(): number | null {
    const value = this.bonneReponse.value;
    return typeof value === 'number' ? value : null;
  }

  get choixIncomplets() {
    return this.choix.controls.some((c) => c.touched && c.hasError('required'));
  }

  get choixDupliques() {
    return this.choix.controls.some((c) => c.touched) && this.choix.hasError('choixDupliques');
  }
}
