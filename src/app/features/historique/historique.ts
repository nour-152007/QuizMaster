import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { HistoriqueService } from '../../core/services/historique.service';
import { I18nService } from '../../core/services/i18n.service';
import { QuizService } from '../../core/services/quiz.service';
import { Resultat } from '../../shared/models/quiz.model';
import { TextePipe } from '../../shared/pipes/texte.pipe';

@Component({
  selector: 'app-historique',
  imports: [DatePipe, RouterLink, TextePipe],
  styleUrl: './historique.scss',
  templateUrl: './historique.html',
})
export class Historique {
  readonly i18n = inject(I18nService);
  private readonly historique = inject(HistoriqueService);
  private readonly quizService = inject(QuizService);

  // Toutes les parties enregistrées (la plus récente en premier)
  readonly parties = this.historique.parties;

  // Quiz choisi dans le filtre ('tous' = pas de filtre)
  readonly filtre = signal<number | 'tous'>('tous');

  // Liste des quiz déjà joués, pour remplir le filtre sans doublon
  readonly quizzes = this.quizService.quizzes;

  constructor() {
    // Si la page est rechargée, la liste des quiz est vide : on la recharge
    if (this.quizService.quizzes().length === 0) {
      this.quizService.loadQuizzes().subscribe();
    }
  }

  // (ancien calcul, plus utilisé)
  readonly quizzesJoues = computed(() => {
    const vus = new Map<number, string>();
    for (const p of this.parties()) vus.set(p.quizId, p.quizTitre);
    return [...vus].map(([id, titre]) => ({ id, titre }));
  });

  // Parties à afficher selon le filtre
  readonly affichees = computed(() => {
    const f = this.filtre();
    return f === 'tous' ? this.parties() : this.parties().filter((p) => p.quizId === f);
  });

  // Statistiques des parties affichées
  readonly stats = computed(() => {
    const taux = this.affichees().map((p) => this.pourcentage(p));
    if (taux.length === 0) return { nombre: 0, moyenne: 0, meilleur: 0 };
    return {
      nombre: taux.length,
      moyenne: Math.round(taux.reduce((a, b) => a + b, 0) / taux.length),
      meilleur: Math.max(...taux),
    };
  });

  pourcentage(p: Resultat): number {
    return p.total > 0 ? Math.round((p.score / p.total) * 100) : 0;
  }

  // Couleur de l'anneau : bon (70 % et +), moyen (40 % et +), faible
  niveau(p: Resultat): 'bon' | 'moyen' | 'faible' {
    const taux = this.pourcentage(p);
    return taux >= 70 ? 'bon' : taux >= 40 ? 'moyen' : 'faible';
  }

  choisir(event: Event): void {
    const valeur = (event.target as HTMLSelectElement).value;
    this.filtre.set(valeur === 'tous' ? 'tous' : Number(valeur));
  }

  effacer(): void {
    if (confirm(this.i18n.t('historique.confirm_clear'))) {
      this.historique.effacer();
      this.filtre.set('tous');
    }
  }
}