import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
@Component({
  selector: 'app-accueil', imports: [RouterLink],
  template: `<section class="hero" aria-labelledby="welcome-title"><p class="eyebrow">Apprendre en s’amusant</p><h1 id="welcome-title">Bienvenue sur QuizMaster</h1><p class="intro">Choisis un thème, réponds aux questions et mesure tes connaissances.</p><a routerLink="/catalogue" class="button">Découvrir les quiz</a></section>`,
  styles: `:host{display:block;padding:clamp(2rem,8vw,7rem) 1.25rem}.hero{max-width:820px;margin:auto;text-align:center;padding:clamp(2rem,7vw,5rem);border-radius:1.5rem;background:linear-gradient(135deg,#14213d,#315ca8);color:white}.eyebrow{color:#c9dcff;font-weight:700;text-transform:uppercase;letter-spacing:.08em}h1{font-size:clamp(2rem,6vw,3.8rem);margin:.5rem 0 1rem}.intro{max-width:600px;margin:0 auto 2rem;color:#edf3ff;font-size:1.15rem;line-height:1.6}.button{display:inline-block;padding:.85rem 1.25rem;border-radius:.7rem;background:white;color:#14213d;font-weight:800;text-decoration:none}.button:focus-visible{outline:3px solid #f4bd50;outline-offset:3px}`,
})
export class Accueil {}
