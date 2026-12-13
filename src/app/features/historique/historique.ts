import { Component, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { HistoriqueService } from '../../core/services/historique.service';

@Component({
  selector: 'app-historique',
  imports: [DatePipe, RouterLink],
  styleUrl: './historique.scss',
  templateUrl: './historique.html',
})
export class Historique {
  private readonly historique = inject(HistoriqueService);

  // Les parties enregistrées (la plus récente en premier)
  readonly parties = this.historique.parties;

  effacer(): void {
    if (confirm('Effacer tout l’historique ?')) {
      this.historique.effacer();
    }
  }
}