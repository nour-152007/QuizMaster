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
import { I18nService } from '../../core/services/i18n.service';
import { AuthService } from '../../core/services/auth.service';
import { HistoriqueService } from '../../core/services/historique.service';

import { TimerService } from '../../core/services/timer.service';
import { ProgressService } from '../../core/services/progress.service';
import { estModeExamen, Quiz, Reponse, Resultat, Texte } from '../../shared/models/quiz.model';
import { QUIZ_EXEMPLE } from './passage-quiz.sample';

const TEMPS_PAR_QUESTION = 20;
const DELAI_APRES_EXPIRATION = 1500;

type QuestionDePassage = Omit<Quiz['questions'][number], 'texte' | 'choix' | 'explication'> & { texte: string; choix: string[]; explication?: string };
type QuizDePassage = Omit<Quiz, 'questions' | 'titre' | 'passage' | 'categorie'> & {
  titre: string;
  categorie: string;
  passage?: string;
  durationMinutes?: number;
  dureeMinutes?: number | null;
  showCorrectionsAfterSubmit?: boolean;
  afficherCorrections?: boolean;
  questions: QuestionDePassage[];
};

interface StoredExamAttempt { startedAt: number; attemptId: string; submitted: boolean; responses?: Reponse[]; }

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
  private readonly progress = inject(ProgressService);
  private readonly auth = inject(AuthService);
  private readonly historique = inject(HistoriqueService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly i18n = inject(I18nService);

  readonly quizEntree = input<Quiz>(QUIZ_EXEMPLE as Quiz, { alias: 'quiz' });
  readonly quiz = computed<QuizDePassage>(() => {
    const quiz = this.quizEntree();
    return {
      ...quiz,
      titre: this.traduire(quiz.titre),
      categorie: this.traduire(quiz.categorie),
      passage: quiz.passage ? this.traduire(quiz.passage) : undefined,
      questions: quiz.questions.map((question) => ({
        ...question,
        texte: this.traduire(question.texte),
        choix: question.choix.map((choice) => this.traduire(choice)),
        explication: question.explication ? this.traduire(question.explication) : undefined,
      })),
    };
  });

  get textes() {
    const t = (key: string) => this.i18n.translate(key);
    return { question: t('quiz.question'), score: t('quiz.score'), suivant: t('quiz.suivant'), terminer: t('quiz.voir_resultats'), correct: t('quiz.correct'), faux: t('quiz.faux'), tempsEcoule: t('quiz.temps_ecoule'), termine: t('quiz.resultats_titre'), reussite: t('quiz.reussite'), rejouer: t('quiz.rejouer'), retourCatalogue: t('quiz.retour_catalogue'), passage: t('quiz.passage'), recapitulatif: t('quiz.recapitulatif'), sansReponse: t('quiz.sans_reponse'), reponseCorrecte: t('quiz.reponse_correcte'), precedent: 'Previous question', continuer: t('quiz.suivant'), examen: 'Exam in progress', alreadySubmitted: 'This exam attempt has already been submitted.', pseudoIntro: t('quiz.pseudo_intro'), pseudo: t('quiz.pseudo'), pseudoErreur: t('quiz.pseudo_erreur'), commencer: t('quiz.commencer'), secondes: t('quiz.secondes') };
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
  readonly modeExamen = computed(() => estModeExamen(this.quiz().mode));
  readonly modeRevision = computed(() => this.quiz().mode === 'revision');
  readonly peutAfficherCorrections = computed(() => !this.modeExamen() || this.quiz().afficherCorrectionsApres !== false && this.quiz().showCorrectionsAfterSubmit !== false && this.quiz().afficherCorrections !== false);
  readonly peutAfficherScore = computed(() => !this.modeExamen() || this.quiz().afficherScoreImmediatement !== false);
  readonly dureeExamenSecondes = computed(() => Math.max(1, (this.quiz().durationMinutes ?? this.quiz().dureeMinutes ?? 60) * 60));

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
    this.quiz().questions.map((question) => ({
      question,
      reponse: this.reponses().find((answer) => answer.questionId === question.id),
    })),
  );

  readonly tempsRestant = this.timer.tempsRestant;
  readonly pourcentageTemps = this.timer.pourcentage;
  readonly dejaSoumis = signal(false);

  private prochaineQuestionTimeout: ReturnType<typeof setTimeout> | null = null;

  private traduire(value: Texte): string {
    if (typeof value === 'string') return value;
    const language = this.i18n.langue();
    return value[language] ?? value.fr;
  }

  constructor() {
    effect(() => {
      if (this.timer.expire()) {
        untracked(() => this.gererTempsEcoule());
      }
    });

    this.destroyRef.onDestroy(() => this.annulerProchaineQuestion());
  }

  ngOnInit(): void {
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
    if (this.total() === 0) return;
    if (this.modeExamen()) {
      const saved = this.readExamAttempt();
      if (saved?.submitted) {
        this.dejaSoumis.set(true);
        this.quizCommence.set(false);
        return;
      }
      const attempt = saved ?? { startedAt: Date.now(), attemptId: crypto.randomUUID(), submitted: false };
      this.attemptId = attempt.attemptId;
      this.reponses.set(attempt.responses ?? []);
      this.writeExamAttempt(attempt);
      const remaining = Math.ceil((attempt.startedAt + this.dureeExamenSecondes() * 1000 - Date.now()) / 1000);
      if (remaining <= 0) {
        this.terminerExamenAutomatiquement();
        return;
      }
      const firstUnanswered = this.quiz().questions.findIndex((question) =>
        !this.reponses().some((answer) => answer.questionId === question.id),
      );
      this.indexCourant.set(firstUnanswered < 0 ? this.total() - 1 : firstUnanswered);
      this.restaurerReponseCourante();
      this.timer.demarrer(remaining);
    } else if (!this.modeRevision()) {
      this.timer.demarrer(TEMPS_PAR_QUESTION);
    }
  }

  choisir(index: number): void {
    if ((this.modeExamen() && this.aRepondu()) || this.termine()) return;
    if (!this.modeExamen()) this.timer.arreter();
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
    this.restaurerReponseCourante();
    if (!this.modeExamen() && !this.modeRevision()) this.timer.demarrer(TEMPS_PAR_QUESTION);
  }

  precedent(): void {
    if (this.modeExamen() || this.termine() || this.indexCourant() === 0) return;
    this.annulerProchaineQuestion();
    this.timer.arreter();
    this.indexCourant.update((index) => index - 1);
    this.restaurerReponseCourante();
  }

  rejouer(): void {
    this.annulerProchaineQuestion();
    this.attemptId = crypto.randomUUID();
    this.indexCourant.set(0);
    this.choixSelectionne.set(null);
    this.aRepondu.set(false);
    this.reponses.set([]);
    this.termine.set(false);

    if (this.total() > 0) {
      if (this.modeExamen()) {
        const attempt = this.readExamAttempt();
        if (attempt) {
          const remaining = Math.ceil((attempt.startedAt + this.dureeExamenSecondes() * 1000 - Date.now()) / 1000);
          if (remaining > 0) this.timer.demarrer(remaining);
          else this.terminerExamenAutomatiquement();
        }
      } else if (!this.modeRevision()) this.timer.demarrer(TEMPS_PAR_QUESTION);
    }
  }

  retourCatalogue(): void {
    void this.router.navigate(['/catalogue']);
  }

  voirResultats(): void {
    if (this.modeExamen()) this.marquerExamenSoumis();
    const previousLevel = this.progress.level();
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
    const rewarded = resultat.scoreVisible ? this.progress.record(resultat, this.attemptId) : null;
    this.historique.ajouter(resultat);
    if (this.modeExamen() && (!this.peutAfficherCorrections() || !this.peutAfficherScore())) {
      void this.router.navigate(['/etudiant/dashboard']);
      return;
    }
    const level = this.progress.level();
    void this.router.navigate(['/resultats'], { state: { resultat: { ...resultat, xpEarned: rewarded?.xpEarned ?? 0 }, level, nextLevel: this.progress.nextLevel(), totalXp: this.progress.totalXp(), levelProgress: this.progress.levelProgress(), levelledUp: level.level > previousLevel.level } });
  }

  private gererTempsEcoule(): void {
    if (this.modeExamen()) {
      if (this.termine()) return;
      this.terminerExamenAutomatiquement();
      return;
    }
    if (this.aRepondu() || this.termine()) return;

    this.enregistrer(null);
    this.prochaineQuestionTimeout = setTimeout(() => this.suivant(), DELAI_APRES_EXPIRATION);
  }

  private enregistrer(index: number | null): void {
    const question = this.questionCourante();
    if (!question) return;

    const correcte = index !== null && index === question.bonneReponse;
    this.reponses.update((liste) => [
      ...liste.filter((answer) => answer.questionId !== question.id),
      { questionId: question.id, choixIndex: index, correcte },
    ]);
    this.choixSelectionne.set(index);
    this.aRepondu.set(true);
    if (this.modeExamen()) this.sauvegarderReponsesExamen();
  }

  private terminerQuiz(): void {
    this.timer.arreter();
    this.termine.set(true);
  }

  private restaurerReponseCourante(): void {
    const answer = this.reponses().find((item) => item.questionId === this.questionCourante()?.id);
    this.choixSelectionne.set(answer?.choixIndex ?? null);
    this.aRepondu.set(answer !== undefined);
  }

  private terminerExamenAutomatiquement(): void {
    if (this.termine()) return;
    const known = new Set(this.reponses().map((answer) => answer.questionId));
    const unanswered = this.quiz().questions
      .filter((question) => !known.has(question.id))
      .map((question) => ({ questionId: question.id, choixIndex: null, correcte: false }));
    this.reponses.update((answers) => [...answers, ...unanswered]);
    this.terminerQuiz();
    this.marquerExamenSoumis();
    this.voirResultats();
  }

  private examStorageKey(): string {
    return `quizmaster.exam-attempt.${this.auth.profile()?.id ?? 'anonymous'}.${this.quiz().id}`;
  }

  private readExamAttempt(): StoredExamAttempt | null {
    try {
      const parsed: unknown = JSON.parse(localStorage.getItem(this.examStorageKey()) ?? 'null');
      if (!parsed || typeof parsed !== 'object') return null;
      const attempt = parsed as Partial<StoredExamAttempt>;
      return typeof attempt.startedAt === 'number' && typeof attempt.attemptId === 'string'
        ? {
            startedAt: attempt.startedAt,
            attemptId: attempt.attemptId,
            submitted: attempt.submitted === true,
            responses: Array.isArray(attempt.responses) ? attempt.responses : [],
          }
        : null;
    } catch { return null; }
  }

  private writeExamAttempt(attempt: StoredExamAttempt): void {
    try { localStorage.setItem(this.examStorageKey(), JSON.stringify(attempt)); } catch { /* Local persistence can be unavailable in private browsing. */ }
  }

  private sauvegarderReponsesExamen(): void {
    const attempt = this.readExamAttempt();
    if (attempt && !attempt.submitted) this.writeExamAttempt({ ...attempt, responses: this.reponses() });
  }

  private marquerExamenSoumis(): void {
    const attempt = this.readExamAttempt();
    if (attempt) this.writeExamAttempt({ ...attempt, submitted: true });
  }

  private annulerProchaineQuestion(): void {
    if (this.prochaineQuestionTimeout !== null) {
      clearTimeout(this.prochaineQuestionTimeout);
      this.prochaineQuestionTimeout = null;
    }
  }

  afficherTemps(secondes: number): string {
    const minutes = Math.floor(secondes / 60).toString().padStart(2, '0');
    const reste = (secondes % 60).toString().padStart(2, '0');
    return `${minutes}:${reste}`;
  }
}
