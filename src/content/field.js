// "For real": small checks a player can do outside the game, and where to see the same idea on another community site.
// Every command is read-only. Sources: public Syscoin docs. lvl 1: a browser is enough, 2: a terminal, 3: your own node.
// url: the page to open, more: other pages that belong to the same check.
const DOC = 'https://docs.syscoin.org/docs/';

export const FIELD = [
  { id: 'systag', terms: ['tag', 'auxpow', 'coinbase', 'bitcoin'], isle: 'forge', lvl: 1, status: 'mainnet', src: DOC + 'architecture/bitcoin-bridge#inspect-a-tag-in-a-bitcoin-block', url: 'https://mempool.space/tx/76423b124f5fb4046e9d93d84ec339fcbabc2ac6f178842c5765bf1c31bbd506',
    more: [{ url: 'https://mempool.space/tx/b4bb215ab48d38474cfa84fa6d89d459ebd2fb3675d2f9cea89939f2fd0dd735', fr: 'Le bloc 976 623 porte la même étiquette', en: 'Block 976,623 carries the same tag' }],
    fr: { t: 'Trouve Syscoin dans Bitcoin', d: 'Ouvre la première transaction du bloc Bitcoin 976 621, sa [[coinbase|coinbase]], et déplie ses détails. Cherche les sorties OP_RETURN : elles ne paient personne, elles portent un message.', see: 'Une sortie qui commence par 6a27737973 : 737973 veut dire « sys ». C’est notre étiquette de 39 octets. La suite est l’empreinte d’un bloc Syscoin et son numéro, 2 345 720, mais écrits à l’envers : tu ne les reconnaîtras pas à l’œil.' },
    en: { t: 'Find Syscoin inside Bitcoin', d: 'Open the first transaction of Bitcoin block 976,621, its [[coinbase|coinbase]], and unfold its details. Look for the OP_RETURN outputs: they pay nobody, they carry a message.', see: 'An output that starts with 6a27737973: 737973 means “sys”. This is our 39-byte tag. The rest is the fingerprint of a Syscoin block and its number, 2,345,720, but written backwards, so you won’t recognize them by eye.' } },
  { id: 'votes', terms: ['sentry', 'governance'], isle: 'phares', lvl: 1, status: 'mainnet', src: DOC + 'guides/governance#inspect-proposals-and-the-schedule', url: 'https://sysnode.info/governance',
    fr: { t: 'Lis les votes du mois', d: 'Parcours les propositions soumises au vote des personnes qui tiennent les [[sentry|Sentries]].', see: 'Le montant demandé, les votes pour et contre, et la date du prochain superbloc : le bloc qui paie les propositions retenues, environ une fois par mois.' },
    en: { t: 'Read this month’s votes', d: 'Browse the proposals that the people who run the [[sentry|Sentries]] vote on.', see: 'The amount asked for, the votes for and against, and the date of the next superblock: the block that pays the approved proposals, about once a month.' } },
  { id: 'depth', terms: ['work', 'block'], isle: 'fourches', lvl: 1, status: 'mainnet', src: DOC + 'governance/dynamic-governance#follow-a-public-payout', url: 'https://blockbook.syscoin.org/tx/8fd680c0a6e510ea9bb5777c467081fc343b9d9b66c0c295a0a3f8bb37f24322',
    fr: { t: 'Regarde un paiement s’enfoncer', d: 'Ouvre un paiement du bloc Syscoin 2 330 160 dans l’explorateur, un site qui lit la chaîne pour toi. Ce bloc a versé 4 350 000 SYS à un projet choisi par les personnes qui tiennent les [[sentry|Sentries]].', see: 'Son nombre de confirmations : un de plus pour chaque bloc posé par-dessus, toutes les 2 min 30 environ. Reviens plus tard, il aura grandi. Pour vérifier sans croire un site, il faut ton propre nœud.' },
    en: { t: 'Watch a payment sink deeper', d: 'Open a payment from Syscoin block 2,330,160 in the explorer, a site that reads the chain for you. That block paid 4,350,000 SYS to a project chosen by the people who run the [[sentry|Sentries]].', see: 'Its number of confirmations: one more for every block laid on top, about every 2 min 30. Come back later and it will have grown. To check without trusting a site, you need your own node.' } },
  { id: 'twins', terms: ['nevm'], isle: 'jumeaux', lvl: 1, status: 'mainnet', src: 'https://github.com/syscoin/syscoin/blob/master/src/services/rpc/nevmrpc.cpp', url: 'https://blockbook.syscoin.org',
    more: [{ url: 'https://explorer.syscoin.org', fr: 'L’explorateur de NEVM', en: 'The NEVM explorer' }],
    fr: { t: 'Compare les blocs jumeaux', d: 'Ouvre les deux explorateurs publics, celui de Core et celui de [[nevm|NEVM]]. Note le numéro du dernier bloc dans chacun.', see: 'Retire 1 317 499 au numéro de Core : tu trouves celui de son jumeau sur NEVM. Un ou deux blocs d’écart, c’est normal : chaque site a son propre retard.' },
    en: { t: 'Compare the twin blocks', d: 'Open the two public explorers, one for Core and one for [[nevm|NEVM]]. Note the number of the latest block in each.', see: 'Subtract 1,317,499 from the Core number: you get the number of its twin on NEVM. A block or two of difference is normal, since each site has its own lag.' } },
  { id: 'genesis', terms: ['genesis', 'batch', 'zksys'], isle: 'genesis', lvl: 1, status: 'testnet', src: DOC + 'reference/zksys#start-on-zksys-genesis', url: 'https://explorer-zk.tanenbaum.io',
    fr: { t: 'Regarde Genesis travailler', d: 'Ouvre l’explorateur du réseau d’essai de zkSYS et choisis une transaction.', see: 'Son état et son numéro de bloc : l’application a traité la demande. Ce reçu ne dit pas, à lui seul, si le [[batch|lot]] est réglé sur Syscoin.' },
    en: { t: 'Watch Genesis at work', d: 'Open the explorer of the zkSYS test network and pick a transaction.', see: 'Its status and its block number: the application handled the request. On its own, this receipt doesn’t say whether the [[batch|batch]] is settled on Syscoin.' } },
  { id: 'pali', terms: ['pali', 'tanenbaum', 'seed'], isle: 'pali', lvl: 1, status: 'testnet', src: DOC + 'guides/nevm/wallet-setup#fund-your-account', url: 'https://paliwallet.com',
    more: [{ url: 'https://support.syscoin.org/t/how-to-get-a-syscoin-faucet/876', fr: 'Le robinet de SYS d’essai (en anglais)', en: 'The test SYS faucet' }],
    fr: { t: 'Essaie Pali sans risque', d: 'Installe Pali depuis son site officiel et choisis le réseau d’essai [[tanenbaum|Tanenbaum]], numéro 5700. Demande ensuite des SYS d’essai au robinet de la communauté : donne seulement ton adresse publique, celle qui commence par 0x.', see: 'Ton solde est à zéro, puis les SYS d’essai arrivent. Ils ne valent rien : tu peux envoyer, te tromper, recommencer. Écris ta [[seed|phrase de récupération]] sur papier et ne la donne à personne, même contre une promesse de SYS.' },
    en: { t: 'Try Pali without risk', d: 'Install Pali from its official site and choose the [[tanenbaum|Tanenbaum]] test network, number 5700. Then ask the community faucet for test SYS: give only your public address, the one that starts with 0x.', see: 'Your balance is zero, then the test SYS arrive. They’re worth nothing, so you can send, make mistakes and start again. Write your [[seed|recovery phrase]] on paper and give it to nobody, even if they promise you SYS.' } },
  { id: 'chainid', terms: ['contract'], isle: 'jumeaux', lvl: 2, status: 'mainnet', src: DOC + 'reference/nevm#endpoints-and-wallet-settings',
    cmd: `curl -fsS https://rpc.syscoin.org -H 'Content-Type: application/json' --data '{"jsonrpc":"2.0","id":1,"method":"eth_chainId","params":[]}'`,
    fr: { t: 'Demande son numéro à NEVM', d: 'Pose une question à [[nevm|NEVM]], la moitié violette. Pas besoin de portefeuille.', see: 'La réponse contient 0x39, c’est-à-dire 57 : le numéro de NEVM sur le réseau principal.' },
    en: { t: 'Ask NEVM for its number', d: 'Ask [[nevm|NEVM]], the violet half, a question. No wallet needed.', see: 'The answer contains 0x39, which is 57: the number of NEVM on the main network.' } },
  { id: 'lock', terms: ['chainlock', 'finality'], isle: 'phares', lvl: 3, status: 'mainnet', src: DOC + 'reference/core#chainlocks-and-sentry-node-status',
    cmd: 'syscoin-cli getchainlocks',
    fr: { t: 'Lis le dernier verrou', d: 'Le verrou s’appelle ChainLock. Lance cette commande sur ton propre nœud Syscoin Core, une fois qu’il est à jour.', see: 'Sous « active_chainlock », le numéro et l’empreinte du bloc verrouillé. Ton nœud ne remplacera plus ce bloc, ni aucun de ceux d’avant. Sous « recent_chainlock », il peut y avoir un verrou dont les signatures arrivent encore.' },
    en: { t: 'Read the latest lock', d: 'The lock is called a ChainLock. Run this command on your own Syscoin Core node, once it is up to date.', see: 'Under “active_chainlock”, the number and the fingerprint of the locked block. Your node will no longer replace that block, or any block before it. Under “recent_chainlock”, there may be a lock whose signatures are still coming in.' } },
  { id: 'paid', terms: ['utxo', 'reorg'], isle: 'fourches', lvl: 3, status: 'mainnet', src: 'https://github.com/syscoin/syscoin/blob/master/src/rpc/blockchain.cpp',
    cmd: 'syscoin-cli gettransaction TXID\nsyscoin-cli getblockheader BLOCKHASH',
    fr: { t: 'Suis-je vraiment payé ?', d: 'La première commande montre un paiement reçu dans ton portefeuille Core : l’adresse, le montant et l’empreinte de son bloc, « blockhash ». Copie cette empreinte dans la seconde commande.', see: 'Des confirmations positives, puis « chainlock » à « true » : le bloc est verrouillé. Si la ligne manque ou dit « false », le paiement n’est pas encore définitif.' },
    en: { t: 'Was I really paid?', d: 'The first command shows a payment received in your Core wallet: the address, the amount and the fingerprint of its block, “blockhash”. Copy that fingerprint into the second command.', see: 'Positive confirmations, then “chainlock” set to “true”: the block is locked. If the line is missing or says “false”, the payment isn’t final yet.' } },
];

