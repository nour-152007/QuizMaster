import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { QuizService } from '../services/quiz.service';
import { ProfilService } from '../services/profil.service';

export const professeurGuard: CanActivateFn = () => {
  const profil = inject(ProfilService);
  const router = inject(Router);
  return profil.role() === 'professeur' || router.createUrlTree(['/catalogue']);
};

export const quizAccessGuard: CanActivateFn = (route) => {
  const service = inject(QuizService);
  const router = inject(Router);
  const id = Number(route.paramMap.get('id'));
  return service.loadQuizById(id).pipe(map((quiz) => {
    if (!quiz) return router.createUrlTree(['/catalogue']);
    if (service.accesAutorise(quiz)) return true;
    return router.createUrlTree(['/acces', id], {
      queryParams: route.queryParamMap.has('mode') ? { mode: route.queryParamMap.get('mode') } : {},
    });
  }));
};