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
import { ActivatedRoute, Router } from '@angular/router';

import { TimerService } from '../../core/services/timer.service';
import { QuizService } from '../../core/services/quiz.service';
import { I18nService } from '../../core/services/i18n.service';
import { Quiz, Question, Reponse, Resultat, Texte } from '../../shared/models/quiz.model';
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
  private readonly quizService = inject(QuizService);
  private readonly destroyRef = inject(DestroyRef);
  readonly i18n = inject(I18nService);

  // ---- The quiz: loaded from the route /quiz/:id ----
  readonly quizEntree = input<Quiz>(QUIZ_EXEMPLE);
  private readonly quizCharge = signal<Quiz | null>(null);
  readonly quiz = computed<Quiz>(() => this.quizCharge() ?? this.quizEntree());

  // ---- Texts (translated with the team's I18nService) ----
  get textes() {
    const t = (cle: string) => this.i18n.t(cle);
    return {
      question: t('quiz.question'),
      score: t('quiz.score'),
      suivant: t('quiz.suivant'),
      terminer: t('quiz.terminer'),
      correct: t('quiz.correct'),
      faux: t('quiz.faux'),
      tempsEcoule: t('quiz.temps_ecoule'),
      termine: t('quiz.termine'),
      reussite: t('quiz.reussite'),
      rejouer: t('quiz.rejouer'),
      voirResultats: t('quiz.voir_resultats'),
      secondes: t('quiz.secondes'),
    };
  }
  readonly lettres = ['A', 'B', 'C', 'D'];

  // ---- State (signals) ----
  readonly indexCourant = signal(0);
  readonly choixSelectionne = signal<number | null>(null);
  readonly aRepondu = signal(false);
  readonly reponses = signal<Reponse[]>([]);
  readonly termine = signal(false);

  // ---- Derived values (computed) ----
  // The current question, already translated into the active language
  readonly questionCourante = computed<Question>(() => {
    const q = this.quiz().questions[this.indexCourant()];
    return {
      ...q,
      texte: this.traduire(q.texte),
      choix: q.choix.map((c) => this.traduire(c)),
    };
  });
  readonly titreAffiche = computed(() => this.traduire(this.quiz().titre));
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
    // effect(): when time runs out, we handle it.
    effect(() => {
      if (this.timer.expire()) {
        untracked(() => this.gererTempsEcoule());
      }
    });

    this.destroyRef.onDestroy(() => this.annulerProchaineQuestion());
  }

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));

    // No id in the route (standalone use): play the sample quiz
    if (!id) {
      this.timer.demarrer(TEMPS_PAR_QUESTION);
      return;
    }

    this.quizService.loadQuizById(id).subscribe((quiz) => {
      if (!quiz) {
        this.router.navigate(['/catalogue']);
        return;
      }
      this.quizCharge.set(quiz);
      this.timer.demarrer(TEMPS_PAR_QUESTION);
    });
  }

  // Translates a text ({fr, ar, en} or a simple string) into the active language
  private traduire(valeur: Texte): string {
    if (typeof valeur === 'string') return valeur;
    const lang = String(this.i18n.langue()) as 'fr' | 'ar' | 'en';
    return valeur[lang] ?? valeur.fr;
  }

  // The player clicks an answer
  choisir(index: number): void {
    if (this.aRepondu() || this.termine()) return;
    this.timer.arreter();
    this.enregistrer(index);
  }

  // Time reached zero without an answer
  private gererTempsEcoule(): void {
    if (this.aRepondu() || this.termine()) return;
    this.enregistrer(null);
    this.prochaineQuestionTimeout = setTimeout(() => this.suivant(), DELAI_APRES_EXPIRATION);
  }

  // Saves the answer once. Score is computed from this list.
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
    if (!this.aRepondu()) return;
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

  // Send the result to the Results page
  voirResultats(): void {
    const resultat: Resultat = {
      quizId: this.quiz().id,
      quizTitre: this.traduire(this.quiz().titre),
      score: this.score(),
      total: this.total(),
      tauxReussite: this.tauxReussite(),
      reponses: this.reponses(),
      date: new Date().toISOString(),
    };

    this.router.navigate(['/resultats'], { state: { resultat } });
  }

  private annulerProchaineQuestion(): void {
    if (this.prochaineQuestionTimeout !== null) {
      clearTimeout(this.prochaineQuestionTimeout);
      this.prochaineQuestionTimeout = null;
    }
  }
}