/** After a chapter: first a check that only needs a browser, the one of the island or its closest neighbour. The mechanism of the anchor is not live yet: its mirror image is. */
const NEAR = { ancre: 'systag', observatoire: 'pali' }, DEEP = { observatoire: 'paid' };
export const checkOf = isle => FIELD.find(f => f.lvl === 1 && (NEAR[isle] ? f.id === NEAR[isle] : f.isle === isle)) || null;
/** then, for those who want it, the one that needs a terminal or a node */
export const deeperOf = isle => FIELD.find(f => f.lvl > 1 && (DEEP[isle] ? f.id === DEEP[isle] : f.isle === isle)) || null;
/** the check that suits a word of the codex */
export const checkFor = term => FIELD.find(f => f.terms.includes(term)) || null;

// Jag's illustrated guide shows the same mechanisms in another way. Links only, one per island, with titles of our own.
const GUIDE = 'https://syscoin.jubilantgrebe32.chatgpt.site/';
export const JAG = {
  home: { fr: GUIDE + 'fr/', en: GUIDE },
  forge: { fr: GUIDE + 'episodes/proof-in-motion/', en: GUIDE + 'episodes/proof-in-motion/', t: { fr: 'Le minage fusionné en film (en anglais)', en: 'Merged mining as a short film' } },
  phares: { fr: GUIDE + 'fr/core/#finality', en: GUIDE + 'core/#finality', t: { fr: 'Ce que le verrou empêche', en: 'What the lock prevents' } },
  ancre: { fr: GUIDE + 'fr/core/#mining', en: GUIDE + 'core/#mining', t: { fr: 'Ce que Bitcoin apporte à Syscoin', en: 'What Bitcoin brings to Syscoin' } },
  fourches: { fr: GUIDE + 'fr/core/#finality', en: GUIDE + 'core/#finality', t: { fr: 'Deux branches : laquelle suivre ?', en: 'Two branches: which one to follow?' } },
  jumeaux: { fr: GUIDE + 'fr/core/#execution', en: GUIDE + 'core/#execution', t: { fr: 'Core et NEVM, côte à côte', en: 'Core and NEVM, side by side' } },
  genesis: { fr: GUIDE + 'fr/course/', en: GUIDE + 'en/course/', t: { fr: 'Suivre un échange, en six étapes', en: 'Follow a swap, in six steps' } },
  pali: { fr: GUIDE + 'fr/zksys/#accounts', en: GUIDE + 'lessons/account-rotation/', t: { fr: 'De nouvelles clés, la même adresse', en: 'New keys, same address' } },
  observatoire: { fr: GUIDE + 'episodes/syscoin-stack/', en: GUIDE + 'episodes/syscoin-stack/', t: { fr: 'Le trajet complet d’un paiement (en anglais)', en: 'The whole path of a payment' } },
};

const nb = s => s.replace(/(\d) (?=\d{3}(?!\d))/g, '$1\u00a0').replace(/ (?=[:;!?»%])/g, '\u00a0').replace(/« /g, '«\u00a0');
for (const f of FIELD) { for (const k of ['t', 'd', 'see']) f.fr[k] = nb(f.fr[k]); for (const m of f.more || []) m.fr = nb(m.fr); }
for (const j of Object.values(JAG)) if (j.t) j.t.fr = nb(j.t.fr);
