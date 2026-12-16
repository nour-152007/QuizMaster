import { ActivatedRouteSnapshot, CanActivateFn, Router, Routes } from '@angular/router';
import { inject } from '@angular/core';
import { map } from 'rxjs';
import { QuizService } from './core/services/quiz.service';
import { AuthService } from './core/services/auth.service';
import { HistoriqueService } from './core/services/historique.service';
import { professeurGuard } from './core/guards/professeur.guard';

const signedIn: CanActivateFn = (_route, state) =>
  inject(AuthService).authenticated() ||
  inject(Router).createUrlTree(['/login'], {
    queryParams: { returnUrl: state.url },
  });

const roleGuard = (role: 'student' | 'teacher'): CanActivateFn => (_route, state) => {
  const auth = inject(AuthService);
  const profile = auth.profile();
  const allowed = profile?.role === role;

  return allowed || inject(Router).createUrlTree(['/login'], {
    queryParams: { returnUrl: state.url },
  });
};

const quizParticipant: CanActivateFn = (_route, state) => {
  const role = inject(AuthService).profile()?.role;
  return role === 'student' || role === 'teacher' || inject(Router).createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};

export const routes: Routes = [
  // Authentication
  {
    path: 'login',
    title: 'Log in | QuizMaster',
    loadComponent: () => import('./features/auth/auth-page').then((m) => m.AuthPage),
  },
  {
    path: 'signup',
    title: 'Sign up | QuizMaster',
    loadComponent: () => import('./features/auth/auth-page').then((m) => m.AuthPage),
  },
  { path: 'forgot-password', redirectTo: 'login' },

  // Dashboards and profile
  {
    path: 'student',
    title: 'Student dashboard | QuizMaster',
    canActivate: [roleGuard('student')],
    loadComponent: () => import('./features/accueil/accueil').then((m) => m.Accueil),
  },
  {
    path: 'teacher',
    title: 'Teacher dashboard | QuizMaster',
    canActivate: [roleGuard('teacher')],
    loadComponent: () => import('./features/accueil/accueil').then((m) => m.Accueil),
  },
  {
    path: 'profile',
    title: 'My profile | QuizMaster',
    canActivate: [signedIn],
    loadComponent: () => import('./features/accueil/accueil').then((m) => m.Accueil),
  },
  {
    path: 'professeur',
    canActivate: [roleGuard('teacher')],
    children: [
      { path: 'dashboard', title: 'Professor dashboard | QuizMaster', loadComponent: () => import('./features/accueil/accueil').then((m) => m.Accueil) },
      { path: 'profil', title: 'Professor profile | QuizMaster', loadComponent: () => import('./features/accueil/accueil').then((m) => m.Accueil) },
    ],
  },
  {
    path: 'etudiant',
    canActivate: [roleGuard('student')],
    children: [
      { path: 'dashboard', title: 'Student dashboard | QuizMaster', loadComponent: () => import('./features/accueil/accueil').then((m) => m.Accueil) },
      { path: 'profil', title: 'Student profile | QuizMaster', loadComponent: () => import('./features/accueil/accueil').then((m) => m.Accueil) },
      { path: 'rejoindre', title: 'Join a quiz | QuizMaster', loadComponent: () => import('./features/rejoindre-quiz/rejoindre-quiz').then((m) => m.RejoindreQuiz) },
    ],
  },

  // Main pages
  {
    path: '',
    title: 'Accueil | QuizMaster',
    loadComponent: () => import('./features/accueil/accueil').then((m) => m.Accueil),
  },
  {
    path: 'accueil',
    title: 'Accueil | QuizMaster',
    loadComponent: () => import('./features/accueil/accueil').then((m) => m.Accueil),
  },
  {
    path: 'catalogue',
    title: 'Catalogue | QuizMaster',
    loadComponent: () => import('./features/catalogue/catalogue').then((m) => m.Catalogue),
  },
  {
    path: 'rejoindre',
    title: 'Rejoindre un quiz | QuizMaster',
    loadComponent: () => import('./features/rejoindre-quiz/rejoindre-quiz').then((m) => m.RejoindreQuiz),
  },
  {
    path: 'creer',
    canActivate: [professeurGuard],
    title: 'Créer un quiz | QuizMaster',
    loadComponent: () => import('./features/creer-quiz/creer-quiz').then((m) => m.CreerQuiz),
  },
  {
    path: 'acces-refuse',
    title: 'Accès refusé | QuizMaster',
    loadComponent: () => import('./features/auth/acces-refuse').then((m) => m.AccesRefuse),
  },

  // Results, history and leaderboard
  {
    path: 'resultats',
    title: 'Résultats | QuizMaster',
    loadComponent: () => import('./features/resultats/resultats').then((m) => m.Resultats),
  },
  {
    path: 'historique',
    title: 'Historique | QuizMaster',
    loadComponent: () => import('./features/historique/historique').then((m) => m.Historique),
  },
  {
    path: 'classement',
    title: 'Classement | QuizMaster',
    loadComponent: () => import('./features/classement/classement').then((m) => m.Classement),
  },

  // Passage quiz
  {
    path: 'quiz/:id/acces',
    canActivate: [signedIn, quizParticipant],
    title: 'Accès au quiz | QuizMaster',
    resolve: {
      quiz: (route: ActivatedRouteSnapshot) => inject(QuizService).loadQuizById(Number(route.paramMap.get('id'))),
    },
    loadComponent: () => import('./features/passage-quiz/quiz-access').then((m) => m.QuizAccess),
  },
  {
    path: 'quiz/:id',
    canActivate: [signedIn, quizParticipant],
    title: 'Take a quiz | QuizMaster',
    resolve: {
      quiz: (route: ActivatedRouteSnapshot) => {
        const quizService = inject(QuizService);
        const auth = inject(AuthService);
        const history = inject(HistoriqueService);
        return quizService.loadQuizById(Number(route.paramMap.get('id'))).pipe(
          map((quiz) => {
            if (!quiz) throw new Error('Quiz introuvable');
            const profile = auth.profile();
            if (!profile) throw new Error('Connexion requise');
            const teacherPreview = profile.role === 'teacher' && quiz.ownerId !== undefined && profile.id === quiz.ownerId;
            if (!teacherPreview) {
              const code = route.queryParamMap.get('code')?.trim().toUpperCase();
              const attemptsReached = Boolean(quiz.nombreTentativesMax && history.nombreTentatives(quiz.id, profile.id) >= quiz.nombreTentativesMax);
              if (profile.role !== 'student' || !quiz.code || code !== quiz.code.toUpperCase() || quizService.etatAcces(quiz) !== 'disponible' || attemptsReached) {
                throw new Error('Accès au quiz indisponible');
              }
            }
            return quiz;
          }),
        );
      },
    },
    loadComponent: () => import('./features/passage-quiz/passage-quiz').then((m) => m.PassageQuiz),
  },

  { path: '**', redirectTo: '' },
];
