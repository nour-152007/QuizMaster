import { HttpClient } from '@angular/common/http';
import { Injectable, PLATFORM_ID, effect, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

export type Langue = 'fr' | 'en' | 'ar';

@Injectable({ providedIn: 'root' })
export class I18nService {
  private readonly http = inject(HttpClient);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  readonly langues: { code: Langue; nom: string }[] = [
    { code: 'fr', nom: 'Français' },
    { code: 'en', nom: 'English' },
    { code: 'ar', nom: 'العربية' },
  ];

  readonly langue = signal<Langue>(this.langueInitiale());
  private readonly textes = signal<Record<string, string>>({});

  constructor() {
    effect(() => {
      const code = this.langue();
      this.http.get<Record<string, string>>(`/i18n/${code}.json`).subscribe({
        next: (t) => this.textes.set(t),
        error: () => this.textes.set({}),
      });
      if (this.isBrowser) {
        document.documentElement.lang = code;
        document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
        localStorage.setItem('langue', code);
      }
    });
  }

  t(cle: string): string {
    return this.textes()[cle] ?? cle;
  }

  changer(code: string): void {
    if (code === 'fr' || code === 'en' || code === 'ar') this.langue.set(code);
  }

  private langueInitiale(): Langue {
    if (!this.isBrowser) return 'fr';
    const sauvee = localStorage.getItem('langue');
    return sauvee === 'en' || sauvee === 'ar' ? sauvee : 'fr';
  }
}