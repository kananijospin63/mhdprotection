// Constantes frontend : informations institutionnelles, navigation, contenus statiques.
export const ORGANIZATION = {
  name: 'MHDP',
  fullName: 'Mission for Human Dignity and Protection',
  tagline: 'Dignité, protection et espoir pour chaque personne',
  email: 'info@mhdprotection.org',
  phone: '+243 998 591 642',
  address:
    'N°30, Av. Kalehe, quartier Nyalukemba, commune d’Ibanda, ville de Bukavu.',
  // Deux sieges : Bukavu (siege historique) et Goma. `address` ci-dessus reste
  // l'adresse de reference (carte, pied de page) ; `seats` sert aux pages qui
  // detaillent les implantations (accueil, a propos, contact).
  seats: [
    {
      id: 'bukavu',
      city: 'Bukavu',
      address:
        'N°30, Av. Kalehe, quartier Nyalukemba, commune d’Ibanda, ville de Bukavu.',
    },
    {
      id: 'goma',
      city: 'Goma',
      address:
        'N°148, Av. Lac Kivu, quartier Himbi, commune de Goma, ville de Goma.',
    },
  ],
  // Siege de la mission : requete de recherche cartographique et coordonnees
  // (Bukavu, quartier Nyalukemba, commune d'Ibanda).
  mapQuery: 'Avenue Kalehe, Nyalukemba, Ibanda, Bukavu, République démocratique du Congo',
  mapCoordinates: { longitude: 28.8552, latitude: -2.4951 },
};

// Réseaux sociaux officiels (couleurs de marque utilisées en fond).
// Remplacer les URL par les comptes réels de MHDP.
// Réseaux sociaux officiels (couleurs de marque utilisées en fond).
// Facebook, Instagram, X et LinkedIn uniquement : WhatsApp, YouTube et
// l'e-mail ne font pas partie des réseaux affichés. L'e-mail reste disponible
// comme moyen de contact dans l'en-tête, le pied de page et la page contact.
export const SOCIAL_LINKS = [
  {
    key: 'facebook',
    label: 'Facebook',
    icon: 'bi-facebook',
    href: 'https://www.facebook.com/mhdp',
    color: '#1877F2',
  },
  {
    key: 'instagram',
    label: 'Instagram',
    icon: 'bi-instagram',
    href: 'https://www.instagram.com/mhdp',
    color: '#E1306C',
  },
  {
    key: 'x',
    label: 'X',
    icon: 'bi-twitter-x',
    href: 'https://x.com/mhdp',
    color: '#0F1419',
  },
  {
    key: 'linkedin',
    label: 'LinkedIn',
    icon: 'bi-linkedin',
    href: 'https://www.linkedin.com/in/mission-for-human-dignity-protection-mhdp-60089b346/',
    color: '#0A66C2',
  },
];

// Panneau de profil lateral, affiche uniquement sur la page d'accueil.
// Pour modifier la fiche affichee : photo, nom, fonction, liens sociaux,
// couleur d'accent et etat d'ouverture au chargement.
export const PROFILE_PANEL = {
  title: 'Follow',
  // Image placee dans `frontend/public` : servie a la racine du site.
  photo: '/kk.png',
  name: 'Mission for Human Dignity and Protection',
  role: 'Directeur pays de la Mission pour la Dignité Humaine et la Protection.',
  socials: SOCIAL_LINKS,
  // `true` : le panneau s'ouvre au chargement de la page d'accueil.
  openByDefault: false,
  accent: '#0645A8',
};

export const ADMIN_ROLE_LABELS = {
  super_admin: 'Super administrateur',
  admin: 'Administrateur',
  editeur: 'Éditeur',
};

