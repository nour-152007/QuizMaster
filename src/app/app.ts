import { Component, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { Navbar } from './shared/navbar/navbar';
@Component({ imports: [RouterOutlet, Navbar], selector: 'app-root', styleUrl: './app.scss', templateUrl: './app.html' })
export class App {
  private readonly router = inject(Router);
  readonly evaluationEnCours = signal(this.router.url.startsWith('/quiz/'));

  constructor() {
    this.router.events.pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => this.evaluationEnCours.set(event.urlAfterRedirects.startsWith('/quiz/')));
  }
}
