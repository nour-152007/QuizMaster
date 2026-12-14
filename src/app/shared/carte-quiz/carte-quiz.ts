import { Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Quiz } from '../models/quiz.model';
import { I18nService } from '../../core/services/i18n.service';

@Component({ selector: 'app-carte-quiz', imports: [RouterLink], template: `<article class="card"><p class="category">{{ quiz().categorie }}</p><h2>{{ quiz().titre }}</h2><p class="meta">{{ i18n.translate('catalogue.difficulty') }}: {{ difficultyLabel() }} · {{ quiz().questions.length }} {{ i18n.translate('catalogue.questions') }}</p><a class="button" [routerLink]="['/quiz', quiz().id]">{{ i18n.translate('catalogue.start') }}</a></article>`, styles: `.card{height:100%;display:flex;flex-direction:column;padding:1.35rem;border:1px solid var(--qm-border);border-radius:var(--qm-radius);background:var(--qm-surface);box-shadow:var(--qm-shadow);transition:transform .18s ease,box-shadow .18s ease}.card:hover{transform:translateY(-2px);box-shadow:0 14px 32px #17203318}.category{margin:0 0 .5rem;color:var(--qm-brand);font-weight:700}.card h2{margin:.2rem 0 .6rem;font-size:1.25rem}.meta{color:var(--qm-muted)}.button{margin-top:auto;align-self:flex-start;display:inline-block;padding:.7rem 1rem;border-radius:.6rem;background:var(--qm-brand);color:white;text-decoration:none;font-weight:700}.button:hover,.button:focus-visible{background:var(--qm-brand-dark);outline:3px solid #91b8f2;outline-offset:2px}@media(prefers-reduced-motion:reduce){.card{transition:none}}` })
export class CarteQuiz {
 readonly quiz = input.required<Quiz>(); readonly i18n = inject(I18nService);
 difficultyLabel(): string { const difficulty = this.quiz().difficulte; return difficulty === 'Facile' ? 'Easy' : difficulty === 'Moyen' ? 'Medium' : 'Hard'; }
}
