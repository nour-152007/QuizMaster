import { computed, inject, Injectable, PLATFORM_ID, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Router } from '@angular/router';

export type UserRole = 'student' | 'teacher';
export type TeacherApprovalStatus = 'not_required' | 'approved';
export interface UserProfile { id: string; name: string; email: string; role: UserRole; registeredAt: string; teacherApproved: boolean; approvalStatus: TeacherApprovalStatus; }
interface StoredUser extends UserProfile { passwordHash: string; }
export type RegistrationResult =
  | { success: true; status: 'student-created' | 'teacher-created' }
  | { success: false; reason: 'invalid-email' | 'weak-password' | 'email-exists' | 'invalid-name' };

export function isValidEmailAddress(value: string): boolean {
  const email = value.trim().toLowerCase();
  if (email.length > 254 || /\s/.test(email)) return false;
  const parts = email.split('@');
  if (parts.length !== 2) return false;
  const [local, domain] = parts;
  if (local.length < 1 || local.length > 64 || local.startsWith('.') || local.endsWith('.') || local.includes('..')) return false;
  if (!/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/i.test(local)) return false;
  const labels = domain.split('.');
  if (labels.length < 2 || labels.some((label) =>
    label.length < 1 || label.length > 63 || !/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i.test(label),
  )) return false;
  return /^[a-z]{2,63}$/i.test(labels[labels.length - 1]);
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly router = inject(Router);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly usersKey = 'quizmaster.demo-users';
  private readonly sessionKey = 'quizmaster.demo-session';
  private readonly profileState = signal<UserProfile | null>(this.readSession());
  readonly profile = this.profileState.asReadonly();
  readonly authenticated = computed(() => this.profileState() !== null);

  async register(name: string, email: string, password: string, role: UserRole): Promise<RegistrationResult> {
    const normalizedName = name.trim();
    const normalizedEmail = this.normalizeEmail(email);
    if (!normalizedName) return { success: false, reason: 'invalid-name' };
    if (!isValidEmailAddress(normalizedEmail)) return { success: false, reason: 'invalid-email' };
    if (password.length < 8) return { success: false, reason: 'weak-password' };
    if (this.users().some((user) => this.normalizeEmail(user.email) === normalizedEmail)) {
      return { success: false, reason: 'email-exists' };
    }

    const teacherApproved = true;
    const profile: UserProfile = {
      id: crypto.randomUUID(), name: normalizedName, email: normalizedEmail, role,
      registeredAt: new Date().toISOString(), teacherApproved,
      approvalStatus: role === 'teacher' ? 'approved' : 'not_required',
    };
    const passwordHash = await this.hash(password);

    // Re-read after the async hash so overlapping submissions in this browser cannot overwrite one another.
    const latestUsers = this.users();
    if (latestUsers.some((user) => this.normalizeEmail(user.email) === normalizedEmail)) {
      return { success: false, reason: 'email-exists' };
    }
    latestUsers.push({ ...profile, passwordHash });
    this.saveUsers(latestUsers);

    return { success: true, status: role === 'teacher' ? 'teacher-created' : 'student-created' };
  }

  async login(email: string, password: string, role?: UserRole): Promise<string | null> {
    const normalizedEmail = this.normalizeEmail(email);
    if (!isValidEmailAddress(normalizedEmail)) return 'Enter a valid email address.';
    const user = this.users().find((candidate) => this.normalizeEmail(candidate.email) === normalizedEmail);
    if (!user || user.passwordHash !== await this.hash(password)) return 'Email or password is incorrect.';
    if (role && user.role !== role) return `This account is registered as a ${user.role}.`;
    const normalizedUser: StoredUser = {
      ...user,
      teacherApproved: true,
      approvalStatus: user.role === 'teacher' ? 'approved' : 'not_required',
    };
    this.saveUsers(this.users().map((candidate) => candidate.id === user.id ? normalizedUser : candidate));
    this.startSession(this.toProfile(normalizedUser));
    return null;
  }

  updateProfile(name: string): void {
    const profile = this.profileState();
    const normalizedName = name.trim();
    if (!profile || !normalizedName) return;
    const updated = { ...profile, name: normalizedName };
    this.saveUsers(this.users().map((user) => user.id === profile.id ? { ...user, name: updated.name } : user));
    this.startSession(updated);
  }

  profileForId(id: string): UserProfile | undefined {
    const user = this.users().find((candidate) => candidate.id === id);
    return user ? this.toProfile(user) : undefined;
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
  private normalizeEmail(email: string): string { return email.trim().toLowerCase(); }
  private toProfile(user: StoredUser): UserProfile {
    const teacherApproved = true;
    return {
      id: user.id,
      name: user.name,
      email: this.normalizeEmail(user.email),
      role: user.role,
      registeredAt: user.registeredAt,
      teacherApproved,
      approvalStatus: user.role === 'teacher' ? 'approved' : 'not_required',
    };
  }
  private users(): StoredUser[] {
    if (!this.browser) return [];
    try { const value: unknown = JSON.parse(localStorage.getItem(this.usersKey) ?? '[]'); return Array.isArray(value) ? value as StoredUser[] : []; } catch { return []; }
  }
  private saveUsers(users: StoredUser[]): void { if (this.browser) localStorage.setItem(this.usersKey, JSON.stringify(users)); }
  private readSession(): UserProfile | null {
    if (!this.browser) return null;
    try {
      const value: unknown = JSON.parse(localStorage.getItem(this.sessionKey) ?? 'null');
      if (!value || typeof value !== 'object') return null;
      const session = value as Partial<UserProfile>;
      if (typeof session.id !== 'string' || typeof session.name !== 'string' || typeof session.email !== 'string' || (session.role !== 'student' && session.role !== 'teacher')) return null;
      const teacherApproved = true;
      return { id: session.id, name: session.name, email: this.normalizeEmail(session.email), role: session.role, registeredAt: typeof session.registeredAt === 'string' ? session.registeredAt : '', teacherApproved, approvalStatus: session.role === 'teacher' ? 'approved' : 'not_required' };
    } catch { return null; }
  }
  private async hash(value: string): Promise<string> {
    const bytes = new TextEncoder().encode(value);
    const key = await crypto.subtle.importKey('raw', bytes, 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: new TextEncoder().encode('quizmaster-local-demo'), iterations: 100000, hash: 'SHA-256' }, key, 256);
    return Array.from(new Uint8Array(bits), (byte) => byte.toString(16).padStart(2, '0')).join('');
  }
}
