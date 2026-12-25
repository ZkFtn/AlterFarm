# AlterFarm · Val des lucioles

La P2 se concentre sur la ferme du monde normal. La promenade en 3D, les cultures, le commerce, l’aménagement et l’élevage utilisent la même partie.

- Cliquer au sol pour marcher. Cliquer sur une parcelle pour la rejoindre et effectuer la prochaine action. Les touches ZQSD, WASD ou les flèches reprennent la main immédiatement.
- Dans **Champs**, activer **2 × 2**. Survoler une parcelle pour voir en vert les cases compatibles, puis cliquer pour les travailler à pied. Le contour doré indique le travail restant. Une tournée répète un seul geste (préparer, semer, arroser ou récolter) et respecte le stock de graines. Échap quitte le mode.
- Dans **Déplacer**, cliquer sur un bâtiment, un animal placé ou un équipement, puis sur sa destination. Le glisser-déposer fonctionne aussi. La molette, la flèche à la base et R tournent la sélection par quart de tour. **Poser** confirme une rotation sur place. Échap relâche la sélection. Sans sélection, la molette zoome et glisser le sol déplace la vue. **Valider** enregistre le plan, **Annuler** l’abandonne.
- Faire glisser la souris pour tourner et utiliser la molette pour zoomer. R rétablit la vue de départ autour du personnage.
- Utiliser **Aménager** pour déplacer la maison, le marché ou la grange. Choisir une case verte, ajuster avec les flèches, sélectionner une couleur et confirmer avec **Placer**. Échap annule.
- Ouvrir le diagnostic avec le bouton des réglages et revenir avec Échap. Ajouter `?quality=low` à l’adresse pour démarrer sans ombres dynamiques ni lucioles.

## Kit de ferme

Dans **Aménager**, choisir la maison ou la grange, puis la pastille **3D** pour prévisualiser le modèle du kit. **Placer** le confirme. Les autres couleurs rétablissent le bâtiment personnalisable.

Les sauvegardes v1 à v4 passent à la version 5 au premier chargement. Les animaux déjà achetés gardent leur place et leur progression. Les parties v1 reçoivent aussi trois graines de blé et deux de citrouille. Les fichiers 3D sont contrôlés avec `node tools/check-farm-assets.mjs`. Voir [les sources et les droits du kit](public/assets/licenses/ferme.md).

## Première récolte

1. Utiliser les raccourcis à gauche pour rejoindre les champs, la grange ou le marché. À pied, approcher la parcelle ou l’entrée à moins de deux mètres.
2. Dans la grange, appuyer sur E et choisir une semence. B donne également accès au sac.
3. Aux champs, suivre le contour jaune. Appuyer successivement sur E pour préparer, semer puis arroser. Chaque action est aussi cliquable.
4. Laisser le jeu actif pendant 60 secondes pour la carotte, 75 pour le blé, 120 pour le maïs, 180 pour la tomate ou 240 pour la citrouille. Le diagnostic et les onglets en arrière-plan suspendent la croissance.
5. Récolter avec E puis ouvrir le marché avec E et vendre à l’unité.

## Élevage

La ferme démarre avec une poule et une vache. Le marché propose des rations à 2 pièces, des poules à 15 et des vaches à 35. La limite actuelle est de quatre poules et trois vaches. Les achats rejoignent la réserve.

1. Ouvrir **Élevage**, choisir un animal dans la liste et cliquer sur le terrain. Le clic sur un animal déjà placé le sélectionne. On peut ensuite le tourner, le ranger ou cliquer sur une autre case pour le déplacer. Les animaux restent sur leur case et les animations se jouent sur place.
2. Avec **Clôture**, cliquer sur deux coins opposés pour tracer un rectangle ou sur deux points alignés pour une section droite. **Effacer** retire un poteau et les sections qui le touchent. Les clôtures des deux enclos de départ sont modifiables. La limite est de 512 sections d’un mètre.
3. Utiliser les flèches pour parcourir le terrain et les boutons + et − pour zoomer. **Valider** enregistre tous les changements. **Annuler** les abandonne. L’éditeur suspend la production.
4. Les onze autres animaux sont fournis en réserve. Une fois placés, ils donnent chacun deux pièces après 120 secondes de jeu actif. Choisir **Collecter** puis **Valider** dans l’éditeur. Le rangement suspend le compteur.

Dans la grange, donner une ration par animal. Après 90 secondes de jeu pour un œuf ou 150 pour le lait, choisir **Collecter**. Au marché, vendre un œuf pour 5 pièces ou le lait pour 8. Le raccourci **Enclos** permet d’observer le troupeau.

## Sauvegarde

Le navigateur conserve la partie localement toutes les cinq secondes, à la fermeture du plan et au départ de la page. Une copie précédente sert de secours si le fichier principal est illisible. Les données dépendent du navigateur et de l’adresse du jeu. Le temps hors ligne ne compte pas.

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
| `src/world/` | Grille 64×64 m, chunks 16×16 m, ancres déterministes et volumes physiques des bâtiments déplaçables |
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

Importer la branche `main` de GitHub ou son archive. Continuer sur le monde normal uniquement. Réserver les autres réalités au diagnostic. Vérifier la révision avant de synchroniser. La géométrie originale est décrite dans [le registre des modèles](docs/licenses.md). Aucun service d’IA ni clé ne sont requis au lancement.

## Contrôle des sprites

Ouvrir [la grille de contrôle](tools/grille-debug.html) dans le navigateur, même hors ligne. Déposer ensemble un PNG et son fichier JSON portant le même nom de base. Comparer la croix corail au point jaune et vérifier le contour vert, puis parcourir les images si la planche en contient plusieurs. Le réglage d’échelle sert uniquement à la prévisualisation. Les fichiers restent sur l’appareil.

Lire [les conventions](docs/00_CONVENTIONS.md), [le format](docs/01_ASSETS.md), [le gabarit](docs/02_PROMPTS_IA.md) et [le journal](docs/03_DECISIONS.md). Un asset par commit.
