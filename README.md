# Le Grand Détour

Jeu de plateau de culture générale pour 2 joueurs, sur un seul téléphone (pensé pour l'iPhone, à l'arrière d'une voiture).

- `index.html`, `style.css`, `js/` : le jeu (site statique, sans serveur)
- `data/estimation.json` : questions « L'Estimation » (id E001…)
- `data/lien.json` : questions « Le Lien caché » (id L001…)
- `sw.js` : fonctionnement hors ligne
- `tools/valider.js` : `node tools/valider.js` vérifie les paquets de questions

## Ajouter des questions
Ajouter des entrées à la fin des fichiers JSON avec de **nouveaux** id (E101, E102… / L101, L102…), puis lancer `node tools/valider.js`.
La progression (questions déjà jouées) est conservée sur le téléphone : seules les nouvelles questions apparaîtront.
