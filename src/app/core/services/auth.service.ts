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

interface StoredUser extends UserProfile { password: string; }

export function isValidEmailAddress(email: string): boolean { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email); }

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
    const profile: UserProfile = { id: `${role}-${crypto.randomUUID()}`, name: normalizedName, email: normalizedEmail, role, teacherApproved: role === 'teacher' };
    users.push({ ...profile, password });
    this.writeUsers(users);
    return { success: true, status: role === 'teacher' ? 'teacher-created' : 'student-created' };
  }

  async login(email: string, password: string, role: UserRole): Promise<string | null> {
    const user = this.readUsers().find((candidate) => candidate.email === email.trim().toLowerCase() && candidate.password === password);
    if (!user) return 'Adresse e-mail, mot de passe ou rôle incorrect.';
    if (user.role !== role) return 'Le rôle sélectionné ne correspond pas à ce compte.';
    const { password: _password, ...profile } = user;
    this.profileState.set(profile);
    this.writeSession(profile);
    return null;
  }

  logout(): void { this.profileState.set(null); if (this.isBrowser) localStorage.removeItem('quizmaster.session'); }
  private readUsers(): StoredUser[] { if (!this.isBrowser) return []; try { return JSON.parse(localStorage.getItem('quizmaster.users') ?? '[]') as StoredUser[]; } catch { return []; } }
  private writeUsers(users: StoredUser[]): void { if (this.isBrowser) localStorage.setItem('quizmaster.users', JSON.stringify(users)); }
  private readSession(): UserProfile | null { if (!this.isBrowser) return null; try { return JSON.parse(localStorage.getItem('quizmaster.session') ?? 'null') as UserProfile | null; } catch { return null; } }
  private writeSession(profile: UserProfile): void { if (this.isBrowser) localStorage.setItem('quizmaster.session', JSON.stringify(profile)); }
}
