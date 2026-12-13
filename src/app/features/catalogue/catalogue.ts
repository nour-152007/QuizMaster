import { Component, OnInit, inject } from '@angular/core';
import { CarteQuiz } from '../../shared/carte-quiz/carte-quiz';
import { QuizService } from '../../core/services/quiz.service';
@Component({
  selector: 'app-catalogue', imports: [CarteQuiz],
  template: `<section class="catalogue" aria-labelledby="catalogue-title"><h1 id="catalogue-title">Catalogue des quiz</h1><p class="intro">Choisis un quiz pour commencer.</p>@if (quizService.loading()) {<p role="status">Chargement des quiz…</p>} @else if (quizService.error()) {<p role="alert">{{ quizService.error() }}</p>} @else if (quizService.quizzes().length === 0) {<p>Aucun quiz disponible pour le moment.</p>} @else {<div class="grid">@for (quiz of quizService.quizzes(); track quiz.id) {<app-carte-quiz [quiz]="quiz" />}</div>}</section>`,
  styles: `:host{display:block;padding:2rem clamp(1rem,5vw,4rem)}.catalogue{max-width:1200px;margin:auto}h1{margin-bottom:.35rem;font-size:clamp(1.8rem,4vw,2.7rem)}.intro{color:#566174;margin-top:0}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:1.25rem;margin-top:1.5rem}`,
})
export class Catalogue implements OnInit {
  readonly quizService = inject(QuizService);
  ngOnInit(): void { this.quizService.loadQuizzes().subscribe(); }
}
