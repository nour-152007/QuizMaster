import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18nService } from '../../core/services/i18n.service';

@Component({
  selector: 'app-accueil',
  imports: [RouterLink],
  template: `<section class="hero" aria-labelledby="welcome-title"><p class="eyebrow">{{ i18n.t('accueil.surtitre') }}</p><h1 id="welcome-title">{{ i18n.t('accueil.titre') }}</h1><p class="intro">{{ i18n.t('accueil.sous_titre') }}</p><a routerLink="/catalogue" class="button">{{ i18n.t('accueil.bouton') }}</a></section>`,
  styles: `
    :host {
      display: block;
      padding: clamp(2rem, 8vw, 6rem) 1.25rem;
      font-family: 'Inter', 'Segoe UI', system-ui, -apple-system, Roboto, Arial, sans-serif;
    }

    .hero {
      position: relative;
      overflow: hidden;
      max-width: 860px;
      margin: auto;
      padding: clamp(2.5rem, 7vw, 5rem) clamp(1.5rem, 5vw, 4rem);
      border-radius: 28px;
      text-align: center;
      color: white;
      background:
        radial-gradient(circle at 15% 10%, rgba(59, 157, 255, 0.45), transparent 45%),
        radial-gradient(circle at 90% 95%, rgba(124, 92, 255, 0.4), transparent 45%),
        linear-gradient(135deg, #0b1530, #1b3a7a 60%, #2f6fe0);
      box-shadow: 0 24px 60px rgba(20, 33, 61, 0.28);
    }

    .eyebrow {
      display: inline-block;
      margin: 0;
      padding: 0.45rem 1rem;
      border: 1px solid rgba(255, 255, 255, 0.28);
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.12);
      color: #dbe6fa;
      font-size: 0.8rem;
      font-weight: 600;
      letter-spacing: 0.12em;
      text-transform: uppercase;
    }

    h1 {
      margin: 1.2rem 0 1rem;
      font-size: clamp(2.2rem, 6.5vw, 4rem);
      font-weight: 800;
      line-height: 1.1;
      letter-spacing: -0.02em;
      background: linear-gradient(180deg, #ffffff 30%, #a9c8ff);
      -webkit-background-clip: text;
      background-clip: text;
      color: transparent;
    }

    .intro {
      max-width: 580px;
      margin: 0 auto 2.2rem;
      color: #dbe6fa;
      font-size: clamp(1rem, 2.2vw, 1.2rem);
      font-weight: 400;
      line-height: 1.7;
    }

    .button {
      display: inline-block;
      padding: 0.95rem 1.8rem;
      border-radius: 14px;
      background: white;
      color: #14213d;
      font-weight: 700;
      letter-spacing: 0.01em;
      text-decoration: none;
      box-shadow: 0 10px 24px rgba(0, 0, 0, 0.22);
      transition: transform 0.15s ease, box-shadow 0.15s ease;
    }

    .button:hover {
      transform: translateY(-3px);
      box-shadow: 0 14px 30px rgba(0, 0, 0, 0.28);
    }

    .button:focus-visible {
      outline: 3px solid #f4bd50;
      outline-offset: 3px;
    }

    :host-context([dir='rtl']) h1,
    :host-context([dir='rtl']) .eyebrow {
      letter-spacing: 0;
    }

    @media (prefers-reduced-motion: reduce) {
      .button { transition: none; }
    }
  `,
})
export class Accueil {
  readonly i18n = inject(I18nService);
}