import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { HistoriqueService } from '../../core/services/historique.service';
import { I18nService } from '../../core/services/i18n.service';
import { QuizService } from '../../core/services/quiz.service';
import { Quiz } from '../../shared/models/quiz.model';

@Component({
  selector: 'app-join-quiz',
  imports: [FormsModule, RouterLink],
  template: `
    <main class="join-page" aria-labelledby="join-title">
      <header class="heading"><p class="eyebrow">{{ i18n.translate('quiz.join.eyebrow') }}</p><h1 id="join-title">{{ i18n.translate('quiz.join.title') }}</h1><p>{{ i18n.translate('quiz.join.description') }}</p></header>
      @if (!selected()) {
        <form class="join-card" (ngSubmit)="lookup()">
          <label for="access-code">{{ i18n.translate('quiz.join.code') }}</label>
          <input id="access-code" name="accessCode" [(ngModel)]="code" (ngModelChange)="normalizeCode($event)" required minlength="6" maxlength="6" pattern="[A-Za-z0-9]{6}" autocomplete="off" inputmode="text" aria-describedby="code-help code-error">
          <small id="code-help">{{ i18n.translate('quiz.join.codeHelp') }}</small>
          @if (errorKey()) { <p class="error" id="code-error" role="alert">{{ i18n.translate(errorKey()!) }}</p> }
          <button class="button" type="submit" [disabled]="loading() || code.length !== 6">{{ i18n.translate('quiz.join.find') }}</button>
        </form>
      } @else {
        <section class="preview" aria-labelledby="preview-title">
          <div class="preview-head"><span class="mode" [class.exam]="selected()?.mode === 'examen'">{{ i18n.translate(selected()?.mode === 'examen' ? 'quiz.mode.exam' : 'quiz.mode.test') }}</span><span class="code">{{ selected()?.code }}</span></div>
          <h2 id="preview-title">{{ selected()?.titre }}</h2>
          @if (selected()?.description) { <p>{{ selected()?.description }}</p> }
          <dl><div><dt>{{ i18n.translate('quiz.join.category') }}</dt><dd>{{ selected()?.categorie }}</dd></div><div><dt>{{ i18n.translate('quiz.join.difficulty') }}</dt><dd>{{ selected()?.difficulte }}</dd></div><div><dt>{{ i18n.translate('quiz.join.questions') }}</dt><dd>{{ selected()?.questions?.length }}</dd></div>@if (teacherName()) {<div><dt>{{ i18n.translate('quiz.join.teacher') }}</dt><dd>{{ teacherName() }}</dd></div>}@if (selected()?.dureeMinutes) {<div><dt>{{ i18n.translate('quiz.join.duration') }}</dt><dd>{{ selected()?.dureeMinutes }} {{ i18n.translate('quiz.join.minutes') }}</dd></div>}</dl>
          <p class="confirmation">{{ i18n.translate('quiz.join.confirm') }}</p>
          <div class="actions"><button class="button" type="button" (click)="start()">{{ i18n.translate('quiz.join.start') }}</button><button class="button secondary" type="button" (click)="selected.set(undefined)">{{ i18n.translate('quiz.join.cancel') }}</button></div>
        </section>
      }
      <a class="back" routerLink="/etudiant/dashboard">{{ i18n.translate('quiz.join.back') }}</a>
    </main>
  `,
  styles: `:host{display:block;min-height:calc(100vh - 4rem);padding:clamp(1rem,4vw,3rem);background:var(--qm-bg)}.join-page{max-width:760px;margin:auto}.heading{margin-bottom:1.5rem}.eyebrow{margin:0;color:var(--qm-brand);font-size:.76rem;font-weight:850;letter-spacing:.12em}.heading h1{margin:.3rem 0;font-size:clamp(2rem,5vw,3rem)}.heading>p:last-child{color:var(--qm-muted)}.join-card,.preview{display:grid;gap:1rem;padding:clamp(1.2rem,4vw,2rem);border:1px solid var(--qm-border);border-radius:var(--qm-radius);background:var(--qm-surface);box-shadow:var(--qm-shadow)}label{font-weight:750}input{min-height:3.6rem;padding:.8rem 1rem;border:2px solid #c9d5e5;border-radius:.75rem;font:inherit;font-size:1.5rem;font-weight:800;letter-spacing:.24em;text-align:center;text-transform:uppercase}small,.preview dl{color:var(--qm-muted)}.button{display:inline-flex;min-height:2.8rem;align-items:center;justify-content:center;padding:.7rem 1.1rem;border:0;border-radius:.6rem;background:var(--qm-brand);color:white;font:inherit;font-weight:750;cursor:pointer}.button:disabled{opacity:.55;cursor:not-allowed}.secondary{background:#eaf0fa;color:var(--qm-ink)}.error{margin:0;color:#a21c2b;font-weight:700}.preview-head,.actions{display:flex;justify-content:space-between;align-items:center;gap:.8rem}.mode,.code{padding:.4rem .75rem;border-radius:99px;background:#e8f5ed;color:#17623d;font-weight:800}.mode.exam{background:#fff0dd;color:#844a09}.code{font-family:monospace;letter-spacing:.15em;background:#edf3ff;color:#244b87}.preview h2{margin:0;font-size:1.8rem}.preview dl{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:.8rem;margin:0}.preview dl div{padding:.75rem;border:1px solid var(--qm-border);border-radius:.7rem}.preview dt{font-size:.8rem}.preview dd{margin:.25rem 0 0;color:var(--qm-ink);font-weight:750}.confirmation{padding:1rem;border-radius:.7rem;background:#f4f7fc}.back{display:inline-block;margin-top:1.25rem;color:var(--qm-brand);font-weight:750}:focus-visible{outline:3px solid #bd7900;outline-offset:3px}@media(max-width:480px){.actions{align-items:stretch;flex-direction:column}}`,
})
export class JoinQuiz {
  readonly quizService = inject(QuizService);
  readonly historique = inject(HistoriqueService);
  readonly auth = inject(AuthService);
  readonly router = inject(Router);
  readonly i18n = inject(I18nService);
  code = '';
  readonly selected = signal<Quiz | undefined>(undefined);
  readonly errorKey = signal('');
  readonly loading = signal(true);
  readonly teacherName = computed(() => {
    const id = this.selected()?.ownerId;
    return id ? this.auth.profileForId(id)?.name ?? '' : '';
  });

