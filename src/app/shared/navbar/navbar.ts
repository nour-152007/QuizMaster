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
  readonly sombre = signal(this.isBrowser && this.readInitialTheme());

  constructor() {
    effect(() => {
      const active = this.sombre();
      if (!this.isBrowser) return;
      document.body.classList.toggle('sombre', active);
      document.documentElement.classList.toggle('dark-mode', active);
      try { localStorage.setItem('quizmaster.theme', active ? 'dark' : 'light'); } catch { /* Optional preference. */ }
    });
  }

  toggleMenu(): void { this.menuOpen.update((open) => !open); }
  closeMenu(): void { this.menuOpen.set(false); }
  basculer(): void { this.sombre.update((active) => !active); }
  logout(): void { this.auth.logout(); this.closeMenu(); }

  private readInitialTheme(): boolean {
    if (!this.isBrowser) return false;
    try { return localStorage.getItem('quizmaster.theme') === 'dark' || localStorage.getItem('theme') === 'sombre'; }
    catch { return false; }
  }
}
