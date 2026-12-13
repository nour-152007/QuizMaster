import { Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Quiz } from '../models/quiz.model';
import { I18nService } from '../../core/services/i18n.service';
@Component({
  selector: 'app-carte-quiz', imports: [RouterLink],
  template: `<article class="card"><p class="category">{{ quiz().categorie }}</p><h2>{{ quiz().titre }}</h2><p class="meta">{{ i18n.translate('catalogue.difficulty') }} : {{ quiz().difficulte }} · {{ quiz().questions.length }} {{ i18n.translate('catalogue.questions') }}</p><a class="button" [routerLink]="['/quiz', quiz().id]">{{ i18n.translate('catalogue.start') }}</a></article>`,
  styles: `.card{height:100%;box-sizing:border-box;display:flex;flex-direction:column;padding:1.35rem;border:1px solid #dce3ef;border-radius:1rem;background:white;box-shadow:0 8px 24px #1720330d}.category{margin:0 0 .5rem;color:#315ca8;font-weight:700}h2{margin:.2rem 0 .6rem;font-size:1.25rem}.meta{color:#566174}.button{margin-top:auto;align-self:flex-start;display:inline-block;padding:.7rem 1rem;border-radius:.6rem;background:#2458a6;color:white;text-decoration:none;font-weight:700}.button:hover,.button:focus-visible{background:#173f7b;outline:3px solid #91b8f2;outline-offset:2px}`,
})
export class CarteQuiz { readonly quiz = input.required<Quiz>(); readonly i18n = inject(I18nService); }
