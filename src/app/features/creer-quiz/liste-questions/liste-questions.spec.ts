import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ListeQuestions } from './liste-questions';

describe('ListeQuestions', () => {
  let component: ListeQuestions;
  let fixture: ComponentFixture<ListeQuestions>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ListeQuestions],
    }).compileComponents();

    fixture = TestBed.createComponent(ListeQuestions);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
