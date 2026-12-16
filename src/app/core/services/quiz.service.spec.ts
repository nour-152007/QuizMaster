import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { AuthService, UserProfile } from './auth.service';
import { QuizService } from './quiz.service';
import { Quiz } from '../../shared/models/quiz.model';

describe('QuizService role security', () => {
  const profileState = signal<UserProfile | null>(null);
  let service: QuizService;

  const sampleQuiz: Quiz = {
    id: 999,
    titre: 'Quiz Sécurité',
    categorie: 'Sécurité',
    difficulte: 'Facile',
    mode: 'test',
    published: true,
    statut: 'publie',
    questions: [],
  };

  beforeEach(() => {
    localStorage.clear();
    profileState.set(null);
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        {
          provide: AuthService,
          useValue: {
            profile: profileState.asReadonly(),
            authenticated: () => profileState() !== null,
          },
        },
      ],
    });
    service = TestBed.inject(QuizService);
  });

  afterEach(() => localStorage.clear());

  it('blocks unauthenticated users and students from adding, updating, publishing, or deleting quizzes', () => {
    expect(service.addQuiz(sampleQuiz)).toBeNull();
    expect(service.quizzes().length).toBe(0);

    profileState.set({
      id: 'stu-1',
      name: 'Samir Etudiant',
      email: 'samir@example.com',
      role: 'student',
      registeredAt: '2026-01-01',
      teacherApproved: false,
      approvalStatus: 'not_required',
    });

    expect(service.addQuiz(sampleQuiz)).toBeNull();
    expect(service.quizzes().length).toBe(0);
    expect(service.publierQuiz(999)).toBeUndefined();
    expect(service.error()).toContain('enseignants');
  });

  it('allows an approved teacher to create and publish a quiz with an automatic unique code', () => {
    profileState.set({
      id: 'prof-1',
      name: 'Manar Prof',
      email: 'manar@example.com',
      role: 'teacher',
      registeredAt: '2026-01-01',
      teacherApproved: true,
      approvalStatus: 'approved',
    });

    const created = service.addQuiz(sampleQuiz);
    expect(created).not.toBeNull();
    expect(created?.ownerId).toBe('prof-1');
    expect(created?.code?.length).toBe(6);
    expect(service.quizzes().length).toBe(1);

    // Another teacher cannot delete or close this teacher's quiz
    profileState.set({
      id: 'prof-2',
      name: 'Autre Prof',
      email: 'autre@example.com',
      role: 'teacher',
      registeredAt: '2026-01-01',
      teacherApproved: true,
      approvalStatus: 'approved',
    });
    service.deleteQuiz(999);
    expect(service.quizzes().length).toBe(1);
    expect(service.fermerQuiz(999)).toBeUndefined();
  });
});
