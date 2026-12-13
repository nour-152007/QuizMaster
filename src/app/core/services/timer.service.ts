import { Injectable, OnDestroy, computed, signal } from '@angular/core';

@Injectable() // no providedIn: each quiz gets its own timer (see the component's providers)
export class TimerService implements OnDestroy {
  private intervalId: ReturnType<typeof setInterval> | null = null;

  private readonly _duree = signal(0);
  private readonly _tempsRestant = signal(0);

  readonly duree = this._duree.asReadonly();
  readonly tempsRestant = this._tempsRestant.asReadonly();

  // true only when a countdown was started AND reached 0
  readonly expire = computed(() => this._duree() > 0 && this._tempsRestant() === 0);

  // used for the progress bar (100 -> 0)
  readonly pourcentage = computed(() =>
    this._duree() > 0 ? (this._tempsRestant() / this._duree()) * 100 : 0
  );

  demarrer(secondes: number): void {
    this.arreter(); // never keep two intervals running
    this._duree.set(secondes);
    this._tempsRestant.set(secondes);

    this.intervalId = setInterval(() => {
      this._tempsRestant.update((t) => Math.max(0, t - 1));
      if (this._tempsRestant() === 0) {
        this.arreter();
      }
    }, 1000);
  }

  arreter(): void {
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  // Angular calls this automatically when the service is destroyed
  ngOnDestroy(): void {
    this.arreter();
  }
}