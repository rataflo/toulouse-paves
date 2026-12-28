# Pavés de Toulouse

Jeu 3D à la première personne (Three.js) : on ramasse des pavés, briques, bouteilles, boîtes de cassoulet ou boules de pétanque dans les rues de Toulouse, puis on les lance. L'hypercentre, la Garonne et Saint-Cyprien (1,6 × 1,6 km) sont reconstruits à partir de données ouvertes. L'heure et la météo sont celles de Toulouse en direct.

## Jouer

Il faut [Node.js](https://nodejs.org) 20 ou plus récent. Aucune installation de paquets n'est nécessaire pour jouer.

    npm start

Sous Windows, on peut aussi double-cliquer sur `JOUER.bat`. Le jeu s'ouvre sur http://localhost:5173.

| Touche (AZERTY) | Action |
| --- | --- |
| Z Q S D | se déplacer |
| Souris | regarder |
| Maj | courir |
| Clic droit (ou E) | ramasser ; maintenir en courant pour ramasser au passage |
| Clic gauche | maintenir pour charger la jauge de force, relâcher pour lancer |
| Clic droit sans objet à portée | viser, voir la trajectoire |
| Molette, `&` à `_` | choisir l'objet |
| Espace, C | sauter, s'accroupir |
| L, M, N | lampe, carte, son |
| Échap ou P | pause |

## Régénérer la ville

    npm install
    curl -A "city-game-builder/1.0" --data-urlencode "data@tools/overpass.txt" https://overpass-api.de/api/interpreter -o data-raw/osm2.json
    node tools/fetch.mjs        # IGN : bâtiments, LiDAR HD, orthophoto, eau
    npm run data                # écrit public/data
    npm test                    # test de jeu dans Chrome, serveur lancé

Il faut créer le dossier `data-raw` avant de commencer. `node tools/assets.mjs` retélécharge les textures et modèles.

## Sources et licences

- Bâtiments, hydrographie, LiDAR HD, orthophotographie : IGN, Licence Ouverte 2.0
- Rues, arbres, mobilier, ponts : © les contributeurs d'OpenStreetMap, ODbL. Les fichiers de `public/data` en sont dérivés et restent sous ODbL.
- Météo : [Open-Meteo](https://open-meteo.com/), CC BY 4.0
- Textures et modèles : [Poly Haven](https://polyhaven.com), CC0
- Bibliothèques copiées dans `public/lib` : Three.js (MIT), Rapier (Apache 2.0)

Les façades sont générées de façon procédurale : volumes, hauteurs et toits sont réels, le détail des fenêtres et des vitrines est inventé.
