import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ProgressService } from '../../core/services/progress.service';
import { QuizService } from '../../core/services/quiz.service';
import { TextePipe } from '../../shared/pipes/texte.pipe';

@Component({
  selector: 'app-profile',
  imports: [FormsModule, DatePipe, RouterLink, TextePipe],
  template: `
    <main class="profile" aria-labelledby="profile-title">
      <header class="page-heading">
        <div>
          <p class="eyebrow">QUIZMASTER ACCOUNT</p>
          <h1 id="profile-title">{{ teacher ? 'Professor profile' : 'Student profile' }}</h1>
          <p>Manage your account and see your activity in this browser.</p>
        </div>
        <a class="back-link" [routerLink]="teacher ? '/professeur/dashboard' : '/etudiant/dashboard'">Back to dashboard</a>
      </header>

      <section class="card identity" aria-label="Account details">
        <div class="avatar" aria-hidden="true">{{ auth.profile()?.name?.charAt(0)?.toUpperCase() }}</div>
        <div class="identity-copy">
          <h2>{{ auth.profile()?.name }}</h2>
          <p>{{ auth.profile()?.email }}</p>
          <span class="role">{{ teacher ? 'Professor' : 'Student' }}</span>
        </div>
        <div class="joined"><span>Member since</span><strong>{{ auth.profile()?.registeredAt | date:'longDate' }}</strong></div>
      </section>

      @if (teacher) {
        <section class="stats" aria-label="Professor activity">
          <article class="stat"><span>Quizzes created</span><strong>{{ myQuizzes().length }}</strong></article>
          <article class="stat"><span>Published</span><strong>{{ publishedQuizzes() }}</strong></article>
          <article class="stat"><span>Drafts</span><strong>{{ draftQuizzes() }}</strong></article>
        </section>
        <section class="card">
          <div class="section-heading"><div><p class="eyebrow">YOUR CONTENT</p><h2>Created quizzes</h2></div><a class="button" routerLink="/creer">Create a quiz</a></div>
          @if (myQuizzes().length) {
            <div class="quiz-list">
              @for (quiz of myQuizzes(); track quiz.id) {
                <article class="quiz-item"><div><h3>{{ quiz.titre | texte }}</h3><p>{{ quiz.categorie | texte }} · {{ quiz.difficulte }} · {{ quiz.questions.length }} questions</p></div><span class="status" [class.published]="quiz.published">{{ quiz.published ? 'Published' : 'Draft' }}</span></article>
              }
            </div>
          } @else {
            <div class="empty"><span aria-hidden="true">✦</span><h3>Your quiz collection starts here</h3><p>Create a quiz to see it listed in your profile.</p><a class="button" routerLink="/creer">Create your first quiz</a></div>
          }
        </section>
      } @else {
        <section class="stats" aria-label="Student progress">
          <article class="stat"><span>Completed quizzes</span><strong>{{ attempts().length }}</strong></article>
          <article class="stat"><span>Average score</span><strong>{{ attempts().length ? progress.averageScore() + '%' : '—' }}</strong></article>
          <article class="stat"><span>Best score</span><strong>{{ bestScore() === null ? '—' : bestScore() + '%' }}</strong></article>
        </section>
        <section class="card learning-card">
          <div class="section-heading"><div><p class="eyebrow">LEARNING JOURNEY</p><h2>Level {{ progress.level().level }} · {{ progress.level().name }}</h2></div><strong class="xp">{{ progress.totalXp() }} XP</strong></div>
          <div class="track" role="progressbar" aria-label="Progress to next level" [attr.aria-valuenow]="progress.levelProgress()" aria-valuemin="0" aria-valuemax="100"><span [style.width.%]="progress.levelProgress()"></span></div>
          @if (progress.nextLevel(); as next) { <p class="muted">{{ next.xp - progress.totalXp() }} XP to Level {{ next.level }} · {{ next.name }}</p> }
          @else { <p class="muted">You reached the highest level.</p> }
          <a class="text-link" routerLink="/historique">View quiz history →</a>
        </section>
        <section class="card">
          <div class="section-heading"><div><p class="eyebrow">RECENT RESULTS</p><h2>Your latest activity</h2></div><a class="text-link" routerLink="/historique">Full history →</a></div>
          @if (recent().length) {
            <ol class="timeline">@for (attempt of recent(); track attempt.attemptId) {<li><span class="timeline-dot" aria-hidden="true"></span><div><strong>{{ attempt.quizTitre }}</strong><p>{{ attempt.score }}/{{ attempt.total }} · {{ attempt.tauxReussite }}%</p><time [attr.datetime]="attempt.date">{{ attempt.date | date:'mediumDate' }}</time></div></li>}</ol>
          } @else { <div class="empty"><span aria-hidden="true">◎</span><h3>No results yet</h3><p>Finish a quiz and your progress will appear here.</p><a class="button" routerLink="/catalogue">Explore quizzes</a></div> }
        </section>
      }

      <section class="card edit-card">
        <div class="section-heading"><div><p class="eyebrow">ACCOUNT SETTINGS</p><h2>Personal information</h2></div></div>
        <form (ngSubmit)="save()" #profileForm="ngForm">
          <label for="profile-name">Display name</label>
          <input id="profile-name" name="profileName" [(ngModel)]="name" required minlength="2" maxlength="80" autocomplete="name" #profileName="ngModel" [attr.aria-invalid]="profileName.invalid && profileName.touched">
          @if (profileName.invalid && profileName.touched) { <p class="field-error">Enter a name with at least 2 characters.</p> }
          <label for="profile-email">Email address</label>
          <input id="profile-email" type="email" [value]="auth.profile()?.email" readonly aria-describedby="email-note">
          <p id="email-note" class="muted">Email and account role cannot be changed in this local demo.</p>
          <button class="button" type="submit" [disabled]="profileForm.invalid">Save profile</button>
        </form>
      </section>

      <section class="card edit-card">
        <div class="section-heading"><div><p class="eyebrow">LOCAL ACCOUNT</p><h2>Change password</h2></div></div>
        <form (ngSubmit)="changePassword()" #passwordForm="ngForm">
          <label for="current-password">Current password</label>
          <input id="current-password" type="password" name="currentPassword" [(ngModel)]="current" required autocomplete="current-password">
          <label for="new-password">New password</label>
          <input id="new-password" type="password" name="newPassword" [(ngModel)]="next" required minlength="8" autocomplete="new-password">
          <p class="muted">Use at least 8 characters. Password recovery email is not available without a backend.</p>
          <button class="button secondary" type="submit" [disabled]="passwordForm.invalid">Update password</button>
        </form>
      </section>
      @if (message()) { <p class="message" [class.error]="messageIsError()" role="status">{{ message() }}</p> }
    </main>
  `,
  styles: `:host{display:block;min-height:calc(100vh - 4rem);padding:clamp(1rem,4vw,3rem);background:var(--qm-bg)}.profile{max-width:1040px;margin:auto}.page-heading{display:flex;justify-content:space-between;align-items:end;gap:1rem;margin:0 0 1.5rem}.page-heading h1{margin:.2rem 0;font-size:clamp(2rem,4vw,2.8rem);letter-spacing:-.035em}.page-heading p:last-child,.muted{color:var(--qm-muted)}.eyebrow{margin:0 0 .35rem;color:var(--qm-brand);font-size:.74rem;font-weight:850;letter-spacing:.13em}.back-link,.text-link{color:var(--qm-brand);font-weight:750;text-decoration:none}.card,.stat{padding:clamp(1rem,3vw,1.5rem);background:var(--qm-surface);border:1px solid var(--qm-border);border-radius:var(--qm-radius);box-shadow:var(--qm-shadow)}.identity{display:flex;align-items:center;gap:1rem;margin-bottom:1rem}.avatar{display:grid;width:4rem;height:4rem;flex:0 0 4rem;place-items:center;border-radius:1.15rem;background:#e8efff;color:var(--qm-brand);font-size:1.6rem;font-weight:850}.identity-copy{flex:1}.identity h2{margin:0}.identity p{margin:.2rem 0;color:var(--qm-muted)}.role,.status{display:inline-block;padding:.25rem .65rem;border-radius:99px;background:#edf3ff;color:#244b87;font-size:.78rem;font-weight:750}.joined{text-align:right}.joined span,.joined strong{display:block}.joined span{color:var(--qm-muted);font-size:.8rem}.joined strong{margin-top:.2rem}.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:.8rem;margin-bottom:1rem}.stat span,.stat strong{display:block}.stat span{color:var(--qm-muted);font-size:.88rem}.stat strong{margin-top:.3rem;font-size:1.8rem}.card{margin:1rem 0}.section-heading{display:flex;justify-content:space-between;align-items:center;gap:1rem;margin-bottom:1rem}.section-heading h2{margin:.15rem 0;font-size:1.25rem}.xp{color:var(--qm-brand);font-size:1.1rem}.track{height:.7rem;margin:1rem 0 .5rem;overflow:hidden;border-radius:99px;background:#e4eaf3}.track span{display:block;height:100%;border-radius:inherit;background:linear-gradient(90deg,#2457a7,#67a4f4);transition:width .3s}.quiz-list{display:grid;gap:.7rem}.quiz-item{display:flex;justify-content:space-between;align-items:center;gap:1rem;padding:1rem;border:1px solid var(--qm-border);border-radius:.8rem}.quiz-item h3{margin:0}.quiz-item p{margin:.3rem 0 0;color:var(--qm-muted);font-size:.88rem}.status{background:#fff3d7;color:#76520c}.status.published{background:#e5f5ec;color:#17623d}.empty{padding:1.5rem 1rem;text-align:center;border:1px dashed #c7d2e2;border-radius:.9rem;background:#fafcff}.empty>span{font-size:1.8rem;color:var(--qm-brand)}.empty h3{margin:.4rem 0}.empty p{color:var(--qm-muted)}.button{display:inline-flex;justify-content:center;align-items:center;min-height:2.7rem;padding:.65rem 1rem;border:0;border-radius:.6rem;background:var(--qm-brand);color:white;text-decoration:none;font:inherit;font-weight:750;cursor:pointer}.button:hover:not(:disabled){background:var(--qm-brand-dark)}.button:disabled{opacity:.5;cursor:not-allowed}.secondary{background:#263c5d}.timeline{display:grid;gap:0;list-style:none;margin:0;padding:0}.timeline li{display:flex;gap:.75rem;padding:.65rem 0;border-bottom:1px solid var(--qm-border)}.timeline li:last-child{border:0}.timeline-dot{width:.65rem;height:.65rem;flex:0 0 .65rem;margin-top:.35rem;border-radius:50%;background:#5d8fdd}.timeline p,.timeline time{display:block;margin:.15rem 0;color:var(--qm-muted);font-size:.88rem}.edit-card form{display:grid;gap:.6rem;max-width:40rem}.edit-card label{margin-top:.35rem;font-weight:700}.edit-card input{box-sizing:border-box;width:100%;min-height:2.8rem;padding:.7rem .8rem;border:1px solid #aab5c5;border-radius:.6rem;background:#fff;font:inherit}.edit-card input[readonly]{background:#f3f6fa;color:#5d6879}.edit-card form .muted{margin:.1rem 0}.field-error{margin:0;color:#a21c2b;font-size:.87rem}.message{padding:.8rem 1rem;border-radius:.7rem;background:#eaf5ef;color:#145e3d}.message.error{background:#fff0f0;color:#a21c2b}:focus-visible{outline:3px solid #bd7900;outline-offset:3px}@media(max-width:600px){.page-heading{align-items:flex-start;flex-direction:column}.identity{align-items:flex-start;flex-wrap:wrap}.joined{width:100%;text-align:left}.quiz-item{align-items:flex-start;flex-direction:column}}`,
})
export class Profile implements OnInit {
  readonly auth = inject(AuthService);
  readonly progress = inject(ProgressService);
  private readonly quizService = inject(QuizService);
  readonly teacher = this.auth.profile()?.role === 'teacher';
  readonly attempts = this.progress.attempts;
  readonly myQuizzes = computed(() => this.quizService.quizzes().filter((quiz) => quiz.ownerId === this.auth.profile()?.id));
  readonly publishedQuizzes = computed(() => this.myQuizzes().filter((quiz) => quiz.published).length);
  readonly draftQuizzes = computed(() => this.myQuizzes().filter((quiz) => !quiz.published).length);
  readonly recent = computed(() => [...this.attempts()].reverse().slice(0, 5));
  readonly bestScore = computed(() => this.attempts().length ? Math.max(...this.attempts().map((attempt) => attempt.tauxReussite)) : null);
  name = this.auth.profile()?.name ?? '';
  current = '';
  next = '';
  readonly message = signal('');
  readonly messageIsError = signal(false);

  ngOnInit(): void {
    this.progress.refresh();
    if (this.teacher) this.quizService.loadQuizzes().subscribe();
  }

  save(): void {
    if (this.name.trim().length < 2) return;
    this.auth.updateProfile(this.name);
    this.messageIsError.set(false);
    this.message.set('Profile updated.');
  }

  async changePassword(): Promise<void> {
    const changed = await this.auth.changePassword(this.current, this.next);
    this.messageIsError.set(!changed);
    this.message.set(changed ? 'Password updated.' : 'Current password is incorrect.');
    this.current = '';
    this.next = '';
  }
}
