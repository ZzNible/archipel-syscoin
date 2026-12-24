# Archipel Syscoin

[![Archipel Syscoin](assets/card.jpg)](https://zznible.github.io/archipel-syscoin/)

**[Jouer / Play](https://zznible.github.io/archipel-syscoin/)**

Un jeu 3D d'exploration, jouable dans le navigateur, pour comprendre comment fonctionne Syscoin : minage fusionné avec Bitcoin (AuxPoW), Sentry Nodes et ChainLocks, règle du plus grand travail, UTXO, synchronisation Core et NEVM, Pali Wallet, et zkSYS Genesis (testnet public).

Le jeu montre aussi ce qui est encore en intégration, donc pas actif sur le mainnet : ChainLocks post-quantiques, BTCPREV et BTCC, vérification des preuves zkSYS par Core, comptes Frame.

Français et anglais, ordinateur et téléphone, environ 25 minutes. Projet pédagogique communautaire, non officiel.

A 3D browser game that teaches how Syscoin works, in French and English. Unofficial community project. Each mechanism shows its real status: live on mainnet, on the public testnet, in integration or in research.

Tout tient dans un seul fichier : code, polices, sons (synthétisés) et images (dessinées par le code). Le jeu n'appelle aucun serveur et garde ta progression seulement dans ton navigateur.

## Modifier

```bash
npm install
npm run dev     # reconstruit dist/index.html à chaque changement
npm run build
npm test        # un robot joue tous les chapitres (demande Playwright : npm install --no-save playwright)
```

- `src/world.js` : l'archipel. `src/core/` : ciel, mer, voilier, caméra, sons, interface.
- `src/levels/` : un fichier par chapitre, avec ses textes en français et en anglais.
- `src/content/codex.js` : le glossaire, avec le statut réel de chaque mécanisme et sa source publique.

## Mettre en ligne

`npm run pages` construit le site dans `site/`. Ce dossier est publié sur la branche `gh-pages`, que GitHub Pages sert telle quelle.

## Exactitude

Chaque mécanisme affiche son statut : en service sur le mainnet, sur le testnet public, en intégration ou en recherche. Les faits ont été vérifiés dans la documentation et le code publics de Syscoin en décembre 2026. Les nombres simplifiés pour le jeu sont signalés dans les fiches de fin de chapitre.

## Licences des composants

Three.js (MIT), Syne et Figtree (SIL Open Font License) : voir `THIRD_PARTY.md`.

Le nom et le logo Syscoin appartiennent à leurs propriétaires. Ce projet communautaire n'est pas un produit officiel de Syscoin. / The Syscoin name and logo belong to their owners. This community project is not an official Syscoin product.
