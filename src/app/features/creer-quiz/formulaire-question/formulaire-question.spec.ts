import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormArray, FormControl, FormGroup } from '@angular/forms';
import { FormulaireQuestion } from './formulaire-question';

describe('FormulaireQuestion', () => {
  let component: FormulaireQuestion;
  let fixture: ComponentFixture<FormulaireQuestion>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FormulaireQuestion],
    }).compileComponents();

    fixture = TestBed.createComponent(FormulaireQuestion);
    fixture.componentRef.setInput('question', new FormGroup({
      enonce: new FormControl(''),
      choix: new FormArray([new FormControl(''), new FormControl(''), new FormControl(''), new FormControl('')]),
      bonneReponse: new FormControl(0),
    }));
    fixture.componentRef.setInput('numero', 1);
    fixture.detectChanges();
    component = fixture.componentInstance;
    fixture.componentRef.setInput(
      'question',
      new FormGroup({
        enonce: new FormControl(''),
        choix: new FormArray([
          new FormControl(''),
          new FormControl(''),
          new FormControl(''),
          new FormControl(''),
        ]),
        bonneReponse: new FormControl<number | null>(null),
      }),
    );
    fixture.componentRef.setInput('numero', 1);
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
