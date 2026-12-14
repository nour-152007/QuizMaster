export type Difficulte = 'Facile' | 'Moyen' | 'Difficile';

// Un texte peut être simple (string) ou traduit ({ fr, ar, en })
export type Texte = string | { fr: string; ar?: string; en?: string };

export interface Question {
  id: number;
  texte: Texte;
  choix: Texte[];         // always 4 choices
  bonneReponse: number;   // index (0 to 3) of the correct choice
}

export interface Quiz {
  id: number;
  titre: Texte;
  categorie: Texte;
  difficulte: Difficulte;
  questions: Question[];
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
  quizTitre: string;        // reste un string (voir point 5)
  pseudo?: string;
  score: number;
  total: number;
  tauxReussite: number;     // percentage, 0 to 100
  reponses: Reponse[];
  date: string;             // ISO date
}



// Une ligne du classement (Top 5 par quiz)
export interface EntreeClassement {
  quizId: number;
  pseudo: string;
  score: number;
  total: number;
  date: string;
}
