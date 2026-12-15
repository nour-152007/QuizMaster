import { computed, inject, Injectable, PLATFORM_ID, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { catchError, finalize, map, Observable, of, tap } from 'rxjs';
import { Quiz } from '../../shared/models/quiz.model';

@Injectable({ providedIn: 'root' })
export class QuizService {
  private readonly http = inject(HttpClient);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly dataUrl = '/data/quiz.json';
  private readonly storageKey = 'quizmaster.created-quizzes';
  private readonly quizzesState = signal<Quiz[]>([]);
  private readonly loadingState = signal(false);
  private readonly errorState = signal<string | null>(null);

  readonly quizzes = this.quizzesState.asReadonly();
  readonly loading = this.loadingState.asReadonly();
  readonly error = this.errorState.asReadonly();
  readonly totalQuizzes = computed(() => this.quizzesState().length);
  private readonly accesOuverts = signal<ReadonlySet<number>>(new Set());

  accesAutorise(quiz: Quiz): boolean {
    return !quiz.codeAcces?.trim() || this.accesOuverts().has(quiz.id);
  }

  codeExiste(code: string): Observable<boolean> {
    const normalise = code.trim().toUpperCase();
    if (!normalise) return of(false);
    return this.loadQuizzes().pipe(map((quizzes) =>
      quizzes.some((quiz) => quiz.codeAcces?.trim().toUpperCase() === normalise),
    ));
  }

  trouverParCode(code: string): Observable<Quiz | undefined> {
    const normalise = code.trim().toUpperCase();
    if (!normalise) return of(undefined);
    return this.loadQuizzes().pipe(map((quizzes) => {
      const correspondances = quizzes.filter((quiz) => quiz.codeAcces?.trim().toUpperCase() === normalise);
      return correspondances.length === 1 ? correspondances[0] : undefined;
    }));
  }

  ouvrirAcces(quiz: Quiz, code: string): boolean {
    if (!quiz.codeAcces?.trim()) return true;
    if (quiz.codeAcces.trim().toUpperCase() !== code.trim().toUpperCase()) return false;
    this.accesOuverts.update((ids) => new Set([...ids, quiz.id]));
    return true;
  }

  loadQuizzes(): Observable<Quiz[]> {
    this.loadingState.set(true);
    this.errorState.set(null);
    const saved = this.readCreatedQuizzes();
    return this.http.get<Quiz[]>(this.dataUrl).pipe(
      map((base) => this.mergeById(base, saved)),
      tap((quizzes) => this.quizzesState.set(quizzes)),
      catchError((error: unknown) => {
        console.error('Could not load quiz data:', error);
        this.errorState.set('Impossible de charger les quiz.');
        this.quizzesState.set(saved);
        return of(saved);
      }),
      finalize(() => this.loadingState.set(false)),
    );
  }

  getQuizById(id: number): Quiz | undefined {
    return this.quizzesState().find((quiz) => quiz.id === id);
  }

  loadQuizById(id: number): Observable<Quiz | undefined> {
    return this.loadQuizzes().pipe(map((quizzes) => quizzes.find((quiz) => quiz.id === id)));
  }

  addQuiz(quiz: Quiz): void {
    // Read storage first: the signal may still be empty if addQuiz runs before loadQuizzes.
    const savedQuizzes = this.mergeById(this.readCreatedQuizzes(), [quiz]);
    this.quizzesState.set(this.mergeById(this.quizzesState(), [quiz]));
    this.writeCreatedQuizzes(savedQuizzes);
  }

  private mergeById(base: Quiz[], extras: Quiz[]): Quiz[] {
    const byId = new Map(base.map((quiz) => [quiz.id, quiz]));
    for (const quiz of extras) byId.set(quiz.id, quiz);
    return [...byId.values()];
  }

  private readCreatedQuizzes(): Quiz[] {
    if (!this.isBrowser) return [];
    try {
      const raw = localStorage.getItem(this.storageKey);
      return raw ? JSON.parse(raw) as Quiz[] : [];
    } catch (error) {
      console.error('Could not read saved quizzes:', error);
      return [];
    }
  }

  private writeCreatedQuizzes(quizzes: Quiz[]): void {
    if (!this.isBrowser) return;
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(quizzes));
    } catch (error) {
      console.error('Could not save quizzes:', error);
      this.errorState.set('Impossible d’enregistrer le quiz sur cet appareil.');
    }
  }
}