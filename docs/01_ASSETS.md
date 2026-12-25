# Nommage des assets

{entité}/{état}_{étape}_{orientation}.png
Ex : wheat/growing_2_se.png, cow/idle_0_se.png

États : idle, growing, ripe, dead
Étapes de croissance : 0 à 3 (0 = graine)
Orientations : sw, se (pas de nw/ne, on reste lisible)

Chaque PNG accompagné de {même nom}.json :
{ "footprint": [1,1], "anchor": [32,32], "frames": 1, "zOffset": 0 }

Un asset sans .json de métadonnées est refusé par le chargeur.
