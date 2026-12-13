import { Component } from '@angular/core';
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
  constructor(readonly i18n: I18nService) {}
}
