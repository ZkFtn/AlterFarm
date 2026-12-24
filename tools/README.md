# Pipeline d'outils (`tools/`)

- `validate-assets.mjs` (`npm run assets:validate`) : contrôle la conformité de `public/assets/manifest.json` (champs obligatoires, unicité des IDs, licences, interdiction de hotlink, budgets triangles/textures, présence locale des fichiers validés/intégrés).
- `check-e2e-status.mjs` (`npm run test:e2e`) : rapporte l'état réel de la suite E2E Playwright (préparée, non exécutée en P0).

Les futurs scripts d'import et d'optimisation (conversion FBX/OBJ → GLB, génération de sha256, contrôle de rig) seront ajoutés ici lors de la phase **P1**.
