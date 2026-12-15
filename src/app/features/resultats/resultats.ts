import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ClassementService } from '../../core/services/classement.service';
import { HistoriqueService } from '../../core/services/historique.service';
import { I18nService } from '../../core/services/i18n.service';
import { QuizService } from '../../core/services/quiz.service';
import { Resultat, Texte } from '../../shared/models/quiz.model';
import { TextePipe } from '../../shared/pipes/texte.pipe';

@Component({
  selector: 'app-resultats',
  imports: [RouterLink, TextePipe],
  styleUrl: './resultats.scss',
  templateUrl: './resultats.html',
})
export class Resultats {
  readonly i18n = inject(I18nService);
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
      const texte: Texte = question?.texte ?? `${this.i18n.t('quiz.question')} ${i + 1}`;
      const choixJoueur: Texte =
        rep.choixIndex === null
          ? this.i18n.t('quiz.sans_reponse')
          : (question?.choix[rep.choixIndex] ?? '—');
      const bonneReponse: Texte = question ? question.choix[question.bonneReponse] : '—';
      return { numero: i + 1, texte, choixJoueur, bonneReponse, correcte: rep.correcte };
    });
  });

  // Nombre de réponses justes, fausses et sans réponse
  readonly stats = computed(() => {
    const reponses = this.resultat()?.reponses ?? [];
    const justes = reponses.filter((x) => x.correcte).length;
    const sansReponse = reponses.filter((x) => x.choixIndex === null).length;
    return { justes, sansReponse, fausses: reponses.length - justes - sansReponse };
  });

  // Niveau de performance : change la couleur de la bannière
  readonly niveau = computed<'bon' | 'moyen' | 'faible'>(() => {
    const taux = this.resultat()?.tauxReussite ?? 0;
    return taux >= 70 ? 'bon' : taux >= 40 ? 'moyen' : 'faible';
  });

  // Message d'encouragement, traduit selon la langue choisie
  readonly message = computed(() => {
    const taux = this.resultat()?.tauxReussite ?? 0;
    const niveau = taux >= 90 ? 'excellent' : taux >= 70 ? 'bien' : taux >= 40 ? 'moyen' : 'faible';
    const icones: Record<string, string> = { excellent: '🏆', bien: '🎉', moyen: '👍', faible: '💪' };
    return {
      icone: icones[niveau],
      titre: this.i18n.t(`resultats.${niveau}_titre`),
      texte: this.i18n.t(`resultats.${niveau}_texte`),
    };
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