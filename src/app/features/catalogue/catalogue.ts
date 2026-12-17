import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CarteQuiz } from '../../shared/carte-quiz/carte-quiz';
import { QuizService } from '../../core/services/quiz.service';
import { I18nService } from '../../core/services/i18n.service';
import { estModeExamen, ModeEvaluation, Quiz, Texte } from '../../shared/models/quiz.model';
import { TextePipe } from '../../shared/pipes/texte.pipe';

type Filtre = 'tous' | ModeEvaluation;

@Component({
  selector: 'app-catalogue',
  imports: [CarteQuiz, TextePipe],
  template: `
    <section class="catalogue" aria-labelledby="catalogue-title">
      <h1 id="catalogue-title">{{ i18n.translate('catalogue.title') }}</h1>
      <p class="intro">{{ i18n.translate('catalogue.description') }}</p>

      @if (quizService.loading()) {
        <p role="status">{{ i18n.translate('catalogue.loading') }}</p>
      } @else if (quizService.error()) {
        <p role="alert">{{ i18n.translate('catalogue.erreur') }}</p>
      } @else if (compteurs().tous === 0) {
        <p>{{ i18n.translate('catalogue.empty') }}</p>
      } @else {
        <div class="onglets" role="tablist">
          <button type="button" role="tab" [class.actif]="filtre() === 'tous'" [attr.aria-selected]="filtre() === 'tous'" (click)="choisir('tous')">
            {{ i18n.translate('catalogue.all') }} <span>{{ compteurs().tous }}</span>
          </button>
          <button type="button" role="tab" [class.actif]="filtre() === 'test'" [attr.aria-selected]="filtre() === 'test'" (click)="choisir('test')">
            {{ i18n.translate('catalogue.mode_test') }} <span>{{ compteurs().test }}</span>
          </button>
          <button type="button" role="tab" [class.actif]="filtre() === 'examen'" [attr.aria-selected]="filtre() === 'examen'" (click)="choisir('examen')">
            {{ i18n.translate('catalogue.mode_examen') }} <span>{{ compteurs().examen }}</span>
          </button>
        </div>

        @for (groupe of groupes(); track $index) {
          <section class="groupe">
            <h2 class="categorie">{{ groupe.nom | texte }} <span>{{ groupe.quizzes.length }}</span></h2>
            <div class="grid">
              @for (quiz of groupe.quizzes; track quiz.id) {
                <app-carte-quiz [quiz]="quiz" />
              }
            </div>
          </section>
        } @empty {
          <p>{{ i18n.translate('catalogue.empty') }}</p>
        }
      }
    </section>
  `,
  styles: `
    :host { display: block; padding: 2rem clamp(1rem, 5vw, 4rem); }
    .catalogue { max-width: 1200px; margin: auto; }
    .catalogue h1 { margin-bottom: 0.35rem; font-size: clamp(2rem, 4vw, 3rem); letter-spacing: -0.045em; }
    .intro { color: var(--qm-muted); margin-top: 0; font-size: 1.05rem; }
    .onglets { display: flex; flex-wrap: wrap; gap: 0.5rem; margin: 1.5rem 0 0.5rem; }
    .onglets button { display: inline-flex; align-items: center; gap: 0.5rem; padding: 0.55rem 1.1rem; border: 1px solid var(--qm-border); border-radius: 99rem; background: var(--qm-surface); color: inherit; font: inherit; font-weight: 700; cursor: pointer; }
    .onglets button span { padding: 0.05rem 0.5rem; border-radius: 99rem; background: rgba(99, 91, 255, 0.12); font-size: 0.8rem; }
    .onglets button.actif { background: var(--qm-primary); border-color: var(--qm-primary); color: #fff; }
    .onglets button.actif span { background: rgba(255, 255, 255, 0.25); }
    .groupe { margin-top: 2rem; }
    .categorie { display: flex; align-items: center; gap: 0.6rem; margin: 0; font-size: 1.35rem; }
    .categorie span { padding: 0.05rem 0.6rem; border-radius: 99rem; background: rgba(99, 91, 255, 0.12); font-size: 0.8rem; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 270px), 1fr)); gap: 1.25rem; margin-top: 1rem; }
  `,
})
export class Catalogue implements OnInit {
  readonly quizService = inject(QuizService);
  readonly i18n = inject(I18nService);

  // Onglet choisi : tous, test ou examen
  readonly filtre = signal<Filtre>('tous');

  // Seulement les quiz publiés et disponibles (pas les brouillons)
  private readonly disponibles = computed(() =>
    this.quizService.quizzes().filter((q) => this.quizService.etatAcces(q) === 'disponible'),
  );

  // Nombre de quiz dans chaque onglet
  readonly compteurs = computed(() => ({
    tous: this.disponibles().length,
    test: this.disponibles().filter((q) => this.modeDe(q) === 'test').length,
    examen: this.disponibles().filter((q) => this.modeDe(q) === 'examen').length,
  }));

  // Quiz de l'onglet choisi, rangés par catégorie
  readonly groupes = computed(() => {
    const f = this.filtre();
    const liste = this.disponibles().filter((q) => f === 'tous' || this.modeDe(q) === f);
    const parCategorie = new Map<string, { nom: Texte; quizzes: Quiz[] }>();
    for (const q of liste) {
      const cle = typeof q.categorie === 'string' ? q.categorie : q.categorie.fr;
      const groupe = parCategorie.get(cle) ?? { nom: q.categorie, quizzes: [] };
      groupe.quizzes.push(q);
      parCategorie.set(cle, groupe);
    }
    return [...parCategorie.values()];
  });

  ngOnInit(): void {
    this.quizService.loadQuizzes().subscribe();
  }

  // Un quiz sans mode est considéré comme un test
  modeDe(q: Quiz): 'test' | 'examen' {
    return estModeExamen(q.mode) ? 'examen' : 'test';
  }

  choisir(f: Filtre): void {
    this.filtre.set(f);
  }
}
