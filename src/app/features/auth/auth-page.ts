import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService, UserRole } from '../../core/services/auth.service';

@Component({ selector: 'app-auth-page', imports: [ReactiveFormsModule, RouterLink], template: `
<section class="panel"><p class="eyebrow">QUIZMASTER · LOCAL DEMO</p><h1>{{ registering() ? 'Create your account' : 'Welcome back' }}</h1><p class="muted">{{ registering() ? 'Join the learning community.' : 'Sign in to continue your learning.' }}</p>
<form [formGroup]="form" (ngSubmit)="submit()">
 @if (registering()) {<label>Full name<input formControlName="name" autocomplete="name"></label>}
 <label>Email address<input type="email" formControlName="email" autocomplete="email"></label>
 <label>Password<div class="password"><input [type]="showPassword() ? 'text' : 'password'" formControlName="password" [attr.autocomplete]="registering() ? 'new-password' : 'current-password'"><button type="button" class="text-button" (click)="togglePassword()" [attr.aria-pressed]="showPassword()">{{ showPassword() ? 'Hide' : 'Show' }}</button></div></label>
 @if (registering()) {<label>Confirm password<input type="password" formControlName="confirm" autocomplete="new-password"></label><label>Account type<select formControlName="role"><option value="student">Student</option><option value="teacher">Teacher</option></select></label><p class="hint">Teacher accounts require approval before access is enabled.</p><label class="check"><input type="checkbox" formControlName="terms"> I accept the terms and conditions</label>} @else {<label class="check"><input type="checkbox" formControlName="remember"> Remember me</label>}
 @if (error()) {<p role="alert" class="error">{{ error() }}</p>}
 <button class="primary" type="submit" [disabled]="form.invalid || busy()">{{ busy() ? 'Please waitâ€¦' : registering() ? 'Create account' : 'Log in' }}</button>
</form><p class="switch">{{ registering() ? 'Already have an account?' : 'New to QuizMaster?' }} <a [routerLink]="registering() ? '/login' : '/signup'">{{ registering() ? 'Log in' : 'Sign up' }}</a></p>
@if (!registering()) {<p class="switch"><a routerLink="/forgot-password">Forgot password?</a></p>}
</section>`, styles: `:host{display:grid;min-height:calc(100vh - 4rem);place-items:center;padding:2rem 1rem;background:#f5f7fb}.panel{width:min(100%,29rem);padding:2rem;background:white;border:1px solid #e1e7f0;border-radius:1.25rem;box-shadow:0 16px 45px #17203312}.eyebrow{color:#315ca8;font-weight:800;letter-spacing:.1em}h1{margin:.4rem 0}.muted,.hint{color:#596579}form{display:grid;gap:1rem;margin-top:1.5rem}label{display:grid;gap:.4rem;font-weight:650}input,select{box-sizing:border-box;width:100%;padding:.8rem;border:1px solid #aab5c5;border-radius:.55rem;font:inherit}.password{position:relative}.password input{padding-right:4rem}.text-button{position:absolute;right:.5rem;top:.45rem;border:0;background:transparent;color:#2458a6;padding:.4rem}.check{display:flex;align-items:center;font-weight:500}.check input{width:auto}.primary{padding:.85rem;border:0;border-radius:.6rem;background:#2458a6;color:white;font-weight:750;font:inherit;cursor:pointer}.primary:disabled{opacity:.55;cursor:wait}.error{color:#a21c2b}.switch{text-align:center;color:#596579}.switch a{color:#2458a6;font-weight:700}:focus-visible{outline:3px solid #d19100;outline-offset:2px}` })
export class AuthPage {
 private readonly fb = inject(FormBuilder); private readonly auth = inject(AuthService); private readonly router = inject(Router); private readonly route = inject(ActivatedRoute);
 readonly registering = signal(false); readonly showPassword = signal(false); readonly busy = signal(false); readonly error = signal('');
 readonly form = this.fb.group({ name: ['', Validators.required], email: ['', [Validators.required, Validators.email]], password: ['', [Validators.required, Validators.minLength(8)]], confirm: [''], role: ['student' as UserRole], terms: [false], remember: [false] });
 constructor() {
  this.registering.set(this.router.url.startsWith('/signup'));
  if (!this.registering()) { this.form.controls.name.clearValidators(); this.form.controls.name.updateValueAndValidity(); }
 }
 async submit(): Promise<void> {
  if (this.form.invalid) { this.form.markAllAsTouched(); return; }
  const value = this.form.getRawValue();
  if (this.registering() && value.password !== value.confirm) { this.error.set('Passwords do not match.'); return; }
  if (this.registering() && !value.terms) { this.error.set('Please accept the terms to continue.'); return; }
  this.busy.set(true); this.error.set('');
  try { const error = this.registering() ? await this.auth.register(value.name ?? '', value.email ?? '', value.password ?? '', value.role ?? 'student') : await this.auth.login(value.email ?? '', value.password ?? '');
   if (error) this.error.set(error); else { const role = this.auth.profile()?.role; const requested = this.route.snapshot.queryParamMap.get('returnUrl'); const prefix = role === 'teacher' ? '/teacher' : '/student'; const target = requested?.startsWith(prefix) ? requested : prefix; void this.router.navigate([target]); }
  } catch { this.error.set('Unable to access local account storage in this browser.'); } finally { this.busy.set(false); }
 }
 togglePassword(): void { this.showPassword.update((visible) => !visible); }
}
