// ============================================================================
// Headcase — contenu de base (scénarios + agendas)
// Reflète docs/contenu.md. Extensible : ajouter des scénarios / agendas ici.
// ============================================================================

import type { Scenario, Agenda, Facette, Situation, EpilogueRule } from "./index";

// --- Scénario : « La Semaine de Kevin » --------------------------------------

export const KEVIN: Scenario = {
  id: "kevin",
  title: "La Semaine de Kevin",
  host: "Kevin, 34 ans",
  facettes: [
    { id: "carriere", label: "Carrière", emoji: "💼", min: 0, max: 10, start: 5 },
    { id: "social", label: "Vie sociale", emoji: "🍻", min: 0, max: 10, start: 5 },
    { id: "mental", label: "Santé mentale", emoji: "🧠", min: 0, max: 10, start: 5 },
    { id: "amour", label: "Amour", emoji: "❤️", min: 0, max: 10, start: 5 },
  ],
  situations: [
    {
      id: "k1",
      title: "Rester tard pour finir le dossier du boss",
      ifAdopted: [{ facette: "carriere", delta: 2 }, { facette: "mental", delta: -1 }, { facette: "social", delta: -1 }],
      ifRejected: [{ facette: "carriere", delta: -1 }],
    },
    {
      id: "k2",
      title: "Dire oui à l'apéro surprise de ce soir",
      ifAdopted: [{ facette: "social", delta: 2 }, { facette: "mental", delta: 1 }, { facette: "carriere", delta: -1 }],
      ifRejected: [{ facette: "social", delta: -1 }],
    },
    {
      id: "k3",
      title: "Envoyer enfin un message à son crush",
      ifAdopted: [{ facette: "amour", delta: 2 }, { facette: "mental", delta: -1 }],
      ifRejected: [{ facette: "amour", delta: -1 }],
    },
    {
      id: "k4",
      title: "Se lever à 6h pour reprendre le sport",
      ifAdopted: [{ facette: "mental", delta: 2 }, { facette: "social", delta: -1 }],
      ifRejected: [],
    },
    {
      id: "k5",
      title: "Répondre sèchement au collègue relou",
      ifAdopted: [{ facette: "mental", delta: 1 }, { facette: "carriere", delta: -2 }],
      ifRejected: [{ facette: "mental", delta: -1 }],
    },
    {
      id: "k6",
      title: "Accepter la promotion (plus de responsabilités)",
      ifAdopted: [{ facette: "carriere", delta: 3 }, { facette: "mental", delta: -2 }, { facette: "amour", delta: -1 }],
      ifRejected: [{ facette: "carriere", delta: -1 }],
    },
    {
      id: "k7",
      title: "Annuler le date pour boucler un projet",
      ifAdopted: [{ facette: "carriere", delta: 1 }, { facette: "amour", delta: -2 }],
      ifRejected: [{ facette: "amour", delta: 1 }, { facette: "carriere", delta: -1 }],
    },
    {
      id: "k8",
      title: "Commander à manger avec les potes plutôt que cuisiner sain",
      ifAdopted: [{ facette: "social", delta: 1 }, { facette: "carriere", delta: 1 }, { facette: "mental", delta: -1 }],
      ifRejected: [{ facette: "mental", delta: 1 }],
    },
    {
      id: "k9",
      title: "Poster une story un peu trop perso à 2h du mat",
      ifAdopted: [{ facette: "social", delta: 1 }, { facette: "amour", delta: -1 }, { facette: "mental", delta: -1 }],
      ifRejected: [],
    },
    {
      id: "k10",
      title: "Faire une déclaration en public au mariage de sa cousine",
      ifAdopted: [{ facette: "amour", delta: 3 }, { facette: "mental", delta: -2 }],
      ifRejected: [{ facette: "amour", delta: -1 }, { facette: "mental", delta: 1 }],
    },
    {
      id: "k11",
      title: "Poser une semaine de congé imprévue",
      ifAdopted: [{ facette: "mental", delta: 3 }, { facette: "carriere", delta: -2 }],
      ifRejected: [{ facette: "mental", delta: -1 }],
    },
    {
      id: "k12",
      title: "Rester au lit et ghoster tout le monde aujourd'hui",
      ifAdopted: [{ facette: "mental", delta: 2 }, { facette: "social", delta: -2 }, { facette: "carriere", delta: -1 }],
      ifRejected: [],
    },
    {
      id: "k13",
      title: "Adopter un iguane et l'appeler Jean-Claude",
      ifAdopted: [{ facette: "social", delta: 1 }, { facette: "mental", delta: 1 }, { facette: "carriere", delta: -1 }],
      ifRejected: [],
    },
    {
      id: "k14",
      title: "Répondre « à tous » au mail de la DRH avec un mème",
      ifAdopted: [{ facette: "social", delta: 2 }, { facette: "carriere", delta: -2 }],
      ifRejected: [],
    },
    {
      id: "k15",
      title: "S'inscrire à un cours d'impro théâtrale",
      ifAdopted: [{ facette: "social", delta: 1 }, { facette: "amour", delta: 1 }, { facette: "carriere", delta: -1 }],
      ifRejected: [],
    },
    {
      id: "k16",
      title: "Simuler une angine pour un marathon de série",
      ifAdopted: [{ facette: "mental", delta: 2 }, { facette: "carriere", delta: -1 }, { facette: "social", delta: -1 }],
      ifRejected: [{ facette: "mental", delta: -1 }],
    },
  ],
  // Épilogues (contenu.md §4) — la première règle qui matche donne le mot de la fin.
  epilogues: [
    {
      when: (f) => f.carriere >= 8 && f.mental <= 3,
      text: "Kevin décroche le poste de ses rêves… qu'il occupera depuis son lit, en arrêt maladie.",
    },
    {
      when: (f) => f.amour >= 8 && f.carriere <= 3,
      text: "Kevin a trouvé l'amour. Son patron, lui, ne l'a pas retrouvé lundi matin.",
    },
    {
      when: (f) => f.social >= 8 && f.mental <= 3,
      text: "Kevin est l'âme de toutes les soirées. Il dort trois heures par nuit.",
    },
    {
      when: (f) => Object.values(f).every((v) => v <= 3),
      text: "Kevin envisage sérieusement de tout plaquer pour élever des chèvres. Le Saboteur exulte.",
    },
    {
      when: (f) => Object.values(f).every((v) => v >= 4 && v <= 6),
      text: "Une semaine parfaitement médiocre. Kevin ne s'en souviendra pas. Le Médiocre, si.",
    },
    {
      when: (f) => f.mental >= 8 && f.carriere <= 3,
      text: "Kevin rayonne de sérénité. Il médite. Il respire. Il est aussi au chômage.",
    },
    {
      when: (f) => Object.values(f).every((v) => v >= 8),
      text: "Carrière, amis, amour, zénitude : Kevin a tout réussi. Personne n'y croit, pas même lui.",
    },
  ],
  epilogueFallback:
    "Kevin a survécu à sa semaine. Les Voix, elles, préparent déjà la prochaine.",
};

