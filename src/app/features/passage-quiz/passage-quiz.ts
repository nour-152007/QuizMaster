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
 feature/quiz-creation
import { ActivatedRoute, Router } from '@angular/router';

import { TimerService } from '../../core/services/timer.service';
import { QuizService } from '../../core/services/quiz.service';
import { I18nService } from '../../core/services/i18n.service';
import { Quiz, Reponse, Resultat, Texte } from '../../shared/models/quiz.model';

import { Router } from '@angular/router';
import { ActivatedRoute } from '@angular/router';

import { TimerService } from '../../core/services/timer.service';
import { ModeEvaluation, Quiz, Reponse, Resultat } from '../../shared/models/quiz.model';
main
import { QUIZ_EXEMPLE } from './passage-quiz.sample';

const TEMPS_PAR_QUESTION = 20;
const DELAI_APRES_EXPIRATION = 1500;

type QuestionDePassage = Omit<Quiz['questions'][number], 'texte' | 'choix'> & {
  texte: string;
  choix: string[];
  explication?: string;
};
type QuizDePassage = Omit<Quiz, 'questions' | 'titre'> & {
  titre: string;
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
feature/quiz-creation
  private readonly quizService = inject(QuizService);

main
  private readonly destroyRef = inject(DestroyRef);
  readonly i18n = inject(I18nService);

  // Quiz fourni en entrée (utilisation autonome) ou chargé depuis la route /quiz/:id
  readonly quizEntree = input<Quiz>(QUIZ_EXEMPLE as unknown as Quiz);
  private readonly quizCharge = signal<Quiz | null>(null);
  private readonly quizBrut = computed<Quiz>(() => this.quizCharge() ?? this.quizEntree());

  // Le quiz affiché : tous les textes sont traduits dans la langue active
  readonly quiz = computed<QuizDePassage>(() => {
    const q = this.quizBrut() as Quiz & { passage?: string };
    return {
      ...q,
      titre: this.traduire(q.titre),
      passage: q.passage,
      questions: q.questions.map((question) => ({
        ...question,
        texte: this.traduire(question.texte),
        choix: question.choix.map((c) => this.traduire(c)),
        explication: (question as QuestionDePassage).explication,
      })),
    };
  });

  // Textes de l'interface, traduits avec le service de langue
  get textes() {
    const t = (cle: string) => this.i18n.translate(cle);
    return {
      question: t('quiz.question'),
      score: t('quiz.score'),
      suivant: t('quiz.suivant'),
      terminer: t('quiz.voir_resultats'),
      correct: t('quiz.correct'),
      faux: t('quiz.faux'),
      tempsEcoule: t('quiz.temps_ecoule'),
      termine: t('quiz.resultats_titre'),
      reussite: t('quiz.reussite'),
      rejouer: t('quiz.rejouer'),
      retourCatalogue: t('quiz.retour_catalogue'),
      passage: t('quiz.passage'),
      recapitulatif: t('quiz.recapitulatif'),
      sansReponse: t('quiz.sans_reponse'),
      reponseCorrecte: t('quiz.reponse_correcte'),
      secondes: t('quiz.secondes'),
      sousTitre: t('quiz.sous_titre'),
      pseudoIntro: t('quiz.pseudo_intro'),
      pseudo: t('quiz.pseudo'),
      pseudoErreur: t('quiz.pseudo_erreur'),
      commencer: t('quiz.commencer'),
    };
  }
  readonly lettres = ['A', 'B', 'C', 'D'];

  readonly indexCourant = signal(0);
  readonly choixSelectionne = signal<number | null>(null);
  readonly aRepondu = signal(false);
  readonly reponses = signal<Reponse[]>([]);
  readonly termine = signal(false);
  readonly modeExamen = signal(false);
  private readonly evaluationId = crypto.randomUUID();
  readonly pseudoSaisie = signal('');
  readonly pseudo = signal('');
  readonly pseudoInvalide = signal(false);
  readonly quizCommence = signal(false);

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
feature/quiz-creation
    const id = Number(this.route.snapshot.paramMap.get('id'));

    // Sans id dans la route : on utilise le quiz d'exemple
    if (!id) {
      if (this.total() === 0) this.termine.set(true);
      return;
    }

    this.quizService.loadQuizById(id).subscribe((quiz) => {
      if (!quiz) {
        void this.router.navigate(['/catalogue']);
        return;
      }
      this.quizCharge.set(quiz);
      if (this.total() === 0) this.termine.set(true);
    });
  }

  // Traduit un texte ({fr, ar, en} ou simple chaîne) dans la langue active
  private traduire(valeur: Texte): string {
    if (typeof valeur === 'string') return valeur;
    const lang = String(this.i18n.langue()) as 'fr' | 'ar' | 'en';
    return valeur[lang] ?? valeur.fr;

    this.modeExamen.set(this.route.snapshot.queryParamMap.get('mode') === 'examen');
    if (this.total() === 0) this.termine.set(true);
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.onVisibilityChange);
      this.destroyRef.onDestroy(() => document.removeEventListener('visibilitychange', this.onVisibilityChange));
    }
main
  }

  private readonly onVisibilityChange = (): void => {
    if (!this.modeExamen() || !this.quizCommence() || document.visibilityState !== 'hidden' || this.termine()) return;
    if (!this.aRepondu()) this.enregistrer(null);
    this.timer.arreter();
    this.prochaineQuestionTimeout = setTimeout(() => this.suivant(), 0);
  };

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

  // The player clicks an answer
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