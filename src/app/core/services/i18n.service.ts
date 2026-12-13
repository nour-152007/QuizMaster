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

  constructor() {
    this.applyDocumentLanguage(this.languageState());
    this.loadTranslations(this.languageState());
  }

  translate(key: string): string {
    return this.messagesState()[key] ?? key;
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

  private loadTranslations(language: Langue): void {
    this.http.get<Dictionnaire>(`/i18n/${language}.json`).pipe(
      catchError((error: unknown) => {
        console.error(`Could not load ${language} translations:`, error);
        return of({});
      }),
    ).subscribe((messages) => this.messagesState.set(messages));
  }

  private readSavedLanguage(): Langue {
    if (!this.isBrowser) return 'fr';
    try {
      const saved = localStorage.getItem('quizmaster.language');
      return saved === 'en' || saved === 'ar' ? saved : 'fr';
    } catch {
      return 'fr';
    }
  }

  private applyDocumentLanguage(language: Langue): void {
    if (!this.isBrowser) return;
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
  }
}
