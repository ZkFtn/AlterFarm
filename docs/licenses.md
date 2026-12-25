# Registre des licences — ALTERFARM

Ce registre liste les dépendances et sources d'assets prévues. Aucun asset tiers n'est hotlinké en production.

## Moteur et bibliothèques (Phase P0)
| Nom | Usage | Licence | Preuve / Source |
| --- | --- | --- | --- |
| `@babylonjs/core` | Moteur 3D WebGL 2 / WebGPU | Apache 2.0 | https://github.com/BabylonJS/Babylon.js/blob/master/license.md |
| `@babylonjs/loaders` | Chargement glTF / GLB | Apache 2.0 | https://github.com/BabylonJS/Babylon.js/blob/master/license.md |
| `vitest` | Tests unitaires TypeScript | MIT | https://github.com/vitest-dev/vitest |
| `vite` | Bundler et serveur de dev | MIT | https://github.com/vitejs/vite |
| `react` / `react-dom` | Shell UI minimal | MIT | https://github.com/facebook/react |
| `lucide-react` | Icônes fonctionnelles HUD | ISC | https://github.com/lucide-icons/lucide |

## Sources d'assets 3D envisagées (non encore téléchargées en P0)
| Source | Usage prévu | Licence attendue | Statut |
| --- | --- | --- | --- |
| Quaternius Farm Animal Pack | Poule, vache (variantes normales) | CC0 (à vérifier lors de l'import) | `proposed` |
| Quaternius Farm Buildings Pack | Maison, grange, marché (normaux) | CC0 (à vérifier lors de l'import) | `proposed` |
| Poly Haven | Textures et HDRI légers | CC0 (à vérifier lors de l'import) | `proposed` |
| Meshy (sur validation) | Variantes originales Auralithe et Prisme | À vérifier selon forfait avant export | `proposed` |

> Règle : avant de passer un asset au statut `validated` ou `integrated` dans `public/assets/manifest.json`, stocker la preuve de licence dans `public/assets/licenses/` et renseigner son `sha256` et sa taille locale.

## Modèles procéduraux du Val des lucioles

Toute la géométrie de la ferme est construite localement par le code du projet avec les primitives de Babylon.js (Apache 2.0). Aucune texture, police distante ou ressource 3D tierce n’est nécessaire. Les statuts du manifeste GLB suivent les fichiers externes candidats uniquement.

| Élément | Source dans le dépôt | État |
| --- | --- | --- |
| building.home.normal, building.home.auralithe, building.home.prism | src/render/cottage.ts | Cottage, château et palais à valider visuellement |
| tree.oak, relief, clôtures, fleurs et sillons | src/render/valley.ts | Géométrie groupée par réalité |
| Avatar au chapeau de paille | src/render/farmer.ts | Marche et respiration procédurales |
| Grange et marché | src/render/outbuildings.ts | Trois variantes par bâtiment |
| Cultures | src/render/field.ts | Semis, pousses et fruits |

## Monde normal · Élevage et aménagement

Les poules, les vaches, les clôtures et la grille de placement sont des géométries originales créées dans src/render/herd.ts et src/render/plan.ts. Aucun modèle externe ajouté.

## Monde normal · Modèles importés

Voir [l’origine des 39 modèles](../public/assets/licenses/ferme.md) et les empreintes dans le manifeste. Le projet [Farm Village](https://github.com/AcidCaos/farmvillage) s’appuie sur des archives Flash externes. [FV Replowed](https://github.com/FV-Replowed/fv-replowed) demande aussi de fournir les ressources du jeu séparément. Aucun code ni fichier du jeu d’origine n’a été importé.
