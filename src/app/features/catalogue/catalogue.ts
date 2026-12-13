import { Component, OnInit, inject } from '@angular/core';
import { CarteQuiz } from '../../shared/carte-quiz/carte-quiz';
import { QuizService } from '../../core/services/quiz.service';
import { I18nService } from '../../core/services/i18n.service';
@Component({
  selector: 'app-catalogue', imports: [CarteQuiz],
  template: `<section class="catalogue" aria-labelledby="catalogue-title"><h1 id="catalogue-title">{{ i18n.translate('catalogue.title') }}</h1><p class="intro">{{ i18n.translate('catalogue.description') }}</p>@if (quizService.loading()) {<p role="status">{{ i18n.translate('catalogue.loading') }}</p>} @else if (quizService.error()) {<p role="alert">{{ quizService.error() }}</p>} @else if (quizService.quizzes().length === 0) {<p>{{ i18n.translate('catalogue.empty') }}</p>} @else {<div class="grid">@for (quiz of quizService.quizzes(); track quiz.id) {<app-carte-quiz [quiz]="quiz" />}</div>}</section>`,
  styles: `:host{display:block;padding:2rem clamp(1rem,5vw,4rem)}.catalogue{max-width:1200px;margin:auto}h1{margin-bottom:.35rem;font-size:clamp(1.8rem,4vw,2.7rem)}.intro{color:#566174;margin-top:0}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:1.25rem;margin-top:1.5rem}`,
})
export class Catalogue implements OnInit {
  readonly quizService = inject(QuizService);
  readonly i18n = inject(I18nService);
  ngOnInit(): void { this.quizService.loadQuizzes().subscribe(); }
}
