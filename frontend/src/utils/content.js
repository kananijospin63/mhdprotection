// Contenus éditoriaux du site public.
// Attention : ces textes sont des contenus de travail, à valider par MHDP avant
// mise en production. Ils sont statiques car aucune table « projets » ou « domaines »
// n'existe dans le schéma ; les projets publiés passent par les publications (catégorie « projet »).

// `image` : photo de fond du bandeau de page (fichiers de `public/`, les memes
// visuels que le heros de la page d'accueil).
export const PAGE_INTROS = {
  about: {
    eyebrow: 'Qui sommes-nous',
    title: 'Présentation de MHDP',
    lead: 'Mission for Human Dignity and Protection œuvre pour la protection des personnes vulnérables et la promotion de la dignité humaine.',
    image: '/hero-1.webp',
    en: {
      eyebrow: 'Who we are',
      title: 'About MHDP',
      lead: 'Mission for Human Dignity and Protection works to protect vulnerable people and promote human dignity.',
    },
  },
  domaines: {
    eyebrow: 'Domaines d’intervention',
    title: 'Nos axes d’action',
    lead: 'Nos interventions s’organisent autour de la protection et de la dignité humaine.',
    image: '/hero-2.webp',
    en: {
      eyebrow: 'Areas of intervention',
      title: 'Our areas of action',
      lead: 'Our work is organised around protection and human dignity.',
    },
  },
  projets: {
    eyebrow: 'Projets et réalisations',
    title: 'Ce que nous construisons',
    lead: 'Découvrez les projets et réalisations publiés par les équipes de MHDP.',
    image: '/hero-2.webp',
    en: {
      eyebrow: 'Projects and achievements',
      title: 'What we are building',
      lead: 'Discover the projects and achievements published by the MHDP teams.',
    },
  },
  actualites: {
    eyebrow: 'Actualités',
    title: 'Publications et communiqués',
    lead: 'Suivez la vie de l’organisation : communiqués, rapports et actualités de terrain.',
    image: '/hero-1.webp',
    en: {
      eyebrow: 'News',
      title: 'Publications and statements',
      lead: 'Follow the life of the organisation: statements, reports and field news.',
    },
  },
  contact: {
    eyebrow: 'Contact',
    title: 'Écrivez-nous',
    lead: 'Une question, une demande de partenariat ou un signalement ? Notre équipe vous répond.',
    image: '/hero-2.webp',
    en: {
      eyebrow: 'Contact',
      title: 'Write to us',
      lead: 'A question, a partnership request or a report? Our team will answer you.',
    },
  },
  membres: {
    eyebrow: 'Nos membres',
    title: 'Les membres de MHDP',
    lead: 'Les membres soutiennent et portent les actions de l’organisation sur le terrain.',
    image: '/hero-1.webp',
    en: {
      eyebrow: 'Our members',
      title: 'The members of MHDP',
      lead: 'Members support and carry the organisation’s work in the field.',
    },
  },
  verification: {
    eyebrow: 'Vérification',
    title: 'Vérifier une carte MHDP',
    lead: 'Contrôlez l’authenticité d’une carte de service ou d’une carte de membre à partir du QR Code.',
    image: '/hero-2.webp',
    en: {
      eyebrow: 'Verification',
      title: 'Verify an MHDP card',
      lead: 'Check the authenticity of a service card or a membership card using the QR code.',
    },
  },
};

/** Bandeau de page traduit : `pageIntro('domaines', lang)`. */
export function pageIntro(key, lang) {
  const intro = PAGE_INTROS[key];
  if (!intro) return {};
  const pick = (field) => (lang === 'en' && intro.en && intro.en[field]) || intro[field];
  return {
    eyebrow: pick('eyebrow'),
    title: pick('title'),
    lead: pick('lead'),
    image: intro.image,
  };
}

export const ABOUT_PARAGRAPHS = [
  'L’organisation structure son action autour de trois exigences : protéger les personnes en situation de vulnérabilité, promouvoir la dignité humaine et renforcer les capacités des acteurs qui accompagnent les populations.',
];

export const ABOUT_PARAGRAPHS_EN = [
  'The organisation structures its work around three requirements: protecting people in vulnerable situations, promoting human dignity and strengthening the capacities of those who support communities.',
];

export const VALUES = [
  {
    icon: 'bi-gem',
    title: 'Dignité',
    text: 'Chaque personne est considérée dans son intégrité et ses droits.',
    en: {
      title: 'Dignity',
      text: 'Every person is considered in their integrity and their rights.',
    },
  },
  {
    icon: 'bi-shield-check',
    title: 'Intégrité',
    text: 'Nos actions reposent sur l’honnêteté et la cohérence.',
    en: {
      title: 'Integrity',
      text: 'Our actions are based on honesty and consistency.',
    },
  },
  {
    icon: 'bi-people',
    title: 'Solidarité',
    text: 'Nous agissons avec et pour les communautés.',
    en: {
      title: 'Solidarity',
      text: 'We act with and for communities.',
    },
  },
  {
    icon: 'bi-eye',
    title: 'Transparence',
    text: 'Nos engagements et nos résultats sont rendus lisibles.',
    en: {
      title: 'Transparency',
      text: 'Our commitments and results are made visible.',
    },
  },
  {
    icon: 'bi-clipboard-check',
    title: 'Redevabilité',
    text: 'Nous répondons de nos actes envers les personnes servies.',
    en: {
      title: 'Accountability',
      text: 'We answer for our actions towards the people we serve.',
    },
  },
];