// --- Scénario : « Le Quotidien Absurde » (le mode barré, cf. contenu.md §2) ---

export const ABSURDE: Scenario = {
  id: "absurde",
  title: "Le Quotidien Absurde",
  host: "Jean-Mi, 41 ans, un homme sans histoire",
  facettes: [
    { id: "tennis", label: "Niveau au tennis", emoji: "🎾", min: 0, max: 10, start: 5 },
    { id: "dents", label: "Hygiène dentaire", emoji: "🦷", min: 0, max: 10, start: 5 },
    { id: "rangement", label: "Rangement de l'appart", emoji: "🧹", min: 0, max: 10, start: 5 },
    { id: "culture", label: "Culture générale", emoji: "📚", min: 0, max: 10, start: 5 },
  ],
  situations: [
    {
      id: "a1",
      title: "Regarder un documentaire sur les poulpes au lieu d'aller au tennis",
      ifAdopted: [{ facette: "culture", delta: 2 }, { facette: "tennis", delta: -1 }],
      ifRejected: [{ facette: "tennis", delta: 1 }, { facette: "culture", delta: -1 }],
    },
    {
      id: "a2",
      title: "Acheter la brosse à dents électrique à 249 €",
      ifAdopted: [{ facette: "dents", delta: 3 }, { facette: "rangement", delta: -1 }],
      ifRejected: [],
    },
    {
      id: "a3",
      title: "Défier Gérard, 74 ans, champion du club",
      ifAdopted: [{ facette: "tennis", delta: 2 }, { facette: "dents", delta: -1 }],
      ifRejected: [{ facette: "tennis", delta: -1 }],
    },
    {
      id: "a4",
      title: "Jeter tout ce qui ne « suscite pas de joie »",
      ifAdopted: [{ facette: "rangement", delta: 3 }, { facette: "culture", delta: -1 }, { facette: "tennis", delta: -1 }],
      ifRejected: [{ facette: "rangement", delta: -1 }],
    },
    {
      id: "a5",
      title: "Se brosser les dents pendant l'échauffement (multitâche)",
      ifAdopted: [{ facette: "dents", delta: 2 }, { facette: "tennis", delta: -2 }],
      ifRejected: [],
    },
    {
      id: "a6",
      title: "Réviser le Trivial Pursuit au petit-déjeuner",
      ifAdopted: [{ facette: "culture", delta: 2 }, { facette: "dents", delta: -1 }],
      ifRejected: [],
    },
    {
      id: "a7",
      title: "S'inscrire au tournoi « raquettes en bois uniquement »",
      ifAdopted: [{ facette: "tennis", delta: 1 }, { facette: "culture", delta: 1 }, { facette: "rangement", delta: -1 }],
      ifRejected: [{ facette: "tennis", delta: -1 }],
    },
    {
      id: "a8",
      title: "Installer du fil dentaire dans chaque pièce de la maison",
      ifAdopted: [{ facette: "dents", delta: 2 }, { facette: "rangement", delta: -2 }],
      ifRejected: [{ facette: "dents", delta: -1 }],
    },
    {
      id: "a9",
      title: "Apprendre les rois de France sous la douche (post-its étanches)",
      ifAdopted: [{ facette: "culture", delta: 2 }, { facette: "rangement", delta: -1 }],
      ifRejected: [],
    },
    {
      id: "a10",
      title: "Transformer le salon en court de tennis miniature",
      ifAdopted: [{ facette: "tennis", delta: 2 }, { facette: "rangement", delta: -3 }],
      ifRejected: [],
    },
    {
      id: "a11",
      title: "Vendre la télé pour acheter une encyclopédie en 24 volumes",
      ifAdopted: [{ facette: "culture", delta: 3 }, { facette: "rangement", delta: -1 }, { facette: "tennis", delta: -1 }],
      ifRejected: [{ facette: "culture", delta: -1 }],
    },
    {
      id: "a12",
      title: "Ranger l'appart en suivant un tuto de « minimalisme japonais »",
      ifAdopted: [{ facette: "rangement", delta: 2 }, { facette: "culture", delta: 1 }, { facette: "tennis", delta: -1 }],
      ifRejected: [{ facette: "rangement", delta: -1 }],
    },
  ],
  epilogues: [
    {
      when: (f) => f.tennis >= 8 && f.rangement <= 3,
      text: "Jean-Mi a un revers de champion et un appartement de zone sinistrée. Il sert des aces au milieu des cartons.",
    },
    {
      when: (f) => f.culture >= 8 && f.tennis <= 3,
      text: "Jean-Mi sait tout sur tout, sauf tenir une raquette. Au club, on l'appelle « Wikipédia ».",
    },
    {
      when: (f) => f.dents >= 9,
      text: "Le sourire de Jean-Mi éblouit les radars. Son dentiste l'a affiché dans la salle d'attente.",
    },
    {
      when: (f) => Object.values(f).every((v) => v <= 3),
      text: "Tennis nul, dents douteuses, appart en ruine, cerveau vide : Jean-Mi repart de zéro. Littéralement.",
    },
    {
      when: (f) => Object.values(f).every((v) => v >= 4 && v <= 6),
      text: "Une semaine remarquablement quelconque. Même le poisson rouge de Jean-Mi n'a rien remarqué.",
    },
    {
      when: (f) => Object.values(f).every((v) => v >= 8),
      text: "Champion de tennis cultivé, aux dents parfaites, dans un appart immaculé. Jean-Mi fait peur, maintenant.",
    },
  ],
  epilogueFallback:
    "Jean-Mi continue sa petite vie. Quelque part dans sa tête, une voix murmure : « et si on prenait un chien ? »",
};

