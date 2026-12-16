import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { ActivatedRouteSnapshot, provideRouter, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { AuthService, UserProfile } from '../services/auth.service';
import { professeurGuard } from './professeur.guard';

describe('professeurGuard', () => {
  const profileState = signal<UserProfile | null>(null);
  const route = {} as ActivatedRouteSnapshot;
  const state = { url: '/creer' } as RouterStateSnapshot;

  beforeEach(() => {
    profileState.set(null);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            profile: profileState.asReadonly(),
            authenticated: () => profileState() !== null,
          },
        },
      ],
    });
  });

  it('redirects unauthenticated users to /login with returnUrl', () => {
    const result = TestBed.runInInjectionContext(() => professeurGuard(route, state));
    const router = TestBed.inject(Router);
    expect(result instanceof UrlTree).toBe(true);
    expect(router.serializeUrl(result as UrlTree)).toBe('/login?returnUrl=%2Fcreer');
  });

  it('redirects students to /acces-refuse', () => {
    profileState.set({
      id: 'stu-1',
      name: 'Youssef Amrani',
      email: 'youssef@example.com',
      role: 'student',
      registeredAt: '2026-01-01',
      teacherApproved: false,
      approvalStatus: 'not_required',
    });

    const result = TestBed.runInInjectionContext(() => professeurGuard(route, state));
    const router = TestBed.inject(Router);
    expect(result instanceof UrlTree).toBe(true);
    expect(router.serializeUrl(result as UrlTree)).toBe('/acces-refuse');
  });

  it('allows authenticated approved teachers', () => {
    profileState.set({
      id: 'prof-1',
      name: 'Manar El Idrissi',
      email: 'manar@example.com',
      role: 'teacher',
      registeredAt: '2026-01-01',
      teacherApproved: true,
      approvalStatus: 'approved',
    });

    const result = TestBed.runInInjectionContext(() => professeurGuard(route, state));
    expect(result).toBe(true);
  });
});
