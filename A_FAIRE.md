# A_FAIRE — « Le Grand Détour » (jeu de plateau culture générale, 2 joueurs, 1 iPhone)

## 0. Organisation
- [x] Créer le projet et ce fichier
- [ ] Agent critique : questions Estimation (exactitude, source, originalité, clarté)
- [ ] Agent critique : questions Lien caché (exactitude, originalité, clarté, difficulté)
- [ ] Agent critique : interface écran par écran (captures iPhone)
- [ ] Corriger tout ce que les critiques signalent

## 1. Questions
- [ ] data/estimation.json : 100 questions (id E001…, question, reponse, unite, explication, source, theme)
- [ ] data/lien.json : 100 questions (id L001…, elements[4], lien, acceptees[], explication, theme, difficulte)
- [ ] Thèmes variés et équilibrés, aucun doublon, aucune question qui en spoile une autre
- [ ] Sources vérifiées sur le web pour chaque estimation
- [ ] tools/valider.js : id uniques, 100 par paquet, 4 éléments, aucun champ vide, aucun doublon
- [ ] Lancer la validation avant chaque livraison

## 2. Moteur de jeu
- [ ] Accueil : noms des 2 joueurs (mémorisés), choix du mode (Estimation / Lien caché / Mélange)
- [ ] Compteurs « X / 100 jouées » par mode (accueil + en jeu)
- [ ] Alerte « Bientôt à court » quand il reste ≤ 20 questions
- [ ] Jamais deux fois la même question (localStorage, par mode, conservé si on ajoute des questions)
- [ ] Paquet vide : message clair + possibilité de remettre à zéro
- [ ] Tour : J1 répond → écran « Passe le téléphone » → J2 répond → révélation → dé → déplacement
- [ ] Ordre de réponse alterné à chaque manche
- [ ] Estimation : pavé numérique (inputmode decimal), unité affichée, plus proche gagne, bonus +3 si ≤ 2 %, égalité = les deux avancent
- [ ] Estimation : barre visuelle des écarts à la révélation
- [ ] Lien caché : saisie libre, vérification tolérante (accents, majuscules, fautes, synonymes)
- [ ] Lien caché : boutons « Je valide / Je conteste » par joueur
- [ ] Lien caché : les deux trouvent → les deux avancent ; personne → personne
- [ ] Mode Mélange : alterne les deux
- [ ] Sauvegarde automatique de la partie en cours + reprise

## 3. Plateau
- [ ] ~40 cases sur un parcours qui serpente, illustré (thème road-trip)
- [ ] 2 pions distincts animés
- [ ] Dé animé
- [ ] Cases spéciales : Pont (+3), Puits (bloqué jusqu'à une manche gagnée), Pari (mise 1–3), Vol (échange si manche gagnée), Retour (−4)
- [ ] Écran de victoire

## 4. Design / confort voiture
- [ ] iPhone portrait, safe areas
- [ ] Gros textes, gros boutons, contrastes forts, peu de lecture
- [ ] Direction artistique cohérente (pas de template), animations courtes
- [ ] Police embarquée (hors ligne)

## 5. Livraison
- [ ] manifest + icônes + service worker (hors ligne)
- [ ] Test complet dans un navigateur iPhone simulé (Playwright)
- [ ] Dépôt GitHub + GitHub Pages
- [ ] Lien final + explication « Ajouter à l'écran d'accueil »
