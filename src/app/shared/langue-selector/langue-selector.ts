import { Component, inject } from '@angular/core';
import { I18nService, Langue } from '../../core/services/i18n.service';

@Component({
  selector: 'app-langue-selector',
  standalone: true,
  templateUrl: './langue-selector.html',
  styleUrl: './langue-selector.css',
})
export class LangueSelector {
  readonly i18n = inject(I18nService);

  changerLangue(event: Event): void {
    const value = (event.target as HTMLSelectElement).value as Langue;
    this.i18n.setLanguage(value);
  }
}
