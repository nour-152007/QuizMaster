import { Component, PLATFORM_ID, effect, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { LangueSelector } from '../langue-selector/langue-selector';
import { I18nService } from '../../core/services/i18n.service';
import { ProfilService } from '../../core/services/profil.service';

@Component({
  selector: 'app-navbar',
  imports: [RouterLink, RouterLinkActive, LangueSelector],
  templateUrl: './navbar.html',
  styleUrl: './navbar.css',
})
export class Navbar {
  readonly i18n = inject(I18nService);
  readonly profil = inject(ProfilService);

  changerRole(event: Event): void {
    const role = (event.target as HTMLSelectElement).value;
    if (role === 'etudiant' || role === 'professeur') this.profil.changerRole(role);
  }
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  readonly sombre = signal(this.isBrowser && this.readInitialTheme());
  darkMode = this.sombre();

  constructor() {
    effect(() => {
      const actif = this.sombre();
      this.darkMode = actif;
      if (!this.isBrowser) return;

      document.body.classList.toggle('sombre', actif);
      document.documentElement.classList.toggle('dark-mode', actif);
      try {
        localStorage.setItem('theme', actif ? 'sombre' : 'clair');
        localStorage.setItem('quizmaster.theme', actif ? 'dark' : 'light');
      } catch (error) {
        console.warn('Could not save the theme preference:', error);
      }
    });
  }

  basculer(): void {
    this.sombre.update((v) => !v);
  }

  toggleTheme(): void {
    this.basculer();
  }

  private readInitialTheme(): boolean {
    if (typeof localStorage === 'undefined') return false;
    try {
      return (
        localStorage.getItem('theme') === 'sombre' ||
        localStorage.getItem('quizmaster.theme') === 'dark'
      );
    } catch {
      return false;
    }
  }
}
