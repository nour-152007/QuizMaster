import { computed, inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { catchError, finalize, Observable, of, tap } from 'rxjs';
import { Quiz } from '../../shared/models/quiz.model';

@Injectable({
  providedIn: 'root',
})
export class QuizService {
  private readonly http = inject(HttpClient);
  private readonly dataUrl = '/data/quiz.json';

  private readonly quizzesState = signal<Quiz[]>([]);
  private readonly loadingState = signal(false);
  private readonly errorState = signal<string | null>(null);

  readonly quizzes = this.quizzesState.asReadonly();
  readonly loading = this.loadingState.asReadonly();
  readonly error = this.errorState.asReadonly();
  readonly totalQuizzes = computed(() => this.quizzesState().length);

  loadQuizzes(): Observable<Quiz[]> {
    this.loadingState.set(true);
    this.errorState.set(null);

    return this.http.get<Quiz[]>(this.dataUrl).pipe(
      tap((quizzes) => this.quizzesState.set(quizzes)),
      catchError((error: unknown) => {
        console.error('Could not load quizzes:', error);
        this.errorState.set('Unable to load quizzes.');
        return of([]);
      }),
      finalize(() => this.loadingState.set(false)),
    );
  }

  getQuizById(id: number): Quiz | undefined {
    return this.quizzesState().find((quiz) => quiz.id === id);
  }

  addQuiz(quiz: Quiz): void {
    this.quizzesState.update((quizzes) => [...quizzes, quiz]);
  }
}