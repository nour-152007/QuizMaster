import { Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Quiz } from '../models/quiz.model';
import { TextePipe } from '../pipes/texte.pipe';
import { I18nService } from '../../core/services/i18n.service';
@Component({
  selector: 'app-carte-quiz', imports: [RouterLink, TextePipe],
  template: `<article class="card"><p class="category">{{ quiz().categorie | texte }}</p><h2>{{ quiz().titre | texte }}</h2><p class="meta">{{ i18n.t('carte.difficulte') }} : {{ i18n.t('diff.' + quiz().difficulte.toLowerCase()) }} · {{ quiz().questions.length }} {{ i18n.t('carte.questions') }}</p><a class="button" [routerLink]="['/quiz', quiz().id]">{{ i18n.t('carte.commencer') }}</a></article>`,
  styles: `.card{position:relative;isolation:isolate;min-height:220px;height:100%;display:flex;flex-direction:column;overflow:hidden;padding:1.5rem;border:1px solid var(--qm-border);border-radius:1.25rem;background:var(--qm-surface);box-shadow:var(--qm-shadow);transition:transform .2s ease,box-shadow .2s ease}.card::after{content:'';position:absolute;z-index:-1;width:7rem;height:7rem;right:-3rem;top:-3rem;border-radius:50%;background:rgba(99,91,255,.09)}.card:hover{transform:translateY(-4px);box-shadow:0 1.5rem 3rem rgba(34,43,82,.14)}.category{margin:0 0 .65rem;color:var(--qm-primary);font-size:.8rem;font-weight:800;letter-spacing:.08em;text-transform:uppercase}.card h2{margin:.2rem 0 .7rem;font-size:1.3rem;letter-spacing:-.025em}.meta{color:var(--qm-muted);line-height:1.55}.button{margin-top:auto;align-self:flex-start;display:inline-flex;padding:.7rem 1rem;border-radius:.7rem;background:var(--qm-primary);color:white;text-decoration:none;font-weight:750;transition:background-color .2s ease,transform .2s ease}.button:hover,.button:focus-visible{background:var(--qm-primary-dark);transform:translateY(-1px);outline:3px solid #bfc2ff;outline-offset:2px}`,
})
export class CarteQuiz {
  readonly i18n = inject(I18nService);
  readonly quiz = input.required<Quiz>();
}
