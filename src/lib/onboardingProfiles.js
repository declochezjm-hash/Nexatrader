/**
 * Profils d’accueil NexaTrader + textes d’accompagnement.
 */

export const HOME_LANDING_STORAGE_KEY = 'nexatrader_home_landing_v1';

export const ONBOARDING_PROFILES = [
  {
    id: 'standard',
    title: 'Standard',
    subtitle: 'Analyse et simulation hors ligne',
    badge: 'Recommandé pour commencer',
    accent: 'sky',
    forWho: 'Vous avez des courbes (CSV, TXT, broker) et voulez analyser sans compte API.',
    includes: [
      'Import image de courbe (PNG, JPG) ou OHLC (CSV, TXT, JSON)',
      'Paper trading + journal',
      'PropGuard local (limites WGF simulées)',
      'Tracés et analyse des mèches',
    ],
    excludes: ['Cours en direct', 'IA Gemini / Coach', 'Calendrier économique live'],
    firstSteps: [
      {
        title: 'Charger une courbe',
        detail:
          'Graphique → Importer une capture PNG/JPG de votre plateforme, ou un fichier OHLC (CSV, TXT, JSON).',
      },
      {
        title: 'Lire le marché',
        detail: 'Zoom marché, Vue longue, tracés à gauche. Les marqueurs H / SS indiquent les mèches.',
      },
      {
        title: 'Simuler un trade',
        detail: 'Posez un stop, puis ACHAT ou VENTE. Rien n’est envoyé à un broker.',
      },
      {
        title: 'S’entraîner aux règles',
        detail: 'Suivez PropGuard à droite. Kill Switch = arrêt d’urgence, pas un reset du compte.',
      },
    ],
    afterLaunch: 'Le graphique sera vide tant qu’aucun fichier n’est importé — c’est normal.',
  },
  {
    id: 'ready',
    title: 'Challenge WGF',
    subtitle: 'Entraînement prop firm',
    accent: 'emerald',
    forWho: 'Vous préparez un vrai challenge We Get Funded et voulez les mêmes règles en local.',
    includes: [
      'Flux démo Twelve Data (sans clé)',
      'Limites WGF (DD jour / total, objectif)',
      'Risque 1 % par trade',
      'IA optionnelle (clé plus tard)',
    ],
    excludes: ['Compte WGF réel', 'Exécution broker'],
    firstSteps: [
      {
        title: 'Vérifier le programme',
        detail: '1 Step, 2 Step ou Funded : les jauges PropGuard reprennent les limites officielles simulées.',
      },
      {
        title: 'Trader en paper',
        detail: 'Le flux démo avance tout seul. Pause direct pour analyser, puis reprendre.',
      },
      {
        title: 'Respecter PropGuard',
        detail: 'Si ACHAT/VENTE sont grisés, lisez le motif (spread, session, drawdown, anti-tilt).',
      },
      {
        title: 'Kill Switch si besoin',
        detail: 'Ctrl+Shift+K ferme toutes les positions et met le challenge en pause. FAILED = nouveau challenge.',
      },
    ],
    afterLaunch: 'Vous pouvez ajouter Gemini dans Paramètres quand vous serez à l’aise.',
  },
  {
    id: 'custom',
    title: 'Personnalisé',
    subtitle: 'Vous composez la boîte à outils',
    accent: 'violet',
    forWho: 'Vous savez déjà ce que vous voulez : indicateurs, risque, IA plus tard.',
    includes: [
      'Choix des indicateurs',
      'Risque par trade réglable',
      'Flux démo par défaut',
      'IA facultative',
    ],
    excludes: ['Rien n’est imposé — à vous de cocher'],
    firstSteps: [
      {
        title: 'Régler indicateurs et risque',
        detail: 'À l’étape suivante : mèches, PropGuard, score IA, structure, % de risque.',
      },
      {
        title: 'Lancer le workspace',
        detail: 'Même écran que les autres profils : graphique, PropGuard, journal.',
      },
      {
        title: 'Affiner dans Paramètres',
        detail: 'Live API, Gemini, mode WGF strict vs conservateur.',
      },
      {
        title: 'Hub WGF',
        detail: 'Tutoriel, catalogue d’outils et checklist restent disponibles en haut de l’écran.',
      },
    ],
    afterLaunch: 'Vous pourrez tout modifier ensuite sans refaire l’accueil.',
  },
];

