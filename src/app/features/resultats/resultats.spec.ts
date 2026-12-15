import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { QuizService } from '../../core/services/quiz.service';
import { Resultats } from './resultats';

describe('Resultats', () => {
  let component: Resultats;
  let fixture: ComponentFixture<Resultats>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Resultats],
      providers: [
        provideRouter([]),
        { provide: QuizService, useValue: { quizzes: signal([]), loadQuizzes: () => of([]), getQuizById: () => undefined } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Resultats);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
