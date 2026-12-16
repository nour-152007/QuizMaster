import { Component, DestroyRef, OnInit, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { TimerService } from '../../core/services/timer.service';
import { QuizService } from '../../core/services/quiz.service';
import { I18nService } from '../../core/services/i18n.service';
import { AuthService } from '../../core/services/auth.service';
import { Quiz, Reponse, Resultat, Texte } from '../../shared/models/quiz.model';
import { QUIZ_EXEMPLE } from './passage-quiz.sample';

const TEMPS_PAR_QUESTION = 20;
const DELAI_APRES_EXPIRATION = 1500;

type QuestionDePassage = Omit<Quiz['questions'][number], 'texte' | 'choix' | 'explication'> & { texte: string; choix: string[]; explication?: string };
type QuizDePassage = Omit<Quiz, 'questions' | 'titre' | 'passage' | 'categorie'> & {
  titre: string;
  categorie: string;
  passage?: string;
  mode?: 'test' | 'revision' | 'examen' | 'temps-limite';
  durationMinutes?: number;
  dureeMinutes?: number | null;
  showCorrectionsAfterSubmit?: boolean;
  afficherCorrections?: boolean;
  afficherCorrectionsApres?: boolean;
  afficherScoreImmediatement?: boolean;
  questions: QuestionDePassage[];
};

@Component({
  selector: 'app-passage-quiz',
  imports: [],
  providers: [TimerService],
  templateUrl: './passage-quiz.html',
  styleUrl: './passage-quiz.scss',
})
export class PassageQuiz implements OnInit {
  private readonly timer = inject(TimerService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly quizService = inject(QuizService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly auth = inject(AuthService);
  readonly i18n = inject(I18nService);

  readonly quizEntree = input<Quiz>(QUIZ_EXEMPLE as Quiz);
  private readonly quizCharge = signal<Quiz | null>(null);
  private readonly quizBrut = computed(() => this.quizCharge() ?? this.quizEntree());
  readonly quiz = computed<QuizDePassage>(() => {
    const quiz = this.quizBrut();
    return {
      id: quiz.id,
      categorie: this.traduire(quiz.categorie),
      difficulte: quiz.difficulte,
      titre: this.traduire(quiz.titre),
      passage: quiz.passage ? this.traduire(quiz.passage) : undefined,
      questions: quiz.questions.map((question) => ({
        id: question.id,
        bonneReponse: question.bonneReponse,
        texte: this.traduire(question.texte),
        choix: question.choix.map((choix) => this.traduire(choix)),
        explication: question.explication ? this.traduire(question.explication) : undefined,
      })),
    };
  });

  get textes() {
    const t = (key: string) => this.i18n.translate(key);
    return {
      question: t('quiz.question'), score: t('quiz.score'), suivant: t('quiz.suivant'),
      terminer: t('quiz.voir_resultats'), correct: t('quiz.correct'), faux: t('quiz.faux'),
      tempsEcoule: t('quiz.temps_ecoule'), termine: t('quiz.resultats_titre'),
      reussite: t('quiz.reussite'), rejouer: t('quiz.rejouer'),
      retourCatalogue: t('quiz.retour_catalogue'), passage: t('quiz.passage'),
      recapitulatif: t('quiz.recapitulatif'), sansReponse: t('quiz.sans_reponse'),
      reponseCorrecte: t('quiz.reponse_correcte'), secondes: t('quiz.secondes'),
      pseudoIntro: t('quiz.pseudo_intro'), pseudo: t('quiz.pseudo'),
      pseudoErreur: t('quiz.pseudo_erreur'), commencer: t('quiz.commencer'),
    };
  }

  readonly lettres = ['A', 'B', 'C', 'D'];
  readonly indexCourant = signal(0);
  readonly choixSelectionne = signal<number | null>(null);
  readonly aRepondu = signal(false);
  readonly reponses = signal<Reponse[]>([]);
  readonly termine = signal(false);
  readonly pseudoSaisie = signal('');
  readonly pseudo = signal('');
  readonly pseudoInvalide = signal(false);
  readonly quizCommence = signal(false);
  private attemptId: string = crypto.randomUUID();
  readonly modeExamen = computed(() => this.quiz().mode === 'examen' || this.quiz().mode === 'temps-limite');
  readonly peutAfficherCorrections = computed(() => !this.modeExamen() || this.quiz().afficherCorrectionsApres !== false && this.quiz().showCorrectionsAfterSubmit !== false && this.quiz().afficherCorrections !== false);
  readonly peutAfficherScore = computed(() => !this.modeExamen() || this.quiz().afficherScoreImmediatement !== false);
  readonly dureeExamenSecondes = computed(() => Math.max(1, (this.quiz().durationMinutes ?? this.quiz().dureeMinutes ?? 60) * 60));

  readonly questionCourante = computed(() => this.quiz().questions[this.indexCourant()]);
  readonly total = computed(() => this.quiz().questions.length);
  readonly score = computed(() => this.reponses().filter((reponse) => reponse.correcte).length);
  readonly estDerniere = computed(() => this.indexCourant() === this.total() - 1);
  readonly tauxReussite = computed(() => this.total() ? Math.round(this.score() / this.total() * 100) : 0);
  readonly progression = computed(() => this.total() ? (this.indexCourant() + 1) / this.total() * 100 : 0);
  readonly tempsRestant = this.timer.tempsRestant;
  readonly pourcentageTemps = this.timer.pourcentage;
  private prochaineQuestionTimeout: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    effect(() => { if (this.timer.expire()) untracked(() => this.gererTempsEcoule()); });
    this.destroyRef.onDestroy(() => this.annulerProchaineQuestion());
  }

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!id) { if (!this.total()) this.termine.set(true); return; }
    this.quizService.loadQuizById(id).subscribe((quiz) => {
      if (!quiz) { void this.router.navigate(['/catalogue']); return; }
      this.quizCharge.set(quiz);
      if (!this.total()) this.termine.set(true);
    });
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.onVisibilityChange);
      this.destroyRef.onDestroy(() => document.removeEventListener('visibilitychange', this.onVisibilityChange));
    }
  }

  private readonly onVisibilityChange = (): void => {
    if (!this.modeExamen() || !this.quizCommence() || document.visibilityState !== 'hidden' || this.termine()) return;
    if (!this.aRepondu()) this.enregistrer(null);
    this.timer.arreter();
    this.prochaineQuestionTimeout = setTimeout(() => this.suivant(), 0);
  };

  private traduire(value: Texte): string {
    if (typeof value === 'string') return value;
    const language = this.i18n.langue();
    return value[language] ?? value.fr;
  }

  commencer(event: Event): void {
    event.preventDefault();
    const pseudo = this.pseudoSaisie().trim();
    if (!pseudo) { this.pseudoInvalide.set(true); return; }
    this.pseudo.set(pseudo); this.pseudoInvalide.set(false); this.quizCommence.set(true);
    if (this.total()) this.timer.demarrer(TEMPS_PAR_QUESTION);
  }

  choisir(index: number): void {
    if (this.aRepondu() || this.termine()) return;
    this.timer.arreter(); this.enregistrer(index);
  }

  suivant(): void {
    if (!this.aRepondu()) return;
    this.annulerProchaineQuestion();
    if (this.estDerniere()) { this.terminerQuiz(); return; }
    this.indexCourant.update((index) => index + 1);
    this.choixSelectionne.set(null); this.aRepondu.set(false); this.timer.demarrer(TEMPS_PAR_QUESTION);
  }

  rejouer(): void {
    this.annulerProchaineQuestion(); this.indexCourant.set(0); this.choixSelectionne.set(null);
    this.aRepondu.set(false); this.reponses.set([]); this.termine.set(false);
    if (this.total()) this.timer.demarrer(TEMPS_PAR_QUESTION);
  }

  retourCatalogue(): void { void this.router.navigate(['/catalogue']); }

  voirResultats(): void {
    const resultat: Resultat = {
      quizId: this.quiz().id,
      evaluationId: this.attemptId,
      quizTitre: this.quiz().titre,
      pseudo: this.pseudo(),
      score: this.score(),
      total: this.total(),
      tauxReussite: this.tauxReussite(),
      reponses: this.reponses(),
      date: new Date().toISOString(),
      attemptId: this.attemptId,
      studentId: this.auth.profile()?.id,
      mode: this.quiz().mode ?? 'test',
      scoreVisible: this.peutAfficherScore(),
    };
    void this.router.navigate(['/resultats'], { state: { resultat } });
  }

  indexOfQuestion(questionId: number): number { return this.quiz().questions.findIndex((question) => question.id === questionId); }

  private gererTempsEcoule(): void {
    if (this.aRepondu() || this.termine()) return;
    this.enregistrer(null); this.prochaineQuestionTimeout = setTimeout(() => this.suivant(), DELAI_APRES_EXPIRATION);
  }

  private enregistrer(index: number | null): void {
    const question = this.questionCourante(); if (!question) return;
    this.reponses.update((liste) => [...liste, { questionId: question.id, choixIndex: index, correcte: index !== null && index === question.bonneReponse }]);
    this.choixSelectionne.set(index); this.aRepondu.set(true);
  }

  private terminerQuiz(): void { this.timer.arreter(); this.termine.set(true); }
  private annulerProchaineQuestion(): void { if (this.prochaineQuestionTimeout !== null) { clearTimeout(this.prochaineQuestionTimeout); this.prochaineQuestionTimeout = null; } }
}
