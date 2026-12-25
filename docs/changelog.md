# Changelog

## 0.1.0-p0 — 2026-12-24
- Initialisation de l'architecture technique P0 avec Babylon.js, TypeScript strict et Vite.
- Ajout du contrat `AGENTS.md`, `README.md`, CI GitHub Actions sans secrets et documentation (`docs/`).
- Création des catalogues JSON immuables (`crops`, `animals`, `items`, `realities`, `map`, `budgets`).
- Création du schéma et du manifeste d'assets (`public/assets/manifest.json`) et du script `tools/validate-assets.mjs`.
- Implémentation du cœur modulaire pur (`core/`, `systems/`, `world/`, `persistence/`) et de la suite de tests Vitest.
- Mise en place du socle de rendu Babylon.js (`AssetManager`, `RealityRenderer`, profils d'optimisation, caméra bornée) et de l'environnement 3D minimal de vérification moteur.

## P2 · Aménagement et élevage du monde normal

- Déplacement et peinture des trois bâtiments, avec aperçu et vérification des accès.
- Enclos, achat, nourriture, collecte et vente des œufs et du lait.
- Sauvegarde locale avec copie de secours. Les autres réalités restent dans le diagnostic.

## P2 · Kit de ferme

- 27 modèles du kit utilisateur, dont deux bâtiments alternatifs, du mobilier, un pommier et quatre cultures à trois stades.
- Blé et citrouilles cultivables, vendables et conservés dans les sauvegardes v2.
- Douze compagnons de Quaternius avec animations de marche, de repos et de repas. Correction de la racine des squelettes pour Babylon.js.

## P2 · Animaux et clôtures

- Suppression du suivi du personnage. Les animaux restent sur la case choisie et conservent leur orientation.
- Ajout d’une réserve et du tracé de clôtures en ligne ou en rectangle, avec annulation et validation groupée.
- Migration v3 des animaux, de la progression et des clôtures. Collecte individuelle dans Élevage et maintien des actions de la grange.

## P2 · Vue en diagonale et commandes à la souris

- Déplacement direct des bâtiments, des animaux placés et de sept accessoires. Migration des sauvegardes vers la version 4 pour conserver la disposition des accessoires.
- Déplacement du fermier au clic et action à l’arrivée sur une parcelle. Le clavier interrompt le trajet.
- Ombres de contact partagées et chemins pavés sur les cinq tronçons de la ferme.
