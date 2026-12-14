export type Difficulte = 'Facile' | 'Moyen' | 'Difficile';

export interface Question {
  id: number;
  texte: string;
  choix: string[];        // always 4 choices
  bonneReponse: number;   // index (0 to 3) of the correct choice
}

export interface Quiz {
  id: number;
  titre: string;
  categorie: string;
  difficulte: Difficulte;
  questions: Question[];
  ownerId?: string;
  published?: boolean;
}

// One answer given by the player
export interface Reponse {
  questionId: number;
  choixIndex: number | null; // null = no answer (time ran out)
  correcte: boolean;
}

// What my module sends to the Results page
export interface Resultat {
  quizId: number;
  quizTitre: string;
  pseudo?: string;
  score: number;
  total: number;
  tauxReussite: number;     // percentage, 0 to 100
  reponses: Reponse[];
  date: string;             // ISO date
  attemptId?: string;
  xpEarned?: number;
}
