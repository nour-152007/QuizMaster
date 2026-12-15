import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { LangueSelector } from '../langue-selector/langue-selector';
import { I18nService } from '../../core/services/i18n.service';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-navbar',
  imports: [RouterLink, RouterLinkActive, LangueSelector],
  templateUrl: './navbar.html',
  styleUrl: './navbar.css',
})
export class Navbar {
  readonly auth = inject(AuthService);
  readonly menuOpen = signal(false);

  constructor(readonly i18n: I18nService) {}

  toggleMenu(): void { this.menuOpen.update((open) => !open); }

  closeMenu(): void { this.menuOpen.set(false); }

  logout(): void {
    this.closeMenu();
    this.auth.logout();
  }
}
