import { Component, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService, RegistrationResult, UserRole, isValidEmailAddress } from '../../core/services/auth.service';
import { I18nService } from '../../core/services/i18n.service';

function normalizedEmailValidator(control: AbstractControl): ValidationErrors | null {
  const email = typeof control.value === 'string' ? control.value.trim() : '';
  if (!email) return { required: true };
  return isValidEmailAddress(email) ? null : { email: true };
}

@Component({
  selector: 'app-auth-page',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <section class="panel">
      <p class="eyebrow">QUIZMASTER · LOCAL DEMO</p>
      @if (registrationComplete(); as completed) {
        <h1 id="auth-title">{{ completed === 'teacher-created' ? 'Professor account created' : 'Account created' }}</h1>
        <p class="success" role="status">
          {{ completed === 'teacher-created'
            ? 'Your professor account is ready. No email was sent or verified; you can now log in with this account.'
            : 'Your student account was created. You can now log in with your email and password.' }}
        </p>
        <a class="primary link-button" routerLink="/login">Go to log in</a>
      } @else {
        <h1 id="auth-title">{{ registering() ? 'Create your account' : 'Welcome back' }}</h1>
        <p class="muted">{{ registering() ? 'Join the learning community.' : 'Sign in to continue your learning.' }}</p>
        <form [formGroup]="form" (ngSubmit)="submit()" aria-labelledby="auth-title" novalidate>
          @if (registering()) {
            <label for="full-name">Full name</label>
            <input id="full-name" formControlName="name" autocomplete="name" [attr.aria-invalid]="form.controls.name.touched && form.controls.name.invalid" [attr.aria-describedby]="form.controls.name.touched && form.controls.name.invalid ? 'name-error' : null">
            @if (form.controls.name.touched && form.controls.name.invalid) { <p class="field-error" id="name-error">Enter your full name.</p> }
          }

          <label for="email">Email address</label>
          <input id="email" type="email" formControlName="email" autocomplete="email" [attr.aria-invalid]="form.controls.email.touched && form.controls.email.invalid" [attr.aria-describedby]="form.controls.email.touched && form.controls.email.invalid ? 'email-error' : null">
          @if (form.controls.email.touched && form.controls.email.hasError('required')) { <p class="field-error" id="email-error">{{ emailMessage('required') }}</p> }
          @else if (form.controls.email.touched && form.controls.email.hasError('email')) { <p class="field-error" id="email-error">{{ emailMessage('format') }}</p> }

          <label for="password">Password</label>
          <div class="password">
            <input id="password" [type]="showPassword() ? 'text' : 'password'" formControlName="password" [attr.autocomplete]="registering() ? 'new-password' : 'current-password'" [attr.aria-invalid]="form.controls.password.touched && form.controls.password.invalid" [attr.aria-describedby]="form.controls.password.touched && form.controls.password.invalid ? 'password-error' : null">
            <button type="button" class="text-button" (click)="togglePassword()" [attr.aria-pressed]="showPassword()">{{ showPassword() ? 'Hide' : 'Show' }}</button>
          </div>
          @if (form.controls.password.touched && form.controls.password.hasError('required')) { <p class="field-error" id="password-error">Enter your password.</p> }
          @else if (form.controls.password.touched && form.controls.password.hasError('minlength')) { <p class="field-error" id="password-error">Use at least 8 characters for your password.</p> }

          @if (registering()) {
            <label for="confirm-password">Confirm password</label>
            <input id="confirm-password" type="password" formControlName="confirm" autocomplete="new-password" [attr.aria-invalid]="form.controls.confirm.touched && passwordMismatch()" [attr.aria-describedby]="form.controls.confirm.touched && passwordMismatch() ? 'confirm-error' : null">
            @if (form.controls.confirm.touched && passwordMismatch()) { <p class="field-error" id="confirm-error">The passwords do not match.</p> }

            <label for="account-role">Account type</label>
            <select id="account-role" formControlName="role"><option value="student">Student</option><option value="teacher">Teacher</option></select>
            @if (form.controls.role.value === 'teacher') { <p class="hint">Professor accounts are local demo accounts. No email verification or administrator approval is used.</p> }

            <label class="check"><input type="checkbox" formControlName="terms"> <span>I accept the terms and conditions</span></label>
            @if (form.controls.terms.touched && form.controls.terms.invalid) { <p class="field-error">Accept the terms to create an account.</p> }
          } @else {
            <fieldset class="role-picker"><legend>I am signing in as</legend>
              <label class="role-card"><input type="radio" formControlName="role" value="student"><span class="role-icon" aria-hidden="true">🎓</span><span><strong>Student</strong><small>Take quizzes and track your progress</small></span></label>
              <label class="role-card"><input type="radio" formControlName="role" value="teacher"><span class="role-icon" aria-hidden="true">✦</span><span><strong>Professor</strong><small>Create and manage quizzes</small></span></label>
            </fieldset>
            <p class="hint">This local demonstration keeps your signed-in session in this browser.</p>
          }

          @if (error()) {
            <p role="alert" class="error">{{ error() }}</p>
            @if (duplicateEmail()) { <p class="switch"><a routerLink="/login">This address is already registered. Go to log in.</a></p> }
          }
          @if (registering()) {
            <button class="primary" type="submit" [disabled]="form.invalid || passwordMismatch() || busy()">{{ busy() ? 'Please wait…' : 'Create account' }}</button>
          } @else {
            <button class="primary" type="submit" [disabled]="form.invalid || busy()">{{ busy() ? 'Please wait…' : 'Log in' }}</button>
          }
        </form>
        <p class="switch">{{ registering() ? 'Already have an account?' : 'New to QuizMaster?' }} <a [routerLink]="registering() ? '/login' : '/signup'">{{ registering() ? 'Log in' : 'Sign up' }}</a></p>
        @if (!registering()) { <p class="reset-note">Password reset and email recovery are not configured for this app.</p> }
      }
    </section>
  `,
  styles: `:host{display:grid;min-height:calc(100vh - 4.5rem);place-items:center;padding:clamp(1rem,4vw,3rem);background:radial-gradient(ellipse at 8% 10%,#dce8ff 0,transparent 34%),var(--qm-bg)}.panel{width:min(100%,34rem);padding:clamp(1.4rem,5vw,2.5rem);background:var(--qm-surface);border:1px solid var(--qm-border);border-radius:1.35rem;box-shadow:0 24px 70px #162b4b1a}.eyebrow{color:var(--qm-brand);font-size:.76rem;font-weight:850;letter-spacing:.14em}h1{margin:.4rem 0;font-size:clamp(1.8rem,5vw,2.4rem);letter-spacing:-.03em}.muted,.hint,.reset-note{color:var(--qm-muted)}form{display:grid;gap:.65rem;margin-top:1.5rem}form>label{margin-top:.3rem;font-weight:650}input:not([type=checkbox]):not([type=radio]),select{box-sizing:border-box;width:100%;min-height:2.9rem;padding:.75rem .85rem;border:1px solid #aab5c5;border-radius:.65rem;background:white;color:var(--qm-ink);font:inherit}.password{position:relative}.password input{padding-right:4.5rem}.text-button{position:absolute;top:.3rem;right:.35rem;min-height:2.2rem;padding:.35rem .5rem;border:0;border-radius:.4rem;background:transparent;color:var(--qm-brand);font-weight:700;cursor:pointer}.check{display:flex;align-items:center;gap:.55rem;margin:.4rem 0}.check input{width:1rem;height:1rem}.check span{font-weight:500}.role-picker{display:grid;grid-template-columns:1fr 1fr;gap:.7rem;margin:.3rem 0 0;padding:0;border:0}.role-picker legend{margin-bottom:.55rem;font-size:.9rem;font-weight:700}.role-card{display:flex;align-items:center;gap:.65rem;min-height:4.5rem;padding:.8rem;border:1px solid var(--qm-border);border-radius:.85rem;background:#f9fbff;cursor:pointer;transition:border-color .15s,background .15s}.role-card:has(input:checked){border-color:var(--qm-brand);background:#eef4ff;box-shadow:0 0 0 2px #2457a71a}.role-card input{accent-color:var(--qm-brand)}.role-icon{display:grid;place-items:center;width:2.35rem;height:2.35rem;border-radius:.7rem;background:#e5edff;color:var(--qm-brand);font-size:1.2rem}.role-card strong,.role-card small{display:block}.role-card small{margin-top:.15rem;color:var(--qm-muted);font-size:.74rem;line-height:1.25}.hint,.field-error,.error,.success,.reset-note{margin:.1rem 0;font-size:.9rem}.field-error,.error{color:#a21c2b}.error{font-weight:700}.success{padding:.9rem 1rem;border:1px solid #acd5bd;border-radius:.7rem;background:#eff8f2;color:#185b39;line-height:1.5}.primary{width:100%;min-height:3rem;padding:.75rem;border:0;border-radius:.65rem;background:var(--qm-brand);color:white;font:inherit;font-weight:750;cursor:pointer;transition:background .15s,transform .15s}.primary:hover:not(:disabled){background:var(--qm-brand-dark);transform:translateY(-1px)}.primary:disabled{opacity:.55;cursor:wait}.link-button{display:flex;align-items:center;justify-content:center;text-decoration:none}.switch{text-align:center;color:var(--qm-muted);font-size:.92rem}.switch a{color:var(--qm-brand);font-weight:700}.reset-note{text-align:center;font-size:.82rem}:focus-visible{outline:3px solid #bd7900;outline-offset:2px}@media(max-width:440px){.role-picker{grid-template-columns:1fr}.role-card{min-height:3.8rem}}`,
})
export class AuthPage {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly i18n = inject(I18nService);

  readonly registering = signal(false);
  readonly showPassword = signal(false);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly duplicateEmail = signal(false);
  readonly registrationComplete = signal<'student-created' | 'teacher-created' | null>(null);
  readonly form = this.fb.group({
    name: ['', Validators.required],
    email: ['', normalizedEmailValidator],
    password: ['', [Validators.required, Validators.minLength(8)]],
    confirm: [''],
    role: ['student' as UserRole],
    terms: [false],
  });

  constructor() {
    this.registering.set(this.router.url.startsWith('/signup'));
    if (this.registering()) this.form.controls.terms.addValidators(Validators.requiredTrue);
    else {
      this.form.controls.name.clearValidators();
      this.form.controls.password.setValidators([Validators.required, Validators.minLength(8)]);
    }
    this.form.controls.name.updateValueAndValidity();
    this.form.controls.password.updateValueAndValidity();
    this.form.controls.terms.updateValueAndValidity();
  }

  passwordMismatch(): boolean {
    return this.registering() && this.form.controls.confirm.value !== this.form.controls.password.value;
  }

  emailMessage(kind: 'required' | 'format'): string {
    const messages = {
      fr: {
        required: 'Saisissez votre adresse e-mail.',
        format: 'Saisissez une adresse e-mail valide, par exemple nom@exemple.ma.',
      },
      en: {
        required: 'Enter your email address.',
        format: 'Enter a valid email address, such as name@example.com.',
      },
      ar: {
        required: 'أدخل عنوان بريدك الإلكتروني.',
        format: 'أدخل عنوان بريد إلكتروني صالحًا، مثل name@example.com.',
      },
    };
    return messages[this.i18n.langue()][kind];
  }

  async submit(): Promise<void> {
    if (this.busy()) return;
    this.form.controls.email.setValue((this.form.controls.email.value ?? '').trim().toLowerCase());
    this.error.set('');
    this.duplicateEmail.set(false);
    if (this.form.invalid || (this.registering() && this.passwordMismatch())) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    this.busy.set(true);
    try {
      if (this.registering()) {
        const result = await this.auth.register(value.name ?? '', value.email ?? '', value.password ?? '', value.role ?? 'student');
        this.handleRegistration(result);
      } else {
        const error = await this.auth.login(value.email ?? '', value.password ?? '', value.role ?? 'student');
        if (error) this.error.set(error);
        else {
          const role = this.auth.profile()?.role;
          const requested = this.route.snapshot.queryParamMap.get('returnUrl');
          const prefix = role === 'teacher' ? '/professeur/dashboard' : '/etudiant/dashboard';
          const target = this.safeReturnUrl(requested) ?? prefix;
          void this.router.navigateByUrl(target);
        }
      }
    } catch {
      this.error.set('Unable to access local account storage in this browser.');
    } finally {
      this.busy.set(false);
    }
  }

  togglePassword(): void { this.showPassword.update((visible) => !visible); }

  private handleRegistration(result: RegistrationResult): void {
    if (result.success) {
      this.registrationComplete.set(result.status);
      return;
    }
    this.duplicateEmail.set(result.reason === 'email-exists');
    const messages: Record<typeof result.reason, string> = {
      'invalid-name': 'Enter your full name.',
      'invalid-email': this.emailMessage('format'),
      'weak-password': 'Use at least 8 characters for your password.',
      'email-exists': 'An account with this email already exists.',
    };
    this.error.set(messages[result.reason]);
  }

  private safeReturnUrl(value: string | null): ReturnType<Router['parseUrl']> | null {
    if (!value || !value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return null;
    try {
      const url = this.router.parseUrl(value);
      return url.root.children['primary'] ? url : null;
    } catch {
      return null;
    }
  }
}
