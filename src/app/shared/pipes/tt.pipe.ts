import { Pipe, PipeTransform, inject } from '@angular/core';
import { I18nService } from '../../core/services/i18n.service';
import { Cle, TEXTES } from '../i18n/textes';

@Pipe({ name: 'tt', standalone: true, pure: false })
export class TtPipe implements PipeTransform {
  private readonly i18n = inject(I18nService);

  transform(cle: Cle | string): string {
    const code = String(this.i18n.langue());
    const lang = (code === 'ar' || code === 'en' ? code : 'fr') as 'fr' | 'ar' | 'en';
    return (TEXTES[lang] as Record<string, string>)[cle] ?? (TEXTES.fr as Record<string, string>)[cle] ?? cle;
  }
}