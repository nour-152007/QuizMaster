import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormArray, FormControl, FormGroup } from '@angular/forms';
import { provideRouter } from '@angular/router';
import { AuthService, UserProfile } from '../../core/services/auth.service';
import { QuizService } from '../../core/services/quiz.service';
import { CreerQuiz } from './creer-quiz';

describe('CreerQuiz', () => {
  let component: CreerQuiz;
  let fixture: ComponentFixture<CreerQuiz>;
  const profileState = signal<UserProfile | null>(null);

  const teacherProfile: UserProfile = {
    id: 'prof-manar',
    name: 'Manar El Idrissi',
    email: 'manar@est.ma',
    role: 'teacher',
    registeredAt: '2026-01-01',
    teacherApproved: true,
    approvalStatus: 'approved',
  };

  const studentProfile: UserProfile = {
    id: 'stu-ali',
    name: 'Ali Bennani',
    email: 'ali@est.ma',
    role: 'student',
    registeredAt: '2026-01-01',
    teacherApproved: false,
    approvalStatus: 'not_required',
  };

  beforeEach(async () => {
    vi.useFakeTimers();
    localStorage.clear();
    profileState.set(teacherProfile);

    await TestBed.configureTestingModule({
      imports: [CreerQuiz],
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            profile: profileState.asReadonly(),
            authenticated: () => profileState() !== null,
          },
        },
      ],
    }).compileComponents();
  });

  afterEach(() => {
    vi.useRealTimers();
    localStorage.clear();
  });

  function createComponent() {
    fixture = TestBed.createComponent(CreerQuiz);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }

  it('shows the personalized welcome screen with the teacher first name for exactly 3 seconds before revealing the form', () => {
    createComponent();

    const textBefore = fixture.nativeElement.textContent as string;
    expect(textBefore).toContain('Bienvenue, Manar !');
    expect(textBefore).toContain('Ravi de vous retrouver dans votre espace professeur.');
    expect(fixture.nativeElement.querySelector('form')).toBeNull();

    vi.advanceTimersByTime(2999);
    fixture.detectChanges();
    expect(component.afficherAccueil()).toBe(true);
    expect(fixture.nativeElement.querySelector('form')).toBeNull();

    vi.advanceTimersByTime(1);
    fixture.detectChanges();
    expect(component.afficherAccueil()).toBe(false);
    expect(fixture.nativeElement.querySelector('form')).not.toBeNull();
  });

  it('blocks student accounts and never displays the form', () => {
    profileState.set(studentProfile);
    createComponent();

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain("Espace réservé aux enseignants. Vous n'avez pas l'autorisation d'accéder à cette page.");
    expect(fixture.nativeElement.querySelector('form')).toBeNull();
    expect(component.afficherAccueil()).toBe(false);
  });

  it('prompts unauthenticated users to log in and never displays the form', () => {
    profileState.set(null);
    createComponent();

    expect(fixture.nativeElement.querySelector('a[href*="/login"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('form')).toBeNull();
  });

  it('preserves entered question values when adding or deleting questions and validates completeness', () => {
    createComponent();
    vi.advanceTimersByTime(3000);
    fixture.detectChanges();

    component.questions.at(0).patchValue({ enonce: 'Question conservée 1', choix: ['A', 'B', 'C', 'D'], bonneReponse: 0 });
    component.questions.at(1).patchValue({ enonce: 'Question à supprimer', choix: ['1', '2', '3', '4'], bonneReponse: 2 });
    component.ajouterQuestion();
    expect(component.questionsCount()).toBe(6);

    component.supprimerQuestion(1);
    expect(component.questionsCount()).toBe(5);
    expect(component.questions.at(0).get('enonce')?.value).toBe('Question conservée 1');
    expect(component.questionsCompletes()).toBe(1);

    const choix = (component.questions.at(1) as FormGroup).get('choix') as FormArray<FormControl<string>>;
    choix.at(0).setValue('Angular');
    choix.at(1).setValue('angular');
    choix.at(2).setValue('React');
    choix.at(3).setValue('Vue');
    expect(choix.hasError('choixDupliques')).toBe(true);
  });

  it('prevents publishing when incomplete, saves drafts, and publishes complete quizzes with an access code', () => {
    const quizService = TestBed.inject(QuizService);
    createComponent();
    vi.advanceTimersByTime(3000);
    fixture.detectChanges();

    component.enregistrer();
    expect(component.tentativePublicationInvalide()).toBe(true);
    expect(component.quizCree()).toBeNull();
    expect(quizService.quizzes().length).toBe(0);

    component.form.patchValue({
      titre: 'Architecture Angular',
      categorie: 'Développement web',
      difficulte: 'Moyen',
      mode: 'examen',
      dureeMinutes: 30,
    });
    for (let i = 0; i < 5; i++) {
      component.questions.at(i).patchValue({
        enonce: `Question ${i + 1}`,
        choix: ['Opt 1', 'Opt 2', 'Opt 3', 'Opt 4'],
        bonneReponse: 2,
      });
    }

    component.enregistrerBrouillon();
    expect(component.brouillonEnregistre()).toBe(true);
    expect(quizService.quizzes().length).toBe(1);
    expect(quizService.quizzes()[0].published).toBe(false);

    component.enregistrer();
    const published = component.quizCree();
    expect(published).not.toBeNull();
    expect(published?.published).toBe(true);
    expect(published?.statut).toBe('publie');
    expect(published?.code?.length).toBe(6);
    expect(quizService.quizzes().length).toBe(1);
  });
});
