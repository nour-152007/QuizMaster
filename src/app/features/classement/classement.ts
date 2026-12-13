import { Component, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ClassementService } from '../../core/services/classement.service';
import { QuizService } from '../../core/services/quiz.service';

@Component({
  selector: 'app-classement',
  imports: [DatePipe, RouterLink],
  styleUrl: './classement.scss',
  templateUrl: './classement.html',
})
export class Classement {
  private readonly classement = inject(ClassementService);
  private readonly quizService = inject(QuizService);

  readonly quizzes = this.quizService.quizzes;

  constructor() {
    // Si la page est rechargée, la liste des quiz est vide : on la recharge
    if (this.quizService.quizzes().length === 0) {
      this.quizService.loadQuizzes().subscribe();
    }
  }

  top(quizId: number) {
    return this.classement.top(quizId);
  }
}