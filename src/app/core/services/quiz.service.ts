import { computed, inject, Injectable, PLATFORM_ID, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { catchError, finalize, map, Observable, of, tap } from 'rxjs';
import { Quiz, StatutQuiz } from '../../shared/models/quiz.model';

export type EtatAccesQuiz =
  'introuvable' | 'brouillon' | 'ferme' | 'desactive' | 'a-venir' | 'expire' | 'disponible';

@Injectable({ providedIn: 'root' })
export class QuizService {
  private readonly http = inject(HttpClient);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly dataUrl = '/data/quiz.json';
  private readonly storageKey = 'quizmaster.created-quizzes';
  private readonly quizzesState = signal<Quiz[]>([]);
  private readonly loadingState = signal(false);
  private readonly errorState = signal<string | null>(null);

  readonly quizzes = this.quizzesState.asReadonly();
  readonly loading = this.loadingState.asReadonly();
  readonly error = this.errorState.asReadonly();
  readonly totalQuizzes = computed(() => this.quizzesState().length);

  loadQuizzes(): Observable<Quiz[]> {
    this.loadingState.set(true);
    this.errorState.set(null);
    const saved = this.readCreatedQuizzes();
    return this.http.get<Quiz[]>(this.dataUrl).pipe(
      map((base) => this.mergeById(base, saved)),
      tap((quizzes) => this.quizzesState.set(quizzes)),
      catchError((error: unknown) => {
        console.error('Could not load quiz data:', error);
        this.errorState.set('Impossible de charger les quiz.');
        this.quizzesState.set(saved);
        return of(saved);
      }),
      finalize(() => this.loadingState.set(false)),
    );
  }

  getQuizById(id: number): Quiz | undefined {
    return this.quizzesState().find((quiz) => quiz.id === id);
  }

  loadQuizById(id: number): Observable<Quiz | undefined> {
    return this.loadQuizzes().pipe(map((quizzes) => quizzes.find((quiz) => quiz.id === id)));
  }

  trouverParCode(code: string): Quiz | undefined {
    const normalized = code.trim().toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(normalized)) return undefined;
    return this.quizzesState().find((quiz) => quiz.code?.toUpperCase() === normalized);
  }

  codeAccesDisponible(code: string, quizIdExclu?: number): boolean {
    const normalized = code.trim().toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(normalized)) return false;
    return ![...this.quizzesState(), ...this.readCreatedQuizzes()].some(
      (quiz) => quiz.id !== quizIdExclu && quiz.code?.trim().toUpperCase() === normalized,
    );
  }

  genererCodeAcces(): string {
    return this.genererCodeUnique();
  }

  etatAcces(quiz: Quiz | undefined, maintenant = new Date()): EtatAccesQuiz {
    if (!quiz) return 'introuvable';
    const status: StatutQuiz = quiz.statut ?? (quiz.published ? 'publie' : 'brouillon');
    if (status === 'brouillon') return 'brouillon';
    if (status === 'ferme') return 'ferme';
    if (status === 'desactive') return 'desactive';
    if (quiz.dateOuverture) {
      const ouverture = Date.parse(quiz.dateOuverture);
      if (!Number.isFinite(ouverture)) return 'ferme';
      if (maintenant.getTime() < ouverture) return 'a-venir';
    }
    if (quiz.dateFermeture) {
      const fermeture = Date.parse(quiz.dateFermeture);
      if (!Number.isFinite(fermeture) || maintenant.getTime() >= fermeture) return 'expire';
    }
    return 'disponible';
  }

  publierQuiz(id: number): Quiz | undefined {
    const quiz = this.quizzesState().find((item) => item.id === id);
    if (!quiz || quiz.ownerId === undefined) return undefined;
    const published: Quiz = {
      ...quiz,
      code: quiz.code ?? this.genererCodeUnique(),
      statut: 'publie',
      published: true,
    };
    this.updateQuiz(published);
    return published;
  }

  fermerQuiz(id: number): Quiz | undefined {
    const quiz = this.quizzesState().find((item) => item.id === id);
    if (!quiz || quiz.ownerId === undefined) return undefined;
    const closed = { ...quiz, statut: 'desactive' as const, published: true };
    this.updateQuiz(closed);
    return closed;
  }

  reouvrirQuiz(id: number): Quiz | undefined {
    const quiz = this.quizzesState().find((item) => item.id === id);
    if (!quiz || quiz.ownerId === undefined) return undefined;
    const reopened = { ...quiz, statut: 'publie' as const, published: true };
    this.updateQuiz(reopened);
    return reopened;
  }

  modifierPlanification(
    id: number,
    dateOuverture: string | null,
    dateFermeture: string | null,
  ): Quiz | undefined {
    const quiz = this.quizzesState().find((item) => item.id === id);
    if (!quiz || quiz.ownerId === undefined) return undefined;
    const opening = dateOuverture ? Date.parse(dateOuverture) : NaN;
    const closing = dateFermeture ? Date.parse(dateFermeture) : NaN;
    if (
      (dateOuverture && !Number.isFinite(opening)) ||
      (dateFermeture && !Number.isFinite(closing)) ||
      (Number.isFinite(opening) && Number.isFinite(closing) && closing <= opening)
    )
      return undefined;
    const updated = { ...quiz, dateOuverture, dateFermeture };
    this.updateQuiz(updated);
    return updated;
  }

  addQuiz(quiz: Quiz): Quiz | null {
    const code = quiz.code?.trim().toUpperCase();
    if (code && !this.codeAccesDisponible(code, quiz.id)) {
      this.errorState.set('Ce code d’accès est invalide ou déjà utilisé.');
      return null;
    }
    const created: Quiz = {
      ...quiz,
      code: code || (quiz.published || quiz.statut === 'publie' ? this.genererCodeUnique() : undefined),
    };
    // Read storage first: the signal may still be empty if addQuiz runs before loadQuizzes.
    const savedQuizzes = this.mergeById(this.readCreatedQuizzes(), [created]);
    this.quizzesState.set(this.mergeById(this.quizzesState(), [created]));
    this.writeCreatedQuizzes(savedQuizzes);
    return created;
  }

  updateQuiz(quiz: Quiz): void {
    const quizzes = this.mergeById(this.readCreatedQuizzes(), [quiz]);
    this.quizzesState.set(this.mergeById(this.quizzesState(), [quiz]));
    this.writeCreatedQuizzes(quizzes);
  }

  deleteQuiz(id: number): void {
    const quizzes = this.readCreatedQuizzes().filter((quiz) => quiz.id !== id);
    this.quizzesState.update((current) => current.filter((quiz) => quiz.id !== id));
    this.writeCreatedQuizzes(quizzes);
  }

  private mergeById(base: Quiz[], extras: Quiz[]): Quiz[] {
    const byId = new Map(base.map((quiz) => [quiz.id, quiz]));
    for (const quiz of extras) byId.set(quiz.id, quiz);
    return [...byId.values()];
  }

  private genererCodeUnique(): string {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const codes = new Set(
      [...this.quizzesState(), ...this.readCreatedQuizzes()]
        .map((quiz) => quiz.code?.trim().toUpperCase())
        .filter((code): code is string => Boolean(code)),
    );
    let code = '';
    do {
      code = Array.from(
        { length: 6 },
        () => alphabet[Math.floor(Math.random() * alphabet.length)],
      ).join('');
    } while (codes.has(code));
    return code;
  }

  private readCreatedQuizzes(): Quiz[] {
    if (!this.isBrowser) return [];
    try {
      const raw = localStorage.getItem(this.storageKey);
      const parsed: unknown = JSON.parse(raw ?? '[]');
      return Array.isArray(parsed)
        ? parsed.filter(
            (item): item is Quiz =>
              typeof item === 'object' &&
              item !== null &&
              typeof (item as Quiz).id === 'number' &&
              Array.isArray((item as Quiz).questions),
          )
        : [];
    } catch (error) {
      console.error('Could not read saved quizzes:', error);
      return [];
    }
  }

  private writeCreatedQuizzes(quizzes: Quiz[]): void {
    if (!this.isBrowser) return;
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(quizzes));
    } catch (error) {
      console.error('Could not save quizzes:', error);
      this.errorState.set('Impossible d’enregistrer le quiz sur cet appareil.');
    }
  }
}
