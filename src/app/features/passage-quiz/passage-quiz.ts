import {
  Component,
  DestroyRef,
  OnInit,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { Router } from '@angular/router';
import { ActivatedRoute } from '@angular/router';

import { TimerService } from '../../core/services/timer.service';
import { ModeEvaluation, Quiz, Reponse, Resultat } from '../../shared/models/quiz.model';
import { QUIZ_EXEMPLE } from './passage-quiz.sample';

const TEMPS_PAR_QUESTION = 20;      // seconds
const DELAI_APRES_EXPIRATION = 1500; // ms: time to show the correct answer before moving on

@Component({
  selector: 'app-passage-quiz',
  standalone: true,
  imports: [],
  providers: [TimerService], // one timer per quiz page
  templateUrl: './passage-quiz.html',
  styleUrl: './passage-quiz.scss',
})
export class PassageQuiz implements OnInit {
  // ---- Injected tools ----
  private readonly timer = inject(TimerService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  // ---- INTEGRATION POINT 1: the quiz ----
  // For now: a sample quiz. Later: load it with the team's QuizService
  // (for example from the route parameter /quiz/:id).
  readonly quiz = input<Quiz>(QUIZ_EXEMPLE);

  // ---- INTEGRATION POINT 2: texts ----
  // For now: French texts here. Later: replace with the team's i18n service keys.
  readonly textes = {
    question: 'Question',
    score: 'Score',
    suivant: 'Suivant',
    terminer: 'Terminer',
    correct: 'Bonne réponse !',
    faux: 'Mauvaise réponse.',
    tempsEcoule: 'Temps écoulé !',
    termine: 'Quiz terminé',
    reussite: 'Taux de réussite',
    rejouer: 'Rejouer',
    voirResultats: 'Voir les résultats',
  };
  readonly lettres = ['A', 'B', 'C', 'D'];

  // ---- State (signals) ----
  readonly indexCourant = signal(0);
  readonly choixSelectionne = signal<number | null>(null);
  readonly aRepondu = signal(false);
  readonly reponses = signal<Reponse[]>([]);
  readonly termine = signal(false);
  readonly modeExamen = signal(false);
  private readonly evaluationId = crypto.randomUUID();

  // ---- Derived values (computed) ----
  readonly questionCourante = computed(() => this.quiz().questions[this.indexCourant()]);
  readonly total = computed(() => this.quiz().questions.length);
  readonly score = computed(() => this.reponses().filter((r) => r.correcte).length);
  readonly estDerniere = computed(() => this.indexCourant() === this.total() - 1);
  readonly tauxReussite = computed(() =>
    this.total() > 0 ? Math.round((this.score() / this.total()) * 100) : 0
  );

  // ---- Timer values exposed to the template ----
  readonly tempsRestant = this.timer.tempsRestant;
  readonly pourcentageTemps = this.timer.pourcentage;

  private prochaineQuestionTimeout: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    // effect(): runs again whenever a signal it reads changes.
    // Here it reads timer.expire(): when time runs out, we handle it.
    effect(() => {
      if (this.timer.expire()) {
        // untracked: don't let this effect depend on the signals used inside
        untracked(() => this.gererTempsEcoule());
      }
    });

    // Cleanup when the component is destroyed (the timer cleans itself)
    this.destroyRef.onDestroy(() => this.annulerProchaineQuestion());
  }

  ngOnInit(): void {
    this.modeExamen.set(this.route.snapshot.queryParamMap.get('mode') === 'examen');
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.onVisibilityChange);
      this.destroyRef.onDestroy(() => document.removeEventListener('visibilitychange', this.onVisibilityChange));
    }
    this.timer.demarrer(TEMPS_PAR_QUESTION);
  }

  private readonly onVisibilityChange = (): void => {
    if (!this.modeExamen() || document.visibilityState !== 'hidden' || this.termine()) return;
    if (!this.aRepondu()) this.enregistrer(null);
    this.timer.arreter();
    this.prochaineQuestionTimeout = setTimeout(() => this.suivant(), 0);
  };

  // The player clicks an answer
  choisir(index: number): void {
    if (this.aRepondu() || this.termine()) return; // only one answer per question
    this.timer.arreter();
    this.enregistrer(index);
  }

  // Time reached zero without an answer
  private gererTempsEcoule(): void {
    if (this.aRepondu() || this.termine()) return;
    this.enregistrer(null);
    this.prochaineQuestionTimeout = setTimeout(() => this.suivant(), DELAI_APRES_EXPIRATION);
  }

  // Saves the answer once. Score is computed from this list, so it can't be counted twice.
  private enregistrer(index: number | null): void {
    const question = this.questionCourante();
    const correcte = index !== null && index === question.bonneReponse;

    this.reponses.update((liste) => [
      ...liste,
      { questionId: question.id, choixIndex: index, correcte },
    ]);
    this.choixSelectionne.set(index);
    this.aRepondu.set(true);
  }

  suivant(): void {
    if (!this.aRepondu()) return; // can't skip without answering
    this.annulerProchaineQuestion();

    if (this.estDerniere()) {
      this.terminerQuiz();
      return;
    }
    this.indexCourant.update((i) => i + 1);
    this.choixSelectionne.set(null);
    this.aRepondu.set(false);
    this.timer.demarrer(TEMPS_PAR_QUESTION);
  }

  private terminerQuiz(): void {
    this.timer.arreter();
    this.termine.set(true);
  }

  rejouer(): void {
    this.annulerProchaineQuestion();
    this.indexCourant.set(0);
    this.choixSelectionne.set(null);
    this.aRepondu.set(false);
    this.reponses.set([]);
    this.termine.set(false);
    this.timer.demarrer(TEMPS_PAR_QUESTION);
  }

  // ---- INTEGRATION POINT 3: send the result to the Results page ----
  voirResultats(): void {
    const resultat: Resultat = {
      quizId: this.quiz().id,
      evaluationId: this.evaluationId,
      mode: this.modeExamen() ? 'examen' : 'test',
      quizTitre: this.quiz().titre,
      // pseudo: to be added if the pseudo step is built before the quiz
      score: this.score(),
      total: this.total(),
      tauxReussite: this.tauxReussite(),
      reponses: this.reponses(),
      date: new Date().toISOString(),
    };

    // TEMPORARY: route name and way of passing data must match the team's
    // ResultsComponent / QuizService. Adapt this line when you see their code.
    this.router.navigate(['/resultats'], { state: { resultat } });
  }

  indexOfQuestion(questionId: number): number {
    return this.quiz().questions.findIndex((question) => question.id === questionId);
  }

  private annulerProchaineQuestion(): void {
    if (this.prochaineQuestionTimeout !== null) {
      clearTimeout(this.prochaineQuestionTimeout);
      this.prochaineQuestionTimeout = null;
    }
  }
}
