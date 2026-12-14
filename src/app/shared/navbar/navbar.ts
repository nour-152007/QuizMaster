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