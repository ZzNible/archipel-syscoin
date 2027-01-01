// The notebook: every word of the game, one page each, in two languages, and the shards found while flying.
// Facts come from the public Syscoin docs and code. status: mainnet | testnet | integration | design (published as a reference, not a service) | timeless.
// isle: the island where the word is met, left out when no lesson uses it. t: title, d: the definition, also shown alone in the small
// bubble of a lesson, 200 characters at most, x: one useful detail that d does not say, shown on the page only, 300 characters at most.
const DOC = 'https://docs.syscoin.org/docs/', CORE = 'https://github.com/syscoin/syscoin/blob/master/', PALI = 'https://github.com/syscoin/pali-wallet/blob/master/docs/portal/docs/';

export const CODEX = {
  // ---------- the basics ----------
  syscoin: {
    cat: 'base', isle: 'forge', status: 'mainnet', src: DOC + 'intro/nutshell',
    fr: { t: 'Syscoin', d: 'Un grand livre de comptes, copié dans le monde entier. Il n’est à personne, et chacun peut le vérifier.', x: 'Les [[miner|mineurs]] y ajoutent des blocs, les [[sentry|Sentries]] les verrouillent. La base de Syscoin, la [[layers|couche 1]], a deux moitiés : [[core|Core]] pour les pièces et les données, [[nevm|NEVM]] pour les applications. Au-dessus, la couche 2, [[zksys|zkSYS]], est encore à l’essai.' },
    en: { t: 'Syscoin', d: 'One big account book, copied all over the world. Nobody owns it, and anyone can check it.', x: '[[miner|Miners]] add blocks to it, and [[sentry|Sentries]] lock them. The base of Syscoin, [[layers|layer 1]], has two halves: [[core|Core]] for coins and data, [[nevm|NEVM]] for applications. On top, layer 2, [[zksys|zkSYS]], is still being tested.' },
  },
  layers: {
    cat: 'base', isle: 'genesis', status: 'timeless', src: DOC + 'architecture/overview',
    fr: { t: 'Couche 1, couche 2 (L1, L2)', d: 'La couche 1 est la base, qui garde le livre. Une couche 2 se pose dessus : elle fait le gros des calculs, puis demande à la base de vérifier et de garder la trace.', x: 'Chez Syscoin, la couche 1 a deux moitiés, [[core|Core]] et [[nevm|NEVM]], et la couche 2 est [[zksys|zkSYS]]. [[bitcoin|Bitcoin]] n’est pas une couche de Syscoin : c’est une autre chaîne, à côté.' },
    en: { t: 'Layer 1, layer 2 (L1, L2)', d: 'Layer 1 is the base, which keeps the book. A layer 2 sits on top: it does most of the computing, then asks the base to check it and keep the record.', x: 'In Syscoin, layer 1 has two halves, [[core|Core]] and [[nevm|NEVM]], and layer 2 is [[zksys|zkSYS]]. [[bitcoin|Bitcoin]] isn’t a layer of Syscoin: it’s another chain, next door.' },
  },
  sys: {
    cat: 'base', isle: 'forge', status: 'mainnet', src: DOC + 'architecture/modular-alignment#who-pays-for-the-shared-infrastructure',
    fr: { t: 'SYS', d: 'La monnaie de Syscoin. Dans le jeu, la perle dorée est un paiement de 80 SYS, le prix d’une heure au télescope d’Astra.', x: 'Les SYS servent aussi à payer les frais. Le réseau en crée à chaque bloc, pour le mineur et pour un [[sentry|Sentry]]. Côté Core, cette récompense de base baisse de 5 % par an environ. Ne confonds pas le SYS avec le [[zktoken|jeton zkSYS]], qui est à part.' },
    en: { t: 'SYS', d: 'The currency of Syscoin. In the game, the golden pearl is a payment of 80 SYS, the price of one hour at Astra’s telescope.', x: 'SYS also pays the fees. The network creates some with every block, for the miner and for one [[sentry|Sentry]]. On Core, that base reward drops by about 5% a year. Don’t mix up SYS with the [[zktoken|zkSYS token]], which is separate.' },
  },
  block: {
    cat: 'base', isle: 'forge', status: 'timeless', src: DOC + 'architecture/core#proof-of-work-and-finality',
    fr: { t: 'Bloc', d: 'Un paquet de paiements, écrit d’un coup dans le livre de comptes. Dans le jeu, c’est un cube de verre avec son numéro.', x: 'Chaque bloc porte l’[[hash|empreinte]] du bloc d’avant : toucher à un vieux bloc casse le lien avec tous les suivants. Syscoin vise un bloc toutes les 2 min 30 en moyenne. La difficulté du calcul est réglée à nouveau tous les 144 blocs, environ toutes les 6 heures.' },
    en: { t: 'Block', d: 'A bundle of payments, written into the account book in one go. In the game, it’s a glass cube with a number on it.', x: 'Each block carries the [[hash|fingerprint]] of the block before it, so touching an old block breaks the link with every later one. Syscoin aims for one block every 2 min 30 on average. The difficulty of the computation is adjusted every 144 blocks, about every 6 hours.' },
  },
  node: {
    cat: 'base', isle: 'fourches', status: 'timeless', src: DOC + 'architecture/core#why-core-synchronizes-headers-first',
    fr: { t: 'Nœud', d: 'Un ordinateur qui garde sa copie du livre de comptes et vérifie les blocs lui-même. Dans le jeu, ton nœud est une petite lanterne.', x: 'Il suit les deux moitiés, Core et NEVM. À travail égal, il garde la branche qu’il a reçue la première. Il refuse tout bloc qui viole les règles, même s’il a coûté énormément de [[work|travail]].' },
    en: { t: 'Node', d: 'A computer that keeps its own copy of the account book and checks the blocks itself. In the game, your node is a small lantern.', x: 'It follows both halves, Core and NEVM. When the work is equal, it keeps the branch it received first. It refuses any block that breaks the rules, no matter how much [[work|work]] it cost.' },
  },
  hash: {
    cat: 'base', isle: 'forge', status: 'timeless', src: DOC + 'architecture/data-availability#what-the-hash-commits-to',
    fr: { t: 'Empreinte (hash)', d: 'Un code court, calculé à partir d’un contenu, qui change complètement si on touche au contenu. Dans le jeu, c’est le petit dessin que porte chaque bloc.', x: 'Avec SHA-256, elle fait toujours 32 octets, pour un mot comme pour un film. Change un seul octet du bloc après le coup de marteau, et tout le calcul est à refaire. C’est pour cela qu’on glisse notre empreinte chez Bitcoin avant le coup, jamais après.' },
    en: { t: 'Fingerprint (hash)', d: 'A short code computed from some content, which changes completely if the content is touched. In the game, it’s the small pattern on each block.', x: 'With SHA-256, it’s always 32 bytes, for a single word or a whole movie. Change one byte of the block after the hammer falls, and the whole computation has to be redone. That’s why our fingerprint goes into Bitcoin’s block before the strike, never after.' },
  },
  merkle: {
    cat: 'base', status: 'timeless', src: DOC + 'architecture/core#what-bitcoin-merge-mining-contributes',
    fr: { t: 'Arbre de Merkle', d: 'Une façon de résumer des milliers de contenus en une seule [[hash|empreinte]] : on les réunit deux par deux, jusqu’au sommet.', x: 'Pour prouver qu’un paiement est dans un bloc qui en contient 1 000, inutile de tout montrer : 10 empreintes suffisent.' },
    en: { t: 'Merkle tree', d: 'A way to sum up thousands of items in a single [[hash|fingerprint]]: you join them two by two, all the way to the top.', x: 'To prove that one payment is in a block of 1,000, there’s no need to show them all: 10 fingerprints are enough.' },
  },

  // ---------- mining with Bitcoin ----------
  bitcoin: {
    cat: 'bitcoin', isle: 'forge', status: 'timeless', src: DOC + 'architecture/core#why-bitcoin-and-syscoin-fit-together',
    fr: { t: 'Bitcoin', d: 'La plus ancienne chaîne de blocs, lancée en janvier 2009, avec sa propre monnaie. Dans le jeu, c’est la chaîne orange.', x: 'Bitcoin et Syscoin restent deux chaînes séparées. Elles peuvent partager le calcul des mineurs, mais Bitcoin ne lit pas Syscoin et ne contrôle pas ses paiements. Faire passer des bitcoins vers Syscoin reste un sujet de recherche.' },
    en: { t: 'Bitcoin', d: 'The oldest blockchain, launched in January 2009, with its own currency. In the game, it’s the orange chain.', x: 'Bitcoin and Syscoin are two separate chains. They can share the miners’ computation, but Bitcoin doesn’t read Syscoin and doesn’t check its payments. Bringing bitcoin over to Syscoin is still a research topic.' },
  },
  miner: {
    cat: 'bitcoin', isle: 'forge', status: 'timeless', src: DOC + 'guides/mining_setup#build-and-submit-a-job',
    fr: { t: 'Mineur', d: 'Une personne ou une équipe dont les machines essaient des nombres, jusqu’au bon, pour accrocher un bloc à la chaîne. Dans le jeu, tu le fais avec un marteau.', x: 'Sur Syscoin, le mineur qui réussit reçoit des SYS tout neufs et une part des frais. Il doit attendre 100 blocs, un peu plus de 4 heures, avant de pouvoir les dépenser.' },
    en: { t: 'Miner', d: 'A person or a team whose machines try numbers until one works, to hook a block to the chain. In the game, you do it with a hammer.', x: 'On Syscoin, the miner who succeeds gets brand-new SYS and a share of the fees. They have to wait 100 blocks, a little over 4 hours, before spending them.' },
  },
  nonce: {
    cat: 'bitcoin', isle: 'forge', status: 'timeless', src: CORE + 'src/primitives/pureheader.h',
    fr: { t: 'Nonce', d: 'Le nombre que la machine change à chaque essai, comme un numéro de billet de loterie.', x: 'Chaque nonce donne une empreinte impossible à prévoir. Presque tous les essais ratent la [[target|cible]], exactement comme un coup de marteau trop tôt.' },
    en: { t: 'Nonce', d: 'The number a machine changes on every try, like the number on a lottery ticket.', x: 'Each nonce gives a fingerprint nobody can predict. Almost every try misses the [[target|target]], just like a hammer blow that comes too early.' },
  },
  target: {
    cat: 'bitcoin', isle: 'forge', status: 'timeless', src: DOC + 'architecture/core#why-bitcoin-and-syscoin-fit-together',
    fr: { t: 'Cible', d: 'Ce qu’un essai doit atteindre pour compter : son [[hash|empreinte]], lue comme un nombre, doit être assez petite. Dans le jeu, c’est l’arc bleu du cadran.', x: 'Il y a deux cibles, une par réseau, et chacun juge de son côté. Un même résultat peut suffire à Syscoin et pas à Bitcoin. Dans le jeu, le coup réussit des deux côtés à la fois.' },
    en: { t: 'Target', d: 'What a try has to reach to count: its [[hash|fingerprint]], read as a number, must be small enough. In the game, it’s the blue arc on the dial.', x: 'There are two targets, one for each network, and each one judges on its own. The same result can be good enough for Syscoin and not for Bitcoin. In the game, the strike works on both sides at once.' },
  },
  coinbase: {
    cat: 'bitcoin', isle: 'forge', status: 'timeless', src: DOC + 'tech/merged-mining',
    fr: { t: 'Coinbase', d: 'Le tout premier paiement d’un bloc, celui qui récompense le [[miner|mineur]]. On peut aussi y glisser un message.', x: 'C’est là que se glisse l’empreinte de notre bloc, chez Bitcoin. Dans un bloc Core, on y trouve les empreintes du jumeau NEVM. Aucun rapport avec l’entreprise du même nom.' },
    en: { t: 'Coinbase', d: 'The very first payment of a block, the one that rewards the [[miner|miner]]. It also has room for a message.', x: 'That’s where our block’s fingerprint goes, on the Bitcoin side. In a Core block, it holds the fingerprints of the NEVM twin. Nothing to do with the company of the same name.' },
  },
  auxpow: {
    cat: 'bitcoin', isle: 'forge', status: 'mainnet', src: DOC + 'architecture/core#what-bitcoin-merge-mining-contributes',
    fr: { t: 'Minage fusionné (AuxPoW)', d: 'Un seul calcul qui peut protéger deux chaînes. On glisse l’empreinte du bloc Syscoin dans le bloc que Bitcoin prépare, puis un même coup de marteau peut servir aux deux.', x: 'C’est permis, pas obligatoire : un bloc Syscoin peut aussi être miné seul. La puissance des machines n’est pas coupée en deux, le même calcul compte pour les deux réseaux. Les nœuds Syscoin le vérifient eux-mêmes, avec leur propre [[target|cible]].' },
    en: { t: 'Merged mining (AuxPoW)', d: 'A single computation that can protect two chains. The Syscoin block’s fingerprint goes into the block Bitcoin is preparing, then the same hammer blow can serve both.', x: 'It’s allowed, not required: a Syscoin block can also be mined on its own. The machines’ power isn’t split in half, since the same computation counts for both networks. Syscoin nodes check it themselves, against their own [[target|target]].' },
  },
  tag: {
    cat: 'bitcoin', isle: 'forge', status: 'mainnet', src: DOC + 'architecture/core#what-bitcoin-merge-mining-contributes',
    fr: { t: 'L’étiquette sys', d: 'Une étiquette de 39 octets, « sys », qui voyage à côté de l’empreinte dans le bloc que Bitcoin prépare. Elle nomme un bloc Syscoin récent.', x: 'Ce bloc se trouve de 5 à 14 blocs avant le dernier de la chaîne, et son numéro finit toujours par 0. Sans l’étiquette, Syscoin refuse le bloc fusionné. Quand ce bloc fusionné entre aussi dans Bitcoin, tout le monde peut y lire l’étiquette.' },
    en: { t: 'The sys tag', d: 'A 39-byte tag, “sys”, that travels next to the fingerprint in the block Bitcoin is preparing. It names a recent Syscoin block.', x: 'That block sits 5 to 14 blocks behind the last one in the chain, and its number always ends in 0. Without the tag, Syscoin refuses the merged block. When that merged block also makes it into Bitcoin, anyone can read the tag there.' },
  },
  nexus: {
    cat: 'core', status: 'mainnet', src: CORE + 'doc/release-notes/release-notes-5.0.0.md',
    fr: { t: 'Nexus', d: 'Le nom de code de Syscoin 5, une mise à jour active depuis le bloc 2 010 345. Elle a rendu l’[[tag|étiquette sys]] obligatoire dans les blocs fusionnés.', x: 'Depuis, pour créer un jeton, c’est-à-dire une monnaie à part sur Syscoin, on passe par un contrat sur [[nevm|NEVM]], et non plus directement par Core.' },
    en: { t: 'Nexus', d: 'The codename of Syscoin 5, an upgrade active since block 2,010,345. It made the [[tag|sys tag]] mandatory in merged blocks.', x: 'Since then, creating a token, meaning a separate currency on Syscoin, takes a contract on [[nevm|NEVM]]. It’s no longer done directly on Core.' },
  },

  // ---------- two versions of the chain ----------
  work: {
    cat: 'core', isle: 'fourches', status: 'mainnet', src: DOC + 'architecture/core#what-survives-a-finality-outage',
    fr: { t: 'Travail', d: 'Tout le calcul dépensé pour fabriquer une branche, additionné. C’est ce que pèse la balance des Fourches : la branche la plus lourde gagne, même plus courte.', x: 'Les poids du jeu sont exagérés pour qu’on les voie. Le plus souvent, deux branches voisines ont des blocs de même poids, et la plus longue gagne. Un [[chainlock|verrou]] change la règle : on ne compare plus que les branches qui le contiennent.' },
    en: { t: 'Work', d: 'All the computing spent on building a branch, added up. That’s what the scale at the Forks weighs: the heaviest branch wins, even when it’s shorter.', x: 'The weights in the game are exaggerated so you can see them. Most of the time, two neighboring branches have blocks of the same weight, and the longer one wins. A [[chainlock|lock]] changes the rule: only branches that contain it are still compared.' },
  },
  reorg: {
    cat: 'core', isle: 'fourches', status: 'mainnet', src: DOC + 'architecture/core#live-chainlocks',
    fr: { t: 'Réorganisation', d: 'Le moment où ton nœud quitte sa branche pour une autre, plus lourde. Un paiement de la branche abandonnée retourne en salle d’attente, s’il est encore valable.', x: 'Si la branche gagnante a déjà dépensé le même argent, le paiement est perdu. Quelqu’un qui triche peut donc reprendre son argent ou écarter ton paiement, mais jamais prendre ton argent : il faudrait ta clé. NEVM recule avec Core, un bloc à la fois, en partant du haut.' },
    en: { t: 'Reorganization', d: 'The moment your node leaves its branch for a heavier one. A payment from the abandoned branch goes back to the waiting room, if it’s still valid.', x: 'If the winning branch has already spent the same money, the payment is lost. So a cheater can take back their own money or push your payment out, but never take yours: that would take your key. NEVM steps back with Core, one block at a time, from the top.' },
  },

  // ---------- Sentries and finality ----------
  sentry: {
    cat: 'sentries', isle: 'phares', status: 'mainnet', src: DOC + 'guides/sentrynode_setup#prepare-the-host-and-wallet',
    fr: { t: 'Sentry (Sentry Node)', d: 'Un nœud de garde : il signe les blocs déjà minés pour les verrouiller. Dans le jeu, c’est une petite lanterne au pied d’un phare.', x: 'Pour en inscrire un, il faut exactement 100 000 SYS dans une seule [[utxo|pièce]], qui reste à son propriétaire. Un Sentry ne mine pas. Chaque bloc en paie un, à tour de rôle.' },
    en: { t: 'Sentry (Sentry Node)', d: 'A node on guard duty: it signs blocks that are already mined, to lock them. In the game, it’s a small lantern at the foot of a lighthouse.', x: 'Registering one takes exactly 100,000 SYS in a single [[utxo|coin]], and that coin still belongs to its owner. A Sentry doesn’t mine. Each block pays one of them, in turn.' },
  },
  quorum: {
    cat: 'sentries', isle: 'phares', status: 'mainnet', src: CORE + 'src/kernel/chainparams.cpp',
    fr: { t: 'Groupe de Sentries (quorum)', d: 'Un groupe de 400 [[sentry|Sentries]], désigné par le protocole, pas par une personne. Dans le jeu, c’est un phare : il dit oui quand 240 d’entre eux ont signé le même bloc.', x: 'Quatre groupes sont actifs, et un [[chainlock|verrou]] demande l’accord d’au moins trois. Toutes leurs signatures se fondent en une seule : la preuve d’un verrou complet pèse environ 134 octets.' },
    en: { t: 'Group of Sentries (quorum)', d: 'A group of 400 [[sentry|Sentries]], chosen by the protocol, not by a person. In the game, it’s a lighthouse: it agrees once 240 of them have signed the same block.', x: 'Four groups are active, and a [[chainlock|lock]] needs at least three of them to agree. All their signatures melt into one: the proof of a complete lock weighs about 134 bytes.' },
  },
  chainlock: {
    cat: 'sentries', isle: 'phares', status: 'mainnet', src: DOC + 'architecture/core#proof-of-work-and-finality',
    fr: { t: 'Verrou (ChainLock)', d: 'Une protection que les Sentries posent sur un bloc, un anneau vert dans le jeu. Les blocs d’avant sont protégés aussi : une branche qui les effacerait est refusée, même plus lourde.', x: 'Un bloc sur cinq en reçoit un. Notre paiement est dans le bloc 3 001 : le verrou du 3 005 le couvre. Les Sentries commencent à signer le 3 005 quand le bloc 3 010 arrive. Pour la tempête, le jeu simplifie : en vrai, les blocs 3 006 à 3 010 seraient déjà posés.' },
    en: { t: 'Lock (ChainLock)', d: 'A protection that Sentries put on a block, shown as a green ring in the game. The blocks before it are protected too: a branch that would erase them is refused, even a heavier one.', x: 'One block in five gets one. Our payment is in block 3,001, and the lock on 3,005 covers it. The Sentries start signing 3,005 when block 3,010 arrives. For the storm, the game simplifies: in reality, blocks 3,006 to 3,010 would already be there.' },
  },
  finality: {
    cat: 'sentries', isle: 'phares', status: 'mainnet', src: DOC + 'tech/finality',
    fr: { t: 'Finalité', d: 'Le moment où ton nœud ne reviendra plus sur un paiement, parce qu’un [[chainlock|verrou]] le couvre. C’est ce qu’Astra attend pour ouvrir.', x: 'Il faut pour cela 5 à 9 blocs de plus, environ 12 à 23 minutes quand tout va bien. À l’Observatoire, le verrou du bloc 4 005 couvre le vrai paiement, dans le 4 004. Sans verrou, des blocs empilés rendent l’effacement de moins en moins probable, sans garantie.' },
    en: { t: 'Finality', d: 'The moment your node will no longer go back on a payment, because a [[chainlock|lock]] covers it. That’s what Astra waits for before opening.', x: 'It takes 5 to 9 more blocks, about 12 to 23 minutes when all is well. At the Observatory, the lock on block 4,005 covers the real payment, in block 4,004. Without a lock, blocks piled on top make erasing less and less likely, with no guarantee.' },
  },
  pqchainlock: {
    cat: 'sentries', isle: 'phares', status: 'integration', src: DOC + 'architecture/post-quantum#what-a-full-node-verifies',
    fr: { t: 'Le verrou de demain', d: 'En intégration : un verrou signé avec des [[hash|empreintes]], pour qu’un futur ordinateur quantique ne puisse pas l’imiter. Aucun bloc n’est fixé pour son activation.', x: 'Il contiendra exactement 801 signatures, 267 dans chacun des trois groupes retenus. Il portera aussi le vote sur le [[btcc|repère Bitcoin]]. Les voix AVANCER et GARDER ne s’additionnent pas : si les Sentries se partagent trop, un bloc peut rester sans son verrou.' },
    en: { t: 'Tomorrow’s lock', d: 'In integration: a lock signed with [[hash|fingerprints]], so that a future quantum computer can’t fake it. No block is set for its activation.', x: 'It will contain exactly 801 signatures, 267 in each of the three groups used. It will also carry the vote on the [[btcc|Bitcoin landmark]]. ADVANCE and KEEP votes don’t add up: if the Sentries are too divided, a block can go without its lock.' },
  },
  governance: {
    cat: 'sentries', status: 'mainnet', src: DOC + 'guides/governance#inspect-proposals-and-the-schedule',
    fr: { t: 'Gouvernance', d: 'Les personnes qui tiennent les [[sentry|Sentries]] votent pour choisir les projets à financer. Environ une fois par mois, un bloc spécial crée les SYS qui les paient.', x: 'Ce bloc, le superbloc, revient tous les 17 520 blocs. Tout le monde peut proposer un projet : cela coûte 150 SYS, détruits aussitôt.' },
    en: { t: 'Governance', d: 'The people who run the [[sentry|Sentries]] vote to choose which projects get funded. About once a month, a special block creates the SYS that pay for them.', x: 'That block, the superblock, comes every 17,520 blocks. Anyone can propose a project: it costs 150 SYS, destroyed right away.' },
  },

  // ---------- the Bitcoin landmark ----------
  btcprev: {
    cat: 'bitcoin', isle: 'ancre', status: 'integration', src: DOC + 'architecture/post-quantum#checkpoints-and-recovery',
    fr: { t: 'BTCPREV, le repère proposé', d: 'En intégration : le bloc Bitcoin sur lequel le mineur construit le sien. Son empreinte sera gravée sur un bloc Syscoin. Dans le jeu, c’est le bloc orange où tu jettes l’ancre.', x: 'Une fois la règle activée, un bloc Syscoin sur dix la portera, gravée avant le minage. Un mineur pourrait nommer un bloc que Bitcoin a écarté, ou qui n’existe pas : c’est pour cela que les [[sentry|Sentries]] regardent. Seul leur vote AVANCER l’enverra à NEVM.' },
    en: { t: 'BTCPREV, the proposed landmark', d: 'In integration: the Bitcoin block the miner is building on. Its fingerprint will be engraved on a Syscoin block. In the game, it’s the orange block where you drop the anchor.', x: 'Once the rule is active, one Syscoin block in ten will carry it, engraved before mining. A miner could name a block that Bitcoin has set aside, or one that doesn’t exist: that’s why the [[sentry|Sentries]] look. Only their ADVANCE vote will send it to NEVM.' },
  },
  btcc: {
    cat: 'bitcoin', isle: 'ancre', status: 'integration', src: DOC + 'architecture/post-quantum#checkpoints-and-recovery',
    fr: { t: 'BTCC, le repère vérifié', d: 'En intégration : le dernier bloc Bitcoin que les [[sentry|Sentries]] ont reconnu ensemble. Dans le doute, ils votent GARDER, et l’ancien repère reste.', x: 'Par défaut, un Sentry doute si le bloc proposé a plus de 36 blocs de retard, si Bitcoin n’a rien donné depuis 2 heures, ou si une branche rivale est à 2 blocs ou moins. Le reçu du vote, 138 octets, voyage dix blocs plus haut. En retard, il reste vide, et le bloc est valable quand même.' },
    en: { t: 'BTCC, the checked landmark', d: 'In integration: the latest Bitcoin block that the [[sentry|Sentries]] have recognized together. When in doubt, they vote KEEP, and the old landmark stays.', x: 'By default, a Sentry doubts if the proposed block is more than 36 blocks behind, if Bitcoin has produced nothing for 2 hours, or if a rival branch is 2 blocks away or less. The vote’s 138-byte receipt travels ten blocks higher. If it’s late, it stays empty, and the block is valid all the same.' },
  },

  // ---------- Core and NEVM ----------
  core: {
    cat: 'core', isle: 'forge', status: 'mainnet', src: DOC + 'architecture/core#proof-of-work-and-finality',
    fr: { t: 'Core', d: 'La moitié bleue de la [[layers|couche 1]]. Elle garde le livre de comptes, et reçoit le travail des [[miner|mineurs]] et les verrous des [[sentry|Sentries]].', x: 'Un bloc s’y ajoute toutes les deux minutes et demie, en moyenne. Core choisit la branche, et [[nevm|NEVM]] suit. Il reste simple, donc facile à vérifier : l’argent y est compté en [[utxo|pièces]], et de gros [[blob|paquets de données]] peuvent y être publiés.' },
    en: { t: 'Core', d: 'The blue half of [[layers|layer 1]]. It keeps the account book, and takes in the [[miner|miners]]’ work and the [[sentry|Sentries]]’ locks.', x: 'A new block joins it every two and a half minutes, on average. Core picks the branch, and [[nevm|NEVM]] follows. It stays simple, so it’s easy to check: money is counted in [[utxo|coins]], and big [[blob|data packages]] can be published there.' },
  },
  utxo: {
    cat: 'core', isle: 'jumeaux', status: 'mainnet', src: DOC + 'tech/tokens#why-put-an-asset-in-an-output',
    fr: { t: 'Pièce (UTXO)', d: 'Une pièce d’argent numérique, sur [[core|Core]], la moitié bleue de la couche 1. Elle se dépense toujours entière, et le reste te revient en [[change|monnaie]].', x: 'Ton solde n’est écrit nulle part : c’est la somme de tes pièces. Le nom UTXO veut dire, en anglais, « sortie de paiement pas encore dépensée ».' },
    en: { t: 'Coin (UTXO)', d: 'A piece of digital money on [[core|Core]], the blue half of layer 1. It’s always spent whole, and what’s left comes back to you as [[change|change]].', x: 'Your balance isn’t written anywhere: it’s the sum of your coins. UTXO stands for “unspent transaction output.”' },
  },
  change: {
    cat: 'core', isle: 'jumeaux', status: 'mainnet', src: CORE + 'src/consensus/tx_verify.cpp',
    fr: { t: 'Monnaie rendue', d: 'La pièce neuve qui te revient quand tu as payé avec trop. Dans le jeu, tu donnes 50 et 40 pour payer 80 : il te revient 9,99, et 0,01 paie les frais.', x: 'Si un logiciel oubliait de créer cette pièce, tout le reste partirait en frais. Les frais de Core se partagent : moitié pour le mineur, moitié pour un [[sentry|Sentry]]. Payer sur NEVM coûte aussi des frais, que le jeu ne montre pas.' },
    en: { t: 'Change', d: 'The new coin that comes back to you when you paid with too much. In the game, you hand over 50 and 40 to pay 80: 9.99 comes back, and 0.01 pays the fee.', x: 'If a program forgot to create that coin, everything left over would go to fees. Core fees are split: half for the miner, half for a [[sentry|Sentry]]. Paying on NEVM costs a fee too, which the game doesn’t show.' },
  },
  nevm: {
    cat: 'core', isle: 'jumeaux', status: 'mainnet', src: DOC + 'reference/nevm#endpoints-and-wallet-settings',
    fr: { t: 'NEVM', d: 'La moitié violette de la [[layers|couche 1]] : elle fait tourner des applications, comme la chaîne Ethereum. Ici, l’argent est un nombre sur un compte.', x: 'Core présente chaque bloc à NEVM et attend une réponse exacte : « connected ». Sans elle, il n’ajoute pas le bloc. Les jumeaux existent depuis le bloc Core 1 317 500 : les numéros du jeu sont inventés. Dans un portefeuille, le réseau NEVM porte le numéro 57.' },
    en: { t: 'NEVM', d: 'The violet half of [[layers|layer 1]]: it runs applications, like the Ethereum chain does. Here, money is a number in an account.', x: 'Core shows each block to NEVM and expects one exact answer: “connected”. Without it, Core doesn’t add the block. Twins have existed since Core block 1,317,500: the numbers in the game are made up. In a wallet, the NEVM network is number 57.' },
  },
  contract: {
    cat: 'base', isle: 'jumeaux', status: 'timeless', src: DOC + 'intro/nutshell',
    fr: { t: 'Contrat (smart contract)', d: 'Un programme posé sur la chaîne, qui applique sa règle à la lettre, comme un distributeur automatique. Au jardin de Pali, il laisse passer 80 et refuse 120.', x: 'Il applique aussi une règle mal écrite, sans discuter. Pour vérifier un jour un paiement en bitcoins, il lui faudra plus que le [[btcc|repère]] : la preuve que ce paiement est bien dans un bloc Bitcoin, et assez de blocs après lui.' },
    en: { t: 'Contract (smart contract)', d: 'A program placed on the chain that applies its rule to the letter, like a vending machine. In Pali’s garden, it lets 80 through and refuses 120.', x: 'It also applies a badly written rule, without arguing. To check a bitcoin payment one day, it will need more than the [[btcc|landmark]]: proof that the payment really is in a Bitcoin block, and enough blocks after it.' },
  },
  commitment: {
    cat: 'base', isle: 'jumeaux', status: 'timeless', src: DOC + 'reference/glossary',
    fr: { t: 'Engagement', d: 'Une [[hash|empreinte]] publiée à la place d’un contenu. Quand le contenu arrive, chacun refait l’empreinte et compare : un faux se voit tout de suite.', x: 'C’est ainsi que le bloc bleu désigne son jumeau violet. Dans le jeu, il porte une empreinte. En réalité, il en porte trois : celle du bloc, celle de ses transactions et celle de ses reçus. En tout, 96 octets.' },
    en: { t: 'Commitment', d: 'A [[hash|fingerprint]] published in place of some content. When the content arrives, everyone redoes the fingerprint and compares: a fake shows right away.', x: 'That’s how the blue block points to its violet twin. In the game, it carries one fingerprint. In reality, it carries three: one for the block, one for its transactions, one for its receipts. 96 bytes in all.' },
  },
  gas: {
    cat: 'core', isle: 'jumeaux', status: 'mainnet', src: DOC + 'architecture/modular-alignment#who-pays-for-the-shared-infrastructure',
    fr: { t: 'Gas, les frais de NEVM', d: 'Ce que l’on paie pour faire travailler un [[contract|contrat]] : chaque opération en consomme un peu, comme un carburant. Sur NEVM, il se paie en SYS.', x: 'Les frais de base sont détruits. Le pourboire, un petit supplément, va à l’adresse choisie par qui a produit le bloc.' },
    en: { t: 'Gas, the NEVM fee', d: 'What you pay to put a [[contract|contract]] to work: every operation uses up a little, like fuel. On NEVM, you pay for it in SYS.', x: 'The base fee is destroyed. The tip, a small extra, goes to the address chosen by whoever produced the block.' },
  },
  zdag: {
    cat: 'core', status: 'mainnet', src: DOC + 'tech/z-dag',
    fr: { t: 'Z-DAG', d: 'Un premier avis, avant tout bloc, sur un paiement en jetons côté Core : ton nœud cherche si le même argent est dépensé deux fois.', x: 'C’est un indice, pas une [[finality|garantie]] : l’autre dépense n’est peut-être pas encore arrivée jusqu’à ton nœud. Et les paiements en SYS n’en profitent pas.' },
    en: { t: 'Z-DAG', d: 'An early opinion, before any block, on a token payment on Core: your node looks for the same money being spent twice.', x: 'It’s a hint, not a [[finality|guarantee]]: the other payment may simply not have reached your node yet. And it doesn’t cover payments in SYS.' },
  },
  tanenbaum: {
    cat: 'core', status: 'testnet', src: DOC + 'intro/status#released-networks-and-public-records',
    fr: { t: 'Tanenbaum', d: 'Le réseau d’essai public de la couche 1 de Syscoin. On y essaie un portefeuille ou un contrat avec des SYS d’essai, qui ne valent rien.', x: 'Il a son propre Core et sa propre NEVM, le réseau numéro 5700. [[genesis|Genesis]], le réseau d’essai de zkSYS, est posé dessus.' },
    en: { t: 'Tanenbaum', d: 'The public test network for Syscoin’s layer 1. It’s the place to try out a wallet or a contract with test SYS, which are worth nothing.', x: 'It has its own Core and its own NEVM, network number 5700. [[genesis|Genesis]], the test network of zkSYS, sits on top of it.' },
  },

  // ---------- zkSYS and published data ----------
  zksys: {
    cat: 'zksys', isle: 'genesis', status: 'testnet', src: DOC + 'architecture/zksys',
    fr: { t: 'zkSYS', d: 'Une [[layers|couche 2]] de Syscoin : des chaînes rapides, qui calculent à la place de la couche 1 et s’appuient sur elle. Encore à l’essai. Dans le jeu, c’est la rangée rose.', x: 'Une seule de ces chaînes est ouverte aujourd’hui : [[genesis|Genesis]], un réseau d’essai. Un simple paiement en SYS n’a besoin ni de zkSYS, ni du repère Bitcoin. Et « zk » ne veut pas dire secret : les données de chaque [[batch|lot]] sont publiées.' },
    en: { t: 'zkSYS', d: 'A [[layers|layer 2]] for Syscoin: fast chains that do the computing for layer 1, and lean on it. Still being tested. In the game, it’s the pink row.', x: 'Only one of these chains is open today: [[genesis|Genesis]], a test network. A plain payment in SYS needs neither zkSYS nor the Bitcoin landmark. And “zk” doesn’t mean secret: the data of every [[batch|batch]] is published.' },
  },
  blob: {
    cat: 'core', isle: 'genesis', status: 'mainnet', src: DOC + 'architecture/data-availability#what-the-hash-commits-to',
    fr: { t: 'Paquet de données (blob)', d: 'Un gros paquet de données publié sur Core, pour que tout le monde puisse le lire. Dans le jeu, tu glisses les données du lot dans le bloc bleu.', x: 'Un paquet pèse 2 Mio au plus, environ deux millions d’octets, et un bloc Core en accepte 32. Core ne les comprend pas : il vérifie que les octets correspondent à l’[[hash|empreinte]] annoncée.' },
    en: { t: 'Data package (blob)', d: 'A big package of data published on Core so that everyone can read it. In the game, you slide the batch’s data into the blue block.', x: 'A package is 2 MiB at most, about two million bytes, and a Core block accepts 32 of them. Core doesn’t try to understand them: it checks that the bytes match the announced [[hash|fingerprint]].' },
  },
  poda: {
    cat: 'core', isle: 'genesis', status: 'mainnet', src: DOC + 'architecture/data-availability#retention-and-replay',
    fr: { t: 'PoDA, publier des données', d: 'La règle de Core pour les gros [[blob|paquets de données]] : pendant 2 heures, chaque nœud exige les octets complets et vérifie leur empreinte.', x: 'Il les efface ensuite tout seul, dès qu’un bloc verrouillé est plus récent de plus de 6 heures. L’empreinte, elle, reste : elle permet de vérifier une copie, pas de la recréer. Pour relire plus tard, il faut une copie gardée ailleurs.' },
    en: { t: 'PoDA, publishing data', d: 'Core’s rule for big [[blob|data packages]]: for 2 hours, every node requires the full bytes and checks their fingerprint.', x: 'It then deletes them automatically, once a locked block is more than 6 hours newer. The fingerprint stays: it lets you check a copy, not recreate one. To read the data again later, you need a copy kept elsewhere.' },
  },
  edgechain: {
    cat: 'zksys', isle: 'genesis', status: 'testnet', src: DOC + 'architecture/zksys',
    fr: { t: 'Edgechain', d: 'Une des chaînes rapides de [[zksys|zkSYS]], avec ses propres applications et ses propres règles. Elle traite les paiements par lots et publie les données de chaque lot sur Core.', x: 'Une seule est ouverte aujourd’hui : [[genesis|Genesis]], un réseau d’essai. Dans la version en intégration, une Edgechain réglera ses [[batch|lots]] directement sur NEVM.' },
    en: { t: 'Edgechain', d: 'One of the fast chains of [[zksys|zkSYS]], with its own applications and its own rules. It handles payments in batches and publishes each batch’s data on Core.', x: 'Only one is open today: [[genesis|Genesis]], a test network. In the version in integration, an Edgechain will settle its [[batch|batches]] directly on NEVM.' },
  },
  genesis: {
    cat: 'zksys', isle: 'genesis', status: 'testnet', src: DOC + 'reference/zksys#start-on-zksys-genesis',
    fr: { t: 'Genesis', d: 'Le réseau d’essai public de [[zksys|zkSYS]], posé sur sa propre couche 1 d’essai, [[tanenbaum|Tanenbaum]]. On y essaie des applications avec des jetons qui ne valent rien.', x: 'Dans un portefeuille, c’est le réseau numéro 57057. Il montre que les applications tournent. Il ne montre pas encore un lot vérifié pour de bon : ses [[proof|preuves]] sont factices.' },
    en: { t: 'Genesis', d: 'The public test network of [[zksys|zkSYS]], on a test layer 1 of its own, [[tanenbaum|Tanenbaum]]. It’s the place to try out applications with tokens that are worth nothing.', x: 'In a wallet, it’s network number 57057. It shows that the applications run. It doesn’t show a batch checked for real yet: its [[proof|proofs]] are placeholders.' },
  },
  sequencer: {
    cat: 'zksys', isle: 'genesis', status: 'testnet', src: DOC + 'architecture/zksys#sequencing-proving-and-recovery',
    fr: { t: 'Séquenceur', d: 'La machine qui met les paiements d’un [[batch|lot]] dans l’ordre et les exécute. Dans le jeu, tu prends sa place quand tu ranges les perles.', x: 'Elle te répond vite, mais le trajet n’est pas fini : le lot doit encore être réglé sur Syscoin, puis couvert par un [[chainlock|verrou]]. Si elle laisse ton paiement de côté, il attend.' },
    en: { t: 'Sequencer', d: 'The machine that puts the payments of a [[batch|batch]] in order and runs them. In the game, you take its place when you arrange the pearls.', x: 'It answers quickly, but the trip isn’t over: the batch still has to be settled on Syscoin, then covered by a [[chainlock|lock]]. If it leaves your payment aside, the payment waits.' },
  },
  batch: {
    cat: 'zksys', isle: 'genesis', status: 'testnet', src: DOC + 'architecture/zksys#follow-an-application-transaction',
    fr: { t: 'Lot (batch)', d: 'Un groupe de paiements calculés ensemble, sur la couche 2. Dans le jeu, c’est le long bloc rose où tu ranges trois perles.', x: 'Un lot est [[settlement|réglé]] quand son résultat est inscrit sur Syscoin. Une [[proof|preuve]] ne sert qu’à son lot : celle du lot 25, même parfaite, ne règle pas le lot 24. Et le reçu d’une application ne dit pas si le lot est réglé.' },
    en: { t: 'Batch', d: 'A group of payments computed together, on layer 2. In the game, it’s the long pink block where you arrange three pearls.', x: 'A batch is [[settlement|settled]] once its result is recorded on Syscoin. A [[proof|proof]] only works for its own batch: the proof for batch 25, however perfect, doesn’t settle batch 24. And an app’s receipt doesn’t say whether the batch is settled.' },
  },
  proof: {
    cat: 'zksys', isle: 'genesis', status: 'timeless', src: DOC + 'reference/glossary',
    fr: { t: 'Preuve', d: 'Un fichier qui permet de vérifier qu’un calcul est juste, sans le refaire. Dans le jeu, c’est le cristal rose au cœur de la fleur.', x: 'Étirer le calcul, c’est la même idée que les codes qui réparent les disques rayés : 16 étapes deviennent 256 points, et un seul mensonge en fausse au moins 240. Une vraie preuve teste plusieurs points et ajoute d’autres contrôles.' },
    en: { t: 'Proof', d: 'A file that lets you check that a computation is right, without redoing it. In the game, it’s the pink crystal at the heart of the flower.', x: 'Stretching the computation is the same idea as the codes that repair scratched discs: 16 steps become 256 dots, and a single lie makes at least 240 of them wrong. A real proof tests several dots and adds other checks.' },
  },
  prover: {
    cat: 'zksys', isle: 'genesis', status: 'integration', src: DOC + 'architecture/zksys#sequencing-proving-and-recovery',
    fr: { t: 'Prouveur', d: 'Une machine qui fabrique des [[proof|preuves]]. C’est long, alors plusieurs travaillent en même temps, chacune sur son lot.', x: 'Les lots se règlent toujours dans l’ordre : une preuve en avance attend son tour. Et fabriquer une preuve ne donne aucun pouvoir sur cet ordre.' },
    en: { t: 'Prover', d: 'A machine that makes [[proof|proofs]]. It takes a while, so several work at the same time, one batch each.', x: 'Batches always settle in order: a proof that’s early waits its turn. And making a proof gives no power over that order.' },
  },
  gkrwhir: {
    cat: 'zksys', status: 'integration', src: DOC + 'architecture/zksys#how-direct-verification-works',
    fr: { t: 'GKR et WHIR', d: 'En intégration : les deux outils de la [[proof|preuve]] que Core devra vérifier. GKR contrôle le calcul étape par étape, WHIR contrôle les formules qui le décrivent.', x: 'Pour vérifier, on ne refait pas le calcul : on pose des questions impossibles à prévoir, et un résultat faux a très peu de chances d’y survivre. Pour 320 transferts, la preuve mesurée pesait environ 1,3 Mo.' },
    en: { t: 'GKR and WHIR', d: 'In integration: the two tools behind the [[proof|proof]] Core will have to check. GKR checks the computation step by step, WHIR checks the formulas that describe it.', x: 'Checking doesn’t mean redoing the computation: it means asking questions nobody can predict, and a false result has very little chance of surviving them. For 320 transfers, the measured proof weighed about 1.3 MB.' },
  },
  settlement: {
    cat: 'zksys', isle: 'genesis', status: 'testnet', src: DOC + 'architecture/zksys#follow-an-application-transaction',
    fr: { t: 'Règlement', d: 'Le moment où NEVM note le résultat d’un [[batch|lot]], une fois sa [[proof|preuve]] vérifiée. Avant cela, tu as un reçu rapide, rien de plus.', x: 'Un lot réglé n’est définitif que lorsqu’un [[chainlock|verrou]] couvre ce règlement. Aujourd’hui, cela se passe sur un réseau d’essai, avec des preuves factices. Le règlement direct, avec des preuves vérifiées par Core, est en intégration, sans date.' },
    en: { t: 'Settlement', d: 'The moment NEVM records the result of a [[batch|batch]], once its [[proof|proof]] has been checked. Until then, you have a fast receipt, nothing more.', x: 'A settled batch is only final once a [[chainlock|lock]] covers that settlement. Today, this happens on a test network, with placeholder proofs. Direct settlement, with proofs checked by Core, is in integration, with no date.' },
  },
  receipt67: {
    cat: 'zksys', isle: 'genesis', status: 'integration', src: DOC + 'architecture/native-proofs#what-nevm-verifies',
    fr: { t: 'Reçu de preuve (0x67)', d: 'En intégration : quand Core aura vérifié une [[proof|preuve]], il en gardera un reçu de 33 octets. Sur NEVM, un contrat le demandera à l’adresse 0x67.', x: 'Si le reçu de son lot existe, le contrat règle le lot. Sinon, l’adresse répond zéro et rien ne bouge. Ce règlement ne sera définitif qu’une fois couvert par un [[chainlock|verrou]].' },
    en: { t: 'Proof receipt (0x67)', d: 'In integration: once Core has checked a [[proof|proof]], it will keep a 33-byte receipt of it. On NEVM, a contract will ask for it at address 0x67.', x: 'If the receipt for its batch exists, the contract settles the batch. If not, the address answers zero and nothing moves. That settlement will only be final once a [[chainlock|lock]] covers it.' },
  },
  gastank: {
    cat: 'zksys', status: 'design', src: DOC + 'architecture/zksys#paying-execution-fees',
    fr: { t: 'Gas Tank', d: 'Un réservoir pour payer d’avance ses frais en [[zktoken|jetons zkSYS]] plutôt qu’en SYS. C’est une conception de référence, pas un service ouvert sur le mainnet.', x: 'Jamais de mélange : soit le réservoir suffit pour tous les frais, soit c’est le SYS qui paie tout. Et envoyer 80 SYS demande toujours 80 SYS.' },
    en: { t: 'Gas Tank', d: 'A tank for paying your fees in advance, in [[zktoken|zkSYS tokens]] instead of SYS. It’s a reference design, not a service open on mainnet.', x: 'Never a mix: either the tank is enough for the whole fee, or SYS pays for all of it. And sending 80 SYS still takes 80 SYS.' },
  },

  // ---------- wallets and keys ----------
  pali: {
    cat: 'pali', isle: 'pali', status: 'mainnet', src: PALI + 'start-here/what-is-pali.md',
    fr: { t: 'Pali', d: 'Le portefeuille officiel de Syscoin. Il garde ta [[keys|clé privée]] et signe tes paiements sans la montrer.', x: 'Une même application réunit les pièces de Core ou de Bitcoin et les comptes de NEVM. Aucune copie de tes clés ne part sur un serveur : c’est à toi de garder ta [[seed|phrase de récupération]].' },
    en: { t: 'Pali', d: 'Syscoin’s official wallet. It keeps your [[keys|private key]] and signs your payments without showing it.', x: 'One app brings together the coins of Core or Bitcoin and the accounts of NEVM. No copy of your keys goes to a server: keeping your [[seed|recovery phrase]] is up to you.' },
  },
  keys: {
    cat: 'pali', isle: 'pali', status: 'timeless', src: PALI + 'users/post-quantum-signer.md#what-changes-for-users',
    fr: { t: 'Clé privée, clé publique', d: 'Deux nombres liés : la clé privée signe tes paiements, la clé publique sert à vérifier ta signature. Garde la clé privée pour toi, car qui l’a peut payer à ta place.', x: 'À la Forge, la clé privée est la petite clé d’argent qui signe la perle. Ce jeu ne te demandera jamais une vraie clé.' },
    en: { t: 'Private key, public key', d: 'Two linked numbers: the private key signs your payments, the public key is for checking your signature. Keep the private key to yourself: whoever has it can pay in your place.', x: 'At the Forge, the private key is the small silver key that signs the pearl. This game will never ask you for a real key.' },
  },
  seed: {
    cat: 'pali', isle: 'pali', status: 'mainnet', src: PALI + 'users/recovery-and-backups.md#seed-phrase-backup',
    fr: { t: 'Phrase de récupération', d: 'Une suite de mots qui recrée tes [[keys|clés]] sur un nouvel appareil. Qui la lit peut signer à ta place : écris-la et range-la hors ligne.', x: 'Pali n’en garde aucune copie sur un serveur. Si tu la perds, il ne peut pas la retrouver. Et elle ne recrée pas les clés que tu as importées à la main.' },
    en: { t: 'Recovery phrase', d: 'A series of words that recreates your [[keys|keys]] on a new device. Whoever reads it can sign in your place: write it down and store it offline.', x: 'Pali keeps no copy of it on a server. If you lose it, Pali can’t find it for you. And it doesn’t recreate keys you imported by hand.' },
  },
  eoa: {
    cat: 'pali', isle: 'pali', status: 'mainnet', src: DOC + 'intro/status#released-networks-and-public-records',
    fr: { t: 'Compte ordinaire (EOA)', d: 'Un compte de NEVM commandé par une seule clé, toujours la même. Dès son premier paiement, sa clé publique devient visible pour toujours.', x: 'C’est le cadenas qui a déjà signé, celui que le cristal ouvre. En vrai, seul un ordinateur quantique bien plus puissant que ceux d’aujourd’hui pourrait s’y attaquer. Le [[frame|compte Frame]] se prépare pour ce jour-là.' },
    en: { t: 'Ordinary account (EOA)', d: 'An NEVM account run by a single key, always the same one. From its first payment on, its public key is visible for good.', x: 'It’s the padlock that has already signed, the one the crystal opens. In real life, only a quantum computer far more powerful than today’s could attack it. The [[frame|Frame account]] is being prepared for that day.' },
  },
  shor: {
    cat: 'pali', isle: 'pali', status: 'timeless', src: PALI + 'users/post-quantum-signer.md#why-pali-is-adding-this',
    fr: { t: 'Algorithme de Shor', d: 'La méthode connue pour remonter d’une clé publique à la clé privée. La machine quantique assez puissante pour l’utiliser n’existe pas aujourd’hui.', x: 'Dans le jeu, le cristal fait semblant d’être cette machine. La méthode vise les signatures courantes d’aujourd’hui. Elle ne s’applique pas à une signature faite d’empreintes, comme [[shrincs|SHRINCS]].' },
    en: { t: 'Shor’s algorithm', d: 'The known method for working back from a public key to the private key. A quantum machine powerful enough to run it doesn’t exist today.', x: 'In the game, the crystal pretends to be that machine. The method targets the signatures in common use today. It doesn’t apply to a signature made of fingerprints, like [[shrincs|SHRINCS]].' },
  },
  frame: {
    cat: 'pali', isle: 'pali', status: 'integration', src: DOC + 'architecture/zksys#wallets-and-post-quantum-account-authorization',
    fr: { t: 'Compte Frame', d: 'En intégration : un compte dont le cadenas change à chaque paiement autorisé, alors que l’adresse reste la même. Une clé déjà montrée n’ouvre donc plus rien.', x: 'C’est un compte neuf, avec sa propre adresse : il faudra y envoyer tes fonds. Le cadenas change même si le paiement échoue ensuite. Il est en intégration sur zkSYS et prévu pour NEVM. Pali ne le propose pas encore au public.' },
    en: { t: 'Frame account', d: 'In integration: an account whose padlock changes with every authorized payment, while the address stays the same. So a key that was shown no longer opens anything.', x: 'It’s a new account, with its own address: you’ll have to send your funds there. The padlock changes even if the payment then fails. It’s in integration on zkSYS and planned for NEVM. Pali doesn’t offer it to the public yet.' },
  },
  shrincs: {
    cat: 'pali', isle: 'pali', status: 'integration', src: DOC + 'architecture/post-quantum#signature-sizes-and-verification-time',
    fr: { t: 'SHRINCS', d: 'En intégration : une signature faite d’[[hash|empreintes]], hors de portée de la méthode quantique connue. Elle est prévue pour le compte Frame et pour le verrou de demain.', x: 'Sous sa forme compacte, elle pèse au moins 548 octets. Sous sa forme de secours, elle en pèse 5 777. SHRINCS est encore un brouillon, et son analyse continue. Changer de cadenas à chaque paiement est une protection de plus.' },
    en: { t: 'SHRINCS', d: 'In integration: a signature made of [[hash|fingerprints]], out of reach of the known quantum method. It’s planned for the Frame account and for tomorrow’s lock.', x: 'In compact form, it starts at 548 bytes. In backup form, it takes 5,777 bytes. SHRINCS is still a draft, and its analysis continues. Changing the padlock with every payment is one more protection.' },
  },
  journal: {
    cat: 'pali', isle: 'pali', status: 'integration', src: DOC + 'architecture/post-quantum#restarting-and-restoring-a-signer',
    fr: { t: 'Journal des signatures', d: 'En intégration : chaque signature compacte d’un [[frame|compte Frame]] occupe un emplacement, qui ne sert qu’une fois. Pali le note d’abord dans ce journal, puis signe.', x: 'Si la signature échoue, l’emplacement reste perdu. Ta [[seed|phrase de récupération]] ne contient pas ce journal : un portefeuille recréé ne sait plus ce qui a servi. Il signe donc sous la forme de secours, plus lourde mais sans emplacement à compter.' },
    en: { t: 'Signature journal', d: 'In integration: each compact signature from a [[frame|Frame account]] takes up a slot, and a slot is only used once. Pali writes it down in this journal first, then signs.', x: 'If signing fails, the slot stays spent. Your [[seed|recovery phrase]] doesn’t contain this journal: a recreated wallet no longer knows what was used. So it signs in backup form, which is heavier but has no slots to count.' },
  },
  protected: {
    cat: 'pali', isle: 'pali', status: 'integration', src: DOC + 'architecture/zksys#protected-payment',
    fr: { t: 'Mode Protégé', d: 'En intégration : un [[frame|compte Frame]] où payer demande toujours deux clés au lieu d’une.', x: 'Avec un délai, le paiement attend dans une file, et seul ce paiement exact peut partir : 1 SYS pour Alice ne devient pas 2, même si les deux clés signent. Lis donc bien au départ : le compte protège le paiement demandé, pas celui que tu avais en tête.' },
    en: { t: 'Protected mode', d: 'In integration: a [[frame|Frame account]] where paying always takes two keys instead of one.', x: 'With a delay, the payment waits in a queue, and only that exact payment can go: 1 SYS to Alice doesn’t become 2, even if both keys sign. So read carefully at the start: the account protects the payment you asked for, not the one you had in mind.' },
  },
  guardian: {
    cat: 'pali', status: 'integration', src: DOC + 'architecture/zksys#guardian-recovery',
    fr: { t: 'Gardien', d: 'En intégration : un contact choisi à l’avance, qui peut proposer de nouvelles clés pour ton [[frame|compte Frame]] si tu en perds une. Une attente te laisse le temps de refuser.', x: 'Tu choisis qui peut finir. Avec « Clé requise », il faut encore une de tes clés. Avec « Gardien seul », ton accord n’est pas nécessaire : utile si tu as tout perdu, risqué si ce contact te trahit.' },
    en: { t: 'Guardian', d: 'In integration: a contact chosen in advance, who can propose new keys for your [[frame|Frame account]] if you lose one. A waiting period gives you time to refuse.', x: 'You choose who can finish. With “Key required”, one of your keys is still needed. With “Guardian alone”, your approval isn’t: useful if you’ve lost everything, risky if that contact betrays you.' },
  },
  agent: {
    cat: 'base', isle: 'pali', status: 'timeless', src: DOC + 'intro/nutshell#follow-the-payment',
    fr: { t: 'Assistant logiciel (agent)', d: 'Un programme qui agit à ta place, par exemple pour payer. Donne-lui un droit limité, pas tout ton argent.', x: 'Dans le jeu, une page web menteuse lui réclame 120 au lieu de 80, et il tombe dans le piège. Le [[contract|contrat]], lui, applique ta limite de 100 : 120 ne passe pas.' },
    en: { t: 'Assistant app (agent)', d: 'A program that acts on your behalf, for example to pay. Give it a limited right, not all your money.', x: 'In the game, a dishonest web page asks it for 120 instead of 80, and it falls for the trick. The [[contract|contract]] enforces your limit of 100: 120 won’t fit.' },
  },
  mandate: {
    cat: 'base', isle: 'pali', status: 'timeless', src: DOC + 'intro/human-and-ai',
    fr: { t: 'Limite ou budget', d: 'Une limite de 100 SYS par paiement n’est pas un budget : dix paiements peuvent coûter 1 000 SYS. Pour un vrai budget, le [[contract|contrat]] doit garder le total.', x: 'Cette limite est une règle de contrat, pas un réglage de Pali. Une autorisation bien faite peut aussi expirer, et se retirer.' },
    en: { t: 'Limit or budget', d: 'A limit of 100 SYS per payment isn’t a budget: ten payments can cost 1,000 SYS. For a real budget, the [[contract|contract]] must keep track of the total.', x: 'This limit is a contract rule, not a Pali setting. A well-made permission can also expire, and be withdrawn.' },
  },

  // ---------- the real payment ----------
  verify: {
    cat: 'core', isle: 'observatoire', status: 'mainnet', src: CORE + 'src/rpc/blockchain.cpp',
    fr: { t: 'Vérifier soi-même', d: 'Demander à ton propre [[node|nœud]] si un paiement est verrouillé, au lieu de croire quelqu’un sur parole. La ligne « chainlock » doit valoir « true ».', x: 'Avec Core, deux commandes suffisent pour un paiement reçu dans ton portefeuille. « gettransaction » donne l’adresse, le montant et le bloc. « getblockheader » montre ce bloc, avec la ligne « chainlock ».' },
    en: { t: 'Checking it yourself', d: 'Asking your own [[node|node]] whether a payment is locked, instead of taking someone’s word for it. The “chainlock” line must say “true”.', x: 'With Core, two commands are enough for a payment received in your wallet. “gettransaction” gives the address, the amount and the block. “getblockheader” shows that block, with its “chainlock” line.' },
  },
  beyond: {
    cat: 'base', isle: 'observatoire', status: 'timeless', src: DOC + 'intro/human-and-ai',
    fr: { t: 'Ce qu’un verrou ne dit pas', d: 'Un paiement verrouillé montre que l’heure est payée. Il ne montre pas que le télescope a bien tourné : pour cela, il faut lire son journal.', x: 'Et si l’heure est annulée ? Le remboursement est un nouveau paiement. L’ancien reste écrit dans le livre.' },
    en: { t: 'What a lock doesn’t say', d: 'A locked payment shows that the hour has been paid for. It doesn’t show that the telescope really ran: for that, you have to read its log.', x: 'What if the hour is canceled? The refund is a new payment. The old one stays written in the book.' },
  },

  // ---------- next to the eight islands ----------
  newnode: {
    cat: 'core', status: 'mainnet', src: DOC + 'architecture/data-availability#retention-and-replay',
    fr: { t: 'Le nœud qui arrive', d: 'Un nœud tout neuf rattrape l’histoire de la chaîne sans les vieux [[blob|paquets de données]], effacés depuis longtemps : leurs empreintes lui suffisent.', x: 'Pour les blocs de moins de 2 heures, il exige les octets complets. La version en intégration demandera en plus qu’un [[chainlock|verrou]] couvre les vieux blocs.' },
    en: { t: 'The newcomer node', d: 'A brand-new node catches up with the chain’s history without the old [[blob|data packages]], deleted long ago: their fingerprints are enough.', x: 'For blocks under 2 hours old, it requires the full bytes. The version in integration will also require a [[chainlock|lock]] covering the old blocks.' },
  },
  sampling: {
    cat: 'core', status: 'mainnet', src: DOC + 'architecture/comparison#how-networks-publish-rollup-data',
    fr: { t: 'Tout lire ou échantillonner', d: 'Deux façons de vérifier que des données sont publiées. Un nœud Syscoin les reçoit en entier, un nœud Ethereum en contrôle des morceaux choisis.', x: 'La méthode d’Ethereum s’appelle PeerDAS. Chaque nœud reçoit moins de données, mais il faut réunir assez de morceaux pour tout relire. Celle de Syscoin, [[poda|PoDA]], demande plus à chaque nœud, qui a alors tout sous la main.' },
    en: { t: 'Read it all, or sample', d: 'Two ways to check that data is published. A Syscoin node receives all of it, an Ethereum node checks chosen pieces.', x: 'Ethereum’s method is called PeerDAS. Each node receives less data, but enough pieces must be gathered to read everything. Syscoin’s, [[poda|PoDA]], asks more of each node, which then has it all at hand.' },
  },
  interop: {
    cat: 'zksys', status: 'integration', src: DOC + 'architecture/zksys#sequencing-proving-and-recovery',
    fr: { t: 'Message entre chaînes', d: 'En intégration : une [[edgechain|Edgechain]] qui parle à une autre, par exemple un marché qui demande à un coffre de s’ouvrir.', x: 'Le coffre vérifie d’abord d’où vient le message, et si le lot qui le contient est réglé. Un reçu au départ ne prouve pas l’arrivée, comme le ticket d’une lettre postée.' },
    en: { t: 'Message between chains', d: 'In integration: one [[edgechain|Edgechain]] talking to another, for example a market asking a vault to open.', x: 'The vault first checks where the message comes from, and whether the batch that holds it is settled. A receipt on departure doesn’t prove arrival, like the stub for a letter you mailed.' },
  },
  zktoken: {
    cat: 'zksys', status: 'design', src: DOC + 'architecture/modular-alignment#tapering-issuance-and-optional-gas-use',
    fr: { t: 'Le jeton zkSYS', d: 'Un jeton à part, prévu pour payer des frais sur zkSYS, à ne pas confondre avec le [[sys|SYS]]. C’est une conception de référence, pas un service ouvert sur le mainnet.', x: 'Il part de zéro, avec un plafond de 210 millions. Une part est prévue pour qui dépose du SYS dans un coffre dédié ou fait tourner un [[sentry|Sentry]] éligible. Garder du SYS dans son portefeuille n’en donne pas. Des administrateurs peuvent changer son contrat.' },
    en: { t: 'The zkSYS token', d: 'A separate token, meant for paying fees on zkSYS, not to be confused with [[sys|SYS]]. It’s a reference design, not a service open on mainnet.', x: 'It starts from zero and is capped at 210 million. A share is set aside for those who deposit SYS in a dedicated vault or run an eligible [[sentry|Sentry]]. Keeping SYS in a wallet earns none. Administrators can change its contract.' },
  },
  service: {
    cat: 'zksys', status: 'design', src: DOC + 'architecture/modular-alignment#who-gets-paid-for-a-proved-batch',
    fr: { t: 'Bonus de preuve', d: 'Conception de référence : un [[sentry|Sentry]] en place depuis environ un an pourrait se porter volontaire pour fabriquer des preuves, et recevoir un bonus.', x: 'Ce bonus serait versé en [[zktoken|jetons zkSYS]], selon les tâches acceptées, sans créer aucun SYS. La part non gagnée n’est jamais créée.' },
    en: { t: 'Proving bonus', d: 'Reference design: a [[sentry|Sentry]] in place for about a year could volunteer to make proofs, and receive a bonus.', x: 'This bonus would be paid in [[zktoken|zkSYS tokens]], based on the tasks accepted, without creating any SYS. The part that isn’t earned is never created.' },
  },
  p2mr: {
    cat: 'pali', status: 'integration', src: DOC + 'architecture/post-quantum#native-spending',
    fr: { t: 'Pièce post-quantique', d: 'En intégration, côté Core : une [[utxo|pièce]] qui ne montre qu’une empreinte. Ta clé publique n’apparaît qu’au moment de payer, avec une signature [[shrincs|SHRINCS]].', x: 'La monnaie repart alors vers une clé neuve : celle que tu viens de montrer n’a plus aucun pouvoir sur le reste.' },
    en: { t: 'Post-quantum coin', d: 'In integration, on Core: a [[utxo|coin]] that shows nothing but a fingerprint. Your public key only appears when you pay, with a [[shrincs|SHRINCS]] signature.', x: 'Your change then goes to a fresh key: the one you just showed has no power over what’s left.' },
  },
  firstcome: {
    cat: 'base', status: 'timeless', src: DOC + 'reference/glossary',
    fr: { t: 'Dater un travail', d: 'Publie l’[[hash|empreinte]] d’un fichier sur la chaîne avant de le montrer. Une fois le bloc verrouillé, chacun peut vérifier que ce fichier existait déjà.', x: 'Cela date le fichier, au bloc près. Cela ne dit pas qui a eu l’idée, ni qui a fait le travail.' },
    en: { t: 'Dating your work', d: 'Publish the [[hash|fingerprint]] of a file on the chain before showing it. Once the block is locked, anyone can check that the file already existed.', x: 'It dates the file, to the nearest block. It doesn’t say who had the idea, or who did the work.' },
  },
};

