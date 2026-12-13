import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HistoriqueService } from '../../core/services/historique.service';
import { QuizService } from '../../core/services/quiz.service';
import { Resultat } from '../../shared/models/quiz.model';
import { ClassementService } from '../../core/services/classement.service';

@Component({
  selector: 'app-resultats',
  imports: [RouterLink],
  styleUrl: './resultats.scss',
  templateUrl: './resultats.html',
})
export class Resultats {
  private readonly quizService = inject(QuizService);
  private readonly historique = inject(HistoriqueService);
  private readonly classement = inject(ClassementService);

  // Résultat envoyé par la page Passage Quiz (vide si on arrive sans avoir joué)
  readonly resultat = signal<Resultat | undefined>(history.state?.['resultat']);

  // Le quiz joué, pour retrouver le texte des questions
  readonly quiz = computed(() =>
    this.quizService.quizzes().find((q) => q.id === this.resultat()?.quizId),
  );

  // Une ligne par réponse : question, réponse du joueur, bonne réponse
  readonly details = computed(() => {
    const r = this.resultat();
    if (!r) return [];
    return r.reponses.map((rep, i) => {
      const question = this.quiz()?.questions.find((q) => q.id === rep.questionId);
      return {
        numero: i + 1,
        texte: question?.texte ?? `Question ${i + 1}`,
        choixJoueur:
          rep.choixIndex === null ? 'Pas de réponse' : (question?.choix[rep.choixIndex] ?? '—'),
        bonneReponse: question ? question.choix[question.bonneReponse] : '—',
        correcte: rep.correcte,
      };
    });
  });

  constructor() {
    // Si la page est rechargée, la liste des quiz est vide : on la recharge
    if (this.quizService.quizzes().length === 0) {
      this.quizService.loadQuizzes().subscribe();
    }
    
    // On garde cette partie dans l'historique et le classement (sans doublon si la page est rechargée)
    const r = this.resultat();
    if (r) {
      this.historique.ajouter(r);
      this.classement.ajouter(r);
    }
  }
}