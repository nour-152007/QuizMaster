import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
@Component({
  selector: 'app-navbar', imports: [RouterLink, RouterLinkActive],
  template: `<header class="bar"><a class="brand" routerLink="/" aria-label="QuizMaster, accueil">QuizMaster</a><nav aria-label="Navigation principale"><a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">Accueil</a><a routerLink="/catalogue" routerLinkActive="active">Catalogue</a></nav></header>`,
  styles: `:host{display:block;position:sticky;top:0;z-index:2}.bar{min-height:4rem;display:flex;align-items:center;justify-content:space-between;gap:1rem;padding:0 6vw;background:#14213d;color:white}.brand{font-size:1.3rem;font-weight:800;color:white;text-decoration:none}nav{display:flex;gap:1.25rem}nav a{color:#e7ecf5;text-decoration:none;padding:.55rem .7rem;border-radius:.5rem}nav a:hover,nav a:focus-visible,nav a.active{background:#28416e;color:white;outline-offset:3px}@media(max-width:480px){.bar{padding:0 1rem}nav{gap:.25rem}}`,
})
export class Navbar {}
