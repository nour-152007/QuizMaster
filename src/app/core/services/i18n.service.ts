import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { inject, Injectable, PLATFORM_ID, signal } from '@angular/core';
import { catchError, of } from 'rxjs';

export type Langue = 'fr' | 'en' | 'ar';
type Dictionnaire = Record<string, string>;

@Injectable({ providedIn: 'root' })
export class I18nService {
  private readonly http = inject(HttpClient);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly languageState = signal<Langue>(this.readSavedLanguage());
  private readonly messagesState = signal<Dictionnaire>({});

  readonly langue = this.languageState.asReadonly();

  // Ajouts de compatibilité (utilisés par les pages de création et de passage du quiz)
  readonly langues: { code: Langue; nom: string }[] = [
    { code: 'fr', nom: 'Français' },
    { code: 'en', nom: 'English' },
    { code: 'ar', nom: 'العربية' },
  ];

  constructor() {
    this.applyDocumentLanguage(this.languageState());
    this.loadTranslations(this.languageState());
  }

  translate(key: string): string {
    return this.messagesState()[key] ?? key;
  }

  // Alias de translate()
  t(cle: string): string {
    return this.translate(cle);
  }

  setLanguage(language: Langue): void {
    this.languageState.set(language);
    this.applyDocumentLanguage(language);
    if (this.isBrowser) {
      try {
        localStorage.setItem('quizmaster.language', language);
      } catch (error) {
        console.warn('Could not save the selected language:', error);
      }
    }
    this.loadTranslations(language);
  }

  // Alias de setLanguage()
  changer(code: string): void {
    if (code === 'fr' || code === 'en' || code === 'ar') this.setLanguage(code);
  }

  private loadTranslations(language: Langue): void {
    this.http.get<Dictionnaire>(`/i18n/${language}.json`).pipe(
      catchError((error: unknown) => {
        console.error(`Could not load ${language} translations:`, error);
        return of({});
      }),
    ).subscribe((messages) => this.messagesState.set(messages));
  }

  private readSavedLanguage(): Langue {
    if (!this.isBrowser) return 'en';
    try {
      const saved = localStorage.getItem('quizmaster.language');
      return saved === 'fr' || saved === 'ar' ? saved : 'en';
    } catch {
      return 'en';
    }
  }

  private applyDocumentLanguage(language: Langue): void {
    if (!this.isBrowser) return;
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
  }
}