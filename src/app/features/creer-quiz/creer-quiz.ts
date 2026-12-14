import { I18nService } from '../../core/services/i18n.service';
import { Component, HostListener, OnDestroy, inject } from '@angular/core';
import { AbstractControl, FormArray, FormBuilder, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ListeQuestions } from './liste-questions/liste-questions';
import { Difficulte, Quiz } from '../../shared/models/quiz.model';
import { QuizService } from '../../core/services/quiz.service';

function minQuestions(control: AbstractControl): ValidationErrors | null {
  return (control as FormArray).length >= 5 ? null : { minQuestions: true };
}

function titreSansEspaces(control: AbstractControl): ValidationErrors | null {
  const v = (control.value ?? '') as string;
  return v.length > 0 && v.trim().length === 0 ? { espaces: true } : null;
}

function choixDistincts(control: AbstractControl): ValidationErrors | null {
  const valeurs = (control.value as string[])
    .map((v) => (v ?? '').trim().toLowerCase())
    .filter((v) => v !== '');
  return new Set(valeurs).size === valeurs.length ? null : { choixDupliques: true };
}

@Component({
  selector: 'app-creer-quiz',
  imports: [ReactiveFormsModule, ListeQuestions],
  templateUrl: './creer-quiz.html',
  styleUrl: './creer-quiz.scss',
})
export class CreerQuiz implements OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly quizService = inject(QuizService);
  private readonly router = inject(Router);
  readonly i18n = inject(I18nService);
  private derniereEtoile = 0;
  private etoiles = new Set<HTMLElement>();

  categories = [
    { valeur: 'Développement web', cle: 'cat.web' },
    { valeur: 'Bases de données', cle: 'cat.bdd' },
    { valeur: 'Sécurité', cle: 'cat.securite' },
    { valeur: 'Mathématiques', cle: 'cat.maths' },
    { valeur: 'Culture générale', cle: 'cat.culture' },
  ];

  difficultes = [
    { valeur: 'Facile', cle: 'diff.facile' },
    { valeur: 'Moyen', cle: 'diff.moyen' },
    { valeur: 'Difficile', cle: 'diff.difficile' },
  ];

  form = this.fb.group({
    titre: ['', [Validators.required, titreSansEspaces]],
    categorie: ['', Validators.required],
    difficulte: ['Facile', Validators.required],
    questions: this.fb.array<FormGroup>([], minQuestions),
  });

  constructor() {
    for (let i = 0; i < 5; i++) this.ajouterQuestion();
  }

  get questions() {
    return this.form.controls.questions;
  }

  get titre() {
    return this.form.controls.titre;
  }

  get categorie() {
    return this.form.controls.categorie;
  }

  ajouterQuestion() {
    this.questions.push(this.fb.group({
      enonce: ['', Validators.required],
      choix: this.fb.array(
        [0, 1, 2, 3].map(() => this.fb.control('', Validators.required)),
        choixDistincts
      ),
      bonneReponse: this.fb.control<number | null>(null, Validators.required),
    }));
  }

  supprimerQuestion(index: number) {
    this.questions.removeAt(index);
  }

  enregistrer() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const v = this.form.getRawValue();

    const quiz: Quiz = {
      id: Date.now(),
      titre: (v.titre ?? '').trim(),
      categorie: v.categorie ?? '',
      difficulte: v.difficulte as Difficulte,
      questions: v.questions.map((q, i) => ({
        id: i + 1,
        texte: ((q['enonce'] as string) ?? '').trim(),
        choix: (q['choix'] as string[]).map((c) => c.trim()),
        bonneReponse: q['bonneReponse'] as number,
      })),
    };

    this.quizService.addQuiz(quiz);
    void this.router.navigate(['/catalogue']);
  }

  @HostListener('document:mousemove', ['$event'])
  surMouvement(e: MouseEvent) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const maintenant = performance.now();
    if (maintenant - this.derniereEtoile < 45) return;
    this.derniereEtoile = maintenant;
    this.creerEtoile(e.clientX, e.clientY);
  }

  private creerEtoile(x: number, y: number) {
    const etoile = document.createElement('span');
    etoile.textContent = '✦';
    Object.assign(etoile.style, {
      position: 'fixed',
      left: `${x}px`,
      top: `${y}px`,
      fontSize: `${8 + Math.random() * 10}px`,
      lineHeight: '1',
      color: '#3b9dff',
      textShadow: '0 0 6px #3b9dff, 0 0 14px #1d6fe0',
      pointerEvents: 'none',
      userSelect: 'none',
      zIndex: '9999',
    });
    document.body.appendChild(etoile);
    this.etoiles.add(etoile);

    const dx = (Math.random() - 0.5) * 50;
    const dy = 20 + Math.random() * 40;
    const animation = etoile.animate(
      [
        { transform: 'translate(-50%, -50%) scale(1) rotate(0deg)', opacity: 1 },
        {
          transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0) rotate(180deg)`,
          opacity: 0,
        },
      ],
      { duration: 700 + Math.random() * 500, easing: 'ease-out' }
    );
    animation.onfinish = () => {
      etoile.remove();
      this.etoiles.delete(etoile);
    };
  }

  ngOnDestroy() {
    this.etoiles.forEach((e) => e.remove());
    this.etoiles.clear();
  }
}