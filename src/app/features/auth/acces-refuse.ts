import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-acces-refuse',
  imports: [RouterLink],
  template: `
    <section class="acces-refuse" aria-labelledby="acces-refuse-titre" role="alert">
      <div class="carte">
        <span class="badge-lock" aria-hidden="true">🔒</span>
        <p class="eyebrow">ACCÈS RESTREINT</p>
        <h1 id="acces-refuse-titre">Accès refusé</h1>
        <p class="message">
          Espace réservé aux enseignants. Vous n'avez pas l'autorisation d'accéder à cette page.
        </p>
        <div class="actions">
          <a class="bouton principal" [routerLink]="retourLien()">
            {{ estConnecte() ? 'Retour au tableau de bord' : 'Se connecter' }}
          </a>
          <a class="bouton secondaire" routerLink="/catalogue">Explorer le catalogue</a>
        </div>
      </div>
    </section>
  `,
  styles: `
    :host {
      display: grid;
      min-height: calc(100vh - 4.5rem);
      place-items: center;
      padding: 2rem 1rem;
      background: linear-gradient(135deg, #f3f7ff 0%, #e7f0ff 100%);
    }
    .carte {
      width: min(100%, 34rem);
      padding: clamp(1.75rem, 4vw, 2.75rem);
      border: 1px solid #d6e2f3;
      border-radius: 22px;
      background: #ffffff;
      box-shadow: 0 20px 50px rgba(20, 33, 61, 0.1);
      text-align: center;
      animation: fadeSlideUp 420ms ease both;
    }
    .badge-lock {
      display: grid;
      place-items: center;
      width: 4rem;
      height: 4rem;
      margin: 0 auto 1rem;
      border-radius: 18px;
      background: #fff1f2;
      font-size: 1.75rem;
    }
    .eyebrow {
      margin: 0 0 0.4rem;
      color: #b4232f;
      font-size: 0.76rem;
      font-weight: 800;
      letter-spacing: 0.1em;
    }
    h1 {
      margin: 0 0 0.75rem;
      color: #14213d;
      font-size: clamp(1.6rem, 3.5vw, 2.1rem);
    }
    .message {
      margin: 0 0 1.6rem;
      color: #4f5d75;
      font-size: 1rem;
      line-height: 1.6;
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 0.75rem;
    }
    .bouton {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-height: 46px;
      padding: 0.7rem 1.25rem;
      border-radius: 12px;
      font-weight: 700;
      text-decoration: none;
      transition: transform 180ms ease, box-shadow 180ms ease;
    }
    .bouton:hover {
      transform: translateY(-2px);
      box-shadow: 0 10px 22px rgba(20, 33, 61, 0.14);
    }
    .principal {
      background: linear-gradient(135deg, #14213d, #2457a7);
      color: #ffffff;
    }
    .secondaire {
      border: 1px solid #d6deeb;
      background: #f8faff;
      color: #14213d;
    }
    @keyframes fadeSlideUp {
      from { opacity: 0; transform: translateY(14px); }
      to { opacity: 1; transform: translateY(0); }
    }
  `,
})
export class AccesRefuse {
  private readonly auth = inject(AuthService);
  readonly estConnecte = computed(() => this.auth.authenticated());
  readonly retourLien = computed(() => {
    const role = this.auth.profile()?.role;
    if (role === 'teacher') return '/professeur/dashboard';
    if (role === 'student') return '/etudiant/dashboard';
    return '/login';
  });
}