// --- Scénario : « Le Récital du Siècle » ---------------------------------------

export const RECITAL: Scenario = {
  id: "recital",
  title: "Le Récital du Siècle",
  host: "Gérard, 52 ans, pianiste de concours",
  facettes: [
    { id: "doigts", label: "Souplesse des doigts", emoji: "🖐️", min: 0, max: 10, start: 5 },
    { id: "stress", label: "Stress", emoji: "😬", min: 0, max: 10, start: 5 },
    { id: "langues", label: "Langues parlées", emoji: "🗣️", min: 0, max: 10, start: 5 },
    { id: "prestige", label: "Prestige", emoji: "🎩", min: 0, max: 10, start: 5 },
  ],
  situations: [
    {
      id: "r1",
      title: "Faire 4 heures de gammes avant le petit-déjeuner",
      ifAdopted: [{ facette: "doigts", delta: 2 }, { facette: "stress", delta: 1 }],
      ifRejected: [{ facette: "doigts", delta: -1 }],
    },
    {
      id: "r2",
      title: "Apprendre le japonais pour saluer le jury de Tokyo",
      ifAdopted: [{ facette: "langues", delta: 2 }, { facette: "doigts", delta: -1 }],
      ifRejected: [],
    },
    {
      id: "r3",
      title: "Boire la tisane « spécial zénitude » du voisin chaman",
      ifAdopted: [{ facette: "stress", delta: -2 }, { facette: "doigts", delta: -1 }],
      ifRejected: [{ facette: "stress", delta: 1 }],
    },
    {
      id: "r4",
      title: "Accepter l'interview en direct à la télé nationale",
      ifAdopted: [{ facette: "prestige", delta: 2 }, { facette: "stress", delta: 2 }],
      ifRejected: [{ facette: "prestige", delta: -1 }],
    },
    {
      id: "r5",
      title: "Se mettre au tricot « pour muscler les doigts »",
      ifAdopted: [{ facette: "doigts", delta: 2 }, { facette: "prestige", delta: -1 }],
      ifRejected: [],
    },
    {
      id: "r6",
      title: "Insulter un critique musical en espéranto",
      ifAdopted: [{ facette: "langues", delta: 1 }, { facette: "stress", delta: -1 }, { facette: "prestige", delta: -2 }],
      ifRejected: [{ facette: "stress", delta: 1 }],
    },
    {
      id: "r7",
      title: "Jouer dans le métro « pour rester humble »",
      ifAdopted: [{ facette: "doigts", delta: 1 }, { facette: "stress", delta: -1 }, { facette: "prestige", delta: -1 }],
      ifRejected: [],
    },
    {
      id: "r8",
      title: "Répéter le morceau en apnée dans la piscine municipale",
      ifAdopted: [{ facette: "doigts", delta: 1 }, { facette: "stress", delta: 2 }],
      ifRejected: [],
    },
    {
      id: "r9",
      title: "Apprendre « merci » dans douze langues pour la tournée",
      ifAdopted: [{ facette: "langues", delta: 3 }, { facette: "doigts", delta: -1 }],
      ifRejected: [{ facette: "langues", delta: -1 }],
    },
    {
      id: "r10",
      title: "Tester le massage des mains par un ours certifié (spa exotique)",
      ifAdopted: [{ facette: "doigts", delta: 2 }, { facette: "stress", delta: 2 }],
      ifRejected: [],
    },
    {
      id: "r11",
      title: "Annuler le concert de Vienne pour « raisons artistiques »",
      ifAdopted: [{ facette: "stress", delta: -3 }, { facette: "prestige", delta: -2 }],
      ifRejected: [{ facette: "stress", delta: 1 }],
    },
    {
      id: "r12",
      title: "Relever le défi TikTok : la Campanella avec des moufles",
      ifAdopted: [{ facette: "prestige", delta: 2 }, { facette: "doigts", delta: -2 }],
      ifRejected: [],
    },
  ],
  epilogues: [
    {
      when: (f) => f.doigts >= 8 && f.stress >= 8,
      text: "Les doigts de Gérard volent sur le clavier. Son œil gauche, lui, n'a pas cligné depuis mardi.",
    },
    {
      when: (f) => f.stress <= 2 && f.doigts <= 3,
      text: "Gérard est l'homme le plus détendu d'Europe. Il ne joue plus une note, mais quel bien-être.",
    },
    {
      when: (f) => f.langues >= 8,
      text: "Gérard remercie le jury en quatorze langues. Ému, le jury oublie qu'il a joué faux.",
    },
    {
      when: (f) => f.prestige >= 8 && f.doigts <= 3,
      text: "Le monde entier s'arrache Gérard. Personne n'a remarqué qu'il mime le piano depuis le deuxième mouvement.",
    },
    {
      when: (f) => Object.values(f).every((v) => v <= 3),
      text: "Carrière finie, doigts rouillés, trac envolé : Gérard a enfin le temps d'apprendre le thérémine.",
    },
  ],
  epilogueFallback:
    "Le récital aura bien lieu. Dans quelle langue, avec quels doigts et quel trac — mystère.",
};

