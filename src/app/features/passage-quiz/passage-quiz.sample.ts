import { Quiz } from '../../shared/models/quiz.model';

export type QuestionAvecExplication = Quiz['questions'][number] & {
  explication: string;
};

export type QuizAvecPassage = Omit<Quiz, 'questions'> & {
  passage?: string;
  questions: QuestionAvecExplication[];
};

// Example data for developing the passage-taking experience without a backend.
export const QUIZ_EXEMPLE: QuizAvecPassage = {
  id: 1,
  titre: 'Les jardins urbains',
  categorie: 'Environnement',
  difficulte: 'Moyen',
  passage:
    'Dans plusieurs villes, des habitants transforment des terrains inutilisés en jardins partagés. Chaque participant peut y cultiver des légumes, des herbes ou des fleurs, puis échanger une partie de sa récolte avec ses voisins. Ces espaces ne servent pas seulement à produire de la nourriture : ils offrent aussi un lieu de rencontre et permettent aux enfants d’observer le cycle des plantes.\n\nÀ Lyon, un ancien parking a ainsi été converti en jardin. Les jardiniers ont choisi des bacs surélevés, car le sol était trop compact pour être cultivé directement. Ils récupèrent l’eau de pluie dans une cuve et organisent les arrosages tôt le matin afin de limiter l’évaporation. Le projet a attiré de nouveaux bénévoles, mais son succès a aussi créé un défi : il faut désormais répartir clairement les tâches et les récoltes pour que chacun puisse contribuer.',
  questions: [
    {
      id: 1,
      texte: 'Pourquoi les habitants créent-ils des jardins partagés, selon le passage ?',
      choix: [
        'Uniquement pour vendre des légumes aux commerces locaux.',
        'Pour cultiver, partager les récoltes et créer un lieu de rencontre.',
        'Pour remplacer tous les parcs publics de leur quartier.',
        'Pour empêcher les enfants de jouer sur les terrains inutilisés.',
      ],
      bonneReponse: 1,
      explication:
        'Le texte cite à la fois la culture, l’échange des récoltes et les rencontres entre voisins.',
    },
    {
      id: 2,
      texte: 'Pourquoi le jardin de Lyon utilise-t-il des bacs surélevés ?',
      choix: [
        'Le terrain reçoit trop peu de lumière pour les plantations.',
        'Les jardiniers veulent séparer les fleurs des légumes.',
        'Le sol est trop compact pour y planter directement.',
        'La cuve d’eau de pluie occupe tout le terrain.',
      ],
      bonneReponse: 2,
      explication:
        'Le passage précise que le sol de l’ancien parking était trop compact pour être cultivé directement.',
    },
    {
      id: 3,
      texte: 'À quel moment les bénévoles arrosent-ils le jardin, et dans quel but ?',
      choix: [
        'Le soir, pour permettre aux enfants de participer après l’école.',
        'Tôt le matin, pour limiter l’évaporation de l’eau.',
        'À midi, pour que l’eau atteigne les racines plus rapidement.',
        'Après chaque récolte, pour nettoyer les bacs.',
      ],
      bonneReponse: 1,
      explication:
        'Ils arrosent tôt le matin afin que moins d’eau s’évapore.',
    },
    {
      id: 4,
      texte: 'Quel effet inattendu le succès du projet a-t-il produit ?',
      choix: [
        'Il a rendu nécessaire une meilleure répartition des tâches et des récoltes.',
        'Il a obligé les bénévoles à abandonner la récupération de l’eau de pluie.',
        'Il a réduit le nombre de personnes souhaitant participer.',
        'Il a conduit la ville à reconstruire l’ancien parking.',
      ],
      bonneReponse: 0,
      explication:
        'L’arrivée de nouveaux bénévoles rend l’organisation des tâches et des récoltes plus importante.',
    },
    {
      id: 5,
      texte: 'Quelle conclusion est la mieux soutenue par le passage ?',
      choix: [
        'Un jardin partagé fonctionne sans organisation dès qu’il attire des bénévoles.',
        'Les jardins urbains peuvent associer production alimentaire, apprentissage et vie de quartier.',
        'La récupération de l’eau de pluie empêche toute difficulté liée au jardinage.',
        'Les jardins partagés sont surtout utiles dans les villes où le sol est fertile.',
      ],
      bonneReponse: 1,
      explication:
        'Le texte présente plusieurs rôles complémentaires du jardin et mentionne aussi le besoin d’organisation.',
    },
  ],
};
