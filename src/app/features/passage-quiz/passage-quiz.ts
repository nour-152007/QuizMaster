import { Component, DestroyRef, OnInit, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { TimerService } from '../../core/services/timer.service';
import { HistoriqueService } from '../../core/services/historique.service';
import { ProgressService } from '../../core/services/progress.service';
import { QuizService } from '../../core/services/quiz.service';
import { AuthService } from '../../core/services/auth.service';
import { I18nService } from '../../core/services/i18n.service';
import { Quiz, Reponse, Resultat, Texte } from '../../shared/models/quiz.model';
import { QUIZ_EXEMPLE } from './passage-quiz.sample';

const TEMPS_PAR_QUESTION = 20;
const DELAI_APRES_EXPIRATION = 1500;
type QuestionDePassage = Omit<Quiz['questions'][number], 'texte' | 'choix' | 'explication'> & { texte: string; choix: string[]; explication?: string };
type QuizDePassage = Omit<Quiz, 'questions' | 'titre' | 'passage' | 'categorie'> & { titre: string; categorie: string; passage?: string; questions: QuestionDePassage[] };

@Component({ selector: 'app-passage-quiz', imports: [], providers: [TimerService], templateUrl: './passage-quiz.html', styleUrl: './passage-quiz.scss' })
export class PassageQuiz implements OnInit {
  private readonly timer = inject(TimerService);
  private readonly route = inject(ActivatedRoute, { optional: true });
  private readonly router = inject(Router);
  private readonly quizService = inject(QuizService);
  private readonly auth = inject(AuthService);
  private readonly historique = inject(HistoriqueService);
  private readonly progress = inject(ProgressService);
  private readonly destroyRef = inject(DestroyRef);
  readonly i18n = inject(I18nService);

  readonly quizEntree = input<Quiz>(QUIZ_EXEMPLE as Quiz, { alias: 'quiz' });
  private readonly quizCharge = signal<Quiz | null>(null);
  private readonly quizBrut = computed(() => this.quizCharge() ?? this.quizEntree());
  readonly quiz = computed<QuizDePassage>(() => {
    const quiz = this.quizBrut();
    return { id: quiz.id, categorie: this.traduire(quiz.categorie), difficulte: quiz.difficulte, titre: this.traduire(quiz.titre), passage: quiz.passage ? this.traduire(quiz.passage) : undefined, mode: quiz.mode, durationMinutes: quiz.durationMinutes, dureeMinutes: quiz.dureeMinutes, afficherCorrectionsApres: quiz.afficherCorrectionsApres, afficherScoreImmediatement: quiz.afficherScoreImmediatement, questions: quiz.questions.map((question) => ({ id: question.id, bonneReponse: question.bonneReponse, texte: this.traduire(question.texte), choix: question.choix.map((choice) => this.traduire(choice)), explication: question.explication ? this.traduire(question.explication) : undefined })) };
  });

  get textes() { const t = (key: string) => this.i18n.translate(key); return { question: t('quiz.question'), score: t('quiz.score'), suivant: t('quiz.suivant'), terminer: t('quiz.voir_resultats'), correct: t('quiz.correct'), faux: t('quiz.faux'), tempsEcoule: t('quiz.temps_ecoule'), termine: t('quiz.resultats_titre'), reussite: t('quiz.reussite'), rejouer: t('quiz.rejouer'), retourCatalogue: t('quiz.retour_catalogue'), passage: t('quiz.passage'), recapitulatif: t('quiz.recapitulatif'), sansReponse: t('quiz.sans_reponse'), reponseCorrecte: t('quiz.reponse_correcte'), precedent: 'Question précédente', continuer: t('quiz.suivant'), examen: 'Examen en cours', alreadySubmitted: 'Cette tentative a déjà été envoyée.', pseudoIntro: t('quiz.pseudo_intro'), pseudo: t('quiz.pseudo'), pseudoErreur: t('quiz.pseudo_erreur'), commencer: t('quiz.commencer'), secondes: t('quiz.secondes') }; }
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
  readonly dejaSoumis = signal(false);
  private readonly attemptId = crypto.randomUUID();
  readonly modeExamen = computed(() => this.quiz().mode === 'examen' || this.quiz().mode === 'temps-limite');
  readonly peutAfficherCorrections = computed(() => !this.modeExamen() || this.quiz().afficherCorrectionsApres !== false);
  readonly peutAfficherScore = computed(() => !this.modeExamen() || this.quiz().afficherScoreImmediatement !== false);
  readonly dureeExamenSecondes = computed(() => Math.max(1, (this.quiz().durationMinutes ?? this.quiz().dureeMinutes ?? 60) * 60));
  readonly questionCourante = computed(() => this.quiz().questions[this.indexCourant()]);
  readonly total = computed(() => this.quiz().questions.length);
  readonly score = computed(() => this.reponses().filter((answer) => answer.correcte).length);
  readonly estDerniere = computed(() => this.indexCourant() === this.total() - 1);
  readonly tauxReussite = computed(() => this.total() ? Math.round(this.score() / this.total() * 100) : 0);
  readonly progression = computed(() => this.total() ? (this.indexCourant() + 1) / this.total() * 100 : 0);
  readonly resultatQuestions = computed(() => this.quiz().questions.map((question, index) => ({ question, reponse: this.reponses()[index] })));
  readonly tempsRestant = this.timer.tempsRestant;
  readonly pourcentageTemps = this.timer.pourcentage;
  private nextTimeout: ReturnType<typeof setTimeout> | null = null;

  constructor() { effect(() => { if (this.timer.expire()) untracked(() => this.gererTempsEcoule()); }); this.destroyRef.onDestroy(() => this.annulerTimeout()); }

  ngOnInit(): void {
    const id = Number(this.route?.snapshot.paramMap.get('id'));
    if (!id) { if (!this.total()) this.termine.set(true); return; }
    this.quizService.loadQuizById(id).subscribe((quiz) => { if (quiz) this.quizCharge.set(quiz); else void this.router.navigate(['/catalogue']); });
  }

  commencer(event: Event): void { event.preventDefault(); const value = this.pseudoSaisie().trim(); if (!value) { this.pseudoInvalide.set(true); return; } this.pseudo.set(value); this.pseudoInvalide.set(false); this.quizCommence.set(true); if (this.total()) this.timer.demarrer(this.modeExamen() ? this.dureeExamenSecondes() : TEMPS_PAR_QUESTION); }
  choisir(index: number): void { if (this.aRepondu() || this.termine()) return; this.timer.arreter(); this.enregistrer(index); }
  suivant(): void { if (!this.aRepondu()) return; this.annulerTimeout(); if (this.estDerniere()) { this.terminerQuiz(); return; } this.indexCourant.update((index) => index + 1); this.choixSelectionne.set(null); this.aRepondu.set(false); this.timer.demarrer(this.modeExamen() ? this.dureeExamenSecondes() : TEMPS_PAR_QUESTION); }
  precedent(): void { if (this.modeExamen() || this.indexCourant() === 0 || this.termine()) return; this.indexCourant.update((index) => index - 1); const answer = this.reponses().find((item) => item.questionId === this.questionCourante()?.id); this.choixSelectionne.set(answer?.choixIndex ?? null); this.aRepondu.set(answer !== undefined); }
  rejouer(): void { this.indexCourant.set(0); this.choixSelectionne.set(null); this.aRepondu.set(false); this.reponses.set([]); this.termine.set(false); if (this.total()) this.timer.demarrer(TEMPS_PAR_QUESTION); }
  retourCatalogue(): void { void this.router.navigate(['/catalogue']); }
  afficherTemps(seconds: number): string { const minutes = Math.floor(seconds / 60).toString().padStart(2, '0'); return `${minutes}:${(seconds % 60).toString().padStart(2, '0')}`; }

  voirResultats(): void {
    const resultat: Resultat = { quizId: this.quiz().id, evaluationId: this.attemptId, quizTitre: this.quiz().titre, pseudo: this.pseudo(), score: this.score(), total: this.total(), tauxReussite: this.tauxReussite(), reponses: this.reponses(), date: new Date().toISOString(), attemptId: this.attemptId, studentId: this.auth.profile()?.id, mode: this.quiz().mode ?? 'test', scoreVisible: this.peutAfficherScore() };
    if (resultat.scoreVisible) this.progress.record(resultat, this.attemptId);
    this.historique.ajouter(resultat);
    void this.router.navigate(['/resultats'], { state: { resultat } });
  }

  private traduire(value: Texte): string { return typeof value === 'string' ? value : value[this.i18n.langue()] ?? value.fr; }
  private enregistrer(index: number | null): void { const question = this.questionCourante(); if (!question) return; this.reponses.update((answers) => [...answers.filter((answer) => answer.questionId !== question.id), { questionId: question.id, choixIndex: index, correcte: index !== null && index === question.bonneReponse }]); this.choixSelectionne.set(index); this.aRepondu.set(true); }
  private gererTempsEcoule(): void { if (this.aRepondu() || this.termine()) return; this.enregistrer(null); this.nextTimeout = setTimeout(() => this.suivant(), DELAI_APRES_EXPIRATION); }
  private terminerQuiz(): void { this.timer.arreter(); this.termine.set(true); }
  private annulerTimeout(): void { if (this.nextTimeout !== null) { clearTimeout(this.nextTimeout); this.nextTimeout = null; } }
}
