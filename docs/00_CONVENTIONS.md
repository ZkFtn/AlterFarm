# Conventions techniques — à lire avant toute génération de code

## Grille
- Tuiles en losange 128x64 px, origine monde en (0,0) = coin haut de la map.
- Toute position est un entier (tx, ty). Aucune position flottante sur la grille.
- Conversion monde <-> écran UNIQUEMENT via worldToScreen() / screenToWorld().
- Une entité occupe un footprint de w x h tuiles (défaut 1x1).

## Ancrage (anchor)
- Toute image d'entité est ancrée en BAS-CENTRE de son footprint.
- anchor = (footprint.w * 32, footprint.h * 32) en coordonnées tuile.
- Les images ne sont JAMAIS ancrées en haut-gauche. Jamais.
- Un sprite sans anchor explicite est un bug.

## Tri de profondeur (z-order)
- zIndex = (tx + ty) * 1000 + couche.
- couches : 0 sol, 10 décor plat, 20 entité, 30 ombre portée inversée.
- Toute entité doit être retriée à chaque déplacement.

## Échelle
- 1 tuile = 1 unité logique. Le cow = 2x2 tuiles, poulet = 1x1.
- Un asset dont la taille ne correspond pas au footprint est redimensionné,
  pas déplacé.

## Rendu
- Pipeline : sol -> ombres -> tri par zIndex -> entités -> UI.
- Jamais de drawImage sans avoir poussé le zIndex dans le buffer de tri.
