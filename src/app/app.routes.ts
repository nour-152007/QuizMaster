import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: 'creer', loadComponent: () => import('./features/creer-quiz/creer-quiz').then(m => m.CreerQuiz) },
];