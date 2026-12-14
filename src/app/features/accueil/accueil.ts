import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18nService } from '../../core/services/i18n.service';
@Component({
  selector: 'app-accueil', imports: [RouterLink],
  template: `<section class="hero" aria-labelledby="welcome-title"><p class="eyebrow">{{ i18n.translate('accueil.eyebrow') }}</p><h1 id="welcome-title">{{ i18n.translate('accueil.title') }}</h1><p class="intro">{{ i18n.translate('accueil.description') }}</p><a routerLink="/catalogue" class="button">{{ i18n.translate('accueil.cta') }}</a></section>`,
  styles: `:host{display:block;padding:clamp(2rem,8vw,7rem) 1.25rem;background:var(--qm-bg)}.hero{max-width:900px;margin:auto;text-align:center;padding:clamp(2rem,7vw,5rem);border:1px solid #ffffff35;border-radius:1.5rem;background:linear-gradient(135deg,#14213d,#315ca8);color:white;box-shadow:var(--qm-shadow)}.eyebrow{color:#c9dcff;font-weight:700;text-transform:uppercase;letter-spacing:.08em}h1{font-size:clamp(2rem,6vw,3.8rem);margin:.5rem 0 1rem}.intro{max-width:600px;margin:0 auto 2rem;color:#edf3ff;font-size:1.15rem;line-height:1.6}.button{display:inline-block;padding:.85rem 1.25rem;border-radius:.7rem;background:white;color:#14213d;font-weight:800;text-decoration:none;transition:transform .18s ease,box-shadow .18s ease}.button:hover{transform:translateY(-2px);box-shadow:0 8px 20px #0003}.button:focus-visible{outline:3px solid #f4bd50;outline-offset:3px}`,
})
export class Accueil { readonly i18n = inject(I18nService); }
