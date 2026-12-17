import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { AuthPage } from './auth-page';

describe('AuthPage role redirects', () => {
  let auth: AuthService;
  let router: Router;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [AuthPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    auth = TestBed.inject(AuthService);
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
  });

  afterEach(() => localStorage.clear());

  it('redirects a professor to the professor dashboard', async () => {
    await auth.register('Professor', 'professor@example.com', 'long-password', 'teacher');
    const fixture = TestBed.createComponent(AuthPage);
    const page = fixture.componentInstance;
    page.form.controls.email.setValue(' PROFESSOR@EXAMPLE.COM ');
    page.form.controls.password.setValue('long-password');
    page.form.controls.role.setValue('teacher');

    await page.submit();

    expect(auth.profile()?.role).toBe('teacher');
    expect(router.navigateByUrl).toHaveBeenCalledWith('/professeur/dashboard');
  });

  it('redirects a student to the student dashboard', async () => {
    await auth.register('Student', 'student@example.com', 'long-password', 'student');
    const fixture = TestBed.createComponent(AuthPage);
    const page = fixture.componentInstance;
    page.form.controls.email.setValue('STUDENT@example.com');
    page.form.controls.password.setValue('long-password');
    page.form.controls.role.setValue('student');

    await page.submit();

    expect(auth.profile()?.role).toBe('student');
    expect(router.navigateByUrl).toHaveBeenCalledWith('/etudiant/dashboard');
  });
});
