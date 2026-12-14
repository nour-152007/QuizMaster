import { computed, inject, Injectable, PLATFORM_ID, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { AuthService } from './auth.service';
import { Resultat } from '../../shared/models/quiz.model';

export interface Level { level: number; name: string; xp: number; }
export interface QuizAttempt extends Resultat { attemptId: string; xpEarned: number; }
export const LEVELS: Level[] = [
  { level: 1, name: 'Beginner', xp: 0 }, { level: 2, name: 'Explorer', xp: 100 },
  { level: 3, name: 'Learner', xp: 250 }, { level: 4, name: 'Achiever', xp: 500 },
  { level: 5, name: 'Advanced Learner', xp: 850 }, { level: 6, name: 'Expert', xp: 1300 },
  { level: 7, name: 'Master', xp: 1900 }, { level: 8, name: 'Grand Master', xp: 2700 },
];

@Injectable({ providedIn: 'root' })
export class ProgressService {
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly auth = inject(AuthService);
  private readonly attemptsState = signal<QuizAttempt[]>(this.read());
  readonly attempts = this.attemptsState.asReadonly();
  readonly totalXp = computed(() => this.attemptsState().reduce((total, attempt) => total + attempt.xpEarned, 0));
  readonly level = computed(() => [...LEVELS].reverse().find((level) => this.totalXp() >= level.xp) ?? LEVELS[0]);
  readonly nextLevel = computed(() => LEVELS.find((level) => level.xp > this.totalXp()) ?? null);
  readonly levelProgress = computed(() => {
    const next = this.nextLevel();
    if (!next) return 100;
    const current = this.level();
    return Math.round(((this.totalXp() - current.xp) / (next.xp - current.xp)) * 100);
  });
  readonly averageScore = computed(() => this.attempts().length ? Math.round(this.attempts().reduce((sum, item) => sum + item.tauxReussite, 0) / this.attempts().length) : 0);
  readonly achievements = computed(() => {
    const attempts = this.attempts();
    const days = new Set(attempts.map((item) => item.date.slice(0, 10)));
    return [
      { name: 'First Quiz', earned: attempts.length >= 1 },
      { name: 'Quick Learner', earned: attempts.length >= 5 },
      { name: 'Perfect Score', earned: attempts.some((item) => item.total > 0 && item.score === item.total) },
      { name: 'Consistent Learner', earned: days.size >= 3 },
      { name: 'XP Collector', earned: this.totalXp() >= 500 },
      { name: 'Master Mind', earned: this.level().level >= 8 },
    ];
  });

  record(result: Resultat, attemptId: string): QuizAttempt | null {
    const profile = this.auth.profile();
    if (!this.browser || profile?.role !== 'student' || result.total < 1 || result.reponses.length !== result.total || this.attemptsState().some((attempt) => attempt.attemptId === attemptId)) return null;
    const firstForQuiz = !this.attemptsState().some((attempt) => attempt.quizId === result.quizId);
    const rate = result.tauxReussite;
    const scoreReward = rate >= 90 ? 30 : rate >= 70 ? 20 : rate >= 50 ? 10 : 0;
    const earned: QuizAttempt = { ...result, attemptId, xpEarned: 20 + scoreReward + (firstForQuiz ? 10 : 0) };
    const updated = [...this.attemptsState(), earned];
    this.attemptsState.set(updated);
    this.write(updated);
    return earned;
  }

  refresh(): void { this.attemptsState.set(this.read()); }

  private key(): string { return `quizmaster.progress.${this.auth.profile()?.id ?? 'anonymous'}`; }
  private read(): QuizAttempt[] {
    if (!this.browser) return [];
    try { const raw: unknown = JSON.parse(localStorage.getItem(this.key()) ?? '[]'); return Array.isArray(raw) ? raw as QuizAttempt[] : []; } catch { return []; }
  }
  private write(attempts: QuizAttempt[]): void { localStorage.setItem(this.key(), JSON.stringify(attempts)); }
}
