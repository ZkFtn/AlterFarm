# Critères d'acceptation et budgets — ALTERFARM P0

## Budgets techniques cibles (MVP V0.1, à mesurer sur matériel réel)
| Indicateur | Preset Bas (720p) | Preset Moyen (1080p) |
| --- | --- | --- |
| FPS cible | ≥ 30 FPS (PC Intel UHD modeste, p95 ≤ 40 ms) | 60 FPS (PC récent) |
| Draw calls | ≤ 150 | ≤ 250 |
| Triangles visibles | ≤ 150 000 | ≤ 350 000 |
| Chargement initial compressé | ≤ 15 Mo (banque MVP ≤ 80 Mo) | ≤ 15 Mo |
| Transition de réalité (préchargée) | 0,8–1,5 s sans blocage > 200 ms | 0,8–1,5 s sans blocage > 200 ms |
| Taille texture individuelle | ≤ 1024 px accessoires, ≤ 2048 px héros | ≤ 2048 px |
| Mémoire ressources actives | ≤ 512 Mo | ≤ 512 Mo |
| Échelle de rendu (render scale) | 0,75 | 1,0 |

## Définition de prêt — Phase P0
- [x] TypeScript strict activé (`npm run typecheck`)
- [x] Architecture modulaire séparée (`core`, `systems`, `world`, `render`, `persistence`, `data`, `ui`)
- [x] Registre des réalités (`normal`, `auralithe`, `prism`) et machine à états avec invariants
- [x] Catalogues JSON et manifeste d'assets + validation automatisée (`npm run assets:validate`)
- [x] Règles d'optimisation (profils bas/moyen, LOD, *thin instances*, cache `AssetManager`)
- [x] Environnement 3D minimal Babylon.js vérifiant le moteur, la caméra, les *thin instances* et la bascule d'enfant visuel sur ancre fixe
- [x] Tests unitaires Vitest purs sans GPU (`npm run test`)
- [x] Build de production Vite statique (`npm run build`)
- [ ] Vérification visuelle manuelle navigateur et capture PC réel (à faire après transfert / preview)
- [ ] Tests navigateur Playwright headless (config préparée, binaires non installés en P0)
