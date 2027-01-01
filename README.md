# Archipel Syscoin

[![Archipel Syscoin](assets/card.jpg)](https://zznible.github.io/archipel-syscoin/)

**[Jouer / Play](https://zznible.github.io/archipel-syscoin/)** · **[Deux minutes / Two minutes](https://zznible.github.io/archipel-syscoin/express/)** · [English below](#english)

Un jeu 3D d’exploration, dans le navigateur, pour comprendre comment fonctionne la blockchain Syscoin sans rien en savoir au départ.

**Projet communautaire, non officiel.** Il n’est ni un produit de Syscoin, ni affilié à ses équipes. Il ne vend rien, ne connecte aucun portefeuille et ne demande jamais de clé.

## Le jeu

Cette nuit, une comète passe. Une heure au télescope d’Astra coûte 80 SYS, la monnaie de Syscoin. Ce paiement est une perle dorée : tu la suis d’île en île, sur la Luciole, une petite barque volante, jusqu’à ce que plus personne ne puisse l’effacer. Chaque île répond à une seule question :

| | Île | La question | Ce que tu y comprends |
| --- | --- | --- | --- |
| **1. Le paiement** | La Forge | Comment un paiement entre-t-il dans la chaîne ? | signature, bloc, empreinte, minage fusionné avec Bitcoin (AuxPoW) |
| | Les Fourches | Quand la chaîne se sépare en deux, qui a raison ? | nœud, règle du plus grand travail, réorganisations |
| | Les Phares | Qui peut rendre un paiement définitif ? | Sentry Nodes et ChainLocks |
| **2. La machine** | Les Jumeaux | Pourquoi Syscoin a-t-il deux moitiés ? | la couche 1 : Core (pièces UTXO) et NEVM (comptes, contrats) |
| | La Serre Genesis | Comment servir des milliers d’applications ? | la couche 2 : zkSYS, ses lots, leurs données et leurs preuves |
| **3. Demain** | L’Ancre | Comment Syscoin peut-il garder un œil sur Bitcoin ? | le repère Bitcoin en préparation (BTCPREV, BTCC) |
| | Le Jardin de Pali | Qui a le droit de signer ? | portefeuille, clés, limites, et le compte Frame en préparation |
| **4. Ce soir** | L’Observatoire | Quand un paiement est-il vraiment arrivé ? | le trajet complet d’un paiement |

- **Deux portes, dès le premier écran** : le grand voyage ou la version express. Une partie commencée reprend là où elle en était, et la version express mène au grand voyage à tout moment.
- **La version express** : un seul paiement, trois gestes, deux minutes environ. C’est le [lien à partager](https://zznible.github.io/archipel-syscoin/express/) avec quelqu’un qui découvre Syscoin.
- **L’histoire** : huit îles, à ton rythme, quelques minutes chacune. Chaque île s’ouvre sur la même maquette, qui montre toute la machine, en explique une partie, puis y revient. Ta progression est gardée dans ton navigateur.
- **Le plan du réseau** : toute la machine en 3D, avec les blocs, les chaînes et ce qui relie une pièce à l’autre. On touche une pièce pour savoir à quoi elle sert, on suit un paiement, on essaie « et si… ». Il s’ouvre depuis le menu, même sans avoir joué, et il a sa propre adresse : [`#plan`](https://zznible.github.io/archipel-syscoin/#plan).
- **Les défis** : un jeu d’adresse d’une minute environ par île, avec trois médailles, et un défi du jour au même tirage pour tout le monde. Un code ou un lien permet de défier quelqu’un.
- **Le vol** : la barque part toute seule vers l’île suivante, ou tu prends la barre. Neuf régates, des éclats de savoir à cueillir, un atelier pour décorer la barque.
- **Le carnet** : chaque mot expliqué, avec son statut réel et sa source publique. La page « Pour de vrai » propose neuf vérifications à faire hors du jeu.
- **Deux petits jeux à part** : [Imite-moi](https://zznible.github.io/archipel-syscoin/jeux/marque/) et [Une seule touche](https://zznible.github.io/archipel-syscoin/jeux/touche/). Une minute, une main, et un défi à envoyer.

Chaque mécanisme affiche son statut : en service sur le mainnet, sur le réseau d’essai public, en intégration, ou conception de référence. Ce qui n’est pas encore actif est dit clairement. Les nombres simplifiés pour le jeu sont signalés.

## Commandes

| | Ordinateur | Téléphone |
| --- | --- | --- |
| Barrer | flèches, ZQSD ou WASD | glisser le doigt |
| Accélérer | Espace | bouton Élan |
| Se poser | E, ou pilote automatique | bouton |
| Carte, carnet | M, K | boutons du haut |
| Pause | Échap | bouton du haut |

Français et anglais, ordinateur et téléphone, debout ou couché. Les réglages offrent un vol facile, de grands textes, une disposition pour la main gauche et moins de mouvement.

## L’intégrer dans une page

Une île, un défi ou la version express peut s’ouvrir seul dans une autre page, sans écran titre ni introduction :

```html
<iframe
  src="https://zznible.github.io/archipel-syscoin/?embed=1&lang=fr#forge"
  title="Archipel Syscoin : la Forge"
  width="100%" height="640" style="border:0;border-radius:12px"
  allow="fullscreen; clipboard-write; web-share" loading="lazy"></iframe>
```

| Adresse | Ce qui s’ouvre |
| --- | --- |
| `?embed=1#express` | la version express |
| `?embed=1#plan` | le plan du réseau |
| `?embed=1#forge` | le chapitre d’une île |
| `?embed=1#defi=forge` | le défi d’une île |
| `?embed=1#defi=forge.123.4500` | le même défi, avec le tirage 123 et 4500 points à battre |

Îles : `forge`, `phares`, `ancre`, `fourches`, `jumeaux`, `genesis`, `pali`, `observatoire`. Langue : `lang=fr` ou `lang=en`.

À la fin d’un chapitre, d’un défi ou de la version express, le jeu envoie un message à la page qui le contient, et rien d’autre :

```js
addEventListener('message', e => {
  if (e.data?.source !== 'archipel-syscoin' || e.data.type !== 'done') return;
  // id : l'île, ou express. Chapitre : stars (1 à 3). Défi : medal (0 à 3) et points. Version express : time, en secondes.
  // Ce qui ne s'applique pas vaut null.
  const { id, stars, medal, points, time } = e.data;
});
```

Pour plus de sûreté, vérifie aussi que `e.origin` est bien l’adresse du jeu.

## Construire

```bash
npm install
npm run dev      # reconstruit dist/index.html à chaque changement
npm run build
npm run pages    # construit le site dans site/, à publier tel quel
```

`dist/index.html` tient dans un seul fichier : code, police, sons (synthétisés) et images (dessinées par le code, sauf celle du premier écran). Le site, lui, envoie d’abord une page légère, le premier écran, puis le code du jeu dans un fichier à part. Le jeu n’appelle aucun autre serveur.

- `src/start/` : le premier écran, une image du jeu et deux portes, qui répond avant l’arrivée du code. Ses images sont dans `assets/start/` ; `tools/stills.mjs` les refait à partir du vrai jeu.
- `src/world.js` : l’archipel. `src/core/` : ciel, mer, barque, caméra, sons, interface.
- `src/levels/` : un fichier par chapitre. `src/defis/` : un fichier par défi. `src/express/` : la version express. `src/plan/` : le plan du réseau en 3D. `src/pocket/` : les deux petits jeux, chacun sur sa propre page (`tools/pocket.mjs`). Les textes sont dans les fichiers `*_text.js` et `src/content/`, en français et en anglais. Les objets communs des leçons (blocs, chaînes, verrous, gestes) sont dans `src/core/stage*.js`.
- `src/content/codex.js` : le carnet. `src/content/field.js` : les vérifications à faire soi-même.

## Vérifier le jeu

Ces commandes jouent toutes seules et signalent la moindre erreur. Elles demandent le navigateur de Playwright (`npx playwright install chromium`) :

```bash
npm run pages && npm run check    # chaque écran, île, défi et petit jeu démarre et s'affiche
npm test                          # la version express, les huit chapitres et le plan, du début à la fin
node tools/defi.mjs forge         # le défi d'une île, avec trois niveaux d'adresse
node tools/voyage.mjs             # du titre à la deuxième île rallumée, avec de vrais clics
node tools/pilot.mjs              # le pilote automatique fait tous les trajets, sans rien toucher
node tools/start.mjs              # combien de temps avant de lire, de choisir et de jouer, sur un téléphone moyen simulé
```

Les médailles des défis sont réglées avec des joueurs modélisés (`tools/players/sim.mjs`), de la première à la dixième partie, et non avec un panel de vraies personnes.

## Publier

Chaque changement sur `main` met le jeu en ligne tout seul (`.github/workflows/site.yml`) : construction, vérification de chaque écran et des deux petits jeux, puis un robot joue la version express, les huit chapitres et le plan. Si une seule vérification échoue, le jeu en ligne ne change pas. Le résultat s’affiche dans l’onglet [Actions](https://github.com/ZzNible/archipel-syscoin/actions).

Les versions précédentes restent sur leurs propres branches : `v2.0.1-archive`, `v3.0.2-archive`, `v3.1.1-archive`, `v3.2.1-archive` et `v3.3.2-archive`.

La branche `gh-pages` contient le site servi : elle est écrite par le robot, ne la modifie pas à la main. Une pull request est vérifiée de la même façon, sans être mise en ligne.

## Ton avis

Le bouton « Donner mon avis » (écran titre, menu de pause, dernière carte de la version express) transforme quelques réponses en un court texte. Le jeu n’envoie rien tout seul : c’est toi qui choisis de le partager, de le copier ou d’ouvrir une [issue](https://github.com/ZzNible/archipel-syscoin/issues/new/choose).

## Exactitude

Les faits ont été vérifiés dans la documentation et le code publics de Syscoin en décembre 2026. Une erreur ou une nouveauté ? Ouvre une issue avec la source publique.

---

## English

A 3D exploration game, in the browser, to understand how the Syscoin blockchain works, starting from zero.

**Unofficial community project.** It is not a Syscoin product and is not affiliated with its teams. It sells nothing, connects to no wallet and never asks for a key.

### The game

A comet passes tonight. One hour at Astra’s telescope costs 80 SYS, Syscoin’s currency. This payment is a golden pearl: you follow it from island to island aboard the Firefly, a small flying boat, until nobody can erase it. Each island answers a single question:

| | Island | The question | What you understand there |
| --- | --- | --- | --- |
| **1. The payment** | The Forge | How does a payment get into the chain? | signature, block, fingerprint, merged mining with Bitcoin (AuxPoW) |
| | The Forks | When the chain splits in two, which side is right? | node, most-work rule, reorganizations |
| | The Lighthouses | Who can make a payment final? | Sentry Nodes and ChainLocks |
| **2. The machine** | The Twins | Why does Syscoin have two halves? | layer 1: Core (UTXO coins) and NEVM (accounts, contracts) |
| | The Genesis Greenhouse | How can Syscoin serve thousands of applications? | layer 2: zkSYS, its batches, their data and their proofs |
| **3. Tomorrow** | The Anchor | How can Syscoin keep an eye on Bitcoin? | the Bitcoin landmark being prepared (BTCPREV, BTCC) |
| | Pali’s Garden | Who is allowed to sign? | wallet, keys, limits, and the Frame account being prepared |
| **4. Tonight** | The Observatory | When has a payment truly arrived? | the full path of a payment |

- **Two doors on the very first screen**: the full voyage or the express version. A game you have started picks up where it was, and you can switch from the express version to the full voyage at any time.
- **The express version**: one payment, three moves, about two minutes. This is the [link to share](https://zznible.github.io/archipel-syscoin/express/) with someone who is new to Syscoin.
- **The story**: eight islands, at your own pace, a few minutes each. Every island opens on the same model of the whole machine, explains one part of it, then comes back to it. Your progress is saved in your browser.
- **The network plan**: the whole machine in 3D, with the blocks, the chains and everything that ties one part to another. Tap a part to see what it does, follow a payment, try a “what if…”. It opens from the menu, even if you have never played, and it has an address of its own: [`#plan`](https://zznible.github.io/archipel-syscoin/#plan).
- **The challenges**: a game of skill of about a minute on each island, with three medals, and a daily challenge with the same draw for everyone. A code or a link lets you challenge someone.
- **The flight**: the boat leaves for the next island by itself, or you take the helm. Nine regattas, shards of knowledge to pick up, a boatyard to decorate the boat.
- **The notebook**: every word explained, with its real status and its public source. The “For real” page offers nine checks to do outside the game.
- **Two small games of their own**: [Copy Me](https://zznible.github.io/archipel-syscoin/jeux/marque/) and [One Touch](https://zznible.github.io/archipel-syscoin/jeux/touche/). One minute, one hand, and a challenge to send.

Each mechanism shows its status: live on mainnet, on the public test network, in integration, or a reference design. What is not active yet is said plainly. Numbers simplified for the game are pointed out.

### Controls

| | Computer | Phone |
| --- | --- | --- |
| Steer | arrows or WASD | drag a finger |
| Speed up | Space | Boost button |
| Land | E, or autopilot | button |
| Map, notebook | M, K | buttons at the top |
| Pause | Esc | button at the top |

French and English, computer and phone, upright or sideways. The settings offer an easy flight, large text, a left-handed layout and less motion.

### Embed it in a page

One island, one challenge or the express version can open alone inside another page, with no title screen and no introduction:

```html
<iframe
  src="https://zznible.github.io/archipel-syscoin/?embed=1&lang=en#forge"
  title="Archipel Syscoin: the Forge"
  width="100%" height="640" style="border:0;border-radius:12px"
  allow="fullscreen; clipboard-write; web-share" loading="lazy"></iframe>
```

| Address | What opens |
| --- | --- |
| `?embed=1#express` | the express version |
| `?embed=1#plan` | the network plan |
| `?embed=1#forge` | the chapter of an island |
| `?embed=1#defi=forge` | the challenge of an island |
| `?embed=1#defi=forge.123.4500` | the same challenge, with draw 123 and 4500 points to beat |

Islands: `forge`, `phares`, `ancre`, `fourches`, `jumeaux`, `genesis`, `pali`, `observatoire`. Language: `lang=fr` or `lang=en`.

At the end of a chapter, a challenge or the express version, the game sends one message to the page that holds it, and nothing else:

```js
addEventListener('message', e => {
  if (e.data?.source !== 'archipel-syscoin' || e.data.type !== 'done') return;
  // id: the island, or express. Chapter: stars (1 to 3). Challenge: medal (0 to 3) and points. Express version: time, in seconds.
  // Whatever does not apply is null.
  const { id, stars, medal, points, time } = e.data;
});
```

To be safer, also check that `e.origin` is the address of the game.

### Build

```bash
npm install
npm run dev      # rebuilds dist/index.html at every change
npm run build
npm run pages    # builds the site into site/, ready to publish as it is
```

`dist/index.html` fits in one file: code, font, sounds (synthesized) and pictures (drawn by the code, except the one of the first screen). The site first sends a light page, the first screen, then the code of the game in a file of its own. The game calls no other server.

- `src/start/`: the first screen, a picture of the game and two doors, which answers before the code arrives. Its pictures are in `assets/start/`; `tools/stills.mjs` makes them again from the real game.
- `src/world.js`: the archipelago. `src/core/`: sky, sea, boat, camera, sounds, interface.
- `src/levels/`: one file per chapter. `src/defis/`: one file per challenge. `src/express/`: the express version. `src/plan/`: the network plan in 3D. `src/pocket/`: the two small games, each on a page of its own (`tools/pocket.mjs`). The texts are in the `*_text.js` files and in `src/content/`, in French and in English. The objects shared by the lessons (blocks, chains, locks, gestures) are in `src/core/stage*.js`.
- `src/content/codex.js`: the notebook. `src/content/field.js`: the checks to do yourself.

### Checking the game

These commands play on their own and report any error. They need Playwright’s browser (`npx playwright install chromium`):

```bash
npm run pages && npm run check    # every screen, island, challenge and small game starts and is drawn
npm test                          # the express version, the eight chapters and the plan, from start to finish
node tools/defi.mjs forge         # the challenge of an island, with three levels of skill
node tools/voyage.mjs             # from the title to the second island relit, with real clicks
node tools/pilot.mjs              # the autopilot makes every trip without touching anything
node tools/start.mjs              # how long before you can read, choose and play, on a simulated mid-range phone
```

The medals of the challenges are set with modeled players (`tools/players/sim.mjs`), from their first to their tenth game, not with a panel of real people.

### Publishing

Every change on `main` puts the game online by itself (`.github/workflows/site.yml`): it is built, every screen and the two small games are checked, then a robot plays the express version, the eight chapters and the plan. If a single check fails, the game online does not change. The result shows in the [Actions](https://github.com/ZzNible/archipel-syscoin/actions) tab.

Earlier versions stay on their own branches: `v2.0.1-archive`, `v3.0.2-archive`, `v3.1.1-archive`, `v3.2.1-archive` and `v3.3.2-archive`.

The `gh-pages` branch holds the site being served: a robot writes it, so don’t edit it by hand. A pull request is checked the same way, without being put online.

### Your feedback

The “Give feedback” button (title screen, pause menu, last card of the express version) turns a few answers into a short text. The game never sends anything by itself: you choose to share it, copy it or open an [issue](https://github.com/ZzNible/archipel-syscoin/issues/new/choose).

### Accuracy

The facts were checked in Syscoin’s public documentation and code in December 2026. A mistake or something new? Open an issue with the public source.

---

## Licences

Three.js (MIT), Google Sans Flex (SIL Open Font License) : [`THIRD_PARTY.md`](THIRD_PARTY.md).

Le nom et le logo Syscoin appartiennent à leurs propriétaires. Ce projet communautaire n’est pas un produit officiel de Syscoin. / The Syscoin name and logo belong to their owners. This community project is not an official Syscoin product.
