import { Pipe, PipeTransform, inject } from '@angular/core';
import { Texte } from '../models/quiz.model';
import { I18nService } from '../../core/services/i18n.service';

@Pipe({ name: 'texte', standalone: true, pure: false })
export class TextePipe implements PipeTransform {
  private readonly i18n = inject(I18nService);

  transform(valeur: Texte | undefined): string {
    if (!valeur) return '';
    if (typeof valeur === 'string') return valeur;
    const lang = String(this.i18n.langue()) as 'fr' | 'ar' | 'en';
    return valeur[lang] ?? valeur.fr;
  }
}