// ============================================================================
// Moteur « Méli-mélo » — scénario généré : 4 facettes tirées d'un pool global,
// deck recomposé à partir des situations portées par chaque facette.
// Principe : chaque situation appartient à UNE facette (effet principal) ; ses
// effets secondaires sont abstraits (« -1 sur une autre jauge ») et sont
// recâblés au tirage vers les facettes réellement en jeu. L'absurde des
// combinaisons (« Défier Gérard au tennis » → Longueur de cheveux −1) est
// assumé : c'est le ton du jeu.
// ============================================================================

/** Situation « portable » : effet principal sur sa facette + effets secondaires abstraits. */
export interface PoolSituation {
  title: string;
  /** Delta sur la facette porteuse si adopté (peut être négatif). */
  main: number;
  /** Deltas secondaires si adopté, recâblés vers d'autres facettes tirées (distinctes). */
  side?: number[];
  /** Delta sur la facette porteuse si refusé (souvent absent = statu quo). */
  rejectedMain?: number;
}

export interface PoolFacette extends Facette {
  situations: PoolSituation[];
}

export const FACETTE_POOL: PoolFacette[] = [
  {
    id: "carriere", label: "Carrière", emoji: "💼", min: 0, max: 10, start: 5,
    situations: [
      { title: "Rester tard pour finir le dossier du boss", main: 2, side: [-1], rejectedMain: -1 },
      { title: "Accepter la promo « avec plus de responsabilités »", main: 3, side: [-1, -1], rejectedMain: -1 },
      { title: "Mettre « expert en synergie » sur LinkedIn", main: 1, side: [-1] },
    ],
  },
  {
    id: "amour", label: "Amour", emoji: "❤️", min: 0, max: 10, start: 5,
    situations: [
      { title: "Envoyer ENFIN un message au crush", main: 2, side: [-1], rejectedMain: -1 },
      { title: "Faire une déclaration au mariage de la cousine", main: 3, side: [-2], rejectedMain: -1 },
      { title: "S'inscrire sur l'appli de rencontre pour fans de fromage", main: 2, side: [-1] },
    ],
  },
  {
    id: "social", label: "Vie sociale", emoji: "🍻", min: 0, max: 10, start: 5,
    situations: [
      { title: "Dire oui à l'apéro surprise de ce soir", main: 2, side: [-1], rejectedMain: -1 },
      { title: "Organiser une soirée jeux « juste une heure »", main: 2, side: [-1, -1] },
      { title: "Répondre « à tous » avec un mème", main: 2, side: [-2] },
    ],
  },
  {
    id: "mental", label: "Santé mentale", emoji: "🧠", min: 0, max: 10, start: 5,
    situations: [
      { title: "Poser une semaine de congé imprévue", main: 3, side: [-2], rejectedMain: -1 },
      { title: "Méditer 10 minutes sans toucher son téléphone", main: 2, side: [-1] },
      { title: "Rester au lit et ghoster tout le monde", main: 2, side: [-1, -1] },
    ],
  },
  {
    id: "tennis", label: "Niveau au tennis", emoji: "🎾", min: 0, max: 10, start: 5,
    situations: [
      { title: "Défier Gérard, 74 ans, champion du club", main: 2, side: [-1], rejectedMain: -1 },
      { title: "Transformer le salon en court de tennis miniature", main: 2, side: [-2] },
      { title: "Regarder 6 h de tutos « revers slicé »", main: 1, side: [-1] },
    ],
  },
  {
    id: "stress", label: "Stress", emoji: "😬", min: 0, max: 10, start: 5,
    situations: [
      { title: "Vérifier ses mails à 3 h du matin « au cas où »", main: 2, side: [-1], rejectedMain: -1 },
      { title: "Accepter de faire le discours improvisé", main: 2, side: [1] },
      { title: "Boire un quatrième café « pour être efficace »", main: 2, side: [-1] },
    ],
  },
  {
    id: "doigts", label: "Souplesse des doigts", emoji: "🖐️", min: 0, max: 10, start: 5,
    situations: [
      { title: "Faire 4 h de gammes avant le petit-déjeuner", main: 2, side: [-1], rejectedMain: -1 },
      { title: "Se mettre au tricot de compétition", main: 2, side: [-1] },
      { title: "Tester le massage des mains par un ours certifié", main: 2, side: [-1] },
    ],
  },
  {
    id: "langues", label: "Langues parlées", emoji: "🗣️", min: 0, max: 10, start: 5,
    situations: [
      { title: "Apprendre « merci » en douze langues", main: 2, side: [-1], rejectedMain: -1 },
      { title: "Regarder la série en VO sans sous-titres", main: 2, side: [-1] },
      { title: "Insulter un inconnu en espéranto (il ne saura jamais)", main: 1, side: [1] },
    ],
  },
  {
    id: "cheveux", label: "Longueur de cheveux", emoji: "💇", min: 0, max: 10, start: 5,
    situations: [
      { title: "Annuler le coiffeur (repoussé depuis 2019)", main: 2, side: [-1] },
      { title: "Tester l'huile de yack « pousse miracle »", main: 2, side: [-1], rejectedMain: -1 },
      { title: "Dormir en bonnet de soie comme les influenceurs", main: 1, side: [-1] },
    ],
  },
  {
    id: "dev", label: "Skills de développeur", emoji: "💻", min: 0, max: 10, start: 5,
    situations: [
      { title: "Recoder son site perso « en un week-end »", main: 2, side: [-1, -1], rejectedMain: -1 },
      { title: "Répondre à une question sur Stack Overflow", main: 2, side: [-1] },
      { title: "Migrer tout le projet en Rust, évidemment", main: 3, side: [-2] },
    ],
  },
  {
    id: "timidite", label: "Timidité", emoji: "😳", min: 0, max: 10, start: 5,
    situations: [
      { title: "Éviter le voisin par l'escalier de service", main: 2, side: [-1] },
      { title: "Répéter « salut » 40 fois avant de dire « bonjour »", main: 1, side: [-1] },
      { title: "Prendre la parole en réunion (par accident)", main: -2, side: [1], rejectedMain: 1 },
    ],
  },
  {
    id: "cuisine", label: "Talent en cuisine", emoji: "🍳", min: 0, max: 10, start: 5,
    situations: [
      { title: "Tenter le soufflé du chef étoilé de YouTube", main: 2, side: [-1], rejectedMain: -1 },
      { title: "Inviter du monde pour tester le curry mystère", main: 2, side: [-1] },
      { title: "Acheter du sel « artisanal de l'Himalaya »", main: 1, side: [-1] },
    ],
  },
  {
    id: "karma", label: "Karma", emoji: "🔮", min: 0, max: 10, start: 5,
    situations: [
      { title: "Aider une inconnue à porter son canapé", main: 2, side: [-1] },
      { title: "Rendre le portefeuille trouvé (avec les billets)", main: 3, side: [-1], rejectedMain: -2 },
      { title: "Doubler tout le monde à la boulangerie", main: -2, side: [1], rejectedMain: 1 },
    ],
  },
  {
    id: "culture", label: "Culture générale", emoji: "📚", min: 0, max: 10, start: 5,
    situations: [
      { title: "Le documentaire sur les poulpes plutôt que la soirée", main: 2, side: [-1] },
      { title: "Apprendre les rois de France sous la douche", main: 2, side: [-1] },
      { title: "Lire la notice du micro-ondes « pour savoir »", main: 1 },
    ],
  },
];

