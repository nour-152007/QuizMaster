import { ActivatedRouteSnapshot, Routes } from '@angular/router';
import { inject } from '@angular/core';
import { map } from 'rxjs';
import { QuizService } from './core/services/quiz.service';
import { professeurGuard, quizAccessGuard } from './core/guards/quiz-access.guard';

export const routes: Routes = [
  { path: '', title: 'Accueil | QuizMaster', loadComponent: () => import('./features/accueil/accueil').then((m) => m.Accueil) },
  { path: 'accueil', title: 'Accueil | QuizMaster', loadComponent: () => import('./features/accueil/accueil').then((m) => m.Accueil) },
  { path: 'catalogue', title: 'Catalogue | QuizMaster', loadComponent: () => import('./features/catalogue/catalogue').then((m) => m.Catalogue) },
  { path: 'creer', canActivate: [professeurGuard], title: 'Créer un quiz | QuizMaster', loadComponent: () => import('./features/creer-quiz/creer-quiz').then((m) => m.CreerQuiz) },
  { path: 'resultats', title: 'Résultats | QuizMaster', loadComponent: () => import('./features/resultats/resultats').then((m) => m.Resultats) },
  { path: 'historique', title: 'Historique | QuizMaster', loadComponent: () => import('./features/historique/historique').then((m) => m.Historique) },
  { path: 'classement', title: 'Classement | QuizMaster', loadComponent: () => import('./features/classement/classement').then((m) => m.Classement) },
  { path: 'acces', title: 'Accès au quiz | QuizMaster', loadComponent: () => import('./features/acces-quiz/acces-quiz').then((m) => m.AccesQuiz) },
  { path: 'acces/:id', title: 'Accès au quiz | QuizMaster', loadComponent: () => import('./features/acces-quiz/acces-quiz').then((m) => m.AccesQuiz) },
  {
    path: 'quiz/:id',
    canActivate: [quizAccessGuard],
    title: 'Passer un quiz | QuizMaster',
    resolve: {
      quiz: (route: ActivatedRouteSnapshot) => inject(QuizService)
        .loadQuizById(Number(route.paramMap.get('id')))
        .pipe(map((quiz) => {
          if (!quiz) throw new Error('Quiz introuvable');
          return quiz;
        })),
    },
    loadComponent: () => import('./features/passage-quiz/passage-quiz').then((m) => m.PassageQuiz),
  },
  { path: '**', redirectTo: '' },
];