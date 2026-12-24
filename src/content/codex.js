// Bilingual glossary and flight shards. Facts come from the public Syscoin docs and code.
// status: mainnet | testnet | integration | research | timeless. isle: the chapter that teaches the notion.
// t: title, d: the definition, short enough for a bubble, x: an example or a detail, shown on the page of the codex only.
const DOC = 'https://docs.syscoin.org/docs/', CORE = 'https://github.com/syscoin/syscoin/blob/master/', PALI = 'https://github.com/syscoin/pali-wallet/blob/master/docs/portal/docs/';

export const CODEX = {
  // ---------- the basics ----------
  syscoin: {
    cat: 'base', isle: 'forge', status: 'mainnet', src: DOC + 'intro/nutshell',
    fr: { t: 'Syscoin', d: 'Un registre public de paiements et de contrats, que tout le monde peut vérifier. Des [[miner|mineurs]] en fabriquent les pages, les blocs. D’autres ordinateurs, les [[sentry|Sentries]], les rendent définitives. Sa monnaie s’appelle le [[sys|SYS]].', x: 'Quand le jeu dit « nos 80 SYS sont arrivés », il veut dire : une page de ce registre contient notre paiement, et personne ne peut plus la retirer. Le registre marche sur deux jambes. Core s’occupe des paiements et des données, [[nevm|NEVM]] des contrats.' },
    en: { t: 'Syscoin', d: 'A public ledger of payments and contracts that anyone can check. [[miner|Miners]] build its pages, the blocks. Other computers, the [[sentry|Sentries]], make them final. Its currency is called [[sys|SYS]].', x: 'When the game says “our 80 SYS have arrived”, it means this: a page of the ledger holds our payment, and nobody can take that page out any more. The ledger walks on two legs. Core handles payments and data, [[nevm|NEVM]] handles contracts.' },
  },
  sys: {
    cat: 'base', isle: 'jumeaux', status: 'mainnet', src: DOC + 'architecture/modular-alignment#who-pays-for-the-shared-infrastructure',
    fr: { t: 'SYS', d: 'La monnaie de [[syscoin|Syscoin]]. Elle paie les frais, et le réseau en verse à ceux qui font avancer ses blocs : les [[miner|mineurs]] et les [[sentry|Sentries]]. Côté Core, la récompense de base baisse de 5 % par an environ.', x: 'Une heure de télescope coûte 80 SYS : c’est ce paiement que tu suis d’île en île. À ne pas confondre avec [[zktoken|zkSYS]], un jeton distinct qui n’est encore qu’une conception de référence.' },
    en: { t: 'SYS', d: 'The currency of [[syscoin|Syscoin]]. It pays the fees, and the network gives some to those who move its blocks forward: [[miner|miners]] and [[sentry|Sentries]]. On the Core side, the base reward falls by about 5% a year.', x: 'An hour on the telescope costs 80 SYS: that is the payment you follow from island to island. Not to be confused with [[zktoken|zkSYS]], a separate token that is still only a reference design.' },
  },
  block: {
    cat: 'base', isle: 'forge', status: 'timeless', src: DOC + 'architecture/core#proof-of-work-and-finality',
    fr: { t: 'Bloc', d: 'Une page du registre. Elle contient des transactions et le hash de la page d’avant : changer une vieille page casse le lien avec toutes les suivantes. Son numéro de page s’appelle la hauteur. Syscoin vise une nouvelle page toutes les 2 min 30.' },
    en: { t: 'Block', d: 'One page of the ledger. It holds transactions and the hash of the page before it: changing an old page breaks the link with every later one. Its page number is called the height. Syscoin aims for a new page every 2.5 minutes.' },
  },
  node: {
    cat: 'base', isle: 'fourches', status: 'timeless', src: DOC + 'architecture/core#why-core-synchronizes-headers-first',
    fr: { t: 'Nœud', d: 'Un ordinateur qui garde sa copie du registre et refait lui-même les contrôles. Il ne croit personne sur parole : un bloc qui viole les règles est refusé, même s’il a coûté énormément de travail.' },
    en: { t: 'Node', d: 'A computer that keeps its own copy of the ledger and redoes the checks itself. It takes nobody’s word for it: a block that breaks the rules is refused, even if it cost a huge amount of work.' },
  },
  hash: {
    cat: 'base', isle: 'forge', status: 'timeless', src: DOC + 'architecture/data-availability#what-the-hash-commits-to',
    fr: { t: 'Hash', d: 'L’empreinte d’un contenu : avec SHA-256, toujours 32 octets, pour un mot comme pour un film entier. Change une virgule et l’empreinte n’a plus rien à voir. En partant d’elle, on ne sait pas retrouver le contenu.' },
    en: { t: 'Hash', d: 'The fingerprint of some content: with SHA-256, always 32 bytes, for one word or for a whole film. Change one comma and the fingerprint looks nothing like before. Nobody knows how to go back from it to the content.' },
  },
  commitment: {
    cat: 'base', isle: 'jumeaux', status: 'timeless', src: DOC + 'reference/glossary',
    fr: { t: 'Engagement', d: 'Une empreinte publiée à la place des données, comme une enveloppe scellée. Quand les données arrivent, chacun recalcule leur [[hash|hash]] et compare : un seul octet changé se voit.' },
    en: { t: 'Commitment', d: 'A fingerprint published in place of the data, like a sealed envelope. When the data arrives, everyone recomputes its [[hash|hash]] and compares: a single changed byte shows.' },
  },
  merkle: {
    cat: 'base', isle: 'forge', status: 'timeless', src: DOC + 'architecture/core#what-bitcoin-merge-mining-contributes',
    fr: { t: 'Arbre de Merkle', d: 'Une façon de résumer mille données en une seule empreinte, en les hachant deux par deux jusqu’au sommet, la racine. Pour prouver qu’une transaction est dedans, pas besoin de tout montrer : 10 empreintes suffisent pour 1 000 transactions.' },
    en: { t: 'Merkle tree', d: 'A way to sum up a thousand items in one fingerprint, hashing them two by two up to the top, the root. To prove one transaction is inside, there is no need to show everything: 10 fingerprints are enough for 1,000 transactions.' },
  },

  // ---------- mining with Bitcoin ----------
  bitcoin: {
    cat: 'bitcoin', isle: 'forge', status: 'timeless', src: DOC + 'architecture/core#why-bitcoin-and-syscoin-fit-together',
    fr: { t: 'Bitcoin', d: 'La plus ancienne chaîne de blocs, lancée en janvier 2009, avec sa propre monnaie. [[syscoin|Syscoin]] est une autre chaîne. Les deux partagent le travail des mêmes [[miner|mineurs]], mais chacune garde ses règles, ses blocs et sa monnaie.', x: 'Un mineur cherche un bloc pour les deux chaînes à la fois : c’est le [[auxpow|minage fusionné]]. Chacune juge ensuite le résultat avec sa propre [[target|cible]]. Bitcoin ne lit pas Syscoin et ne contrôle pas ses paiements. Certains de ses blocs portent seulement une petite [[tag|étiquette]] qui en parle.' },
    en: { t: 'Bitcoin', d: 'The oldest blockchain, launched in January 2009, with its own currency. [[syscoin|Syscoin]] is another chain. The two share the work of the same [[miner|miners]], but each keeps its own rules, its own blocks and its own currency.', x: 'A miner searches for a block for both chains at once: that is [[auxpow|merged mining]]. Each chain then judges the result against its own [[target|target]]. Bitcoin does not read Syscoin and does not check its payments. Some of its blocks simply carry a small [[tag|tag]] that mentions it.' },
  },
  miner: {
    cat: 'bitcoin', isle: 'forge', status: 'timeless', src: DOC + 'guides/mining_setup#build-and-submit-a-job',
    fr: { t: 'Mineur', d: 'Une personne ou une équipe, appelée pool, qui fait tourner des machines pour fabriquer les blocs. Elles essaient des [[nonce|nonces]] jusqu’à trouver un [[hash|hash]] assez bas. Le bloc trouvé paie une récompense.' },
    en: { t: 'Miner', d: 'A person or a team, called a pool, running machines that build blocks. They try [[nonce|nonces]] until they find a low enough [[hash|hash]]. The block they find pays a reward.' },
  },
  nonce: {
    cat: 'bitcoin', isle: 'forge', status: 'timeless', src: CORE + 'src/primitives/pureheader.h',
    fr: { t: 'Nonce', d: 'Un nombre que la machine change à chaque essai, comme un numéro de billet de loterie. Chaque nonce donne un hash imprévisible. Quand le hash passe sous la [[target|cible]], le travail est gagné.' },
    en: { t: 'Nonce', d: 'A number the machine changes at every try, like a lottery ticket number. Each nonce gives an unpredictable hash. When the hash drops below the [[target|target]], the work is won.' },
  },
  target: {
    cat: 'bitcoin', isle: 'forge', status: 'timeless', src: DOC + 'architecture/core#why-bitcoin-and-syscoin-fit-together',
    fr: { t: 'Cible', d: 'La barre sous laquelle il faut passer : un travail compte seulement si son hash, lu comme un nombre, ne dépasse pas la cible. Plus elle est basse, plus il faut d’essais. Bitcoin et Syscoin ont chacun la leur et jugent séparément.' },
    en: { t: 'Target', d: 'The bar to get under: work counts only if its hash, read as a number, is not above the target. The lower it is, the more tries it takes. Bitcoin and Syscoin each have their own and judge separately.' },
  },
  coinbase: {
    cat: 'bitcoin', isle: 'forge', status: 'timeless', src: DOC + 'tech/merged-mining',
    fr: { t: 'Coinbase', d: 'La première transaction d’un bloc, celle qui paie le mineur. On peut y glisser un message. Dans un bloc Bitcoin, le pool y inscrit ses engagements envers Syscoin. Dans un bloc Syscoin, on y trouve les trois empreintes NEVM. Aucun rapport avec l’entreprise du même nom.' },
    en: { t: 'Coinbase', d: 'The first transaction of a block, the one that pays the miner. A message fits inside. In a Bitcoin block, the pool writes its commitments to Syscoin there. In a Syscoin block, it holds the three NEVM fingerprints. Nothing to do with the company of the same name.' },
  },
  auxpow: {
    cat: 'bitcoin', isle: 'forge', status: 'mainnet', src: DOC + 'architecture/core#what-bitcoin-merge-mining-contributes',
    fr: { t: 'AuxPoW, le minage fusionné', d: 'Le pool glisse l’empreinte d’un bloc Syscoin dans le travail qu’il fait déjà pour Bitcoin. Le même calcul compte alors pour les deux réseaux, sans hachage en plus. Les nœuds Syscoin vérifient ce travail eux-mêmes, avec leur propre cible.' },
    en: { t: 'AuxPoW, merged mining', d: 'The pool slips the fingerprint of a Syscoin block into the work it already does for Bitcoin. The same computation then counts for both networks, with no extra hashing. Syscoin nodes check that work themselves, against their own target.' },
  },
  tag: {
    cat: 'bitcoin', isle: 'forge', status: 'mainnet', src: DOC + 'architecture/core#what-bitcoin-merge-mining-contributes',
    fr: { t: 'L’étiquette sys', d: 'Une étiquette de 39 octets dans la [[coinbase|coinbase]] du bloc Bitcoin candidat : les lettres « sys », le hash d’un bloc Syscoin récent et sa hauteur. Sans elle, Syscoin refuse le bloc fusionné. Si Bitcoin garde le sien, tout le monde peut la lire.', x: 'Elle ne nomme pas le bloc en cours, mais un ancêtre : recule de cinq blocs, puis descends au multiple de 10. Si le dernier bloc est 12 348, cela donne 12 343, donc 12 340. Si c’est 12 344, cela donne 12 339, donc 12 330. Dix blocs de suite nomment ainsi le même ancêtre.' },
    en: { t: 'The sys tag', d: 'A 39-byte tag in the [[coinbase|coinbase]] of the candidate Bitcoin block: the letters “sys”, the hash of a recent Syscoin block and its height. Without it, Syscoin refuses the merge-mined block. If Bitcoin keeps its own block, anyone can read the tag.', x: 'It does not name the block being mined but an ancestor: go back five blocks, then down to the multiple of 10. If the latest block is 12,348, that gives 12,343, so 12,340. If it is 12,344, that gives 12,339, so 12,330. Ten blocks in a row therefore name the same ancestor.' },
  },
  nexus: {
    cat: 'core', isle: 'forge', status: 'mainnet', src: CORE + 'doc/release-notes/release-notes-5.0.0.md',
    fr: { t: 'Nexus', d: 'Le nom de code de Syscoin 5, actif depuis la hauteur 2 010 345. Cette mise à jour a rendu l’[[tag|étiquette sys]] obligatoire pour les blocs fusionnés. Depuis, les nouveaux jetons Syscoin se créent sur NEVM.' },
    en: { t: 'Nexus', d: 'The codename of Syscoin 5, active since height 2,010,345. This upgrade made the [[tag|sys tag]] mandatory for merge-mined blocks. Since then, new Syscoin tokens are created on NEVM.' },
  },

  // ---------- Sentries and finality ----------
  sentry: {
    cat: 'sentries', isle: 'phares', status: 'mainnet', src: DOC + 'guides/sentrynode_setup#prepare-the-host-and-wallet',
    fr: { t: 'Sentry (Sentry Node)', d: 'Un nœud gardien. Pour en inscrire un, il faut immobiliser exactement 100 000 SYS en une seule pièce, qui ne change pas de mains. Le Sentry ne mine pas : il signe l’histoire des blocs déjà minés, et chaque bloc en paie un, à tour de rôle.' },
    en: { t: 'Sentry (Sentry Node)', d: 'A guardian node. Registering one means setting aside exactly 100,000 SYS in a single coin, which never leaves its owner’s hands. A Sentry does not mine: it signs the history of blocks already mined, and each block pays one of them in turn.' },
  },
  quorum: {
    cat: 'sentries', isle: 'phares', status: 'mainnet', src: CORE + 'src/kernel/chainparams.cpp',
    fr: { t: 'Groupe de Sentries (quorum)', d: 'Un groupe de 400 [[sentry|Sentries]] désigné par le protocole, pas par une personne. Dans le jeu, c’est un phare. Aujourd’hui, 240 d’entre eux doivent signer pour que le groupe parle d’une seule voix. Quatre groupes sont actifs, et un [[chainlock|ChainLock]] demande l’accord d’au moins trois.', x: 'Les signatures d’aujourd’hui sont de type BLS : 240 parts signées par 240 Sentries différents se fondent en une seule petite signature pour tout le groupe. La preuve d’un verrou reste donc petite.' },
    en: { t: 'Group of Sentries (quorum)', d: 'A group of 400 [[sentry|Sentries]] picked by the protocol, not by a person. In the game, it is a lighthouse. Today 240 of them must sign for the group to speak with one voice. Four groups are active, and a [[chainlock|ChainLock]] needs at least three to agree.', x: 'Today’s signatures are of the BLS type: 240 shares signed by 240 different Sentries merge into one small signature for the whole group. So the proof of a lock stays small.' },
  },
  chainlock: {
    cat: 'sentries', isle: 'phares', status: 'mainnet', src: DOC + 'architecture/core#proof-of-work-and-finality',
    fr: { t: 'ChainLock', d: 'Le verrou que les [[sentry|Sentries]] posent sur un bloc précis, une hauteur sur cinq. Il protège aussi tous les blocs d’avant. Un nœud qui l’applique refuse toute histoire qui contourne ce bloc, même si elle a coûté plus de travail.', x: 'Notre paiement est dans le bloc 1 003. Les verrous tombent sur les multiples de 5 : celui du bloc 1 005 couvre aussi 1 004, 1 003 et tous les blocs d’avant. Les Sentries commencent à le signer quand le bloc 1 010 arrive.' },
    en: { t: 'ChainLock', d: 'The lock that [[sentry|Sentries]] put on one precise block, at every fifth height. It also protects every block before it. A node enforcing it refuses any history that leaves this block out, even one that cost more work.', x: 'Our payment is in block 1,003. Locks fall on multiples of 5: the one on block 1,005 also covers 1,004, 1,003 and every block before them. Sentries start signing it when block 1,010 arrives.' },
  },
  finality: {
    cat: 'sentries', isle: 'phares', status: 'mainnet', src: DOC + 'tech/finality',
    fr: { t: 'Finalité', d: 'Le moment où ton nœud ne reviendra plus sur un paiement, parce qu’un [[chainlock|ChainLock]] couvre son bloc. Il faut 5 à 9 blocs de plus, soit environ 12 à 23 minutes en moyenne quand tout va bien.' },
    en: { t: 'Finality', d: 'The point from which your node will no longer undo a payment, because a [[chainlock|ChainLock]] covers its block. It takes 5 to 9 more blocks, about 12 to 23 minutes on average when all goes well.' },
  },
  pqchainlock: {
    cat: 'sentries', isle: 'phares', status: 'integration', src: DOC + 'architecture/post-quantum#what-a-full-node-verifies',
    fr: { t: 'ChainLock post-quantique', d: 'La version en préparation du [[chainlock|ChainLock]], conçue pour tenir face aux ordinateurs quantiques. Un certificat contient exactement 801 signatures : 267 dans chacun des 3 groupes de 400 places retenus, sur 4 possibles. Aucune hauteur d’activation n’est fixée.', x: 'Pour chaque période, un Sentry prépare une clé à 256 emplacements numérotés. Le calendrier lui impose l’emplacement de chaque verrou, et il le note dans son [[journal|journal]] avant de signer. Même si la chaîne se réorganise, un emplacement pris le reste.' },
    en: { t: 'Post-quantum ChainLock', d: 'The version of the [[chainlock|ChainLock]] now in preparation, designed to hold up against quantum computers. A certificate contains exactly 801 signatures: 267 from each of 3 groups of 400 seats, chosen out of 4. No activation height is set.', x: 'For each period, a Sentry prepares a key with 256 numbered slots. The schedule tells it which slot to use for each lock, and it writes the slot in its [[journal|journal]] before signing. Even if the chain reorganizes, a used slot stays used.' },
  },
  governance: {
    cat: 'sentries', isle: 'phares', status: 'mainnet', src: DOC + 'guides/governance#inspect-proposals-and-the-schedule',
    fr: { t: 'Gouvernance', d: 'Les Sentries votent pour financer des projets. Tous les 17 520 blocs, environ une fois par mois, un bloc spécial, le superbloc, crée les SYS des propositions retenues. Tout le monde peut proposer un projet : cela coûte 150 SYS, détruits aussitôt.' },
    en: { t: 'Governance', d: 'Sentries vote on which projects get funded. Every 17,520 blocks, about once a month, a special block, the superblock, creates the SYS that pay the approved proposals. Anyone can propose a project: it costs 150 SYS, burned at once.' },
  },

  // ---------- the Bitcoin anchor ----------
  btcprev: {
    cat: 'bitcoin', isle: 'ancre', status: 'integration', src: DOC + 'architecture/post-quantum#checkpoints-and-recovery',
    fr: { t: 'BTCPREV', d: 'Le hash du bloc Bitcoin que le mineur est en train de prolonger. Une fois la règle activée, Syscoin l’inscrira dans un de ses blocs sur dix, avant le minage. Un mineur peut mentir, donc les Sentries devront le vérifier.', x: 'Le minage fusionné ne suffit pas à croire ce hash : un mineur pourrait nommer un bloc que Bitcoin a écarté. Chaque [[sentry|Sentry]] regarde donc sa propre copie de Bitcoin avant de le certifier. Ce qui en sort s’appelle le [[btcc|repère Bitcoin]].' },
    en: { t: 'BTCPREV', d: 'The hash of the Bitcoin block the miner is building on. Once the rule is activated, Syscoin will write it into one block in every ten, before mining. A miner can lie, so Sentries will have to check it.', x: 'Merged mining is not enough to trust this hash: a miner could name a block that Bitcoin has set aside. So each [[sentry|Sentry]] looks at its own copy of Bitcoin before certifying it. What comes out is called the [[btcc|Bitcoin reference]].' },
  },
  btcc: {
    cat: 'bitcoin', isle: 'ancre', status: 'integration', src: DOC + 'architecture/post-quantum#checkpoints-and-recovery',
    fr: { t: 'BTCC, le repère Bitcoin', d: 'En intégration : le dernier bloc [[bitcoin|Bitcoin]] que les Sentries ont reconnu ensemble. Chacun compare [[btcprev|BTCPREV]] à sa propre vue de Bitcoin. S’il est bon, il signe AVANCER. S’il doute, il signe GARDER et l’ancien repère reste. Aucune hauteur d’activation n’est fixée.', x: 'Un nouveau repère n’arrive pas tout de suite. Un bloc sur dix, le bloc H, propose un hash Bitcoin. Les Sentries signent à partir du bloc H + 5. Le bloc H + 10 porte un reçu de 138 octets, et [[nevm|NEVM]] voit alors le repère, environ 25 minutes après. Un certificat en retard ne prend pas le bloc suivant : le reçu reste vide, et l’ancien repère sert encore. Par défaut, un Sentry garde l’ancien repère si le bloc Bitcoin proposé a plus de 36 blocs de retard, si Bitcoin n’a pas eu de bloc depuis 2 heures, ou si une branche rivale est à 2 blocs ou moins.' },
    en: { t: 'BTCC, the Bitcoin reference', d: 'In integration: the latest [[bitcoin|Bitcoin]] block that Sentries have recognized together. Each one compares [[btcprev|BTCPREV]] with its own view of Bitcoin. If it checks out, it signs ADVANCE. When in doubt, it signs KEEP and the previous reference stays. No activation height is set.', x: 'A new reference does not arrive at once. One block in every ten, block H, proposes a Bitcoin hash. Sentries sign from block H + 5. Block H + 10 carries a 138-byte receipt, and [[nevm|NEVM]] then sees the reference, about 25 minutes later. A late certificate does not catch the next block: the receipt stays empty, and the previous reference still serves. By default, a Sentry keeps the previous reference if the proposed Bitcoin block is more than 36 blocks behind, if Bitcoin has had no block for 2 hours, or if a rival branch is within 2 blocks.' },
  },

  // ---------- forks ----------
  work: {
    cat: 'core', isle: 'fourches', status: 'mainnet', src: DOC + 'architecture/core#what-survives-a-finality-outage',
    fr: { t: 'Travail cumulé', d: 'Tout le calcul dépensé pour fabriquer une branche. Au-dessus du dernier ChainLock, un nœud suit la branche valide qui en a le plus. Il pèse les branches, il ne les mesure pas : une branche plus courte peut gagner.' },
    en: { t: 'Cumulative work', d: 'All the computation spent on building a branch. Above the last ChainLock, a node follows the valid branch that has the most. It weighs branches, it does not measure them: a shorter branch can win.' },
  },
  reorg: {
    cat: 'core', isle: 'fourches', status: 'mainnet', src: DOC + 'architecture/core#live-chainlocks',
    fr: { t: 'Réorganisation', d: 'Deux blocs naissent presque en même temps et la chaîne fourche. Quand une branche prend l’avantage, le nœud défait ses derniers blocs et passe sur l’autre. Il ne recule jamais sous un [[chainlock|ChainLock]] qu’il applique.' },
    en: { t: 'Reorganization', d: 'Two blocks are born almost at once and the chain forks. When one branch gets ahead, the node undoes its last blocks and moves to the other. It never goes back below a [[chainlock|ChainLock]] it enforces.' },
  },

  // ---------- Core and NEVM ----------
  utxo: {
    cat: 'core', isle: 'jumeaux', status: 'mainnet', src: DOC + 'tech/tokens#why-put-an-asset-in-an-output',
    fr: { t: 'UTXO', d: 'Une pièce numérique sur Syscoin Core. Ton solde est la somme de tes pièces, comme dans un porte-monnaie. Payer fait fondre une pièce entière et en coule de nouvelles : une pour l’autre personne, une pour ta [[change|monnaie]].' },
    en: { t: 'UTXO', d: 'A digital coin on Syscoin Core. Your balance is the sum of your coins, as in a purse. Paying melts a whole coin and casts new ones: one for the other person, one for your [[change|change]].' },
  },
  change: {
    cat: 'core', isle: 'jumeaux', status: 'mainnet', src: CORE + 'src/consensus/tx_verify.cpp',
    fr: { t: 'Monnaie rendue', d: 'Tu dois 7 SYS et ta pièce en vaut 10 : tu te rends le reste dans une nouvelle pièce, moins les frais. Si tu oublies cette pièce, tout le reste part en frais. Un portefeuille s’en occupe pour toi.' },
    en: { t: 'Change', d: 'You owe 7 SYS and your coin is worth 10: you give yourself the rest in a new coin, minus the fee. Forget that coin and all the rest goes to fees. A wallet takes care of it for you.' },
  },
  contract: {
    cat: 'base', isle: 'jumeaux', status: 'timeless', src: DOC + 'intro/nutshell',
    fr: { t: 'Contrat intelligent', d: 'Un programme posé sur la blockchain qui applique une règle à la lettre, comme un distributeur automatique. Par exemple : « pas plus de 100 SYS par réservation ». Il applique aussi une règle mal écrite, sans discuter.' },
    en: { t: 'Smart contract', d: 'A program on the blockchain that applies a rule to the letter, like a vending machine. For example: “no more than 100 SYS per booking”. It will also apply a badly written rule, no questions asked.' },
  },
  nevm: {
    cat: 'core', isle: 'jumeaux', status: 'mainnet', src: DOC + 'reference/nevm#endpoints-and-wallet-settings',
    fr: { t: 'NEVM', d: 'Le côté [[contract|contrats]] de Syscoin, compatible avec les outils d’Ethereum. Chaque bloc Core porte l’empreinte d’un seul bloc NEVM, son jumeau, et les deux avancent ou reculent ensemble. Son numéro de réseau est 57.' },
    en: { t: 'NEVM', d: 'The [[contract|contract]] side of Syscoin, compatible with Ethereum tools. Each Core block carries the fingerprint of one NEVM block, its twin, and the two move forward or back together. Its chain ID is 57.' },
  },
  gas: {
    cat: 'core', isle: 'jumeaux', status: 'mainnet', src: DOC + 'architecture/modular-alignment#who-pays-for-the-shared-infrastructure',
    fr: { t: 'Gas', d: 'Le carburant des contrats : chaque opération en consomme un peu. Sur NEVM, il se paie en SYS. Les frais de base sont brûlés, et le pourboire va à l’adresse choisie par le producteur du bloc.' },
    en: { t: 'Gas', d: 'Fuel for contracts: every operation uses up a little. On NEVM you pay for it in SYS. The base fee is burned for good, and the tip goes to the address chosen by the block producer.' },
  },
  zdag: {
    cat: 'core', isle: 'jumeaux', status: 'mainnet', src: DOC + 'tech/z-dag',
    fr: { t: 'Z-DAG', d: 'Un avis rapide, avant tout bloc, sur un transfert de jeton côté Core. Ton nœud cherche une double dépense dans ce paiement et dans ceux dont il dépend. C’est un indice, pas une [[finality|finalité]], et il ne couvre pas les paiements en SYS.' },
    en: { t: 'Z-DAG', d: 'A quick opinion, before any block, on a token transfer on the Core side. Your node looks for a double spend in that payment and in those it depends on. It is a hint, not [[finality|finality]], and it does not cover payments in SYS.' },
  },
  tanenbaum: {
    cat: 'core', isle: 'jumeaux', status: 'testnet', src: DOC + 'intro/status#released-networks-and-public-records',
    fr: { t: 'Tanenbaum', d: 'Le terrain d’entraînement public de Syscoin, avec son propre Core et sa propre NEVM, numéro 5700. On y essaie un portefeuille ou un contrat avec des SYS de test. Une erreur n’y coûte rien de réel.' },
    en: { t: 'Tanenbaum', d: 'Syscoin’s public training ground, with its own Core and its own NEVM, chain ID 5700. You can try out a wallet or a contract there with test SYS. A mistake there costs nothing real.' },
  },

  // ---------- data and zkSYS ----------
  blob: {
    cat: 'core', isle: 'genesis', status: 'mainnet', src: DOC + 'architecture/data-availability#what-the-hash-commits-to',
    fr: { t: 'Blob', d: 'Un gros paquet d’octets publié sur Core, jusqu’à 2 Mio. Un bloc en accepte 32, soit 64 Mio. Core ne cherche pas à comprendre le contenu : il vérifie que les octets correspondent à l’empreinte annoncée.' },
    en: { t: 'Blob', d: 'A big packet of bytes published on Core, up to 2 MiB. A block accepts 32 of them, 64 MiB in total. Core does not try to understand the content: it checks that the bytes match the announced fingerprint.' },
  },
  poda: {
    cat: 'core', isle: 'genesis', status: 'mainnet', src: DOC + 'architecture/data-availability#retention-and-replay',
    fr: { t: 'PoDA', d: 'Un panneau d’affichage pour les [[blob|blobs]] : pendant les 2 premières heures, chaque nœud exige les octets complets. Il peut les effacer quand un [[chainlock|verrou]] couvre un bloc plus récent de plus de 6 heures. L’empreinte reste, mais pour relire il faut une archive.', x: 'Un lot est affiché à midi. Après 14 h, un nœud qui arrive ne réclame plus ses octets. Dès qu’un verrou porte sur un bloc daté d’après 18 h, chacun peut décrocher l’affiche. Le lendemain, tu demandes une copie à une archive et tu refais l’empreinte : un seul octet changé se verrait.' },
    en: { t: 'PoDA', d: 'A notice board for [[blob|blobs]]: for the first 2 hours, every node demands the full bytes. It can delete them once a [[chainlock|lock]] covers a block more than 6 hours newer. The fingerprint stays, but reading them again takes an archive.', x: 'A batch goes up on the board at noon. After 2 pm, a node that arrives no longer asks for its bytes. As soon as a lock falls on a block dated after 6 pm, anyone can take the notice down. The next day, you ask an archive for a copy and recompute the fingerprint: a single changed byte would show.' },
  },
  zksys: {
    cat: 'zksys', isle: 'genesis', status: 'testnet', src: DOC + 'architecture/zksys',
    fr: { t: 'zkSYS', d: 'Un système de chaînes d’applications compatibles Ethereum, branchées sur Syscoin. Elles exécutent les transactions de leur côté et publient leurs données sur Core. Aujourd’hui, on l’essaie sur un réseau de test, [[genesis|Genesis]].' },
    en: { t: 'zkSYS', d: 'A system of Ethereum-compatible application chains plugged into Syscoin. They run transactions on their side and publish their data on Core. Today you can try it on a test network, [[genesis|Genesis]].' },
  },
  edgechain: {
    cat: 'zksys', isle: 'genesis', status: 'testnet', src: DOC + 'architecture/zksys',
    fr: { t: 'Edgechain', d: 'Une chaîne de [[zksys|zkSYS]] qui fait tourner des applications à côté de Syscoin, comme un atelier voisin. Elle exécute les transactions, les range par lots et publie les données de chaque lot sur Core. Deux ateliers peuvent travailler en parallèle.' },
    en: { t: 'Edgechain', d: 'A [[zksys|zkSYS]] chain that runs applications next to Syscoin, like a workshop next door. It executes transactions, sorts them into batches and publishes each batch’s data on Core. Two workshops can work in parallel.' },
  },
  genesis: {
    cat: 'zksys', isle: 'genesis', status: 'testnet', src: DOC + 'reference/zksys#start-on-zksys-genesis',
    fr: { t: 'Genesis', d: 'Le réseau de test public de zkSYS, numéro 57057. On y essaie des applications avec des jetons de test. Les preuves observées sur ce réseau étaient factices : il montre l’exécution, pas encore le règlement par preuve.' },
    en: { t: 'Genesis', d: 'The public test network of zkSYS, chain ID 57057. You can try out applications there with test tokens. The proofs observed on this network were mocks: it shows execution, not yet settlement by proof.' },
  },
  sequencer: {
    cat: 'zksys', isle: 'genesis', status: 'testnet', src: DOC + 'architecture/zksys#sequencing-proving-and-recovery',
    fr: { t: 'Séquenceur', d: 'Le chef de gare d’une [[edgechain|Edgechain]] : il met les transactions dans l’ordre, les exécute et ferme les lots. S’il en laisse une à quai, elle attend. Fabriquer des preuves ne donne aucun pouvoir sur cet ordre.', x: 'Cent personnes appuient sur « Envoyer » au même instant. Le séquenceur choisit qui passe en premier et te répond tout de suite. Sa réponse est rapide, mais ce n’est pas la fin du voyage : il faut encore que le [[batch|lot]] soit réglé sur Syscoin, puis couvert par un [[chainlock|ChainLock]].' },
    en: { t: 'Sequencer', d: 'The stationmaster of an [[edgechain|Edgechain]]: it puts transactions in order, executes them and closes the batches. If it leaves one on the platform, that one waits. Making proofs gives no power over this order.', x: 'A hundred people press “Send” at the same moment. The sequencer decides who goes first and answers you right away. Its answer is quick, but the journey is not over: the [[batch|batch]] still has to be settled on Syscoin, then covered by a [[chainlock|ChainLock]].' },
  },
  batch: {
    cat: 'zksys', isle: 'genesis', status: 'testnet', src: DOC + 'architecture/zksys#follow-an-application-transaction',
    fr: { t: 'Lot (batch)', d: 'Un wagon de transactions traitées ensemble. L’Edgechain le ferme, publie ses données sur Core, puis attend son règlement : l’inscription du résultat sur Syscoin. Recevoir un reçu de l’application ne veut pas dire que le lot est réglé.' },
    en: { t: 'Batch', d: 'A wagon of transactions handled together. The Edgechain closes it, publishes its data on Core, then waits for settlement: the result being recorded on Syscoin. Getting a receipt from the app does not mean the batch is settled.' },
  },
  proof: {
    cat: 'zksys', isle: 'genesis', status: 'timeless', src: DOC + 'reference/glossary',
    fr: { t: 'Preuve de validité', d: 'Un fichier qui montre qu’un calcul a respecté ses règles. On contrôle le fichier au lieu de tout refaire. Le « zk » de zkSYS ne cache pas tes paiements : ici, la preuve garantit l’exactitude, pas le secret.' },
    en: { t: 'Validity proof', d: 'A file showing that a computation followed its rules. You check the file instead of redoing everything. The “zk” in zkSYS does not hide your payments: here the proof guarantees correctness, not secrecy.' },
  },
  prover: {
    cat: 'zksys', isle: 'genesis', status: 'integration', src: DOC + 'architecture/zksys#sequencing-proving-and-recovery',
    fr: { t: 'Prouveur', d: 'Une machine qui fabrique les [[proof|preuves]]. Exemple de la documentation : un lot arrive chaque seconde et une preuve en prend deux, donc il faut deux prouveurs pour suivre. Le règlement, lui, avance toujours dans l’ordre des lots.' },
    en: { t: 'Prover', d: 'A machine that makes [[proof|proofs]]. Example from the documentation: a batch arrives every second and a proof takes two, so it takes two provers to keep up. Settlement still moves in batch order.' },
  },
  gkrwhir: {
    cat: 'zksys', isle: 'genesis', status: 'integration', src: DOC + 'architecture/zksys#how-direct-verification-works',
    fr: { t: 'GKR et WHIR', d: 'En intégration : les deux outils de la [[proof|preuve]] que Core devra vérifier. GKR ramène un énorme calcul à des contrôles sur ses couches, l’une après l’autre. WHIR contrôle les formules qui décrivent ce calcul, fixées d’avance avec de simples [[hash|hash]].', x: 'Celui qui vérifie ne refait pas le calcul : il pose des questions imprévisibles, et un résultat faux a très peu de chances d’y survivre. Mesure publiée pour 320 transferts : 23,6 secondes à une carte RTX 5090 pour fabriquer la preuve, environ 4 millièmes de seconde pour la vérifier. Elle pèse environ 1,3 Mo.' },
    en: { t: 'GKR and WHIR', d: 'In integration: the two tools behind the [[proof|proof]] that Core will have to verify. GKR reduces a huge computation to checks on its layers, one after another. WHIR checks the formulas that describe that computation, fixed in advance with plain [[hash|hashes]].', x: 'The verifier does not redo the computation: it asks unpredictable questions, and a false result has very little chance of surviving them. Published measurement for 320 transfers: 23.6 seconds for an RTX 5090 card to make the proof, about 4 thousandths of a second to check it. It weighs about 1.3 MB.' },
  },
  receipt67: {
    cat: 'zksys', isle: 'genesis', status: 'integration', src: DOC + 'architecture/native-proofs#what-nevm-verifies',
    fr: { t: 'Reçu 0x67', d: 'En intégration : quand Core vérifie une [[proof|preuve]], il en garde un reçu de 33 octets. Sur [[nevm|NEVM]], un contrat calcule lui-même le numéro attendu et interroge l’adresse 0x67. Elle rend ce numéro si Core a vérifié la preuve, et zéro sinon.', x: 'Notre paiement est dans le [[batch|lot]] 24. La preuve du lot 25 est prête, et parfaitement valide. Mais le numéro vient de l’empreinte du lot : celui du lot 24 reste introuvable, donc le contrat ne le règle pas. Il attend la bonne preuve.' },
    en: { t: 'Receipt 0x67', d: 'In integration: when Core verifies a [[proof|proof]], it keeps a 33-byte receipt of it. On [[nevm|NEVM]], a contract computes the number it expects and queries address 0x67. It returns that number if Core verified the proof, and zero otherwise.', x: 'Our payment is in [[batch|batch]] 24. The proof of batch 25 is ready, and perfectly valid. But the number comes from the fingerprint of the batch: the one for batch 24 is nowhere to be found, so the contract does not settle it. It waits for the right proof.' },
  },
  gastank: {
    cat: 'zksys', isle: 'genesis', status: 'integration', src: DOC + 'architecture/zksys#paying-execution-fees',
    fr: { t: 'Gas Tank', d: 'Un réservoir pour prépayer ses frais en zkSYS, un jeton distinct du SYS. Soit il couvre toute la réserve de frais, soit c’est le SYS qui paie : jamais un mélange. C’est une conception de référence, pas un service ouvert sur le mainnet.' },
    en: { t: 'Gas Tank', d: 'A tank for prepaying fees in zkSYS, a token separate from SYS. Either it covers the whole fee reserve, or SYS pays: never a mix. This is a reference design, not a service open on mainnet.' },
  },

  // ---------- wallets and keys ----------
  pali: {
    cat: 'pali', isle: 'pali', status: 'mainnet', src: PALI + 'start-here/what-is-pali.md',
    fr: { t: 'Pali', d: 'Le portefeuille officiel de Syscoin. Il réunit les pièces [[utxo|UTXO]] (Core, Bitcoin) et les comptes de type Ethereum ([[nevm|NEVM]], ou Rollux, un réseau relié à Syscoin) dans la même application. Aucune copie de tes clés ne part sur un serveur.' },
    en: { t: 'Pali', d: 'The official Syscoin wallet. It brings together [[utxo|UTXO]] coins (Core, Bitcoin) and Ethereum-style accounts ([[nevm|NEVM]], or Rollux, a network connected to Syscoin) in one app. No copy of your keys goes to a server.' },
  },
  keys: {
    cat: 'pali', isle: 'pali', status: 'timeless', src: PALI + 'users/post-quantum-signer.md#what-changes-for-users',
    fr: { t: 'Clé privée, clé publique', d: 'Deux nombres liés. La clé privée, ou clé secrète, signe tes paiements. La clé publique permet à tout le monde de contrôler la signature. Qui obtient ta clé privée peut payer à ta place : ne la donne à personne.' },
    en: { t: 'Private key, public key', d: 'Two linked numbers. The private key, or secret key, signs your payments. The public key lets anyone check the signature. Whoever gets your private key can pay in your place: never give it to anyone.' },
  },
  seed: {
    cat: 'pali', isle: 'pali', status: 'mainnet', src: PALI + 'users/recovery-and-backups.md#seed-phrase-backup',
    fr: { t: 'Phrase de récupération', d: 'Une suite de mots qui recrée tes [[keys|clés]] sur un nouvel appareil. Écris-la et garde-la hors ligne. Qui la lit contrôle les comptes qui en dépendent, et si tu la perds, Pali ne peut pas la retrouver.' },
    en: { t: 'Recovery phrase', d: 'A series of words that recreates your [[keys|keys]] on a new device. Write it down and keep it offline. Whoever reads it controls the accounts that depend on it, and if you lose it, Pali cannot find it for you.' },
  },
  eoa: {
    cat: 'pali', isle: 'pali', status: 'mainnet', src: DOC + 'intro/status#released-networks-and-public-records',
    fr: { t: 'Compte ordinaire (EOA)', d: 'Un compte NEVM commandé par une seule clé, toujours la même. Il signe avec secp256k1, la courbe de Bitcoin et d’Ethereum. Dès le premier paiement, sa clé publique est visible et le reste : c’est elle qu’une machine quantique viserait.' },
    en: { t: 'Ordinary account (EOA)', d: 'An NEVM account run by a single key, always the same one. It signs with secp256k1, the curve of Bitcoin and Ethereum. From the first payment on, its public key is visible and stays so: that is what a quantum machine would aim at.' },
  },
  shor: {
    cat: 'pali', isle: 'pali', status: 'timeless', src: PALI + 'users/post-quantum-signer.md#why-pali-is-adding-this',
    fr: { t: 'Algorithme de Shor', d: 'Une méthode connue qui, sur un ordinateur quantique assez puissant, remonterait d’une clé publique à la clé privée. Une telle machine n’existe pas aujourd’hui. Mieux vaut changer les serrures avant qu’elle arrive.' },
    en: { t: 'Shor’s algorithm', d: 'A known method that, on a powerful enough quantum computer, would work back from a public key to the private key. No such machine exists today. Better to change the locks before it arrives.' },
  },
  shrincs: {
    cat: 'pali', isle: 'pali', status: 'integration', src: DOC + 'architecture/post-quantum#signature-sizes-and-verification-time',
    fr: { t: 'SHRINCS', d: 'En intégration : une signature construite seulement avec des [[hash|hash]], hors de portée de l’[[shor|algorithme de Shor]]. En forme compacte, dès 548 octets, une clé ne signe qu’un petit nombre de fois, et un [[journal|journal]] tient le compte. La forme de secours se passe de compte, mais pèse 5 777 octets.', x: 'Dans [[pali|Pali]], chaque clé d’un [[frame|compte Frame]] a trois emplacements compacts : 548, 564, puis 580 octets. Un paiement réussi installe une clé neuve, avec trois emplacements neufs. Les deux derniers servent donc surtout quand un essai a échoué. S’ils sont tous pris, Pali signe avec 5 777 octets.' },
    en: { t: 'SHRINCS', d: 'In integration: a signature built only from [[hash|hashes]], so out of reach of [[shor|Shor’s algorithm]]. In the compact form, from 548 bytes, a key signs only a small number of times, and a [[journal|journal]] keeps count. The fallback form needs no counting but weighs 5,777 bytes.', x: 'In [[pali|Pali]], each key of a [[frame|Frame account]] has three compact slots: 548, 564, then 580 bytes. A successful payment installs a fresh key with three fresh slots. The last two are therefore mostly for when an attempt failed. Once all are used, Pali signs with 5,777 bytes.' },
  },
  journal: {
    cat: 'pali', isle: 'pali', status: 'integration', src: DOC + 'architecture/post-quantum#restarting-and-restoring-a-signer',
    fr: { t: 'Journal des signatures', d: 'En intégration : le carnet où sont notés les emplacements [[shrincs|SHRINCS]] déjà pris. On écrit d’abord, on signe ensuite. Un emplacement ne sert qu’une fois : s’il signait deux messages différents, un observateur pourrait en tirer de fausses signatures.', x: 'Le journal ne doit jamais revenir en arrière. Une vieille copie du portefeuille croirait libre un emplacement déjà utilisé, et le reprendrait. Un paiement annulé ne le rend pas non plus. Ta [[seed|phrase de récupération]] ne contient pas ce journal : le portefeuille qu’elle recrée signe donc avec la forme de 5 777 octets, plus lourde mais sans ce risque.' },
    en: { t: 'Signature journal', d: 'In integration: the notebook that records which [[shrincs|SHRINCS]] slots are already used. Write first, sign after. A slot is good for one signature only: if it signed two different messages, an observer could use them to forge signatures.', x: 'The journal must never go backwards. An old copy of the wallet would believe a used slot is free, and take it again. A cancelled payment does not give it back either. Your [[seed|recovery phrase]] does not hold this journal: the wallet it recreates therefore signs with the 5,777-byte form, heavier but free of that risk.' },
  },
  frame: {
    cat: 'pali', isle: 'pali', status: 'integration', src: DOC + 'architecture/zksys#wallets-and-post-quantum-account-authorization',
    fr: { t: 'Compte Frame', d: 'Un compte dont la serrure change à chaque transaction autorisée, alors que l’adresse reste la même. C’est un compte neuf : pour quitter ton compte ordinaire, il faudra envoyer tes fonds vers cette nouvelle adresse. En intégration sur zkSYS, prévu pour NEVM.' },
    en: { t: 'Frame account', d: 'An account whose lock changes with every authorized transaction, while the address stays the same. It is a new account: to leave your ordinary one, you will have to send your funds to this new address. In integration on zkSYS, planned for NEVM.' },
  },
  protected: {
    cat: 'pali', isle: 'pali', status: 'integration', src: DOC + 'architecture/zksys#protected-payment',
    fr: { t: 'Mode Protégé', d: 'En intégration : un [[frame|compte Frame]] où payer demande toujours deux clés. Avec un délai, le paiement attend d’abord dans une file. Ensuite, seul ce paiement exact peut partir : 1 SYS pour Alice ne devient pas 2, même si les deux clés signent. En payant, le compte remplace les deux clés.' },
    en: { t: 'Protected mode', d: 'In integration: a [[frame|Frame account]] where paying always takes two keys. With a delay, the payment first waits in a queue. After that, only that exact payment can leave: 1 SYS to Alice does not become 2, even if both keys sign. When it pays, the account replaces both keys.' },
  },
  guardian: {
    cat: 'pali', isle: 'pali', status: 'integration', src: DOC + 'architecture/zksys#guardian-recovery',
    fr: { t: 'Gardien', d: 'En intégration : un contact choisi à l’avance, qui peut proposer de nouvelles clés pour la même adresse si tu en perds une. Une attente te laisse le temps de refuser. En mode « Gardien seul », il finit sans ta signature : pratique si tu as tout perdu, risqué s’il te trahit.' },
    en: { t: 'Guardian', d: 'In integration: a contact chosen in advance, who can propose new keys for the same address if you lose one. A waiting period gives you time to refuse. In “Guardian alone” mode, they finish without your signature: handy if you lost everything, risky if they betray you.' },
  },

  // ---------- the whole story ----------
  agent: {
    cat: 'base', isle: 'observatoire', status: 'timeless', src: DOC + 'intro/nutshell#follow-the-payment',
    fr: { t: 'Agent', d: 'Un programme qui agit à ta place, par exemple pour réserver un télescope. Tu lui confies un droit limité, pas toute ta bourse. Avec une limite de 100 SYS, le [[contract|contrat]] paie une heure à 80 SYS et refuse celle à 120.' },
    en: { t: 'Agent', d: 'A program that acts on your behalf, for example to book a telescope. You give it a limited right, not your whole purse. With a limit of 100 SYS, the [[contract|contract]] pays for an hour at 80 SYS and refuses one at 120.' },
  },
  // ---------- checking for real, and what lies next to the eight islands ----------
  verify: {
    cat: 'core', isle: 'phares', status: 'mainnet', src: CORE + 'src/rpc/blockchain.cpp',
    fr: { t: 'Vérifier soi-même', d: 'Avec ton propre nœud Core, deux commandes suffisent pour un paiement reçu. « gettransaction » donne l’adresse, le montant et le bloc. « getblockheader » dit si ce bloc est couvert par un [[chainlock|ChainLock]] : la ligne « chainlock » doit valoir « true ».' },
    en: { t: 'Checking it yourself', d: 'With your own Core node, two commands are enough for a payment you received. “gettransaction” gives the address, the amount and the block. “getblockheader” says whether that block is covered by a [[chainlock|ChainLock]]: the “chainlock” line must read “true”.' },
  },
  newnode: {
    cat: 'core', isle: 'genesis', status: 'mainnet', src: DOC + 'architecture/data-availability#retention-and-replay',
    fr: { t: 'Le nœud qui arrive', d: 'Un nouveau nœud rattrape toute l’histoire sans les vieux [[blob|blobs]], effacés depuis longtemps : leur empreinte lui suffit. Pour les blocs de moins de 2 heures, il réclame les octets complets. La version en intégration exigera en plus qu’un [[chainlock|ChainLock]] couvre les vieux blocs.' },
    en: { t: 'The newcomer node', d: 'A new node catches up with the whole history without the old [[blob|blobs]], long since deleted: their fingerprint is enough. For blocks under 2 hours old, it demands the full bytes. The version in integration will also require a [[chainlock|ChainLock]] covering the old blocks.' },
  },
  sampling: {
    cat: 'core', isle: 'genesis', status: 'mainnet', src: DOC + 'architecture/comparison#how-networks-publish-rollup-data',
    fr: { t: 'Tout lire ou échantillonner', d: 'Un nœud Syscoin en direct reçoit chaque [[blob|blob]] en entier et refait son empreinte. Un nœud Ethereum contrôle des morceaux choisis, une méthode appelée PeerDAS : moins de données à recevoir, mais il faut en réunir assez pour tout relire. Deux compromis différents.' },
    en: { t: 'Read it all, or sample', d: 'A live Syscoin node receives each [[blob|blob]] whole and recomputes its fingerprint. An Ethereum node checks chosen pieces, a method called PeerDAS: less data to receive, but enough of them must be gathered to read everything. Two different trade-offs.' },
  },
  interop: {
    cat: 'zksys', isle: 'genesis', status: 'integration', src: DOC + 'architecture/zksys#sequencing-proving-and-recovery',
    fr: { t: 'Message entre chaînes', d: 'Un marché sur une [[edgechain|Edgechain]], un coffre sur une autre. Le coffre ne s’ouvre que si le message vient du bon marché, pour la bonne commande, et s’appuie sur un règlement accepté. Le reçu de départ ne prouve pas l’arrivée.' },
    en: { t: 'Message between chains', d: 'A market on one [[edgechain|Edgechain]], a vault on another. The vault opens only if the message comes from the right market, for the right order, and rests on an accepted settlement. The receipt on departure does not prove arrival.' },
  },
  zktoken: {
    cat: 'zksys', isle: 'genesis', status: 'integration', src: DOC + 'architecture/modular-alignment#tapering-issuance-and-optional-gas-use',
    fr: { t: 'Le jeton zkSYS', d: 'Conception de référence, à ne pas confondre avec le SYS. Il part de zéro et ne dépassera pas 210 millions. Un calendrier en réserve une part à qui dépose du SYS dans le coffre ou tient un [[sentry|Sentry]] éligible. Garder du SYS dans son portefeuille n’en donne pas.' },
    en: { t: 'The zkSYS token', d: 'A reference design, not to be confused with SYS. It starts from zero and is capped at 210 million. A schedule reserves a share for those who deposit SYS in the vault or run an eligible [[sentry|Sentry]]. Keeping SYS in a wallet earns none.' },
  },
  service: {
    cat: 'zksys', isle: 'genesis', status: 'integration', src: DOC + 'architecture/modular-alignment#who-gets-paid-for-a-proved-batch',
    fr: { t: 'Bonus de preuve', d: 'Conception de référence : un Sentry installé depuis environ un an peut se porter volontaire pour fabriquer des [[proof|preuves]]. Son bonus en zkSYS suit les tâches acceptées et ne crée aucun SYS. L’application, elle, paie en SYS la publication et le règlement.' },
    en: { t: 'Proving bonus', d: 'Reference design: a Sentry in place for about a year can volunteer to make [[proof|proofs]]. Its bonus, in zkSYS, follows the tasks accepted and creates no SYS. The app itself pays in SYS for publication and settlement.' },
  },
  p2mr: {
    cat: 'pali', isle: 'pali', status: 'integration', src: DOC + 'architecture/post-quantum#native-spending',
    fr: { t: 'Pièce post-quantique', d: 'En intégration, côté Core : la pièce que tu reçois ne montre qu’une empreinte. Ta clé publique apparaît seulement quand tu dépenses, avec une signature [[shrincs|SHRINCS]]. Ta [[change|monnaie]] peut repartir sous une empreinte neuve.' },
    en: { t: 'Post-quantum coin', d: 'In integration, on the Core side: the coin you receive shows nothing but a fingerprint. Your public key appears only when you spend, with a [[shrincs|SHRINCS]] signature. Your [[change|change]] can leave under a fresh fingerprint.' },
  },
  mandate: {
    cat: 'base', isle: 'observatoire', status: 'timeless', src: DOC + 'intro/human-and-ai',
    fr: { t: 'Plafond ou budget', d: 'Cent SYS au plus par réservation : c’est une limite par demande. Dix demandes peuvent donc coûter 1 000 SYS. Pour borner le total, le [[contract|contrat]] doit tenir un budget commun et le diminuer à chaque achat. Une autorisation doit aussi pouvoir expirer et se retirer.' },
    en: { t: 'Cap or budget', d: 'At most 100 SYS per booking: that is a limit on each request. Ten requests can still cost 1,000 SYS. To bound the total, the [[contract|contract]] must keep a shared budget and lower it with every purchase. A permission must also be able to expire and be withdrawn.' },
  },
  beyond: {
    cat: 'base', isle: 'observatoire', status: 'timeless', src: DOC + 'intro/human-and-ai',
    fr: { t: 'Ce qu’une preuve ne dit pas', d: 'Une réservation finale montre que l’heure est réservée et payée. Elle ne montre pas que le télescope a tourné : pour cela, on lit ses journaux et la carte publiée. Et si l’heure est annulée, le remboursement est un nouveau paiement, l’ancien reste écrit.' },
    en: { t: 'What a proof does not say', d: 'A final booking shows that the hour is reserved and paid for. It does not show that the telescope ran: for that, you read its logs and the published map. And if the hour is cancelled, the refund is a new payment, the old one stays written.' },
  },
  firstcome: {
    cat: 'base', isle: 'observatoire', status: 'timeless', src: DOC + 'reference/glossary',
    fr: { t: 'Prendre date', d: 'Publie l’[[commitment|empreinte]] de ton travail avant de le montrer. Une fois ce bloc final, tout le monde peut contrôler que tu avais déjà ce fichier. Cela date le fichier, au bloc près. Cela ne dit pas qui a eu l’idée.' },
    en: { t: 'Dating your work', d: 'Publish the [[commitment|fingerprint]] of your work before showing it. Once that block is final, anyone can check that you already had this file. It dates the file, to the block. It does not say who had the idea.' },
  },
};

