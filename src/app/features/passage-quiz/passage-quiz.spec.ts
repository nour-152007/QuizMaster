import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PassageQuiz } from './passage-quiz';

describe('PassageQuiz', () => {
  let component: PassageQuiz;
  let fixture: ComponentFixture<PassageQuiz>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PassageQuiz],
    }).compileComponents();

    fixture = TestBed.createComponent(PassageQuiz);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