const MELIMELO_HOSTS = [
  "Sam, 29 ans",
  "Dominique, 47 ans",
  "Camille, 33 ans",
  "Maurice, 61 ans",
  "Léa, 26 ans",
  "Jean-Paul, 52 ans",
];

function shuffleInPlace<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Épilogues génériques construits sur le tirage (labels réels dans les textes). */
function buildEpilogues(host: string, facettes: Facette[]): { rules: EpilogueRule[]; fallback: string } {
  const first = host.split(",")[0];
  const rules: EpilogueRule[] = [];
  for (const hi of facettes) {
    for (const lo of facettes) {
      if (hi.id === lo.id) continue;
      rules.push({
        when: (f) => f[hi.id] >= 8 && f[lo.id] <= 2,
        text: `${first} est désormais imbattable côté ${hi.label.toLowerCase()}. Pour ${lo.label.toLowerCase()}, en revanche… on évite le sujet.`,
      });
    }
  }
  rules.push(
    {
      when: (f) => Object.values(f).every((v) => v >= 8),
      text: `${first} a tout réussi en même temps. Les Voix se regardent, soupçonneuses : quelqu'un a triché.`,
    },
    {
      when: (f) => Object.values(f).every((v) => v <= 3),
      text: `Tout. Absolument tout est en ruine. ${first} recommence sa vie de zéro. Beau travail, les Voix.`,
    },
    {
      when: (f) => Object.values(f).every((v) => v >= 4 && v <= 6),
      text: `Une semaine d'une médiocrité remarquable. ${first} ne s'en souviendra pas. Le Médiocre, si.`,
    }
  );
  return {
    rules,
    fallback: `${first} a vécu une semaine étrange, pleine de décisions inexplicables. Les Voix, elles, en redemandent.`,
  };
}

