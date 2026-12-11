
import { Component } from '@angular/core';
import { PassageQuiz } from './features/passage-quiz/passage-quiz';

@Component({
  imports: [PassageQuiz],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {}
