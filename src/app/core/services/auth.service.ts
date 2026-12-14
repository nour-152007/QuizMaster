import { computed, inject, Injectable, PLATFORM_ID, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Router } from '@angular/router';

export type UserRole = 'student' | 'teacher';
export interface UserProfile { id: string; name: string; email: string; role: UserRole; registeredAt: string; teacherApproved: boolean; }
interface StoredUser extends UserProfile { passwordHash: string; }

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly router = inject(Router);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly usersKey = 'quizmaster.demo-users';
  private readonly sessionKey = 'quizmaster.demo-session';
  private readonly profileState = signal<UserProfile | null>(this.readSession());
  readonly profile = this.profileState.asReadonly();
  readonly authenticated = computed(() => this.profileState() !== null);

  async register(name: string, email: string, password: string, role: UserRole): Promise<string | null> {
    const users = this.users();
    const normalizedEmail = email.trim().toLowerCase();
    if (users.some((user) => user.email === normalizedEmail)) return 'An account with this email already exists.';
    const profile: UserProfile = { id: crypto.randomUUID(), name: name.trim(), email: normalizedEmail, role, registeredAt: new Date().toISOString(), teacherApproved: role === 'student' };
    users.push({ ...profile, passwordHash: await this.hash(password) });
    this.saveUsers(users);
    if (role === 'teacher') return 'Teacher registration submitted. Your account is pending approval.';
    this.startSession(profile);
    return null;
  }

  async login(email: string, password: string): Promise<string | null> {
    const user = this.users().find((candidate) => candidate.email === email.trim().toLowerCase());
    if (!user || user.passwordHash !== await this.hash(password)) return 'Email or password is incorrect.';
    if (user.role === 'teacher' && !user.teacherApproved) return 'Your teacher account is awaiting approval.';
    this.startSession(user);
    return null;
  }

  updateProfile(name: string): void {
    const profile = this.profileState();
    if (!profile) return;
    const updated = { ...profile, name: name.trim() };
    this.saveUsers(this.users().map((user) => user.id === profile.id ? { ...user, name: updated.name } : user));
    this.startSession(updated);
  }

  async changePassword(current: string, next: string): Promise<boolean> {
    const profile = this.profileState();
    if (!profile) return false;
    const users = this.users();
    const user = users.find((candidate) => candidate.id === profile.id);
    if (!user || user.passwordHash !== await this.hash(current)) return false;
    user.passwordHash = await this.hash(next);
    this.saveUsers(users);
    return true;
  }

  logout(): void {
    if (this.browser) localStorage.removeItem(this.sessionKey);
    this.profileState.set(null);
    void this.router.navigate(['/']);
  }

  private startSession(profile: UserProfile): void {
    this.profileState.set(profile);
    if (this.browser) localStorage.setItem(this.sessionKey, JSON.stringify(profile));
  }
  private users(): StoredUser[] {
    if (!this.browser) return [];
    try { const value: unknown = JSON.parse(localStorage.getItem(this.usersKey) ?? '[]'); return Array.isArray(value) ? value as StoredUser[] : []; } catch { return []; }
  }
  private saveUsers(users: StoredUser[]): void { if (this.browser) localStorage.setItem(this.usersKey, JSON.stringify(users)); }
  private readSession(): UserProfile | null {
    if (!this.browser) return null;
    try { const value: unknown = JSON.parse(localStorage.getItem(this.sessionKey) ?? 'null'); return value && typeof value === 'object' ? value as UserProfile : null; } catch { return null; }
  }
  private async hash(value: string): Promise<string> {
    const bytes = new TextEncoder().encode(value);
    const key = await crypto.subtle.importKey('raw', bytes, 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: new TextEncoder().encode('quizmaster-local-demo'), iterations: 100000, hash: 'SHA-256' }, key, 256);
    return Array.from(new Uint8Array(bits), (byte) => byte.toString(16).padStart(2, '0')).join('');
  }
}
