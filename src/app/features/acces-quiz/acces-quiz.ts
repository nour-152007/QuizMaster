import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { QuizService } from '../../core/services/quiz.service';
import { I18nService } from '../../core/services/i18n.service';

@Component({
  selector: 'app-acces-quiz',
  imports: [RouterLink],
  template: `
    <section class="acces" aria-labelledby="titre-acces">
      <h1 id="titre-acces">{{ i18n.t('acces.titre') }}</h1>
      <form (submit)="valider($event, code.value)">
        <label for="code">{{ i18n.t('acces.code') }}</label>
        <input #code id="code" name="code" required autocomplete="off" maxlength="64"
          [attr.aria-invalid]="erreur()" [attr.aria-describedby]="erreur() ? 'erreur-code' : null">
        @if (erreur()) { <p id="erreur-code" role="alert">{{ i18n.t('acces.erreur') }}</p> }
        <button type="submit">{{ i18n.t('acces.valider') }}</button>
      </form>
      <a routerLink="/catalogue">{{ i18n.t('quiz.retour_catalogue') }}</a>
    </section>
  `,
  styles: `:host{display:block;padding:2rem 1rem}.acces{max-width:32rem;margin:auto;padding:2rem;background:var(--qm-surface);border:1px solid var(--qm-border);border-radius:1rem}.acces form{display:grid;gap:.8rem;margin-bottom:1rem}.acces input,.acces button{font:inherit;padding:.7rem;border-radius:.5rem}.acces button{background:var(--qm-primary);color:white;border:0;cursor:pointer}.acces [role=alert]{color:var(--qm-danger,#b42318)}`,
})
export class AccesQuiz {
  private readonly service = inject(QuizService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly i18n = inject(I18nService);
  readonly erreur = signal(false);

  valider(event: Event, code: string): void {
    event.preventDefault();
    const id = Number(this.route.snapshot.paramMap.get('id'));
    const recherche = id ? this.service.loadQuizById(id) : this.service.trouverParCode(code);
    recherche.subscribe((quiz) => {
      if (!quiz) { this.erreur.set(true); return; }
      if (!this.service.ouvrirAcces(quiz, code)) { this.erreur.set(true); return; }
      const mode = this.route.snapshot.queryParamMap.get('mode');
      void this.router.navigate(['/quiz', quiz.id], { queryParams: mode ? { mode } : {} });
    });
  }
}