import { Component, computed, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ClassementService } from '../../core/services/classement.service';
import { I18nService } from '../../core/services/i18n.service';
import { QuizService } from '../../core/services/quiz.service';
import { EntreeClassement } from '../../shared/models/quiz.model';
import { TextePipe } from '../../shared/pipes/texte.pipe';

@Component({
  selector: 'app-classement',
  imports: [DatePipe, RouterLink, TextePipe],
  styleUrl: './classement.scss',
  templateUrl: './classement.html',
})
export class Classement {
  readonly i18n = inject(I18nService);
  private readonly classement = inject(ClassementService);
  private readonly quizService = inject(QuizService);

  readonly quizzes = this.quizService.quizzes;
  readonly medailles = ['🥇', '🥈', '🥉'];

  // Vrai quand personne n'a encore joué à aucun quiz
  readonly aucunePartie = computed(
    () =>
      this.quizzes().length > 0 &&
      this.quizzes().every((q) => this.classement.top(q.id).length === 0),
  );

  constructor() {
    // Si la page est rechargée, la liste des quiz est vide : on la recharge
    if (this.quizService.quizzes().length === 0) {
      this.quizService.loadQuizzes().subscribe();
    }
  }

  top(quizId: number): EntreeClassement[] {
    return this.classement.top(quizId);
  }

  // Première lettre du pseudo, pour l'avatar
  initiale(pseudo: string): string {
    return pseudo.charAt(0).toUpperCase();
  }

  // Taux de réussite d'une partie, en pourcentage
  pourcentage(e: EntreeClassement): number {
    return e.total > 0 ? Math.round((e.score / e.total) * 100) : 0;
  }
}
