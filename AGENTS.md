# AGENTS.md — Contrat de travail ALTERFARM

Ce fichier régit le travail de tout agent IA (Codex, Google AI Studio Build, ou collaborateur automatisé) sur le dépôt privé **ALTERFARM**.

## Source de vérité
- Blueprint de référence : `public/assets/aistudio/ALTERFARM_Blueprint_V0.1_1fffeffb.md`
- Phase actuelle : **P2 — Ferme du monde normal, aménagement et élevage**
- Passerelle entre outils : **GitHub** (une branche par lot de travail, jamais de prétendue synchronisation directe).

## Règles obligatoires
1. **Lire avant d'agir.** Lire le blueprint et l'état réel du dépôt avant chaque tâche.
2. **Périmètre strict.** Ne modifier que le lot demandé. En P0, ne pas implémenter la boucle complète de jeu.
3. **Réutiliser l'existant.** Réutiliser les systèmes, types, catalogues et helpers déjà présents plutôt que dupliquer.
4. **TypeScript strict & lockfile.** Conserver `strict: true` dans `tsconfig.json`, maintenir le lockfile cohérent, ne pas changer de moteur (Babylon.js + Vite).
5. **Séparation simulation / rendu.**
   - `src/core/`, `src/systems/`, `src/world/`, `src/persistence/` doivent rester **purs** (sans dépendance DOM, React ni Babylon.js) et testables sans GPU.
   - Aucune écriture économique, agricole ou d'inventaire depuis un mesh, une animation ou un shader.
   - Les IDs d'entités (`EntityId`) et objets logiques (`crop.corn`, `building.home`, etc.) sont **stables** et indépendants des fichiers visuels (`AssetId`).
6. **Réalités sans duplication.** Une seule scène Babylon.js, un seul `GameState`. Une bascule de réalité remplace uniquement l'enfant visuel et l'ambiance autour d'une ancre physique fixe.
7. **Licences et assets.**
   - Vérifier la licence avant d'intégrer tout fichier (CC0 prioritaire, CC BY avec attribution et preuve dans `public/assets/licenses/`).
   - Interdiction de hotlinker un modèle externe en production.
   - Interdiction de générer des assets payants (ex. Meshy Pro) sans accord explicite du propriétaire.
   - Valider le manifeste avec `npm run assets:validate`.
8. **Sauvegardes.** Ne jamais modifier la structure de `GameState` sans incrémenter `schemaVersion` et écrire une migration testée.
9. **Honnêteté de vérification.**
   - Ne jamais déclarer un test réussi sans l'avoir réellement exécuté.
   - Distinguer explicitement ce qui est passé, échoué ou non exécuté (ex. Playwright WebGL headless).
   - Capturer des preuves visuelles et des métriques réelles avant de passer à la phase suivante.
10. **Sécurité & coûts.**
    - Aucun secret ni clé API dans le front-end.
    - Aucun appel LLM runtime dans le jeu.
    - Aucun achat, publication publique, activation de facturation ou connexion externe sans accord explicite.
    - Ne pas pousser directement sur `main` sans validation. Fournir des commits petits et réversibles.
11. **En cas de blocage.** Indiquer précisément le fichier, la commande, l'erreur exacte et la prochaine option proposée.

## Commandes standard
```bash
npm ci
npm run dev
npm run typecheck
npm run test
npm run assets:validate
npm run build
npm run test:e2e
```

## Début de session
Lire en premier docs/00_CONVENTIONS.md, puis docs/01_ASSETS.md, docs/02_PROMPTS_IA.md et docs/03_DECISIONS.md avant toute génération de code. Conserver ces références. Ajouter les décisions au journal sans modifier les entrées passées. Vérifier chaque sprite avec tools/grille-debug.html. Un asset par commit, avec ses métadonnées et sa licence.
