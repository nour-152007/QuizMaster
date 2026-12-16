import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormArray, FormGroup } from '@angular/forms';
import { ListeQuestions } from './liste-questions';

describe('ListeQuestions', () => {
  let component: ListeQuestions;
  let fixture: ComponentFixture<ListeQuestions>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ListeQuestions],
    }).compileComponents();

    fixture = TestBed.createComponent(ListeQuestions);
    fixture.componentRef.setInput('questions', new FormArray<FormGroup>([]));
    fixture.detectChanges();
    component = fixture.componentInstance;
    fixture.componentRef.setInput('questions', new FormArray<FormGroup>([]));
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
