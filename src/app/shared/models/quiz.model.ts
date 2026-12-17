export type Difficulte = 'Facile' | 'Moyen' | 'Difficile';
export type ModeEvaluation = 'test' | 'revision' | 'examen' | 'temps-limite';
export function estModeExamen(mode?: ModeEvaluation | null): boolean {
  return mode === 'examen' || mode === 'temps-limite';
}
export type StatutQuiz = 'brouillon' | 'publie' | 'ferme' | 'desactive';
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

export interface Reponse {
  questionId: number;
  choixIndex: number | null;
  correcte: boolean;
}

export interface Resultat {
  quizId: number;
  evaluationId?: string;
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

export interface EntreeClassement {
  id: string;
  apogee?: string;
  quizId: number;
  pseudo: string;
  score: number;
  total: number;
  date: string;
}
