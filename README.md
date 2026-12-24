# ALTERFARM — Phase P0 (Socle technique)

Initialisation de l'architecture technique du jeu **ALTERFARM** avec **Babylon.js**, **TypeScript strict** et **Vite**, prête pour la collaboration sur GitHub avec Codex.

> Périmètre P0 : socle modulaire, systèmes de gestion des réalités, catalogue de données, manifeste d'assets 3D, règles d'optimisation et scène de vérification moteur. Les mécaniques complètes du jeu (agriculture, animaux, économie, tutoriel) sont prévues à partir des phases **P2–P4**.

## Prérequis
- Node.js LTS compatible avec Vite 8 / Vitest 5
- Navigateur supportant WebGL 2

## Commandes principales
```bash
# Installer les dépendances (lockfile reproductible)
npm ci

# Lancer le serveur de développement local (port 3000)
npm run dev

# Vérification TypeScript stricte
npm run typecheck

# Tests unitaires (simulation pure, sans GPU)
npm run test

# Valider le manifeste d'assets et les budgets
npm run assets:validate

# Build de production statique (sortie : dist/)
npm run build

# Statut des tests navigateur E2E (Playwright)
npm run test:e2e
```

## Architecture des dossiers
| Chemin | Responsabilité |
| --- | --- |
| `src/core/` | Types `GameState`, commandes, événements, horloge 10 Hz, RNG seedé, i18n FR/EN |
| `src/systems/` | `RealityRegistry`, `RealityManager` et contrats P2–P4 (farming, économie, animaux, météo) |
| `src/world/` | Grille 64×64 m, chunks 16×16 m, ancres déterministes et volumes physiques fixes |
| `src/render/` | `Babylon.js` scene, caméra bornée, `AssetManager`, `RealityRenderer`, profils d'optimisation |
| `src/persistence/` | Validation de schéma versionnée et contrat de sauvegarde locale double-slot |
| `src/data/` | Catalogues immuables JSON (`crops`, `animals`, `items`, `realities`, `map`, `budgets`) |
| `src/ui/` | Shell React léger affichant uniquement le canvas et l'inspecteur technique P0 |
| `public/assets/` | Manifeste d'assets (`manifest.json`), schéma JSON et emplacement des futurs `.glb` |
| `tools/` | Validation automatique du manifeste d'assets et statut E2E |
| `tests/` | Tests unitaires Vitest (purs, sans GPU) |
| `docs/` | Style guide, licences, critères d'acceptation et changelog |

## Réalités définies (données)
1. **Normal** (`normal`) — vert sauge, terre, bois, crème
2. **Féerique : Auralithe** (`auralithe`) — turquoise, or, lilas, pierre claire
3. **Trippy : Prisme** (`prism`) — indigo, corail, cyan, ombres violet doux

Les volumes de vérification affichés dans la scène P0 sont des **volumes géométriques de diagnostic** (ancres fixes, *thin instances* pour les clôtures, bascule d'enfant visuel et de silhouette sans recréer la scène). Aucun asset final ni génération payante n'a encore été intégré.

## Transfert vers GitHub & Codex
1. Créer un dépôt privé `alterfarm` sur GitHub.
2. Commiter l'état P0 sur une branche dédiée puis synchroniser via GitHub.
3. Consulter `AGENTS.md` et `public/assets/aistudio/ALTERFARM_Blueprint_V0.1_1fffeffb.md` avant d'entamer la phase **P1**.
