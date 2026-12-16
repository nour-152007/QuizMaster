export type Difficulte = 'Facile' | 'Moyen' | 'Difficile';
/** Modes proposés dans l'espace professeur. Les anciens quiz utilisent encore `test` et `examen`. */
export type ModeEvaluation = 'test' | 'revision' | 'examen' | 'temps-limite';
export type StatutQuiz = 'brouillon' | 'publie' | 'ferme';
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
  mode?: ModeEvaluation;
  description?: Texte;
  dureeMinutes?: number | null;
  durationMinutes?: number | null;
  nombreTentativesMax?: number | null;
  dateOuverture?: string | null;
  dateFermeture?: string | null;
  afficherScoreImmediatement?: boolean;
  afficherCorrectionsApres?: boolean;
  afficherCorrections?: boolean;
  showCorrectionsAfterSubmit?: boolean;
  ownerId?: string;
  code?: string;
  statut?: StatutQuiz;
  published?: boolean;
  createdAt?: string;
}

export interface Reponse {
  questionId: number;
  choixIndex: number | null;
  correcte: boolean;
}

export interface Resultat {
  quizId: number;
  evaluationId?: string;
  mode?: ModeEvaluation;
  quizTitre: string;
  pseudo?: string;
  score: number;
  total: number;
  tauxReussite: number;
  reponses: Reponse[];
  date: string;
  attemptId?: string;
  studentId?: string;
  scoreVisible?: boolean;
  xpEarned?: number;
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
