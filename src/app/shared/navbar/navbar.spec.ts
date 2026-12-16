import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideRouter } from '@angular/router';
import { AuthService, UserProfile } from '../../core/services/auth.service';
import { I18nService } from '../../core/services/i18n.service';
import { Navbar } from './navbar';

describe('Navbar', () => {
  let fixture: ComponentFixture<Navbar>;
  const profile = signal<UserProfile | null>(null);

  beforeEach(async () => {
    profile.set(null);
    await TestBed.configureTestingModule({
      imports: [Navbar],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { profile: profile.asReadonly(), logout: vi.fn() } },
        { provide: I18nService, useValue: { langue: signal('en'), translate: (key: string) => key } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Navbar);
    fixture.detectChanges();
  });

  it('shows public links and toggles the mobile menu', () => {
    const toggle = fixture.nativeElement.querySelector('.menu-toggle') as HTMLButtonElement;
    expect(fixture.nativeElement.querySelector('a[routerLink="/login"]')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('a[routerLink="/signup"]')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('a[routerLink="/creer"]')).toBeNull();

    toggle.click();
    fixture.detectChanges();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');

    toggle.click();
    fixture.detectChanges();
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
  });

  it('shows role-appropriate links for an authenticated teacher', () => {
    profile.set({ id: 'teacher-1', name: 'Taylor', email: 'taylor@example.com', role: 'teacher', registeredAt: '2026-01-01', teacherApproved: true, approvalStatus: 'approved' });
    fixture.detectChanges();

    expect((fixture.nativeElement.querySelector('.dashboard-link') as HTMLAnchorElement).href).toMatch(/\/teacher$/);
    expect(fixture.nativeElement.querySelector('a[routerLink="/creer"]')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('a[routerLink="/profile"]')?.textContent).toContain('Taylor');
    expect(fixture.nativeElement.querySelector('a[routerLink="/login"]')).toBeNull();
  });

  it('does not expose teacher tools to a student', () => {
    profile.set({ id: 'student-1', name: 'Sam', email: 'sam@example.com', role: 'student', registeredAt: '2026-01-01', teacherApproved: false, approvalStatus: 'not_required' });
    fixture.detectChanges();

    expect((fixture.nativeElement.querySelector('.dashboard-link') as HTMLAnchorElement).href).toMatch(/\/student$/);
    expect(fixture.nativeElement.querySelector('a[routerLink="/creer"]')).toBeNull();
    expect(fixture.nativeElement.querySelector('a[routerLink="/signup"]')).toBeNull();
  });
});
