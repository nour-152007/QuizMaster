import { Quiz } from '../../shared/models/quiz.model';

// TEMPORARY: delete this file when the team's QuizService provides real quizzes.
export const QUIZ_EXEMPLE: Quiz = {
  id: 0,
  titre: 'Culture générale (exemple)',
  categorie: 'Général',
  difficulte: 'Facile',
  questions: [
    {
      id: 1,
      texte: 'Quel framework utilise-t-on pour ce projet ?',
      choix: ['React', 'Angular', 'Vue', 'Svelte'],
      bonneReponse: 1,
    },
    {
      id: 2,
      texte: 'Quelle est la capitale du Maroc ?',
      choix: ['Casablanca', 'Marrakech', 'Rabat', 'Tétouan'],
      bonneReponse: 2,
    },
    {
      id: 3,
      texte: 'Quel langage est typé et compilé vers JavaScript ?',
      choix: ['Python', 'TypeScript', 'PHP', 'Java'],
      bonneReponse: 1,
    },
  ],
};