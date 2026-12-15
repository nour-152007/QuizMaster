import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from './auth.service';

describe('AuthService registration', () => {
  let auth: AuthService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    auth = TestBed.inject(AuthService);
  });

  afterEach(() => localStorage.clear());

  it('creates a student with normalized email and allows login', async () => {
    const created = await auth.register('  New Student ', '  Learner@Example.com  ', 'long-password', 'student');
    expect(created).toEqual({ success: true, status: 'student-created' });
    const saved = JSON.parse(localStorage.getItem('quizmaster.demo-users') ?? '[]') as Array<Record<string, unknown>>;
    expect(saved).toHaveLength(1);
    expect(saved[0]['email']).toBe('learner@example.com');
    expect(saved[0]['approvalStatus']).toBe('not_required');

    expect(await auth.login(' LEARNER@example.com ', 'long-password')).toBeNull();
    expect(auth.profile()?.email).toBe('learner@example.com');
    expect(localStorage.getItem('quizmaster.demo-session')).not.toContain('passwordHash');
  });

  it('creates a professor account and allows immediate login without approval', async () => {
    const created = await auth.register('Teacher', 'teacher@example.com', 'long-password', 'teacher');
    expect(created).toEqual({ success: true, status: 'teacher-created' });

    const saved = JSON.parse(localStorage.getItem('quizmaster.demo-users') ?? '[]') as Array<Record<string, unknown>>;
    expect(saved[0]['role']).toBe('teacher');
    expect(saved[0]['approvalStatus']).toBe('approved');
    expect(saved[0]['teacherApproved']).toBe(true);
    expect(await auth.login('teacher@example.com', 'long-password', 'teacher')).toBeNull();
    expect(auth.profile()?.role).toBe('teacher');
  });

  it('rejects an existing address across role and case differences', async () => {
    await auth.register('Student', 'same@example.com', 'long-password', 'student');
    const duplicate = await auth.register('Teacher', ' SAME@EXAMPLE.COM ', 'long-password', 'teacher');

    expect(duplicate).toEqual({ success: false, reason: 'email-exists' });
    expect(JSON.parse(localStorage.getItem('quizmaster.demo-users') ?? '[]')).toHaveLength(1);
  });

  it('matches legacy stored email values with spaces and mixed case', async () => {
    localStorage.setItem('quizmaster.demo-users', JSON.stringify([{
      id: 'legacy', name: 'Legacy', email: '  PERSON@Example.com ', role: 'student',
      registeredAt: '2025-01-01', teacherApproved: true, passwordHash: 'legacy-hash',
    }]));

    const duplicate = await auth.register('Another', 'person@example.com', 'long-password', 'teacher');
    expect(duplicate).toEqual({ success: false, reason: 'email-exists' });
  });

  it('normalizes accidental spaces for new account login', async () => {
    await auth.register('Student', '  spaced@example.com  ', 'long-password', 'student');
    expect(await auth.login(' spaced@example.com ', 'long-password')).toBeNull();
  });

  it('restores the saved session after service recreation and logs out cleanly', async () => {
    await auth.register('Student', 'session@example.com', 'long-password', 'student');
    expect(await auth.login('session@example.com', 'long-password', 'student')).toBeNull();
    expect(localStorage.getItem('quizmaster.demo-session')).toContain('student');

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    auth = TestBed.inject(AuthService);
    expect(auth.profile()?.role).toBe('student');

    auth.logout();
    expect(auth.profile()).toBeNull();
    expect(localStorage.getItem('quizmaster.demo-session')).toBeNull();
  });

  it('rejects a login role that does not match the saved account', async () => {
    await auth.register('Student', 'role@example.com', 'long-password', 'student');
    expect(await auth.login('role@example.com', 'long-password', 'teacher')).toContain('registered as a student');
    expect(auth.profile()).toBeNull();
  });

  it('rejects malformed email addresses and weak passwords', async () => {
    for (const email of ['example', 'example@', '@gmail.com', 'example@gmail', 'example..com', 'person..name@gmail.com', 'person@-invalid.com']) {
      expect(await auth.register('Name', email, 'long-password', 'student')).toEqual({ success: false, reason: 'invalid-email' });
    }
    expect(await auth.register('Name', 'valid@example.com', 'short', 'student')).toEqual({ success: false, reason: 'weak-password' });
  });

  it('migrates previously pending teacher accounts on successful credential login', async () => {
    await auth.register('Teacher', 'migrate@example.com', 'long-password', 'teacher');
    const saved = JSON.parse(localStorage.getItem('quizmaster.demo-users') ?? '[]') as Array<Record<string, unknown>>;
    saved[0]['teacherApproved'] = false;
    saved[0]['approvalStatus'] = 'pending';
    localStorage.setItem('quizmaster.demo-users', JSON.stringify(saved));

    expect(await auth.login('migrate@example.com', 'long-password', 'teacher')).toBeNull();
    expect(auth.profile()?.teacherApproved).toBe(true);
    expect(auth.profile()?.approvalStatus).toBe('approved');
    const migrated = JSON.parse(localStorage.getItem('quizmaster.demo-users') ?? '[]') as Array<Record<string, unknown>>;
    expect(migrated[0]['approvalStatus']).toBe('approved');
    expect(migrated[0]['teacherApproved']).toBe(true);
  });

  it('allows a teacher whose stored approval status is approved to log in', async () => {
    await auth.register('Teacher', 'approved@example.com', 'long-password', 'teacher');
    const saved = JSON.parse(localStorage.getItem('quizmaster.demo-users') ?? '[]') as Array<Record<string, unknown>>;
    saved[0]['approvalStatus'] = 'approved';
    localStorage.setItem('quizmaster.demo-users', JSON.stringify(saved));

    expect(await auth.login('approved@example.com', 'long-password')).toBeNull();
    expect(auth.profile()?.approvalStatus).toBe('approved');
    expect(auth.profile()?.teacherApproved).toBe(true);
  });
});