export const DOMAIN_DETAILS = [
  {
    icon: 'bi-shield-check',
    title: 'Protection et dignité humaine',
    text: 'Protection des personnes vulnérables, promotion de la dignité et défense des droits fondamentaux.',
    points: [
      'Identification, évaluation de la situation et remontée des cas',
      'Écoute, orientation et accompagnement des personnes vulnérables',
      'Plaidoyer et défense des droits fondamentaux',
      'Sensibilisation communautaire et prévention des risques',
      'Suivi des personnes accompagnées',
    ],
    en: {
      title: 'Protection and human dignity',
      text: 'Protection of vulnerable people, promotion of dignity and defence of fundamental rights.',
      points: [
        'Identification, situation assessment and case reporting',
        'Listening, referral and support for vulnerable people',
        'Advocacy and defence of fundamental rights',
        'Community awareness-raising and risk prevention',
        'Follow-up of the people supported',
      ],
    },
  },
  {
    icon: 'bi-basket2',
    title: 'Sécurité alimentaire et nutrition',
    text: 'Accès à une alimentation suffisante et nutritive pour les ménages les plus exposés.',
    points: [
      'Identification, évaluation de situation et remontée',
      'Plaidoyer auprès des partenaires et acteurs humanitaires',
      'Accompagner les cas',
      'Organiser la mise en œuvre des activités d’intervention',
      'Organiser la prise en charge des cas signalés',
      'Mettre en œuvre les activités avec les partenaires',
    ],
    en: {
      title: 'Food security and nutrition',
      text: 'Access to sufficient and nutritious food for the most exposed households.',
      points: [
        'Identification, situation assessment and reporting',
        'Advocacy with partners and humanitarian actors',
        'Support the cases',
        'Organise the implementation of intervention activities',
        'Organise the care of reported cases',
        'Implement activities with partners',
      ],
    },
  },
  {
    icon: 'bi-house-door',
    title: 'Abris et accès à un logement',
    text: 'Un abri sûr et digne pour les ménages vulnérables ou affectés par les crises.',
    points: [
      'Identification et analyse des besoins des ménages vulnérables',
      'Plaidoyer, mobilisation des ressources auprès des partenaires',
      'Réhabilitation, construction et amélioration des conditions d’habitation',
    ],
    en: {
      title: 'Shelter and access to housing',
      text: 'Safe and dignified shelter for households that are vulnerable or affected by crises.',
      points: [
        'Identification and analysis of the needs of vulnerable households',
        'Advocacy and resource mobilisation with partners',
        'Rehabilitation, construction and improvement of living conditions',
      ],
    },
  },
];

// Domaines complémentaires, affichés sous les trois axes prioritaires
// (bloc « Tous nos domaines » de la page Domaines).
export const OTHER_DOMAINS = [
  {
    title: 'Éducation',
    en: { title: 'Education' },
  },
  {
    title: 'Santé de base et autonomisation socio-économique',
    en: { title: 'Basic health and socio-economic empowerment' },
  },
  {
    title: 'Participation et redevabilité communautaires',
    en: { title: 'Community participation and accountability' },
  },
  {
    title: 'Égalité et non-discrimination',
    en: { title: 'Equality and non-discrimination' },
  },
  {
    title: 'Prévention de l’exploitation et des abus',
    en: { title: 'Prevention of exploitation and abuse' },
  },
  {
    title: 'Cohésion sociale',
    en: { title: 'Social cohesion' },
  },
  {
    title: 'Soutien psychosocial',
    en: { title: 'Psychosocial support' },
  },
  {
    title: 'Plaidoyer et défense des droits',
    en: { title: 'Advocacy and defence of rights' },
  },
  {
    title: 'Partenariats et renforcement des capacités',
    en: { title: 'Partnerships and capacity building' },
  },
];

export const APPROACH_STEPS = [
  {
    icon: 'bi-search',
    title: 'Identifier',
    text: 'Recueillir les situations et comprendre les besoins réels des personnes concernées.',
    en: {
      title: 'Identify',
      text: 'Collect the situations and understand the real needs of the people concerned.',
    },
  },
  {
    icon: 'bi-diagram-3',
    title: 'Orienter',
    text: 'Mobiliser les partenaires compétents et construire une réponse coordonnée.',
    en: {
      title: 'Refer',
      text: 'Mobilise the competent partners and build a coordinated response.',
    },
  },
  {
    icon: 'bi-graph-up-arrow',
    title: 'Accompagner',
    text: 'Suivre les personnes et mesurer l’effet des actions engagées.',
    en: {
      title: 'Support',
      text: 'Follow up with people and measure the effect of the actions taken.',
    },
  },
];
