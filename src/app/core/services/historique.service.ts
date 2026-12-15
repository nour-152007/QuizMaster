import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Resultat } from '../../shared/models/quiz.model';

const CLE = 'quizmaster.historique';
const TOUTES_CLE = 'quizmaster.toutes-les-tentatives';
const MAX_PARTIES = 10;

@Injectable({ providedIn: 'root' })
export class HistoriqueService {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly etat = signal<Resultat[]>(this.lire());
  private readonly toutesEtat = signal<Resultat[]>(this.lireToutes());

  // Liste en lecture seule : les 10 dernières parties, la plus récente d'abord
  readonly parties = this.etat.asReadonly();
  readonly toutesLesParties = this.toutesEtat.asReadonly();

  ajouter(resultat: Resultat): void {
    // Même quiz + même date = même partie : on ne l'enregistre pas deux fois
    const existe = this.toutesEtat().some((r) =>
      (resultat.attemptId && r.attemptId === resultat.attemptId) ||
      (!resultat.attemptId && r.quizId === resultat.quizId && r.date === resultat.date),
    );
    if (existe) return;

    const toutes = [resultat, ...this.toutesEtat()].slice(0, 5000);
    this.toutesEtat.set(toutes);
    this.ecrireToutes(toutes);
    if (resultat.scoreVisible === false) return;
    const liste = [resultat, ...this.etat()].slice(0, MAX_PARTIES);
    this.etat.set(liste);
    this.ecrire(liste);
  }

  nombreTentatives(quizId: number, studentId: string): number {
    return this.toutesEtat().filter((result) => result.quizId === quizId && result.studentId === studentId).length;
  }

  resultatsPourQuiz(quizId: number): Resultat[] {
    return this.toutesEtat().filter((result) => result.quizId === quizId);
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

  private lireToutes(): Resultat[] {
    if (!this.isBrowser) return [];
    try {
      const stored: unknown = JSON.parse(localStorage.getItem(TOUTES_CLE) ?? 'null');
      if (Array.isArray(stored)) return stored as Resultat[];
      const recent = JSON.parse(localStorage.getItem(CLE) ?? '[]') as unknown;
      return Array.isArray(recent) ? recent as Resultat[] : [];
    } catch { return []; }
  }

  private ecrire(liste: Resultat[]): void {
    if (!this.isBrowser) return;
    try {
      localStorage.setItem(CLE, JSON.stringify(liste));
    } catch (erreur) {
      console.error('Impossible de sauvegarder l’historique :', erreur);
    }
  }

  private ecrireToutes(liste: Resultat[]): void {
    if (!this.isBrowser) return;
    try { localStorage.setItem(TOUTES_CLE, JSON.stringify(liste)); }
    catch (erreur) { console.error('Impossible de sauvegarder les résultats :', erreur); }
  }
}
