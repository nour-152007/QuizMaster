import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { CreerQuiz } from './creer-quiz';

describe('CreerQuiz', () => {
  let component: CreerQuiz;
  let fixture: ComponentFixture<CreerQuiz>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CreerQuiz],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(CreerQuiz);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