  constructor() {
    this.quizService.loadQuizzes().subscribe({
      next: () => this.loading.set(false),
      error: () => { this.loading.set(false); this.errorKey.set('quiz.join.loadError'); },
    });
  }

  normalizeCode(value: string): void {
    this.errorKey.set('');
    this.code = value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  }

  lookup(): void {
    this.errorKey.set('');
    const quiz = this.quizService.trouverParCode(this.code);
    const access = this.quizService.etatAcces(quiz);
    const keyByState: Partial<Record<typeof access, string>> = {
      introuvable: 'quiz.join.invalidCode',
      brouillon: 'quiz.join.unavailable',
      ferme: 'quiz.join.closed',
      'a-venir': 'quiz.join.upcoming',
      expire: 'quiz.join.expired',
    };
    if (keyByState[access]) { this.errorKey.set(keyByState[access]!); return; }
    if (!quiz) { this.errorKey.set('quiz.join.invalidCode'); return; }
    const studentId = this.auth.profile()?.id ?? '';
    if (quiz.nombreTentativesMax && this.historique.nombreTentatives(quiz.id, studentId) >= quiz.nombreTentativesMax) {
      this.errorKey.set('quiz.join.attemptLimit');
      return;
    }
    this.selected.set(quiz);
  }

  start(): void {
    const quiz = this.selected();
    if (!quiz?.code || this.quizService.etatAcces(quiz) !== 'disponible') return;
    void this.router.navigate(['/quiz', quiz.id], { queryParams: { code: quiz.code } });
  }
}
