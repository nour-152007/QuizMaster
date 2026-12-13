import { isPlatformBrowser } from '@angular/common';
import { Component, inject, PLATFORM_ID, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18nService } from '../../core/services/i18n.service';
import { Resultat } from '../../shared/models/quiz.model';

@Component({
  selector: 'app-resultats',
  standalone: true,
  imports: [RouterLink],
  template: `<section class="results" aria-labelledby="results-title"><h1 id="results-title">{{ i18n.translate('resultats.title') }}</h1>@if (resultat(); as result) {<h2>{{ result.quizTitre }}</h2><p class="score">{{ result.score }} / {{ result.total }}</p><p>{{ i18n.translate('resultats.rate') }} : {{ result.tauxReussite }} %</p>} @else {<p>{{ i18n.translate('resultats.missing') }}</p>}<a routerLink="/catalogue">{{ i18n.translate('resultats.back') }}</a></section>`,
  styles: `:host{display:block;padding:2rem 1rem}.results{max-width:42rem;margin:auto;padding:2rem;border:1px solid #dce3ef;border-radius:1rem;text-align:center;background:#fff}.score{font-size:2.5rem;font-weight:800;color:#2458a6}`,
})
export class Resultats {
  readonly i18n = inject(I18nService);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  readonly resultat = signal<Resultat | null>(this.readResult());

  private readResult(): Resultat | null {
    if (!this.isBrowser) return null;
    const value: unknown = window.history.state?.resultat;
    return value && typeof value === 'object' ? value as Resultat : null;
  }
}
