# A_FAIRE — « Le Grand Détour » (jeu de plateau culture générale, 2 joueurs, 1 iPhone)

## 0. Organisation
- [x] Créer le projet et ce fichier
- [x] Agent critique : questions Estimation (exactitude, source, originalité, clarté)
- [x] Agent critique : questions Lien caché (exactitude, originalité, clarté, difficulté)
- [x] Agent critique : interface écran par écran (captures iPhone)
- [x] Corriger tout ce que les critiques signalent
  - [x] Questions : 14 bloquants + ~40 retouches corrigés (légendes urbaines, chiffres faux, liens ambigus)
  - [x] Interface : 6 bloquants + 20 améliorations (accueil, clavier iOS, écran « Passe », révélations, contestation, typographie)
  - [x] Sources : 23 URL corrigées, toutes les sources confirmées par recherche web

## 1. Questions
- [x] data/estimation.json : 100 questions (id E001…, question, reponse, unite, explication, source, theme)
- [x] data/lien.json : 100 questions (id L001…, elements[4], lien, acceptees[], explication, theme, difficulte)
- [x] Thèmes variés et équilibrés, aucun doublon, aucune question qui en spoile une autre
- [x] Sources vérifiées sur le web pour chaque estimation
- [x] tools/valider.js : id uniques, 100 par paquet, 4 éléments, aucun champ vide, aucun doublon
- [x] Lancer la validation avant chaque livraison

## 2. Moteur de jeu
- [x] Accueil : noms des 2 joueurs (mémorisés), choix du mode (Estimation / Lien caché / Mélange)
- [x] Compteurs « X / 100 jouées » par mode (accueil + en jeu)
- [x] Alerte « Bientôt à court » quand il reste ≤ 20 questions
- [x] Jamais deux fois la même question (localStorage, par mode, conservé si on ajoute des questions)
- [x] Paquet vide : message clair + possibilité de remettre à zéro
- [x] Tour : J1 répond → écran « Passe le téléphone » → J2 répond → révélation → dé → déplacement
- [x] Ordre de réponse alterné à chaque manche
- [x] Estimation : pavé numérique (inputmode decimal), unité affichée, plus proche gagne, bonus +3 si ≤ 2 %, égalité = les deux avancent
- [x] Estimation : barre visuelle des écarts à la révélation
- [x] Lien caché : saisie libre, vérification tolérante (accents, majuscules, fautes, synonymes)
- [x] Lien caché : boutons « Je valide / Je conteste » par joueur
- [x] Lien caché : les deux trouvent → les deux avancent ; personne → personne
- [x] Mode Mélange : alterne les deux
- [x] Sauvegarde automatique de la partie en cours + reprise

## 3. Plateau
- [x] ~40 cases sur un parcours qui serpente, illustré (thème road-trip)
- [x] 2 pions distincts animés
- [x] Dé animé
- [x] Cases spéciales : Pont (+3), Puits (bloqué jusqu'à une manche gagnée), Pari (mise 1–3), Vol (échange si manche gagnée), Retour (−4)
- [x] Écran de victoire

## 4. Design / confort voiture
- [x] iPhone portrait, safe areas
- [x] Gros textes, gros boutons, contrastes forts, peu de lecture
- [x] Direction artistique cohérente (pas de template), animations courtes
- [x] Police embarquée (hors ligne)

## 5. Livraison
- [x] manifest + icônes + service worker (hors ligne)
- [x] Test complet dans un navigateur iPhone simulé (Playwright)
- [x] Dépôt GitHub (suricrade/grand-detour)
- [x] Activer GitHub Pages (main, / root) → https://suricrade.github.io/grand-detour/
- [x] Lien final + explication « Ajouter à l'écran d'accueil »
