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

const TEMPS_PAR_QUESTION = 20;
const DELAI_APRES_EXPIRATION = 1500;

type QuestionDePassage = Quiz['questions'][number] & { explication?: string };
type QuizDePassage = Omit<Quiz, 'questions'> & {
  passage?: string;
  questions: QuestionDePassage[];
};

@Component({
  selector: 'app-passage-quiz',
  standalone: true,
  imports: [],
  providers: [TimerService],
  templateUrl: './passage-quiz.html',
  styleUrl: './passage-quiz.scss',
})
export class PassageQuiz implements OnInit {
  private readonly timer = inject(TimerService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  // Accepts the shared Quiz model while allowing this feature's optional passage text.
  readonly quiz = input<QuizDePassage>(QUIZ_EXEMPLE);

  readonly textes = {
    question: 'Question',
    score: 'Score',
    suivant: 'Suivant',
    terminer: 'Voir les résultats',
    correct: 'Bonne réponse !',
    faux: 'Mauvaise réponse.',
    tempsEcoule: 'Temps écoulé !',
    termine: 'Résultats du quiz',
    reussite: 'Taux de réussite',
    rejouer: 'Rejouer',
    retourCatalogue: 'Retour au catalogue',
    passage: 'Texte à lire',
    recapitulatif: 'Récapitulatif des réponses',
    sansReponse: 'Aucune réponse',
    reponseCorrecte: 'Réponse correcte',
  };
  readonly lettres = ['A', 'B', 'C', 'D'];

  readonly indexCourant = signal(0);
  readonly choixSelectionne = signal<number | null>(null);
  readonly aRepondu = signal(false);
  readonly reponses = signal<Reponse[]>([]);
  readonly termine = signal(false);
<<<<<<< HEAD
  readonly modeExamen = signal(false);
  private readonly evaluationId = crypto.randomUUID();
=======
  readonly pseudoSaisie = signal('');
  readonly pseudo = signal('');
  readonly pseudoInvalide = signal(false);
  readonly quizCommence = signal(false);
>>>>>>> origin/main

  readonly questionCourante = computed(() => this.quiz().questions[this.indexCourant()]);
  readonly total = computed(() => this.quiz().questions.length);
  readonly score = computed(() => this.reponses().filter((reponse) => reponse.correcte).length);
  readonly estDerniere = computed(() => this.indexCourant() === this.total() - 1);
  readonly tauxReussite = computed(() =>
    this.total() > 0 ? Math.round((this.score() / this.total()) * 100) : 0,
  );
  readonly progression = computed(() =>
    this.total() > 0 ? ((this.indexCourant() + 1) / this.total()) * 100 : 0,
  );
  readonly resultatQuestions = computed(() =>
    this.quiz().questions.map((question, index) => ({
      question,
      reponse: this.reponses()[index],
    })),
  );

  readonly tempsRestant = this.timer.tempsRestant;
  readonly pourcentageTemps = this.timer.pourcentage;

  private prochaineQuestionTimeout: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    effect(() => {
      if (this.timer.expire()) {
        untracked(() => this.gererTempsEcoule());
      }
    });

    this.destroyRef.onDestroy(() => this.annulerProchaineQuestion());
  }

  ngOnInit(): void {
<<<<<<< HEAD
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
=======
    if (this.total() === 0) this.termine.set(true);
  }

  commencer(event: Event): void {
    event.preventDefault();
    const pseudo = this.pseudoSaisie().trim();
    if (!pseudo) {
      this.pseudoInvalide.set(true);
      return;
    }

    this.pseudo.set(pseudo);
    this.pseudoInvalide.set(false);
    this.quizCommence.set(true);
    if (this.total() > 0) this.timer.demarrer(TEMPS_PAR_QUESTION);
  }

>>>>>>> origin/main
  choisir(index: number): void {
    if (this.aRepondu() || this.termine()) return;
    this.timer.arreter();
    this.enregistrer(index);
  }

  suivant(): void {
    if (!this.aRepondu()) return;
    this.annulerProchaineQuestion();

    if (this.estDerniere()) {
      this.terminerQuiz();
      return;
    }

    this.indexCourant.update((index) => index + 1);
    this.choixSelectionne.set(null);
    this.aRepondu.set(false);
    this.timer.demarrer(TEMPS_PAR_QUESTION);
  }

  rejouer(): void {
    this.annulerProchaineQuestion();
    this.indexCourant.set(0);
    this.choixSelectionne.set(null);
    this.aRepondu.set(false);
    this.reponses.set([]);
    this.termine.set(false);

    if (this.total() > 0) {
      this.timer.demarrer(TEMPS_PAR_QUESTION);
    }
  }

  retourCatalogue(): void {
    void this.router.navigate(['/catalogue']);
  }

  voirResultats(): void {
    const resultat: Resultat = {
      quizId: this.quiz().id,
      evaluationId: this.evaluationId,
      mode: this.modeExamen() ? 'examen' : 'test',
      quizTitre: this.quiz().titre,
      pseudo: this.pseudo(),
      score: this.score(),
      total: this.total(),
      tauxReussite: this.tauxReussite(),
      reponses: this.reponses(),
      date: new Date().toISOString(),
    };

    void this.router.navigate(['/resultats'], { state: { resultat } });
  }

  private gererTempsEcoule(): void {
    if (this.aRepondu() || this.termine()) return;

    this.enregistrer(null);
    this.prochaineQuestionTimeout = setTimeout(() => this.suivant(), DELAI_APRES_EXPIRATION);
  }

  private enregistrer(index: number | null): void {
    const question = this.questionCourante();
    if (!question) return;

    const correcte = index !== null && index === question.bonneReponse;
    this.reponses.update((liste) => [
      ...liste,
      { questionId: question.id, choixIndex: index, correcte },
    ]);
    this.choixSelectionne.set(index);
    this.aRepondu.set(true);
  }

  private terminerQuiz(): void {
    this.timer.arreter();
    this.termine.set(true);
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
