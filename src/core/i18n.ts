import type { Locale, LocalizedText } from './types';

const UI_STRINGS: Record<string, LocalizedText> = {
  'app.phase': { fr: 'Socle technique P0', en: 'P0 Technical Foundation' },
  'app.engineCheck': { fr: 'Vérification moteur', en: 'Engine verification' },
  'tab.engine': { fr: 'Moteur', en: 'Engine' },
  'tab.realities': { fr: 'Réalités', en: 'Realities' },
  'tab.assets': { fr: 'Assets', en: 'Assets' },
  'tab.architecture': { fr: 'Structure', en: 'Structure' },
  'action.hideInspector': { fr: 'Masquer inspecteur', en: 'Hide inspector' },
  'action.showInspector': { fr: 'Inspecteur', en: 'Inspector' },
  'action.resetCamera': { fr: 'Recentrer caméra', en: 'Reset camera' },
  'camera.hint': {
    fr: 'Glisser : orbiter · Molette : zoom · R : recentrer',
    en: 'Drag: orbit · Scroll: zoom · R: reset',
  },
  'scene.p0Notice': {
    fr: 'Volumes de diagnostic P0 (ancres fixes & thin instances)',
    en: 'P0 diagnostic volumes (fixed anchors & thin instances)',
  },
  'control.profile': { fr: 'Profil graphique', en: 'Graphics profile' },
  'control.profileLow': { fr: 'Bas', en: 'Low' },
  'control.profileMedium': { fr: 'Moyen', en: 'Medium' },
  'control.chunkGrid': { fr: 'Grille chunks 16 m', en: '16m chunk grid' },
  'control.bounds': { fr: 'Socles de collision', en: 'Collision footprints' },
  'control.reducedMotion': { fr: 'Mouvement réduit', en: 'Reduced motion' },
  'label.transition': { fr: 'Transition', en: 'Transition' },
  'label.idle': { fr: 'Stable', en: 'Idle' },
  'label.preloading': { fr: 'Préchargement', en: 'Preloading' },
  'label.fading': { fr: 'Fondu', en: 'Fading' },
  'label.returning': { fr: 'Retour', en: 'Returning' },
  'label.error': { fr: 'Échec (fallback conservé)', en: 'Failed (fallback kept)' },
  'assets.filterAll': { fr: 'Tout', en: 'All' },
  'assets.empty': { fr: 'Aucun asset pour ce filtre.', en: 'No assets match this filter.' },
  'assets.manifestNote': {
    fr: 'Aucun GLB externe téléchargé en P0. Import prévu en P1 après validation des licences.',
    en: 'No external GLBs downloaded in P0. Import scheduled in P1 after license verification.',
  },
};

export function t(key: string, locale: Locale): string {
  const entry = UI_STRINGS[key];
  if (!entry) {
    return key;
  }
  return entry[locale];
}

export function pickLocale(text: LocalizedText, locale: Locale): string {
  return text[locale];
}
