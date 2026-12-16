import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

/**
 * Protège l'accès aux routes réservées aux enseignants.
 * - Non connecté : redirige vers /login avec returnUrl.
 * - Étudiant (ou enseignant non approuvé) : redirige vers /acces-refuse.
 */
export const professeurGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (!auth.authenticated()) {
    return router.createUrlTree(['/login'], {
      queryParams: { returnUrl: state.url },
    });
  }

  const profile = auth.profile();
  if (profile?.role === 'teacher' && profile.teacherApproved) {
    return true;
  }

  return router.createUrlTree(['/acces-refuse']);
};
