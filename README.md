# Pavés de Toulouse

Jeu 3D à la première personne (Three.js) : on ramasse des pavés, briques, bouteilles, boîtes de cassoulet ou boules de pétanque dans les rues de Toulouse, puis on les lance. L'hypercentre, la Garonne, Saint-Cyprien et le quartier Matabiau (2,1 × 2,1 km) sont reconstruits à partir de données ouvertes. L'heure et la météo sont celles de Toulouse en direct.

## Jouer

Il faut [Node.js](https://nodejs.org) 20 ou plus récent. Aucune installation de paquets n'est nécessaire pour jouer.

    npm start

Sous Windows, on peut aussi double-cliquer sur `JOUER.bat`. Le jeu s'ouvre sur http://localhost:5173.

| Touche (AZERTY) | Action |
| --- | --- |
| Z Q S D | se déplacer |
| Souris | regarder |
| Maj | courir |
| Passer sur un objet | le ramasser, jusqu'à 8 |
| Clic droit (ou E) | ramasser à distance |
| Clic gauche | maintenir pour charger la jauge de force, relâcher pour lancer |
| Clic droit sans objet à portée | viser, voir la trajectoire |
| Molette, `&` à `_` | choisir l'objet |
| Espace, C | sauter, s'accroupir |
| V | voler (Espace monter, C descendre, Maj accélérer), V pour revenir à pied |
| F | prendre un Vélouse, le rendre à une borne libre ou en descendre ; à vélo, Q et D tournent, Espace sonne |
| L, M, N | lampe, carte, son |
| Échap ou P | pause |

## Combat, seul ou en réseau

- **Horde** : jusqu'à 8 joueurs en équipe contre des vagues de monstres. Un colosse arrive toutes les cinq vagues.
- **Arène** : chacun pour soi, premier à 100 points, avec des monstres dans les rues.
- **Balade libre** : le jeu d'origine, sans ennemis.

Pour jouer à plusieurs sur le même réseau, une personne lance `JOUER-EN-RESEAU.bat` (ou `npm run reseau`) et donne aux autres l'adresse affichée. `JOUER.bat` garde le jeu accessible depuis ce PC seulement. Il n'y a ni compte ni mot de passe : toute personne qui atteint l'adresse peut jouer.

| Touche | Action |
| --- | --- |
| Z Q S D, Maj | courir, sprinter |
| Espace | sauter ; maintenir pour enchaîner |
| Clic gauche, clic droit | tirer, viser |
| Molette, & à - | changer d'arme |
| Tab, T | scores, message |

Le serveur (`server/`) calcule les monstres, la santé et les scores 20 fois par seconde. Chaque joueur calcule ses propres touches ; le serveur vérifie la cadence, les munitions et les dégâts. Les règles communes sont dans `public/js/arsenal.js`.

## Entrer dans Saint-Sernin

La basilique Saint-Sernin se visite : on entre à pied par les deux portails de la façade ouest ou par la porte sud. La nef, les tribunes, le transept, le chœur, le déambulatoire et l'orgue sont modélisés d'après des photos libres et le plan réel ; les proportions sont proches de la réalité, le détail est simplifié. En combat, les ennemis entrent aussi. `node tools/sernin-tex.mjs` refait la planche d'images et `node tools/sernin-lum.mjs` recalcule la lumière, à relancer après toute modification de `public/js/sernin.js`.

## Lieux et vélos

Onze lieux de départ sont proposés dans le menu ; ils sont décrits dans `public/js/lieux.js`.

Les stations Vélouse et leurs vélos disponibles (mécaniques en rose, électriques en orange) viennent du flux ouvert VélôToulouse. Le jeu lit ce flux et la météo une seule fois, au lancement. Hors ligne, il reprend le dernier relevé enregistré.

La qualité « Basse », choisie d'office sur les puces graphiques Intel, ajuste seule la résolution pour rester fluide. `node tools/bench.mjs` mesure le coût d'une image.

## Régénérer la ville

    npm install
    curl -A "city-game-builder/1.0" --data-urlencode "data@tools/overpass.txt" https://overpass-api.de/api/interpreter -o data-raw/osm2.json
    node tools/fetch.mjs        # IGN : bâtiments, LiDAR HD, orthophoto, eau
    npm run data                # écrit public/data
    npm run velouse             # stations de vélos
    npm run noms                # noms des rues et des places
    node tools/recalage.mjs     # photos de rue Panoramax : téléchargement et calage (long, reprend où il s'est arrêté)
    node tools/facades.mjs      # planches de façades et crédits
    npm test                    # test de jeu dans Chrome, serveur lancé

Il faut créer le dossier `data-raw` avant de commencer. `node tools/assets.mjs` retélécharge les textures et modèles.

## Sources et licences

- Bâtiments, hydrographie, LiDAR HD, orthophotographie : IGN, Licence Ouverte 2.0
- Rues, arbres, mobilier, ponts : © les contributeurs d'OpenStreetMap, ODbL. Les fichiers de `public/data` en sont dérivés et restent sous ODbL.
- Stations de vélos : [VélôToulouse, Toulouse Métropole](https://data.toulouse-metropole.fr/explore/dataset/velotoulouse-disponibilite-temps-reel/), ODbL
- Météo : [Open-Meteo](https://open-meteo.com/), CC BY 4.0
- Textures et modèles : [Poly Haven](https://polyhaven.com), CC0
- Bibliothèques copiées dans `public/lib` : Three.js (MIT), Rapier (Apache 2.0)

- Façades photographiques : Wikimedia Commons, CC BY-SA 4.0, voir [CREDITS.md](CREDITS.md)
- Façades des rues : photos à 360° de [Panoramax](https://panoramax.fr/), CC BY-SA 4.0 et Licence Ouverte 2.0, auteurs dans [CREDITS.md](CREDITS.md)

Le Capitole, la place du Capitole, Notre-Dame-du-Taur, Saint-Sernin et les n° 21, 36 et 52 de la rue du Taur portent de vraies photos redressées. Une partie des autres rues du centre porte des façades tirées de photos de rue, recalées automatiquement sur les bâtiments : on y voit parfois un arbre, un passant ou une voiture. Ailleurs, les façades sont générées : volumes, hauteurs et toits sont réels, le détail des fenêtres et des vitrines est inventé.

La tour Occitanie est un projet qui n'est pas construit. Le modèle est une interprétation libre, à son emplacement prévu, d'après la hauteur, le nombre d'étages et le ruban végétal annoncés.
