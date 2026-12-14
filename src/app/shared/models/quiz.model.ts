export type Difficulte = 'Facile' | 'Moyen' | 'Difficile';
export type RoleUtilisateur = 'etudiant' | 'professeur';
export type ModeEvaluation = 'test' | 'examen';

export interface Question {
  id: number;
  texte: string;
  choix: string[];
  bonneReponse: number;
  explication?: string;
}

export interface Quiz {
  id: number;
  titre: string;
  categorie: string;
  difficulte: Difficulte;
  questions: Question[];
}

export interface Reponse {
  questionId: number;
  choixIndex: number | null;
  correcte: boolean;
}

export interface Resultat {
  quizId: number;
  evaluationId: string;
  mode: ModeEvaluation;
  quizTitre: string;
  pseudo?: string;
  score: number;
  total: number;
  tauxReussite: number;
  reponses: Reponse[];
  date: string;
}

export interface EntreeClassement {
  id: string;
  quizId: number;
  apogee?: string;
  pseudo: string;
  score: number;
  total: number;
  date: string;
}