export const ONBOARDING_INDICATORS = [
  { id: 'wicks', label: 'Mèches & liquidité' },
  { id: 'propguard', label: 'PropGuard' },
  { id: 'ai', label: 'Score IA' },
  { id: 'structure', label: 'Structure HH/HL' },
];

export function getOnboardingProfile(id) {
  return ONBOARDING_PROFILES.find((p) => p.id === id) ?? ONBOARDING_PROFILES[0];
}

/**
 * @param {object | null | undefined} settings
 * @returns {'standard' | 'ready' | 'custom'}
 */
export function resolveWorkspaceProfileId(settings) {
  const stored = settings?.onboarding_profile;
  if (stored === 'standard' || stored === 'ready' || stored === 'custom') {
    return stored;
  }
  const market = settings?.market_provider ?? '';
  if (market === 'offline' || market === 'manual' || market === 'csv') {
    return 'standard';
  }
  const ind = String(settings?.enabled_indicators ?? '');
  if (Number(settings?.is_quick_setup) === 1 && ind.includes('ai')) {
    return 'ready';
  }
  if (Number(settings?.is_quick_setup) === 1) {
    return 'standard';
  }
  return 'custom';
}

/** Étapes interactives dans le workspace (quoi faire / comment). */
export const WORKSPACE_GUIDE_STEPS = {
  standard: [
    {
      id: 'load',
      title: 'Charger vos bougies',
      how: 'Cliquez Importer ou déposez une image (PNG, JPG, WebP) ou un fichier OHLC. PNG exporte la vue avec vos tracés.',
      action: 'import',
      actionLabel: 'Importer maintenant',
      altAction: 'sample',
      altLabel: 'Télécharger modèle',
    },
    {
      id: 'explore',
      title: 'Explorer le graphique',
      how: 'Molette = zoom · Glisser = déplacer · Zoom marché / Vue longue · Tracés à gauche.',
      action: 'none',
    },
    {
      id: 'simulate',
      title: 'Simuler un ordre paper',
      how: 'PropGuard à droite → onglet Trading → ACHAT ou VENTE (risque selon Paramètres).',
      action: 'none',
    },
    {
      id: 'switch',
      title: 'Besoin d’un flux automatique ?',
      how: 'Paramètres → Données marché → Twelve Data démo (sans clé, courbes générées).',
      action: 'demo',
      actionLabel: 'Activer flux démo',
    },
  ],
  ready: [
    {
      id: 'feed',
      title: 'Vérifier le flux',
      how: 'Le badge du graphique doit afficher « Twelve Data démo ». Les bougies avancent seules.',
      action: 'demo',
      actionLabel: 'Forcer mode démo',
    },
    {
      id: 'program',
      title: 'Programme WGF',
      how: 'PropGuard : jauges objectif %, perte jour, drawdown total. FAILED = Paramètres → Nouveau challenge.',
      action: 'settings',
      actionLabel: 'Ouvrir Paramètres',
    },
    {
      id: 'trade',
      title: 'Premier trade paper',
      how: 'Respectez PropGuard si les boutons sont grisés. Kill Switch = Ctrl+Shift+K.',
      action: 'none',
    },
    {
      id: 'ia',
      title: 'IA (plus tard)',
      how: 'Paramètres → Gemini : optionnel. Le scoring local fonctionne sans clé.',
      action: 'settings',
      actionLabel: 'Configurer l’IA',
    },
  ],
  custom: [
    {
      id: 'feed',
      title: 'Source des données',
      how: 'Manuel (import), démo Twelve Data, ou live API Finnhub / Twelve Data.',
      action: 'settings',
      actionLabel: 'Choisir la source',
    },
    {
      id: 'indicators',
      title: 'Indicateurs actifs',
      how: 'Réglés à l’accueil ou dans Paramètres. Worker analyse les mèches en arrière-plan.',
      action: 'home',
      actionLabel: 'Revoir l’accueil',
    },
    {
      id: 'risk',
      title: 'Risque & compliance',
      how: 'Risque % dans Paramètres. Mode WGF strict vs conservateur pour bloquer les ordres.',
      action: 'settings',
      actionLabel: 'Paramètres risque',
    },
    {
      id: 'hub',
      title: 'Documentation',
      how: 'Hub WGF : tutoriel, innovation, checklist paramétrage.',
      action: 'hub',
      actionLabel: 'Ouvrir Hub WGF',
    },
  ],
};

export function getWorkspaceGuideSteps(profileId) {
  return WORKSPACE_GUIDE_STEPS[profileId] ?? WORKSPACE_GUIDE_STEPS.standard;
}
