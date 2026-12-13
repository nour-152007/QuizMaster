import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { Quiz } from '../../shared/models/quiz.model';

@Injectable({ providedIn: 'root' })
export class QuizService {
  private http = inject(HttpClient);
  private readonly cle = 'quizmaster_quizzes';

  getQuizCrees(): Quiz[] {
    try {
      return JSON.parse(localStorage.getItem(this.cle) ?? '[]');
    } catch {
      return [];
    }
  }

  ajouterQuiz(quiz: Quiz): void {
    const liste = this.getQuizCrees();
    liste.push(quiz);
    localStorage.setItem(this.cle, JSON.stringify(liste));
  }

  getTousLesQuiz(): Observable<Quiz[]> {
    return this.http
      .get<Quiz[]>('assets/quiz.json')
      .pipe(map((base) => [...base, ...this.getQuizCrees()]));
  }

  getQuizParId(id: number): Observable<Quiz | undefined> {
    return this.getTousLesQuiz().pipe(map((liste) => liste.find((q) => q.id === id)));
  }
}