import { Component, OnDestroy, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { HistoriqueService } from '../../core/services/historique.service';
import { QuizService } from '../../core/services/quiz.service';
import { Quiz } from '../../shared/models/quiz.model';
import { TextePipe } from '../../shared/pipes/texte.pipe';

@Component({
  selector: 'app-quiz-access',
  imports: [FormsModule, TextePipe],
  template: `
    <main class="page" aria-labelledby="access-title">
      @if (quiz(); as selected) {
        <section class="card">
          <p class="eyebrow">{{ selected.categorie | texte }}</p>
          <h1 id="access-title">{{ selected.titre | texte }}</h1>
          @if (selected.description) {
            <p>{{ selected.description }}</p>
          }
          <p class="help">Type : {{ selected.mode === 'examen' ? 'Examen' : 'Test' }}</p>
          @switch (availability()) {
            @case ('a-venir') {
              <p role="status">
                Ce quiz n’est pas encore disponible. Ouverture prévue le
                {{ formatDate(selected.dateOuverture) }}. {{ countdown() }}
              </p>
            }
            @case ('expire') {
              <p role="status">Ce quiz est terminé. La période de participation est clôturée.</p>
            }
            @case ('desactive') {
              <p role="status">L’enseignant a temporairement désactivé l’accès à ce quiz.</p>
            }
            @case ('brouillon') {
              <p role="status">Ce quiz n’est pas encore disponible.</p>
            }
            @case ('ferme') {
              <p role="status">Ce quiz n’est pas disponible pour le moment.</p>
            }
            @case ('disponible') {
              <p class="help">
                Demandez l’identifiant d’accès à votre enseignant pour accéder à ce quiz.
              </p>
              <form (ngSubmit)="verify()">
                <label for="quiz-code">Identifiant fourni par votre enseignant</label>
                <input
                  id="quiz-code"
                  name="quizCode"
                  [ngModel]="code()"
                  (ngModelChange)="code.set($event); error.set('')"
                  autocomplete="off"
                  maxlength="32"
                  [attr.aria-invalid]="error() ? 'true' : null"
                  [attr.aria-describedby]="error() ? 'access-help access-error' : 'access-help'"
                />
                <small id="access-help">L’identifiant doit correspondre à ce quiz.</small>
                @if (error()) {
                  <p id="access-error" class="error" role="alert">{{ error() }}</p>
                }
                @if (success()) {
                  <p class="success" role="status">
                    Accès autorisé ! Vous pouvez commencer le quiz.
                  </p>
                }
                <button type="submit" [disabled]="loading()">
                  {{ loading() ? 'Vérification…' : 'Vérifier l’identifiant' }}
                </button>
              </form>
            }
          }
        </section>
      } @else {
        <p role="alert">Quiz introuvable.</p>
      }
    </main>
  `,
  styles: `
    :host {
      display: block;
      min-height: calc(100vh - 4rem);
      padding: clamp(1rem, 4vw, 3rem);
      background: var(--qm-bg);
    }
    .page {
      max-width: 680px;
      margin: auto;
    }
    .card {
      padding: clamp(1.2rem, 4vw, 2rem);
      border: 1px solid var(--qm-border);
      border-radius: var(--qm-radius);
      background: var(--qm-surface);
      box-shadow: var(--qm-shadow);
    }
    .eyebrow {
      color: var(--qm-brand);
      font-weight: 750;
    }
    .card h1 {
      margin: 0.35rem 0;
      font-size: clamp(1.8rem, 5vw, 2.6rem);
    }
    .help {
      margin: 1.2rem 0;
      padding: 1rem;
      border-radius: 0.7rem;
      background: #f1f5fb;
    }
    form {
      display: grid;
      gap: 0.7rem;
    }
    label {
      font-weight: 750;
    }
    input {
      min-height: 3rem;
      padding: 0.7rem;
      border: 1px solid #8b98aa;
      border-radius: 0.55rem;
      font: inherit;
    }
    small {
      color: var(--qm-muted);
    }
    button {
      min-height: 3rem;
      padding: 0.7rem 1rem;
      border: 0;
      border-radius: 0.6rem;
      background: var(--qm-brand);
      color: white;
      font: inherit;
      font-weight: 750;
      cursor: pointer;
    }
    button:disabled {
      opacity: 0.6;
      cursor: wait;
    }
    .error {
      color: #a21c2b;
      font-weight: 700;
    }
    .success {
      padding: 0.8rem;
      background: #eaf5ef;
      color: #145e3d;
      border-radius: 0.6rem;
    }
    :focus-visible {
      outline: 3px solid #bd7900;
      outline-offset: 3px;
    }
  `,
})
export class QuizAccess implements OnDestroy {
  readonly quiz = input<Quiz | undefined>();
  private readonly quizService = inject(QuizService);
  private readonly auth = inject(AuthService);
  private readonly history = inject(HistoriqueService);
  private readonly router = inject(Router);
  readonly code = signal('');
  readonly error = signal('');
  readonly success = signal(false);
  readonly loading = signal(false);
  readonly now = signal(Date.now());
  readonly availability = computed(() => {
    this.now();
    return this.quizService.etatAcces(this.quiz());
  });
  private readonly clock = setInterval(() => this.now.set(Date.now()), 1000);

  ngOnDestroy(): void {
    clearInterval(this.clock);
  }
  formatDate(value: string | null | undefined): string {
    return value ? new Date(value).toLocaleString() : 'Date non définie';
  }
  countdown(): string {
    const opening = this.quiz()?.dateOuverture ? Date.parse(this.quiz()!.dateOuverture!) : NaN;
    const seconds = Math.max(0, Math.floor((opening - this.now()) / 1000));
    return `Ouverture dans ${Math.floor(seconds / 3600)} h ${Math.floor((seconds % 3600) / 60)} min.`;
  }
  async verify(): Promise<void> {
    const quiz = this.quiz();
    const entered = this.code().trim().toUpperCase();
    this.error.set('');
    this.success.set(false);
    if (!entered) {
      this.error.set('Veuillez saisir l’identifiant fourni par votre enseignant.');
      return;
    }
    if (!quiz) {
      this.error.set('Quiz introuvable.');
      return;
    }
    this.loading.set(true);
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
    const match = this.quizService.trouverParCode(entered);
    const status = this.quizService.etatAcces(quiz);
    const profile = this.auth.profile();
    const attemptsReached = Boolean(
      quiz.nombreTentativesMax &&
      profile &&
      this.history.nombreTentatives(quiz.id, profile.id) >= quiz.nombreTentativesMax,
    );
    if (!quiz.code || quiz.code.toUpperCase() !== entered) {
      this.error.set(
        match
          ? 'Cet identifiant ne correspond pas à ce quiz.'
          : 'Identifiant invalide. Vérifiez le code fourni par votre enseignant.',
      );
    } else if (status !== 'disponible' || attemptsReached) {
      this.error.set('Ce quiz n’est pas disponible pour le moment.');
    } else {
      this.success.set(true);
      void this.router.navigate(['/quiz', quiz.id], { queryParams: { code: entered } });
    }
    this.loading.set(false);
  }
}