/** Facts collected while flying: two per island, each adds something the glossary does not say. */
export const SHARDS = [
  { id: 's1', at: 'forge', src: CORE + 'src/kernel/chainparams.cpp', fr: 'La toute première transaction de la chaîne Syscoin actuelle copie celle de Bitcoin, avec son titre du Times du 3 janvier 2009. Le bloc qui la porte, lui, est daté du 3 juin 2019.', en: 'The very first transaction of the current Syscoin chain copies Bitcoin’s, including its Times headline of January 3, 2009. The block that carries it is dated June 3, 2019.' },
  { id: 's2', at: 'forge', src: DOC + 'architecture/bitcoin-bridge#inspect-a-tag-in-a-bitcoin-block', fr: 'Ouvre les blocs Bitcoin 976 621 et 976 623 : leur coinbase porte une étiquette sys. Les deux nomment le même ancêtre Syscoin, le bloc 2 345 720.', en: 'Open Bitcoin blocks 976,621 and 976,623: their coinbases carry a sys tag. Both name the same Syscoin ancestor, block 2,345,720.' },
  { id: 's3', at: 'phares', src: DOC + 'architecture/post-quantum#what-a-full-node-verifies', fr: 'En intégration : un vote post-quantique complet pèse 1 220 octets. Avec 801 votes, un ChainLock approche le million d’octets. Vérifier une signature prend environ 17 millionièmes de seconde.', en: 'In integration: a full post-quantum vote weighs 1,220 bytes. With 801 votes, a ChainLock comes close to a million bytes. Checking one signature takes about 17 millionths of a second.' },
  { id: 's4', at: 'phares', src: CORE + 'src/evo/deterministicmns.cpp', fr: 'Un nouveau Sentry patiente avant d’entrer dans un groupe : deux blocs par Sentry valide déjà inscrit. Cela décourage ceux qui se fabriqueraient une identité pour gagner le tirage.', en: 'A new Sentry waits before joining a group: two blocks for every valid Sentry already registered. That discourages anyone from crafting an identity just to win the draw.' },
  { id: 's5', at: 'ancre', src: CORE + 'doc/BTC-header-backend.md', fr: 'En intégration : pour surveiller Bitcoin, un Sentry pourra se contenter des en-têtes de blocs. À 80 octets chacun, une année entière de Bitcoin tient dans environ 4 Mo.', en: 'In integration: to watch Bitcoin, a Sentry will be able to make do with block headers. At 80 bytes each, a whole year of Bitcoin fits in about 4 MB.' },
  { id: 's6', at: 'ancre', src: DOC + 'architecture/bitcoin-bridge#detecting-a-fork-versus-choosing-one', fr: 'En recherche : un pont BTC pourrait bloquer un retrait quand deux étiquettes sys se contredisent. Un seul mineur participant et honnête suffirait à donner l’alerte, si son étiquette entre à temps dans les blocs Bitcoin examinés.', en: 'Still research: a BTC bridge could block a withdrawal when two sys tags contradict each other. A single honest participating miner would be enough to raise the alarm, if its tag lands in time in the Bitcoin blocks being examined.' },
  { id: 's7', at: 'fourches', src: CORE + 'src/node/blockstorage.cpp', fr: 'À travail égal, un nœud garde simplement le bloc arrivé le premier. Deux nœuds honnêtes peuvent donc suivre deux branches différentes pendant un moment, sans que personne ne triche.', en: 'With equal work, a node simply keeps the block that arrived first. Two honest nodes can therefore follow two different branches for a while, with nobody cheating.' },
  { id: 's8', at: 'fourches', src: CORE + 'src/kernel/chainparams.cpp', fr: 'Syscoin recalcule sa difficulté tous les 144 blocs, environ toutes les 6 heures. Bitcoin attend 2 016 blocs, soit environ deux semaines.', en: 'Syscoin recalculates its difficulty every 144 blocks, about every 6 hours. Bitcoin waits 2,016 blocks, about two weeks.' },
  { id: 's9', at: 'jumeaux', src: CORE + 'src/services/rpc/nevmrpc.cpp', fr: 'Prends la hauteur d’un bloc Core et retire 1 317 499 : tu obtiens celle de son jumeau NEVM. Les deux montent au même pas depuis le bloc Core 1 317 500.', en: 'Take the height of a Core block and subtract 1,317,499: you get the height of its NEVM twin. Both have climbed in step since Core block 1,317,500.' },
  { id: 's10', at: 'jumeaux', src: CORE + 'src/primitives/transaction.h', fr: 'Chaque bloc Core porte trois empreintes de son jumeau NEVM : le bloc, ses transactions, leurs reçus. Cela fait 96 octets, que le bloc contienne un seul paiement ou des centaines.', en: 'Each Core block carries three fingerprints of its NEVM twin: the block, its transactions, their receipts. That is 96 bytes, whether the block holds one payment or hundreds.' },
  { id: 's11', at: 'genesis', src: DOC + 'architecture/native-proofs#what-has-been-measured', fr: 'En intégration, mesure publiée : prouver 320 transferts a pris 23,6 secondes à une carte RTX 5090. Vérifier la preuve a pris environ 4 millièmes de seconde, plus de 5 000 fois moins.', en: 'In integration, published measurement: proving 320 transfers took an RTX 5090 card 23.6 seconds. Checking the proof took about 4 thousandths of a second, over 5,000 times faster.' },
  { id: 's12', at: 'genesis', src: DOC + 'architecture/design-tradeoffs#what-the-da-budget-looks-like', fr: 'Même si chaque bloc était rempli de 64 Mio de blobs, en recevoir une copie demanderait environ 3,6 Mbit/s en moyenne. C’est l’ordre de grandeur d’une vidéo en HD.', en: 'Even if every block were filled with 64 MiB of blobs, receiving one copy would take about 3.6 Mbit/s on average. That is in the range of an HD video stream.' },
  { id: 's13', at: 'pali', src: DOC + 'architecture/zksys#what-reaches-core', fr: 'En intégration : dans un test, 1 000 échanges ont reçu de petites signatures (548 octets), puis de grandes (5 777 octets). Les données destinées à Core pesaient 120 431 octets dans les deux cas : elles ne contiennent pas les signatures.', en: 'In integration: in one test, 1,000 swaps got small signatures (548 bytes), then large ones (5,777 bytes). The data meant for Core weighed 120,431 bytes in both cases: it does not contain the signatures.' },
  { id: 's14', at: 'pali', src: DOC + 'architecture/post-quantum#security-levels', fr: 'Combien d’essais pour retrouver au hasard une clé cachée derrière une empreinte de 256 bits ? Avec un ordinateur classique, un nombre à 78 chiffres.', en: 'How many tries to find by chance a key hidden behind a 256-bit fingerprint? With a classical computer, a number with 78 digits.' },
  { id: 's15', at: 'observatoire', src: 'https://github.com/syscoin/sys-docs/blob/master/static/img/genesis-settlement-trace.webp', fr: 'Le 18 novembre 2026, un lot du testnet Genesis a été chronométré. Entre le reçu de l’application et l’exécution sur NEVM, il s’est écoulé 22 minutes et 37 secondes, avec une preuve factice.', en: 'On November 18, 2026, one batch on the Genesis testnet was timed. From the app’s receipt to its execution on NEVM, 22 minutes and 37 seconds went by, with a mock proof.' },
  { id: 's16', at: 'observatoire', src: DOC + 'intro/human-and-ai#verification-across-distance', fr: 'Expérience de pensée tirée de la documentation : Mars gère un bien sur place, et la Terre vérifie la preuve quand elle arrive. Le signal met des minutes à faire le trajet.', en: 'A thought experiment from the documentation: Mars manages an asset locally, and Earth checks the proof when it arrives. The signal takes minutes to make the trip.' },
];

// French typography: a line never breaks inside a number or before : ; ! ? » %
const nb = s => s.replace(/(\d) (?=\d{3}(?!\d))/g, '$1\u00a0').replace(/ (?=[:;!?»%])/g, '\u00a0').replace(/« /g, '«\u00a0').replace(/(\d) (?=(?:SYS|Mio|Mo|octets|min|h|janvier|juin|novembre)(?![\wà-ÿ]))/g, '$1\u00a0');
for (const e of Object.values(CODEX)) for (const k of ['t', 'd', 'x']) if (e.fr[k]) e.fr[k] = nb(e.fr[k]);
for (const s of SHARDS) s.fr = nb(s.fr);
