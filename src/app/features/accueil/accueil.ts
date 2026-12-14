import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18nService } from '../../core/services/i18n.service';

@Component({
  selector: 'app-accueil',
  imports: [RouterLink],
  template: `<section class="hero" aria-labelledby="welcome-title"><p class="eyebrow">{{ i18n.t('accueil.surtitre') }}</p><h1 id="welcome-title">{{ i18n.t('accueil.titre') }}</h1><p class="intro">{{ i18n.t('accueil.sous_titre') }}</p><a routerLink="/catalogue" class="button">{{ i18n.t('accueil.bouton') }}</a></section>`,
  styles: `:host{display:block;padding:clamp(2rem,8vw,7rem) 1.25rem}.hero{position:relative;isolation:isolate;overflow:hidden;max-width:980px;margin:auto;padding:clamp(2.5rem,8vw,6rem) clamp(1.5rem,7vw,6rem);border-radius:2rem;background:linear-gradient(135deg,#18223d 0%,#3e3aa0 58%,#18b6a4 140%);color:white;box-shadow:0 2rem 4rem rgba(54,52,139,.2)}.hero::after{content:'';position:absolute;z-index:-1;width:22rem;height:22rem;right:-8rem;bottom:-11rem;border:3rem solid rgba(255,255,255,.09);border-radius:50%}.hero::before{content:'';position:absolute;z-index:-1;width:8rem;height:8rem;left:-2rem;top:-2rem;border-radius:2rem;transform:rotate(25deg);background:rgba(255,255,255,.08)}.eyebrow{color:#a9fff2;font-size:.8rem;font-weight:800;text-transform:uppercase;letter-spacing:.14em}.hero h1{max-width:700px;margin:.65rem auto 1rem;font-size:clamp(2.5rem,7vw,5.2rem);line-height:1.02;letter-spacing:-.055em}.intro{max-width:600px;margin:0 auto 2.2rem;color:#e8ebff;font-size:1.12rem;line-height:1.7}.button{display:inline-flex;align-items:center;justify-content:center;padding:.9rem 1.35rem;border-radius:.8rem;background:#fff;color:#3e3aa0;font-weight:800;text-decoration:none;box-shadow:0 .6rem 1.4rem rgba(15,20,53,.2);transition:transform .2s ease,box-shadow .2s ease}.button:hover{transform:translateY(-2px);box-shadow:0 .8rem 1.8rem rgba(15,20,53,.28)}.button:focus-visible{outline:3px solid #f4bd50;outline-offset:3px}`,
})
export class Accueil { readonly i18n = inject(I18nService); }
