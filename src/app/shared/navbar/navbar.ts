import { Component, PLATFORM_ID, effect, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { LangueSelector } from '../langue-selector/langue-selector';
import { I18nService } from '../../core/services/i18n.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, LangueSelector],
  templateUrl: './navbar.html',
  styleUrl: './navbar.css',
})
export class Navbar {
feature/quiz-creation
  readonly i18n = inject(I18nService);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  readonly sombre = signal(this.isBrowser && localStorage.getItem('theme') === 'sombre');

  constructor() {
    effect(() => {
      const actif = this.sombre();
      if (!this.isBrowser) return;
      document.body.classList.toggle('sombre', actif);
      localStorage.setItem('theme', actif ? 'sombre' : 'clair');
    });
  }

  basculer() {
    this.sombre.update((v) => !v);
  }
}

  constructor(readonly i18n: I18nService) {}

  darkMode = this.readDarkMode();

  toggleTheme(): void {
    this.darkMode = !this.darkMode;
    document.documentElement.classList.toggle('dark-mode', this.darkMode);
    try {
      localStorage.setItem('quizmaster.theme', this.darkMode ? 'dark' : 'light');
    } catch (error) {
      console.warn('Could not save the theme preference:', error);
    }
  }

  private readDarkMode(): boolean {
    if (typeof localStorage === 'undefined') return false;
    try {
      const isDark = localStorage.getItem('quizmaster.theme') === 'dark';
      if (isDark) document.documentElement.classList.add('dark-mode');
      return isDark;
    } catch {
      return false;
    }
  }
}
 main
