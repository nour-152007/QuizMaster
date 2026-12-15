
export type Difficulte = 'Facile' | 'Moyen' | 'Difficile';
export type ModeEvaluation = 'test' | 'examen';
export type StatutQuiz = 'brouillon' | 'publie' | 'ferme';

export interface Question {
  id: number;
  texte: string;
  choix: string[];
  bonneReponse: number;
}

export interface Quiz {
  id: number;
  titre: string;
  categorie: string;
  difficulte: Difficulte;
  questions: Question[];
  ownerId?: string;
  published?: boolean;
  mode?: ModeEvaluation;
  code?: string;
  statut?: StatutQuiz;
  dureeMinutes?: number | null;
  dateOuverture?: string | null;
  dateFermeture?: string | null;
  nombreTentativesMax?: number | null;
  afficherScoreImmediatement?: boolean;
  afficherCorrectionsApres?: boolean;
  description?: string;
  createdAt?: string;
}

// One answer given by the player
export interface Reponse {
  questionId: number;
  choixIndex: number | null;
  correcte: boolean;
}

// What the Passage Quiz module sends to the Results page
export interface Resultat {
  quizId: number;
  quizTitre: string;
  pseudo?: string;
  score: number;
  total: number;
  tauxReussite: number;
  reponses: Reponse[];
  date: string;
  attemptId?: string;
  xpEarned?: number;
  studentId?: string;
  mode?: ModeEvaluation;
  scoreVisible?: boolean;
}

// Une ligne du classement (Top 5 par quiz)
export interface EntreeClassement {
  quizId: number;
  pseudo: string;
  score: number;
  total: number;
  date: string;
}