export const ADMIN_NAV_ITEMS = [
  { label: 'Tableau de bord', to: '/admin', icon: 'bi-speedometer2', end: true },
  { label: 'Publications', to: '/admin/publications', icon: 'bi-journal-text' },
  { label: 'Newsletter', to: '/admin/newsletter', icon: 'bi-mailbox2' },
  { label: 'Diffusion de messages', to: '/admin/diffusion', icon: 'bi-megaphone' },
  { label: 'Messages', to: '/admin/messages', icon: 'bi-envelope', badge: 'messages' },
  {
    label: 'Commentaires',
    to: '/admin/commentaires',
    icon: 'bi-chat-left-text',
    badge: 'commentaires',
  },
  { label: 'Agents', to: '/admin/agents', icon: 'bi-person-badge' },
  { label: 'Cartes de service', to: '/admin/cartes-service', icon: 'bi-credit-card-2-front' },
  { label: 'Membres', to: '/admin/membres', icon: 'bi-people' },
  { label: 'Cartes des membres', to: '/admin/cartes-membres', icon: 'bi-person-vcard' },
  { label: 'Vérification', to: '/admin/verification', icon: 'bi-qr-code-scan' },
  { label: 'Historique', to: '/admin/historique', icon: 'bi-clock-history' },
  {
    label: 'SEO – Référencement',
    to: '/admin/seo',
    icon: 'bi-search-engine-optimization',
    children: [
      { label: 'Vue générale SEO', to: '/admin/seo' },
      { label: 'SEO des pages', to: '/admin/seo/pages' },
      { label: 'SEO des publications', to: '/admin/seo/publications' },
      { label: 'SEO des images', to: '/admin/seo/images' },
      { label: 'Réseaux sociaux', to: '/admin/seo/social' },
      { label: 'Sitemap XML', to: '/admin/seo/sitemap' },
      { label: 'Robots.txt', to: '/admin/seo/robots' },
      { label: 'Données structurées', to: '/admin/seo/structured-data' },
      { label: 'Redirections URL', to: '/admin/seo/redirects' },
      { label: 'Analyse SEO', to: '/admin/seo/analysis' },
      { label: 'Paramètres généraux', to: '/admin/seo/settings' },
    ],
  },
  // Reserve aux super administrateurs (voir `roles` filtre dans AdminLayout).
  {
    label: 'Utilisateurs',
    to: '/admin/utilisateurs',
    icon: 'bi-shield-lock',
    roles: ['super_admin'],
  },
];

// Statuts et libellés partagés par les écrans d'administration.
export const PUBLICATION_STATUS_OPTIONS = [
  { value: 'brouillon', label: 'Brouillon' },
  { value: 'publie', label: 'Publié' },
];

export const MESSAGE_STATUS_OPTIONS = [
  { value: 'nouveau', label: 'Nouveau' },
  { value: 'lu', label: 'Lu' },
  { value: 'archive', label: 'Archivé' },
];

export const COMMENT_STATUS_OPTIONS = [
  { value: 'en_attente', label: 'En attente' },
  { value: 'approuve', label: 'Approuvé' },
  { value: 'rejete', label: 'Rejeté' },
];

export const PERSON_STATUS_OPTIONS = [
  { value: 'actif', label: 'Actif' },
  { value: 'inactif', label: 'Inactif' },
];

export const CARD_STATUS_OPTIONS = [
  { value: 'active', label: 'Active' },
  { value: 'expiree', label: 'Expirée' },
  { value: 'revoquee', label: 'Révoquée' },
];

export const CARD_ACTION_LABELS = {
  creation: 'Création',
  mise_a_jour: 'Mise à jour',
  revocation: 'Révocation',
  expiration: 'Expiration',
  verification: 'Vérification',
};

// Navigation principale du site public.
// `key` désigne le libellé dans le dictionnaire (`nav.<key>`) : la navigation
// suit ainsi la langue choisie sans dupliquer les routes.
export const PUBLIC_NAV_ITEMS = [
  { key: 'home', to: '/', end: true },
  { key: 'about', to: '/a-propos' },
  { key: 'domains', to: '/domaines' },
  {
    key: 'publications',
    to: '/publications',
    children: [
      { key: 'news', to: '/publications/actualites' },
      { key: 'reports', to: '/publications/rapports' },
      { key: 'galleries', to: '/publications/galeries' },
    ],
  },
  { key: 'contact', to: '/contact' },
];

