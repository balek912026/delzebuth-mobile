# Delzebuth Mobile (React Native)

Application mobile React Native (Expo) portee depuis le projet web ReactJS delzebuth-web.

## Fonctionnalites portees

- Ecran setup (ajout/retrait joueurs, genre, couleur de de, max 6)
- Demarrage avec minimum 3 joueurs
- Logique complete de manche Delzebuth (memes regles que le web)
- Relance sur 1, regle Antoine/Marine, defaite alea, suites, etc.
- Distribution des 6 avec choix de la cible
- Tableau des totaux + abandon joueur
- Popups regles + resultats
- Persistance locale de l'etat (setup et progression de partie)

## Lancer le projet

```bash
cd delzebuth-mobile
npm install
npm run ios
```

Autres commandes utiles:

```bash
npm run android
npm run web
npm start
```

## Fichiers principaux

- App.js: orchestration setup/partie + persistance AsyncStorage
- src/utils/gameLogic.js: moteur de jeu porte depuis la version web
- src/components/GameSetup.js: configuration de la partie
- src/components/GameBoard.js: ecran principal du jeu
- src/components/ResultsModal.js: details de resultats de manche