/** Génère un scénario aléatoire : 4 facettes du pool + deck recomposé + épilogues. */
export function buildRandomScenario(facetteCount = 4): Scenario {
  const drawn = shuffleInPlace([...FACETTE_POOL]).slice(0, facetteCount);
  const host = MELIMELO_HOSTS[Math.floor(Math.random() * MELIMELO_HOSTS.length)];

  const situations: Situation[] = [];
  for (const pf of drawn) {
    pf.situations.forEach((ps, i) => {
      const others = shuffleInPlace(drawn.filter((f) => f.id !== pf.id).map((f) => f.id));
      const ifAdopted = [{ facette: pf.id, delta: ps.main }];
      (ps.side ?? []).forEach((delta, k) => {
        const target = others[k % others.length];
        ifAdopted.push({ facette: target, delta });
      });
      situations.push({
        id: `${pf.id}-${i}`,
        title: ps.title,
        ifAdopted,
        ifRejected: ps.rejectedMain ? [{ facette: pf.id, delta: ps.rejectedMain }] : [],
      });
    });
  }

  const { rules, fallback } = buildEpilogues(host, drawn);
  return {
    id: "melimelo",
    title: "Méli-mélo",
    host,
    facettes: drawn.map(({ situations: _s, ...f }) => f),
    situations,
    epilogues: rules,
    epilogueFallback: fallback,
  };
}