// Appel à l'action permanent de l'en-tête.
export const DONATE_LINK = { key: 'donate', to: '/faire-un-don' };

// Plan du site (pied de page).
export const FOOTER_LINKS = {
  organization: [
    { key: 'about', to: '/a-propos' },
    { key: 'domains', to: '/domaines' },
    { key: 'projects', to: '/projets' },
    { key: 'publications', to: '/publications' },
  ],
  people: [
    { key: 'members', to: '/membres' },
    { key: 'contact', to: '/contact' },
    { key: 'donate', to: '/faire-un-don' },
  ],
};

// Contenus institutionnels (à valider avec MHDP avant mise en production).
// `en` porte la traduction anglaise : elle n'est jamais utilisée qu'en mode
// anglais, le texte français reste la référence.
export const MISSION_PILLARS = [
  {
    icon: 'bi-compass',
    title: 'Notre mission',
    text: 'La mission de MHDP Asbl consiste à sauver des vies, à protéger la dignité humaine et à renforcer la résilience des populations vulnérables ou affectées par les crises en République démocratique du Congo, au moyen d’interventions intégrées en sécurité alimentaire et nutrition, protection et accès à des abris sûrs et dignes, conduites dans le respect des principes humanitaires, de la participation communautaire et de la redevabilité.',
    en: {
      title: 'Our mission',
      text: 'MHDP Asbl’s mission is to save lives, protect human dignity and strengthen the resilience of populations that are vulnerable or affected by crises in the Democratic Republic of the Congo, through integrated interventions in food security and nutrition, protection and access to safe and dignified shelter, carried out in respect for humanitarian principles, community participation and accountability.',
    },
  },
  {
    icon: 'bi-eye',
    title: 'Notre vision',
    text: 'MHDP Asbl œuvre pour un monde où chaque personne, sans discrimination, vit dans la dignité, est protégée contre les risques et les violences, et dispose d’un accès durable à une alimentation suffisante et nutritive ainsi qu’à un abri sûr et digne.',
    en: {
      title: 'Our vision',
      text: 'MHDP Asbl works for a world where every person, without discrimination, lives in dignity, is protected against risks and violence, and has sustainable access to sufficient and nutritious food as well as safe and dignified shelter.',
    },
  },
  {
    icon: 'bi-gem',
    title: 'Nos valeurs',
    text: 'Dignité humaine, intégrité, solidarité, transparence et redevabilité envers les communautés servies.',
    en: {
      title: 'Our values',
      text: 'Human dignity, integrity, solidarity, transparency and accountability towards the communities we serve.',
    },
  },
];

export const INTERVENTION_AREAS = [
  {
    icon: 'bi-shield-check',
    title: 'Protection des personnes vulnérables',
    text: 'Identification, orientation et accompagnement des personnes en situation de vulnérabilité.',
    en: {
      title: 'Protection of vulnerable people',
      text: 'Identification, referral and support for people in vulnerable situations.',
    },
  },
  {
    icon: 'bi-people',
    title: 'Promotion de la dignité humaine',
    text: 'Actions de sensibilisation et de défense des droits fondamentaux au sein des communautés.',
    en: {
      title: 'Promotion of human dignity',
      text: 'Awareness-raising and advocacy for fundamental rights within communities.',
    },
  },
  {
    icon: 'bi-mortarboard',
    title: 'Renforcement des capacités',
    text: 'Formation et appui aux acteurs locaux engagés dans la protection des populations.',
    en: {
      title: 'Capacity building',
      text: 'Training and support for local actors involved in protecting populations.',
    },
  },
];

/** Renvoie le champ traduit d'un contenu (`item.en.title`) ou le français. */
export function localized(item, field, lang) {
  if (!item) return '';
  if (lang === 'en' && item.en && item.en[field]) return item.en[field];
  return item[field];
}
