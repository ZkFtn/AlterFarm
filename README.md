# AlterFarm · Val des lucioles

Cette première version de la P2 permet de cultiver et de vendre les récoltes. Le cottage, le château et le palais partagent la même entrée et la même emprise au sol. Le personnage, les parcelles et la caméra restent en place pendant les changements de réalité.

- Marcher avec ZQSD, WASD ou les flèches.
- Faire glisser la souris pour tourner et utiliser la molette pour zoomer. R rétablit la vue de départ autour du personnage.
- Choisir la ferme, Auralithe ou Prisme avec 1, 2 ou 3.
- Ouvrir le diagnostic avec le bouton des réglages et revenir avec Échap. Ajouter `?quality=low` à l’adresse pour démarrer sans ombres dynamiques ni lucioles.

## Première récolte

1. Utiliser les raccourcis à gauche pour rejoindre les champs, la grange ou le marché. À pied, approcher la parcelle ou l’entrée à moins de deux mètres.
2. Dans la grange, appuyer sur E et choisir une semence. B donne également accès au sac.
3. Aux champs, suivre le contour jaune. Appuyer successivement sur E pour préparer, semer puis arroser. Chaque action est aussi cliquable.
4. Laisser le jeu actif pendant 60 secondes pour la carotte, 120 pour le maïs ou 180 pour la tomate. Le diagnostic et les onglets en arrière-plan suspendent la croissance.
5. Récolter avec E puis ouvrir le marché avec E et vendre à l’unité. Les quantités et le solde sont partagés entre les réalités.

La progression est limitée à la session. Recharger la page réinitialise la ferme. Les animaux interactifs et la sauvegarde restent prévus pour la P4.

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
| `src/ui/` | Interface de promenade et inspecteur technique |
| `public/assets/` | Manifeste d'assets (`manifest.json`), schéma JSON et emplacement des futurs `.glb` |
| `tools/` | Validation automatique du manifeste d'assets et statut E2E |
| `tests/` | Tests unitaires Vitest (purs, sans GPU) |
| `docs/` | Style guide, licences, critères d'acceptation et changelog |

## Réalités définies (données)
1. **Normal** (`normal`) — vert sauge, terre, bois, crème
2. **Féerique : Auralithe** (`auralithe`) — turquoise, or, lilas, pierre claire
3. **Trippy : Prisme** (`prism`) — indigo, corail, cyan, ombres violet doux

## Reprise dans Google AI Studio

Utiliser la branche `codex/p2-marche-grange` ou son archive GitHub. Vérifier la révision avant de synchroniser. La géométrie originale est décrite dans [le registre des modèles](docs/licenses.md). Aucun service d’IA ni clé ne sont requis au lancement.
