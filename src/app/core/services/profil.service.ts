import { inject, Injectable, PLATFORM_ID, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { RoleUtilisateur } from '../../shared/models/quiz.model';

@Injectable({ providedIn: 'root' })
export class ProfilService {
  private readonly navigateur = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly roleState = signal<RoleUtilisateur>(this.lireRole());
  readonly role = this.roleState.asReadonly();

  changerRole(role: RoleUtilisateur): void {
    this.roleState.set(role);
    if (!this.navigateur) return;
    try {
      sessionStorage.setItem('quizmaster.role', role);
    } catch {
      // Le profil reste disponible en mémoire.
    }
  }

  private lireRole(): RoleUtilisateur {
    if (!this.navigateur) return 'etudiant';
    try {
      return sessionStorage.getItem('quizmaster.role') === 'professeur' ? 'professeur' : 'etudiant';
    } catch {
      return 'etudiant';
    }
  }
}