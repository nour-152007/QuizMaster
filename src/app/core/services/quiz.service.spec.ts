import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { QuizService } from './quiz.service';
import { Quiz } from '../../shared/models/quiz.model';

describe('QuizService - accès par code', () => {
  let service: QuizService;
  let http: HttpTestingController;
  const quiz: Quiz = {
    id: 1, titre: 'Angular', categorie: 'Web', difficulte: 'Facile',
    questions: [], codeAcces: 'ABC123',
  };

  beforeEach(() => {
    localStorage.removeItem('quizmaster.created-quizzes');
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(QuizService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    localStorage.removeItem('quizmaster.created-quizzes');
  });

  it('requires the correct code for a protected quiz', () => {
    expect(service.accesAutorise(quiz)).toBe(false);
    expect(service.ouvrirAcces(quiz, 'wrong')).toBe(false);
    expect(service.ouvrirAcces(quiz, ' abc123 ')).toBe(true);
    expect(service.accesAutorise(quiz)).toBe(true);
  });

  it('allows a quiz without a code', () => {
    expect(service.accesAutorise({ ...quiz, codeAcces: undefined })).toBe(true);
  });

  it('finds a unique code and rejects ambiguous codes', () => {
    let resultat: Quiz | undefined;
    service.trouverParCode('abc123').subscribe((value) => resultat = value);
    http.expectOne('/data/quiz.json').flush([quiz]);
    expect(resultat?.id).toBe(1);

    service.trouverParCode('abc123').subscribe((value) => resultat = value);
    http.expectOne('/data/quiz.json').flush([quiz, { ...quiz, id: 2 }]);
    expect(resultat).toBeUndefined();
  });

  it('preserves saved quizzes when adding before loading', () => {
    localStorage.setItem('quizmaster.created-quizzes', JSON.stringify([quiz]));
    service.addQuiz({ ...quiz, id: 2 });
    const saved = JSON.parse(localStorage.getItem('quizmaster.created-quizzes') ?? '[]') as Quiz[];
    expect(saved.map((item) => item.id)).toEqual([1, 2]);
  });
});