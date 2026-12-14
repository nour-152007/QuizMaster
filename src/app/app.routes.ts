import { ActivatedRouteSnapshot, Routes, CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { map } from 'rxjs';
import { QuizService } from './core/services/quiz.service';
import { AuthService } from './core/services/auth.service';

const signedIn: CanActivateFn = (_route, state) => inject(AuthService).authenticated() || inject(Router).createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
const roleGuard = (role: 'student' | 'teacher'): CanActivateFn => (_route, state) => {
  const auth = inject(AuthService);
  const profile = auth.profile();
  const allowed = profile?.role === role && (role !== 'teacher' || profile.teacherApproved);
  return allowed || inject(Router).createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};

export const routes: Routes = [
  { path: 'login', title: 'Log in | QuizMaster', loadComponent: () => import('./features/auth/auth-page').then((m) => m.AuthPage) },
  { path: 'signup', title: 'Sign up | QuizMaster', loadComponent: () => import('./features/auth/auth-page').then((m) => m.AuthPage) },
  { path: 'forgot-password', redirectTo: 'login' },
  { path: 'student', title: 'Student dashboard | QuizMaster', canActivate: [roleGuard('student')], loadComponent: () => import('./features/dashboard/dashboard').then((m) => m.Dashboard) },
  { path: 'teacher', title: 'Teacher dashboard | QuizMaster', canActivate: [roleGuard('teacher')], loadComponent: () => import('./features/dashboard/dashboard').then((m) => m.Dashboard) },
  { path: 'profile', title: 'My profile | QuizMaster', canActivate: [signedIn], loadComponent: () => import('./features/profile/profile').then((m) => m.Profile) },
  { path: '', title: 'Home | QuizMaster', loadComponent: () => import('./features/accueil/accueil').then((m) => m.Accueil) },
  { path: 'accueil', title: 'Home | QuizMaster', loadComponent: () => import('./features/accueil/accueil').then((m) => m.Accueil) },
  { path: 'catalogue', title: 'Quiz catalogue | QuizMaster', loadComponent: () => import('./features/catalogue/catalogue').then((m) => m.Catalogue) },
  { path: 'creer', canActivate: [roleGuard('teacher')], title: 'Create quiz | QuizMaster', loadComponent: () => import('./features/creer-quiz/creer-quiz').then((m) => m.CreerQuiz) },
  {
    path: 'quiz/:id',
    title: 'Take a quiz | QuizMaster',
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
  { path: 'resultats', title: 'Quiz results | QuizMaster', loadComponent: () => import('./features/resultats/resultats').then((m) => m.Resultats) },
  { path: '**', redirectTo: '' },
];
