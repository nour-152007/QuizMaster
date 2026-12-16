import { isPlatformBrowser, NgOptimizedImage } from '@angular/common';
import { Component, PLATFORM_ID, effect, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { I18nService } from '../../core/services/i18n.service';
import { LangueSelector } from '../langue-selector/langue-selector';

@Component({
  selector: 'app-navbar',
  imports: [RouterLink, RouterLinkActive, LangueSelector, NgOptimizedImage],
  templateUrl: './navbar.html',
  styleUrl: './navbar.css',
})
export class Navbar {
  readonly auth = inject(AuthService);
  readonly i18n = inject(I18nService);
  readonly menuOpen = signal(false);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  readonly darkMode = signal(this.readInitialTheme());

  constructor() {
    effect(() => {
      if (!this.isBrowser) return;
      const dark = this.darkMode();
      document.body.classList.toggle('sombre', dark);
      document.documentElement.classList.toggle('dark-mode', dark);
      try { localStorage.setItem('quizmaster.theme', dark ? 'dark' : 'light'); } catch { /* Theme preference is optional. */ }
    });
  }

  toggleMenu(): void { this.menuOpen.update((open) => !open); }
  closeMenu(): void { this.menuOpen.set(false); }
  toggleTheme(): void { this.darkMode.update((dark) => !dark); }

  logout(): void {
    this.closeMenu();
    this.auth.logout();
  }

  private readInitialTheme(): boolean {
    if (!this.isBrowser) return false;
    try { return localStorage.getItem('quizmaster.theme') === 'dark' || localStorage.getItem('theme') === 'sombre'; }
    catch { return false; }
  }
}
