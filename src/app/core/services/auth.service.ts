import { isPlatformBrowser } from '@angular/common';
import { computed, inject, Injectable, PLATFORM_ID, signal } from '@angular/core';

export type UserRole = 'student' | 'teacher';
export type RegistrationResult =
  | { success: true; status: 'student-created' | 'teacher-created' }
  | { success: false; reason: 'invalid-name' | 'invalid-email' | 'weak-password' | 'email-exists' };

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  teacherApproved: boolean;
  registeredAt?: string;
  approvalStatus?: 'approved' | 'not_required' | 'pending';
}

interface StoredUser extends UserProfile { passwordHash: string; }

export function isValidEmailAddress(email: string): boolean {
  return /^(?!.*\.\.)[^\s@]+@(?!(?:-|.*-$))[^\s@]+\.[A-Za-z]{2,}$/.test(email);
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly profileState = signal<UserProfile | null>(this.readSession());
  readonly profile = this.profileState.asReadonly();
  readonly authenticated = computed(() => this.profileState() !== null);

  async register(name: string, email: string, password: string, role: UserRole): Promise<RegistrationResult> {
    const normalizedName = name.trim();
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedName) return { success: false, reason: 'invalid-name' };
    if (!isValidEmailAddress(normalizedEmail)) return { success: false, reason: 'invalid-email' };
    if (password.length < 8) return { success: false, reason: 'weak-password' };
    const users = this.readUsers();
    if (users.some((user) => user.email === normalizedEmail)) return { success: false, reason: 'email-exists' };
    const profile: UserProfile = { id: `${role}-${crypto.randomUUID()}`, name: normalizedName, email: normalizedEmail, role, teacherApproved: role === 'teacher', registeredAt: new Date().toISOString(), approvalStatus: role === 'teacher' ? 'approved' : 'not_required' };
    users.push({ ...profile, passwordHash: password });
    this.writeUsers(users);
    return { success: true, status: role === 'teacher' ? 'teacher-created' : 'student-created' };
  }

  async login(email: string, password: string, role?: UserRole): Promise<string | null> {
    const user = this.readUsers().find((candidate) => candidate.email.trim().toLowerCase() === email.trim().toLowerCase() && candidate.passwordHash === password);
    if (!user) return 'Adresse e-mail, mot de passe ou rôle incorrect.';
    if (role && user.role !== role) return `This account is registered as a ${user.role === 'student' ? 'student' : 'teacher'}.`;
    const migrated = user.role === 'teacher' && user.approvalStatus !== 'approved' ? { ...user, teacherApproved: true, approvalStatus: 'approved' as const } : user;
    if (migrated !== user) this.writeUsers(this.readUsers().map((candidate) => candidate.id === user.id ? migrated : candidate));
    const { passwordHash: _passwordHash, ...profile } = migrated;
    this.profileState.set(profile);
    this.writeSession(profile);
    return null;
  }

  logout(): void { this.profileState.set(null); if (this.isBrowser) { localStorage.removeItem('quizmaster.session'); localStorage.removeItem('quizmaster.demo-session'); } }
  profileForId(id: string): UserProfile | null { return this.readUsers().find((user) => user.id === id) ?? null; }
  updateProfile(name: string): void {
    const current = this.profileState();
    const normalized = name.trim();
    if (!current || !normalized) return;
    const updated = { ...current, name: normalized };
    this.profileState.set(updated);
    this.writeSession(updated);
    this.writeUsers(this.readUsers().map((user) => user.id === current.id ? { ...user, name: normalized } : user));
  }
  async changePassword(currentPassword: string, nextPassword: string): Promise<boolean> {
    const current = this.profileState();
    if (!current || nextPassword.length < 8) return false;
    const users = this.readUsers();
    const user = users.find((candidate) => candidate.id === current.id);
    if (!user || user.passwordHash !== currentPassword) return false;
    this.writeUsers(users.map((candidate) => candidate.id === current.id ? { ...candidate, passwordHash: nextPassword } : candidate));
    return true;
  }
  private readUsers(): StoredUser[] { if (!this.isBrowser) return []; try { const raw = localStorage.getItem('quizmaster.demo-users') ?? localStorage.getItem('quizmaster.users') ?? '[]'; const parsed = JSON.parse(raw) as Array<Record<string, unknown>>; return parsed.map((user) => ({ ...user, email: String(user['email'] ?? '').trim().toLowerCase(), passwordHash: String(user['passwordHash'] ?? user['password'] ?? '') })) as StoredUser[]; } catch { return []; } }
  private writeUsers(users: StoredUser[]): void { if (this.isBrowser) localStorage.setItem('quizmaster.demo-users', JSON.stringify(users)); }
  private readSession(): UserProfile | null { if (!this.isBrowser) return null; try { return JSON.parse(localStorage.getItem('quizmaster.demo-session') ?? localStorage.getItem('quizmaster.session') ?? 'null') as UserProfile | null; } catch { return null; } }
  private writeSession(profile: UserProfile): void { if (this.isBrowser) localStorage.setItem('quizmaster.demo-session', JSON.stringify(profile)); }
}
