# Gabarit de prompt pour assets IA

Base fixe (ne pas modifier) :
"isometric game sprite, stylized 3D cartoon render, warm saturated palette,
casual farm sim art direction, consistent scale, anchored bottom-center on
diamond grass footprint, soft shadow, flat neutral background, no text"

Variables : {entité}, {état}, {footprint}, {orientation}

Contraintes de série :
- Générer toutes les étapes d'une culture dans le MÊME appel, en une planche.
- Ne jamais mélanger deux entités dans un appel.
- Post-traitement : détourer, aligner l'ancre, exporter en PNG.
