import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormArray, FormControl, FormGroup } from '@angular/forms';
import { provideRouter } from '@angular/router';
import { CreerQuiz } from './creer-quiz';
import { QuizService } from '../../core/services/quiz.service';

describe('CreerQuiz', () => {
  let component: CreerQuiz;
  let fixture: ComponentFixture<CreerQuiz>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CreerQuiz],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(CreerQuiz);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create with 5 questions by default', () => {
    expect(component).toBeTruthy();
    expect(component.questionsCount()).toBe(5);
    expect(component.modeSelectionne()).toBe('test');
    expect(component.formValide()).toBe(false);
  });

  it('should require at least 5 questions and distinct choices', () => {
    component.supprimerQuestion(0);
    expect(component.questionsCount()).toBe(4);
    expect(component.questions.hasError('minQuestions')).toBe(true);

    component.ajouterQuestion();
    expect(component.questionsCount()).toBe(5);
    expect(component.questions.hasError('minQuestions')).toBe(false);

    const firstQuestion = component.questions.at(0) as FormGroup;
    const choix = firstQuestion.get('choix') as FormArray<FormControl<string>>;
    choix.at(0).setValue('Angular');
    choix.at(1).setValue('angular');
    choix.at(2).setValue('React');
    choix.at(3).setValue('Vue');
    expect(choix.hasError('choixDupliques')).toBe(true);
  });

  it('should save a valid quiz via QuizService and display a generated unique code', () => {
    const quizService = TestBed.inject(QuizService);
    const addSpy = vi.spyOn(quizService, 'addQuiz');

    component.form.patchValue({
      titre: 'Bases Angular',
      categorie: 'Développement web',
      difficulte: 'Moyen',
      mode: 'examen',
    });

    for (let i = 0; i < 5; i++) {
      component.questions.at(i).patchValue({
        enonce: `Question ${i + 1}`,
        choix: ['Choix A', 'Choix B', 'Choix C', 'Choix D'],
        bonneReponse: 1,
      });
    }

    expect(component.form.valid).toBe(true);
    component.enregistrer();

    expect(addSpy).toHaveBeenCalledTimes(1);
    const cree = component.quizCree();
    expect(cree).not.toBeNull();
    expect(cree?.code.length).toBe(6);
    expect(cree?.mode).toBe('examen');
  });
});
