export type Difficulte = 'Facile' | 'Moyen' | 'Difficile';
export type ModeEvaluation = 'test' | 'examen';
export type RoleUtilisateur = 'etudiant' | 'professeur';

export type Texte = string | { fr: string; ar?: string; en?: string };

export interface Question {
  id: number;
  texte: Texte;
  choix: Texte[];
  bonneReponse: number;
  explication?: Texte;
}

export interface Quiz {
  id: number;
  titre: Texte;
  categorie: Texte;
  difficulte: Difficulte;
  questions: Question[];
  passage?: Texte;
  codeAcces?: string;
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
  apogee?: string;
  quizId: number;
  pseudo: string;
  score: number;
  total: number;
  date: string;
}