/** Entrée du sélecteur pour le mode aléatoire — les facettes sont tirées au lancement. */
export const MELIMELO: Scenario = {
  id: "melimelo",
  title: "🎲 Méli-mélo (tout se mélange)",
  host: "Tiré au sort",
  facettes: [],
  situations: [],
};

export const SCENARIOS: Record<string, Scenario> = {
  kevin: KEVIN,
  absurde: ABSURDE,
  recital: RECITAL,
  melimelo: MELIMELO,
};

// --- Agendas de base (scoring autonome, cf. contenu.md §3) -------------------

const facetValues = (ctx: { facets: Record<string, number> }) => Object.values(ctx.facets);

export const AGENDAS: Agenda[] = [
  {
    id: "obsede",
    label: "L'Obsédé",
    describe: "+1 pt par point final de ta facette de prédilection.",
    assigns: 1,
    score: (c) => c.assignedFacet ? c.facets[c.assignedFacet] : 0,
  },
  {
    id: "perfectionniste",
    label: "Le Perfectionniste",
    describe: "+25 pts si ta facette de prédilection finit à 10, sinon 0.",
    assigns: 1,
    score: (c) => c.assignedFacet && c.facets[c.assignedFacet] >= 10 ? 25 : 0,
  },
  {
    id: "saboteur",
    label: "Le Saboteur",
    describe: "+2 pts par point sous 5 de ta facette de prédilection.",
    assigns: 1,
    score: (c) => c.assignedFacet ? 2 * Math.max(0, 5 - c.facets[c.assignedFacet]) : 0,
  },
  {
    id: "ange_gardien",
    label: "L'Ange gardien",
    describe: "+2 pts par point au-dessus de 5 de ta facette de prédilection.",
    assigns: 1,
    score: (c) => c.assignedFacet ? 2 * Math.max(0, c.facets[c.assignedFacet] - 5) : 0,
  },
  {
    id: "duo",
    label: "Le Duo",
    describe: "+2 pts par point de la somme de tes deux facettes de prédilection.",
    assigns: 2,
    score: (c) =>
      c.assignedFacet && c.assignedFacet2
        ? 2 * (c.facets[c.assignedFacet] + c.facets[c.assignedFacet2])
        : 0,
  },
  {
    id: "equilibre",
    label: "Le Grand Équilibre",
    describe: "+20 pts si aucune facette n'est < 3 ni > 8, sinon 0.",
    score: (c) => (facetValues(c).every((v) => v >= 3 && v <= 8) ? 20 : 0),
  },
  {
    id: "extremiste",
    label: "L'Extrémiste",
    describe: "+12 si au moins une facette finit à 10, +12 si au moins une finit à 0.",
    score: (c) => {
      const v = facetValues(c);
      return (v.some((x) => x >= 10) ? 12 : 0) + (v.some((x) => x <= 0) ? 12 : 0);
    },
  },
  {
    id: "chaotique",
    label: "Le Chaotique",
    describe: "+2 pts par point d'écart entre la facette la plus haute et la plus basse.",
    score: (c) => {
      const v = facetValues(c);
      return 2 * (Math.max(...v) - Math.min(...v));
    },
  },
  {
    id: "nostalgique",
    label: "Le Nostalgique",
    describe: "+6 pts par facette qui finit exactement à sa valeur de départ.",
    score: (c) => 6 * facetValues(c).filter((v) => v === c.facetStart).length,
  },
  {
    id: "fantome",
    label: "Le Fantôme",
    describe: "+2 pts par jeton d'influence non dépensé.",
    score: (c) => 2 * c.influenceLeft,
  },
  {
    id: "mediocre",
    label: "Le Médiocre",
    describe: "+5 pts par facette qui finit dans la fourchette 4-6.",
    score: (c) => 5 * facetValues(c).filter((v) => v >= 4 && v <= 6).length,
  },
  {
    id: "flambeur",
    label: "Le Flambeur",
    describe: "+30 pts si tu as dépensé toute ton influence avant la dernière Situation, sinon 0.",
    score: (c) => (c.spentAllBeforeLast ? 30 : 0),
  },
  {
    id: "tout_ou_rien",
    label: "Le Tout-ou-rien",
    describe: "+16 pts si ta facette de prédilection finit à 0 ou à 10 — peu importe le sens.",
    assigns: 1,
    score: (c) =>
      c.assignedFacet && (c.facets[c.assignedFacet] <= 0 || c.facets[c.assignedFacet] >= 10) ? 16 : 0,
  },
  {
    id: "jaloux",
    label: "Le Jaloux",
    describe: "+2 pts par point d'écart entre tes deux facettes de prédilection.",
    assigns: 2,
    score: (c) =>
      c.assignedFacet && c.assignedFacet2
        ? 2 * Math.abs(c.facets[c.assignedFacet] - c.facets[c.assignedFacet2])
        : 0,
  },
  {
    id: "astrologue",
    label: "L'Astrologue",
    describe: "+4 pts par facette qui finit sur un nombre pair (le cosmos aime la symétrie).",
    score: (c) => 4 * facetValues(c).filter((v) => v % 2 === 0).length,
  },
  {
    id: "coach",
    label: "Le Coach",
    describe: "+2 pts par point au-dessus de 7, toutes facettes confondues.",
    score: (c) => 2 * facetValues(c).reduce((s, v) => s + Math.max(0, v - 7), 0),
  },
  {
    id: "vautour",
    label: "Le Vautour",
    describe: "+2 pts par point sous 3, toutes facettes confondues.",
    score: (c) => 2 * facetValues(c).reduce((s, v) => s + Math.max(0, 3 - v), 0),
  },
  {
    id: "superstitieux",
    label: "Le Superstitieux",
    describe: "+13 pts par facette qui finit exactement à 7. Le chiffre porte-bonheur, évidemment.",
    score: (c) => 13 * facetValues(c).filter((v) => v === 7).length,
  },
];
