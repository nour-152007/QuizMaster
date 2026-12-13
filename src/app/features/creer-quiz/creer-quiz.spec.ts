import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CreerQuiz } from './creer-quiz';

describe('CreerQuiz', () => {
  let component: CreerQuiz;
  let fixture: ComponentFixture<CreerQuiz>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CreerQuiz],
    }).compileComponents();

    fixture = TestBed.createComponent(CreerQuiz);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
