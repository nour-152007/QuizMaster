import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormulaireQuestion } from './formulaire-question';

describe('FormulaireQuestion', () => {
  let component: FormulaireQuestion;
  let fixture: ComponentFixture<FormulaireQuestion>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FormulaireQuestion],
    }).compileComponents();

    fixture = TestBed.createComponent(FormulaireQuestion);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
