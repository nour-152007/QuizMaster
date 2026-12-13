import { Component, PLATFORM_ID, effect, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { I18nService } from '../../core/services/i18n.service';
@Component({
  selector: 'app-navbar', imports: [RouterLink, RouterLinkActive],
  template: `<header class="bar"><a class="brand" routerLink="/" [attr.aria-label]="i18n.t('nav.accueil_aria')">QuizMaster</a><nav [attr.aria-label]="i18n.t('nav.menu')"><a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">{{ i18n.t('nav.accueil') }}</a><a routerLink="/catalogue" routerLinkActive="active">{{ i18n.t('nav.catalogue') }}</a><a routerLink="/creer" routerLinkActive="active">{{ i18n.t('nav.creer') }}</a><select class="langue" [attr.aria-label]="i18n.t('nav.langue')" [value]="i18n.langue()" (change)="i18n.changer($any($event.target).value)">@for (l of i18n.langues; track l.code) {<option [value]="l.code">{{ l.nom }}</option>}</select><button type="button" class="theme" (click)="basculer()" [attr.aria-pressed]="sombre()" [attr.aria-label]="i18n.t('nav.theme')">{{ sombre() ? '☀️' : '🌙' }}</button></nav></header>`,
  styles: `:host{display:block;position:sticky;top:0;z-index:2}.bar{min-height:4rem;display:flex;align-items:center;justify-content:space-between;gap:1rem;padding:0 6vw;background:#14213d;color:white}.brand{font-size:1.3rem;font-weight:800;color:white;text-decoration:none}nav{display:flex;align-items:center;gap:1.25rem}nav a{color:#e7ecf5;text-decoration:none;padding:.55rem .7rem;border-radius:.5rem}nav a:hover,nav a:focus-visible,nav a.active{background:#28416e;color:white;outline-offset:3px}.langue,.theme{padding:.4rem .6rem;border:1px solid #3a4f80;border-radius:.5rem;background:#14213d;color:white;font-size:1rem;cursor:pointer}.langue option{background:#14213d;color:white}.theme:hover,.langue:hover{background:#28416e}@media(max-width:560px){.bar{padding:0 1rem;flex-wrap:wrap;padding-block:.5rem}nav{gap:.25rem;flex-wrap:wrap}}`,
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