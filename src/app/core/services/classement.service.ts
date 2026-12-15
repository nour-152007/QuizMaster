import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { EntreeClassement, Resultat } from '../../shared/models/quiz.model';

const CLE = 'quizmaster.classement';
const TOP = 5;

@Injectable({ providedIn: 'root' })
export class ClassementService {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly etat = signal<EntreeClassement[]>(this.lire());

  // Top 5 d'un quiz : meilleur score d'abord
  top(quizId: number): EntreeClassement[] {
    return this.trier(this.etat().filter((e) => e.quizId === quizId)).slice(0, TOP);
  }

  ajouter(resultat: Resultat): void {
    const entree: EntreeClassement = {
      id: resultat.evaluationId ?? resultat.attemptId ?? `${resultat.quizId}-${resultat.date}`,
      quizId: resultat.quizId,
      pseudo: resultat.pseudo?.trim() || 'Anonyme',
      score: resultat.score,
      total: resultat.total,
      date: resultat.date,
    };

    // Même quiz + même date = même partie : pas de doublon
    const existe = this.etat().some((e) => e.quizId === entree.quizId && e.date === entree.date);
    if (existe) return;

    // On garde seulement les 5 meilleurs de CE quiz, et on laisse les autres quiz intacts
    const autres = this.etat().filter((e) => e.quizId !== entree.quizId);
    const duQuiz = this.trier([...this.etat().filter((e) => e.quizId === entree.quizId), entree]);
    const liste = [...autres, ...duQuiz.slice(0, TOP)];

    this.etat.set(liste);
    this.ecrire(liste);
  }

  // Score le plus haut d'abord ; à score égal, la partie la plus ancienne d'abord
  private trier(liste: EntreeClassement[]): EntreeClassement[] {
    return [...liste].sort((a, b) => b.score - a.score || a.date.localeCompare(b.date));
  }

  private lire(): EntreeClassement[] {
    if (!this.isBrowser) return [];
    try {
      const brut = localStorage.getItem(CLE);
      return brut ? (JSON.parse(brut) as EntreeClassement[]) : [];
    } catch {
      return [];
    }
  }

  private ecrire(liste: EntreeClassement[]): void {
    if (!this.isBrowser) return;
    try {
      localStorage.setItem(CLE, JSON.stringify(liste));
    } catch (erreur) {
      console.error('Impossible de sauvegarder le classement :', erreur);
    }
  }
}
