import { isPlatformBrowser } from '@angular/common';
import { Component, computed, inject, PLATFORM_ID, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ClassementService } from '../../core/services/classement.service';
import { HistoriqueService } from '../../core/services/historique.service';
import { LEVELS, Level } from '../../core/services/progress.service';
import { AuthService } from '../../core/services/auth.service';
import { I18nService } from '../../core/services/i18n.service';
import { QuizService } from '../../core/services/quiz.service';
import { Resultat, Texte } from '../../shared/models/quiz.model';

interface ResultProgress {
  level: Level;
  nextLevel: Level | null;
  totalXp: number;
  levelProgress: number;
  levelledUp: boolean;
}

interface NavigationResultState extends Partial<ResultProgress> {
  resultat?: Resultat;
}

@Component({
  selector: 'app-resultats',
  imports: [RouterLink],
  styleUrl: './resultats.scss',
  templateUrl: './resultats.html',
})
export class Resultats {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly quizService = inject(QuizService);
  private readonly historique = inject(HistoriqueService);
  private readonly classement = inject(ClassementService);
  private readonly auth = inject(AuthService);
  readonly i18n = inject(I18nService);

  readonly resultat = signal<Resultat | undefined>(this.readResult());
  readonly progress = signal<ResultProgress>(this.readProgress());
  readonly quiz = computed(() =>
    this.quizService.quizzes().find((quiz) => quiz.id === this.resultat()?.quizId),
  );
  readonly details = computed(() => {
    const result = this.resultat();
    if (!result) return [];

    return result.reponses.map((answer, index) => {
      const question = this.quiz()?.questions.find((item) => item.id === answer.questionId);
      return {
        numero: index + 1,
        texte: question ? this.traduire(question.texte) : `Question ${index + 1}`,
        choixJoueur: answer.choixIndex === null
          ? this.i18n.translate('quiz.sans_reponse')
          : question ? this.traduire(question.choix[answer.choixIndex]) : '—',
        bonneReponse: question ? this.traduire(question.choix[question.bonneReponse]) : '—',
        correcte: answer.correcte,
      };
    });
  });
  readonly stats = computed(() => {
    const answers = this.resultat()?.reponses ?? [];
    const correct = answers.filter((answer) => answer.correcte).length;
    const unanswered = answers.filter((answer) => answer.choixIndex === null).length;
    return { justes: correct, sansReponse: unanswered, fausses: answers.length - correct - unanswered };
  });
  readonly niveau = computed<'bon' | 'moyen' | 'faible'>(() => {
    const rate = this.resultat()?.tauxReussite ?? 0;
    return rate >= 70 ? 'bon' : rate >= 40 ? 'moyen' : 'faible';
  });
  readonly message = computed(() => {
    const rate = this.resultat()?.tauxReussite ?? 0;
    if (rate >= 90) return { icone: '🏆', titre: this.i18n.translate('resultats.excellent_titre'), texte: this.i18n.translate('resultats.excellent_texte') };
    if (rate >= 70) return { icone: '🎉', titre: this.i18n.translate('resultats.bien_titre'), texte: this.i18n.translate('resultats.bien_texte') };
    if (rate >= 40) return { icone: '👍', titre: this.i18n.translate('resultats.moyen_titre'), texte: this.i18n.translate('resultats.moyen_texte') };
    return { icone: '💪', titre: this.i18n.translate('resultats.faible_titre'), texte: this.i18n.translate('resultats.faible_texte') };
  });

  constructor() {
    if (this.quizService.quizzes().length === 0) this.quizService.loadQuizzes().subscribe();
    const result = this.resultat();
    if (result) {
      // XP is awarded by ProgressService when the attempt is submitted; here we only record history and ranking.
      this.historique.ajouter(result);
      this.classement.ajouter(result);
    }
  }

  private readNavigationState(): NavigationResultState | undefined {
    if (!this.isBrowser) return undefined;
    const state: unknown = window.history.state;
    return state && typeof state === 'object' ? state as NavigationResultState : undefined;
  }

  private readResult(): Resultat | undefined {
    const navigationResult = this.readNavigationState()?.resultat;
    if (navigationResult) return navigationResult;
    const userId = this.auth.profile()?.id;
    return userId
      ? this.historique.parties().find((result) => result.studentId === userId)
      : undefined;
  }

  private traduire(value: Texte | undefined): string {
    if (typeof value === 'string') return value;
    if (!value) return '—';
    return value[this.i18n.langue()] ?? value.fr;
  }

  private readProgress(): ResultProgress {
    const state = this.readNavigationState();
    return {
      level: state?.level ?? LEVELS[0],
      nextLevel: state?.nextLevel ?? LEVELS[1],
      totalXp: state?.totalXp ?? 0,
      levelProgress: state?.levelProgress ?? 0,
      levelledUp: state?.levelledUp ?? false,
    };
  }
}
