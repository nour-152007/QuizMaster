import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Resultat } from '../../shared/models/quiz.model';

const CLE = 'quizmaster.historique';
const MAX_PARTIES = 10;

@Injectable({ providedIn: 'root' })
export class HistoriqueService {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly etat = signal<Resultat[]>(this.lire());

  // Liste en lecture seule : les 10 dernières parties, la plus récente d'abord
  readonly parties = this.etat.asReadonly();

  ajouter(resultat: Resultat): void {
    // Même quiz + même date = même partie : on ne l'enregistre pas deux fois
    const existe = this.etat().some(
      (r) => r.quizId === resultat.quizId && r.date === resultat.date,
    );
    if (existe) return;

    const liste = [resultat, ...this.etat()].slice(0, MAX_PARTIES);
    this.etat.set(liste);
    this.ecrire(liste);
  }

  effacer(): void {
    this.etat.set([]);
    this.ecrire([]);
  }

  private lire(): Resultat[] {
    if (!this.isBrowser) return [];
    try {
      const brut = localStorage.getItem(CLE);
      return brut ? (JSON.parse(brut) as Resultat[]) : [];
    } catch {
      return [];
    }
  }

  private ecrire(liste: Resultat[]): void {
    if (!this.isBrowser) return;
    try {
      localStorage.setItem(CLE, JSON.stringify(liste));
    } catch (erreur) {
      console.error('Impossible de sauvegarder l’historique :', erreur);
    }
  }
}