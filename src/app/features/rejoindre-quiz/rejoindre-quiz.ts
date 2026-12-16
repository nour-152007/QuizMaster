import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { I18nService } from '../../core/services/i18n.service';
import { QuizService } from '../../core/services/quiz.service';

@Component({
  selector: 'app-rejoindre-quiz',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <main class="join-page" aria-labelledby="join-title">
      <section class="join-card">
        <p class="eyebrow">QUIZMASTER · PARTICIPANT</p>
        <h1 id="join-title">{{ i18n.translate('rejoindre.titre') }}</h1>
        <p class="intro">{{ i18n.translate('rejoindre.description') }}</p>
        <form [formGroup]="form" (ngSubmit)="rechercher()" novalidate>
          <label for="quiz-code">{{ i18n.translate('rejoindre.code_label') }}</label>
          <input id="quiz-code" formControlName="code" maxlength="6" autocomplete="off" autocapitalize="characters" [placeholder]="i18n.translate('rejoindre.code_placeholder')" [attr.aria-invalid]="form.controls.code.touched && form.controls.code.invalid" [attr.aria-describedby]="form.controls.code.touched && form.controls.code.invalid ? 'code-error' : null">
          @if (form.controls.code.touched && form.controls.code.invalid) { <p id="code-error" class="field-error" role="alert">{{ i18n.translate('rejoindre.code_invalide') }}</p> }
          @if (message()) { <p class="form-message" role="alert">{{ message() }}</p> }
          <button class="primary" type="submit" [disabled]="form.invalid || busy()">{{ busy() ? i18n.translate('rejoindre.recherche') : i18n.translate('rejoindre.acceder') }}</button>
        </form>
        <a class="back-link" routerLink="/catalogue">{{ i18n.translate('rejoindre.retour_catalogue') }}</a>
      </section>
    </main>
  `,
  styles: `:host{display:block;min-height:calc(100vh - 4.5rem)}.join-page{display:grid;min-height:inherit;place-items:center;padding:clamp(1rem,5vw,4rem);background:radial-gradient(circle at 15% 10%,#dce8ff,transparent 35%),var(--qm-bg)}.join-card{width:min(100%,34rem);padding:clamp(1.5rem,5vw,2.75rem);border:1px solid var(--qm-border);border-radius:1.4rem;background:var(--qm-surface);box-shadow:0 24px 70px #162b4b1a;animation:join-in 420ms ease both}.eyebrow{margin:0 0 .6rem;color:var(--qm-brand);font-size:.75rem;font-weight:800;letter-spacing:.14em}h1{margin:0;color:var(--qm-ink);font-family:'Playfair Display',Georgia,serif;font-size:clamp(2rem,6vw,3rem);line-height:1.05}.intro{margin:.75rem 0 1.75rem;color:var(--qm-muted);line-height:1.6}form{display:grid;gap:.65rem}label{font-weight:700;color:var(--qm-ink)}input{width:100%;box-sizing:border-box;min-height:3.4rem;padding:.75rem 1rem;border:1px solid var(--qm-border);border-radius:.75rem;background:#fff;color:var(--qm-ink);font:800 1.35rem/1 inherit;letter-spacing:.24em;text-align:center;text-transform:uppercase}input:focus{border-color:var(--qm-brand);box-shadow:0 0 0 3px #2457a726;outline:0}.primary{min-height:3rem;margin-top:.5rem;border:0;border-radius:.75rem;background:var(--qm-brand);color:#fff;font:inherit;font-weight:800;cursor:pointer;transition:transform .2s,background .2s}.primary:hover:not(:disabled){background:var(--qm-brand-dark);transform:translateY(-2px)}.primary:disabled{cursor:not-allowed;opacity:.55}.field-error,.form-message{margin:0;color:#a21c2b;font-size:.9rem}.back-link{display:block;margin-top:1.5rem;color:var(--qm-brand);font-weight:700;text-align:center;text-decoration:none}@keyframes join-in{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}@media(prefers-reduced-motion:reduce){.join-card{animation:none}.primary{transition:none}}`,
})
export class RejoindreQuiz {
  readonly i18n = inject(I18nService);
  private readonly quizService = inject(QuizService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);
  readonly busy = signal(false);
  readonly message = signal('');
  readonly form = this.fb.nonNullable.group({ code: ['', [Validators.required, Validators.pattern(/^[A-Za-z0-9]{6}$/)]] });

  rechercher(): void {
    this.message.set('');
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.busy.set(true);
    const code = this.form.controls.code.value.trim().toUpperCase();
    this.quizService.loadQuizzes().subscribe({
      next: () => {
        const quiz = this.quizService.trouverParCode(code);
        if (!quiz) this.message.set(this.i18n.translate('rejoindre.quiz_introuvable'));
        else if (this.quizService.etatAcces(quiz) !== 'disponible') this.message.set(this.i18n.translate('rejoindre.quiz_indisponible'));
        else void this.router.navigate(['/quiz', quiz.id]);
        this.busy.set(false);
      },
      error: () => { this.message.set(this.i18n.translate('rejoindre.quiz_introuvable')); this.busy.set(false); },
    });
  }
}