/** Facts collected while flying: two per island, each one stands alone and says something the pages do not. */
export const SHARDS = [
  { id: 's1', at: 'forge', src: CORE + 'src/kernel/chainparams.cpp', fr: 'Le tout premier bloc de la chaîne Syscoin actuelle, daté du 3 juin 2019, porte le même message que celui de Bitcoin : un titre du Times du 3 janvier 2009.', en: 'The very first block of the current Syscoin chain, dated June 3, 2019, carries the same message as Bitcoin’s: a Times headline from January 3, 2009.' },
  { id: 's2', at: 'forge', src: DOC + 'architecture/bitcoin-bridge#inspect-a-tag-in-a-bitcoin-block', fr: 'Syscoin laisse des traces dans Bitcoin. Ouvre les blocs Bitcoin 976 621 et 976 623 : tous les deux nomment le même bloc Syscoin, le 2 345 720.', en: 'Syscoin leaves traces inside Bitcoin. Open Bitcoin blocks 976,621 and 976,623: both of them name the same Syscoin block, 2,345,720.' },
  { id: 's3', at: 'phares', src: DOC + 'architecture/post-quantum#what-a-full-node-verifies', fr: 'En intégration : le verrou de demain pèsera près d’un million d’octets, contre environ 134 aujourd’hui. C’est le prix de ses 801 signatures.', en: 'In integration: tomorrow’s lock will weigh close to a million bytes, against about 134 today. That’s the price of its 801 signatures.' },
  { id: 's4', at: 'phares', src: CORE + 'src/evo/deterministicmns.cpp', fr: 'Un nouveau Sentry attend son tour avant d’entrer dans un phare : deux blocs pour chaque Sentry valide déjà inscrit. Cela décourage de truquer le tirage.', en: 'A new Sentry waits before joining a lighthouse: two blocks for every valid Sentry already registered. That discourages rigging the draw.' },
  { id: 's5', at: 'ancre', src: CORE + 'doc/BTC-header-backend.md', fr: 'En intégration : pour surveiller Bitcoin, un Sentry pourra ne lire que l’en-tête de chaque bloc, un résumé de 80 octets. Une année entière tient dans environ 4 Mo.', en: 'In integration: to watch Bitcoin, a Sentry will be able to read only the header of each block, an 80-byte summary. A whole year fits in about 4 MB.' },
  { id: 's6', at: 'ancre', src: DOC + 'architecture/bitcoin-bridge#detecting-a-fork-versus-choosing-one', fr: 'En recherche : un pont pour les bitcoins qui bloquerait un retrait si deux mineurs se contredisent. Un seul mineur honnête, entendu à temps, pourrait donner l’alerte.', en: 'In research: a bridge for bitcoin that would block a withdrawal if two miners contradict each other. A single honest miner, heard in time, could raise the alarm.' },
  { id: 's7', at: 'fourches', src: DOC + 'architecture/core#why-core-synchronizes-headers-first', fr: 'Un nœud tout neuf ne télécharge pas les blocs tout de suite. Il lit d’abord leurs en-têtes, des résumés de 80 octets, et vérifie le travail que chacun a coûté.', en: 'A brand-new node doesn’t download the blocks right away. It first reads their headers, 80-byte summaries, and checks the work that went into each one.' },
  { id: 's8', at: 'fourches', src: CORE + 'src/kernel/chainparams.cpp', fr: 'La difficulté du minage s’adapte aux machines présentes. Syscoin la règle à nouveau environ toutes les 6 heures, Bitcoin environ toutes les deux semaines.', en: 'Mining difficulty adapts to the machines taking part. Syscoin adjusts it about every 6 hours, Bitcoin about every two weeks.' },
  { id: 's9', at: 'jumeaux', src: CORE + 'src/services/rpc/nevmrpc.cpp', fr: 'Prends le numéro d’un bloc Core et retire 1 317 499 : tu obtiens celui de son jumeau NEVM. Depuis le premier, l’écart n’a jamais changé.', en: 'Take the number of a Core block and subtract 1,317,499: you get the number of its NEVM twin. Since the first pair, the gap has never changed.' },
  { id: 's10', at: 'jumeaux', src: CORE + 'src/primitives/block.h', fr: 'Un bloc NEVM peut dépasser 33 millions d’octets. Il voyage avec son jumeau Core, qui n’en garde que 96 octets d’empreintes : un octet changé, et le bloc est refusé.', en: 'An NEVM block can weigh over 33 million bytes. It travels with its Core twin, which keeps only 96 bytes of fingerprints: change a single byte, and the block is refused.' },
  { id: 's11', at: 'genesis', src: DOC + 'architecture/native-proofs#what-has-been-measured', fr: 'En intégration, mesure publiée : 23,6 secondes de carte graphique pour prouver 320 transferts, et environ 4 millièmes de seconde pour vérifier la preuve.', en: 'In integration, published measurement: 23.6 seconds on a graphics card to prove 320 transfers, and about 4 thousandths of a second to check the proof.' },
  { id: 's12', at: 'genesis', src: DOC + 'architecture/design-tradeoffs#what-the-da-budget-looks-like', fr: 'Même si chaque bloc Core portait le maximum de données, 67 millions d’octets, les recevoir demanderait à peu près le débit d’une vidéo en HD : 3,6 Mbit/s en moyenne.', en: 'Even if every Core block carried the maximum amount of data, 67 million bytes, receiving it would take about as much bandwidth as an HD video: 3.6 Mbit/s on average.' },
  { id: 's13', at: 'pali', src: DOC + 'architecture/zksys#what-reaches-core', fr: 'En intégration : dans un test, des signatures dix fois plus lourdes n’ont pas ajouté un seul octet aux données destinées à Core. Elles n’y sont pas copiées.', en: 'In integration: in one test, signatures ten times heavier didn’t add a single byte to the data meant for Core. They aren’t copied there.' },
  { id: 's14', at: 'pali', src: DOC + 'architecture/post-quantum#security-levels', fr: 'Combien d’essais pour trouver au hasard une clé cachée derrière une empreinte de 256 bits ? Avec un ordinateur classique, un nombre à 78 chiffres.', en: 'How many tries to find by chance a key hidden behind a 256-bit fingerprint? With a classical computer, a number with 78 digits.' },
  { id: 's15', at: 'observatoire', src: 'https://github.com/syscoin/sys-docs/blob/master/static/img/genesis-settlement-trace.webp', fr: 'Le 18 novembre 2026, sur le réseau d’essai Genesis, un lot a mis 22 min 37 s entre le reçu de l’application et son règlement sur NEVM, avec une preuve factice.', en: 'On November 18, 2026, on the Genesis test network, one batch took 22 min 37 s from the app’s receipt to its settlement on NEVM, with a placeholder proof.' },
  { id: 's16', at: 'observatoire', src: DOC + 'intro/human-and-ai#verification-across-distance', fr: 'La documentation imagine des paiements sur Mars : on les fait sur place, et la Terre vérifie la preuve quand elle arrive, des minutes plus tard.', en: 'The documentation imagines payments on Mars: they’re made on the spot, and Earth checks the proof when it arrives, minutes later.' },
];

// French typography: a line never breaks inside a number or before : ; ! ? » %
const nb = s => s.replace(/(\d) (?=\d{3}(?!\d))/g, '$1\u00a0').replace(/ (?=[:;!?»%])/g, '\u00a0').replace(/« /g, '«\u00a0').replace(/(\d) (?=(?:SYS|Mio|Mo|Mbit|octets|min|h|s|janvier|juin|novembre)(?![\wà-ÿ]))/g, '$1\u00a0');
for (const e of Object.values(CODEX)) for (const k of ['t', 'd', 'x']) if (e.fr[k]) e.fr[k] = nb(e.fr[k]);
for (const s of SHARDS) s.fr = nb(s.fr);
