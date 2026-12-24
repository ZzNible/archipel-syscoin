// "For real": small checks a player can do outside the game, and where to see the same idea on another community site.
// Every command is read-only. Sources: public Syscoin docs. lvl 1: a browser is enough, 2: a terminal, 3: your own node.
const DOC = 'https://docs.syscoin.org/docs/';

export const FIELD = [
  { id: 'chainid', terms: ['nevm'], isle: 'jumeaux', lvl: 2, status: 'mainnet', src: DOC + 'reference/nevm#endpoints-and-wallet-settings',
    cmd: `curl -fsS https://rpc.syscoin.org -H 'Content-Type: application/json' --data '{"jsonrpc":"2.0","id":1,"method":"eth_chainId","params":[]}'`,
    fr: { t: 'Demande son numéro à NEVM', d: 'Une question en lecture seule, sans portefeuille.', see: 'La réponse contient 0x39. En décimal : 57, le numéro de NEVM sur le réseau principal.' },
    en: { t: 'Ask NEVM for its number', d: 'A read-only question, no wallet needed.', see: 'The answer contains 0x39. In decimal: 57, the number of NEVM on mainnet.' } },
  { id: 'systag', terms: ['tag', 'auxpow', 'coinbase'], isle: 'forge', lvl: 1, status: 'mainnet', src: DOC + 'architecture/bitcoin-bridge#inspect-a-tag-in-a-bitcoin-block',
    fr: { t: 'Trouve Syscoin dans Bitcoin', d: 'Ouvre le bloc Bitcoin 976 621 dans un explorateur, puis sa première transaction, la coinbase.', see: 'Une sortie OP_RETURN porte l’étiquette « sys », avec le hash et la hauteur 2 345 720 d’un bloc Syscoin. Le bloc 976 623 la répète.' },
    en: { t: 'Find Syscoin inside Bitcoin', d: 'Open Bitcoin block 976,621 in an explorer, then its first transaction, the coinbase.', see: 'An OP_RETURN output carries the “sys” tag, with the hash and height 2,345,720 of a Syscoin block. Block 976,623 repeats it.' } },
  { id: 'lock', terms: ['chainlock', 'finality'], isle: 'phares', lvl: 3, status: 'mainnet', src: DOC + 'reference/core#chainlocks-and-sentry-node-status',
    cmd: 'syscoin-cli getchainlocks',
    fr: { t: 'Lis le dernier ChainLock', d: 'Sur ton propre nœud Syscoin Core synchronisé.', see: 'La hauteur et le hash du bloc verrouillé. Ce bloc et tous ses ancêtres ne bougeront plus pour ton nœud.' },
    en: { t: 'Read the latest ChainLock', d: 'On your own synced Syscoin Core node.', see: 'The height and hash of the locked block. For your node, that block and all its ancestors will not move again.' } },
  { id: 'paid', terms: ['utxo', 'reorg'], isle: 'fourches', lvl: 3, status: 'mainnet', src: 'https://github.com/syscoin/syscoin/blob/master/src/rpc/blockchain.cpp',
    cmd: 'syscoin-cli gettransaction TXID\nsyscoin-cli getblockheader BLOCKHASH',
    fr: { t: 'Suis-je vraiment payé ?', d: 'La première commande donne l’adresse, le montant et le bloc (« blockhash ») d’un paiement reçu dans ton portefeuille Core. Copie ce blockhash dans la seconde.', see: 'Des confirmations positives, puis « chainlock » à « true ». Si la ligne manque ou dit « false », le paiement n’est pas encore final.' },
    en: { t: 'Was I really paid?', d: 'The first command gives the address, the amount and the block (“blockhash”) of a payment received in your Core wallet. Copy that blockhash into the second.', see: 'Positive confirmations, then “chainlock” set to “true”. If the line is missing or says “false”, the payment is not final yet.' } },
  { id: 'genesis', terms: ['genesis', 'batch', 'zksys'], isle: 'genesis', lvl: 1, status: 'testnet', src: DOC + 'reference/zksys#start-on-zksys-genesis', url: 'https://explorer-zk.tanenbaum.io',
    fr: { t: 'Regarde Genesis travailler', d: 'Ouvre l’explorateur du réseau de test zkSYS et choisis une transaction.', see: 'Son état et son numéro de bloc : l’application l’a exécutée. À lui seul, ce reçu ne dit pas si le lot est réglé sur Syscoin.' },
    en: { t: 'Watch Genesis at work', d: 'Open the explorer of the zkSYS test network and pick a transaction.', see: 'Its status and block number: the app ran it. On its own, this receipt does not say whether the batch is settled on Syscoin.' } },
  { id: 'votes', terms: ['sentry'], isle: 'phares', lvl: 1, status: 'mainnet', src: DOC + 'guides/governance#inspect-proposals-and-the-schedule', url: 'https://sysnode.info/governance',
    fr: { t: 'Lis les votes du mois', d: 'Parcours les propositions soumises aux Sentries.', see: 'Le montant demandé, les votes pour et contre, et la date du prochain superbloc.' },
    en: { t: 'Read this month’s votes', d: 'Browse the proposals put to the Sentries.', see: 'The amount asked for, the votes for and against, and the date of the next superblock.' } },
  { id: 'pali', terms: ['pali'], isle: 'pali', lvl: 1, status: 'testnet', src: DOC + 'reference/nevm#endpoints-and-wallet-settings', url: 'https://paliwallet.com',
    fr: { t: 'Essaie Pali sans risque', d: 'Installe Pali depuis son site officiel et choisis le réseau de test Tanenbaum, numéro 5700.', see: 'Des SYS de test : tu peux envoyer, te tromper et recommencer. Écris ta phrase de récupération sur papier et ne la donne à personne.' },
    en: { t: 'Try Pali without risk', d: 'Install Pali from its official site and choose the Tanenbaum test network, number 5700.', see: 'Test SYS: you can send, get it wrong and start again. Write your recovery phrase on paper and give it to nobody.' } },
];

/** the check that suits an island. The mechanism of the anchor is not live yet: its mirror image is. The observatory waits for a payment to be final. */
const NEAR = { ancre: 'systag', observatoire: 'paid', phares: 'lock' };
export const checkOf = isle => FIELD.find(f => f.id === (NEAR[isle] || FIELD.find(q => q.isle === isle)?.id)) || null;
/** the check that suits a word of the codex */
export const checkFor = term => FIELD.find(f => f.terms.includes(term)) || null;

// Jag's illustrated guide shows the same mechanisms in another way. Links only, one per island.
const GUIDE = 'https://syscoin.jubilantgrebe32.chatgpt.site/';
export const JAG = {
  home: { fr: GUIDE + 'fr/', en: GUIDE },
  forge: { fr: GUIDE + 'episodes/proof-in-motion/', en: GUIDE + 'episodes/proof-in-motion/', t: { fr: 'Le film : une frappe, deux chaînes (en anglais)', en: 'The film: one miner, two chains' } },
  phares: { fr: GUIDE + 'fr/core/?topic=finality#finality', en: GUIDE + 'core/?topic=finality#finality', t: { fr: 'Un paiement peut-il être annulé ?', en: 'Can a payment be reversed?' } },
  ancre: { fr: GUIDE + 'fr/core/#mining', en: GUIDE + 'core/#mining', t: { fr: 'Ce que Bitcoin apporte à Syscoin', en: 'What Bitcoin brings to Syscoin' } },
  fourches: { fr: GUIDE + 'lessons/multiple-markets/', en: GUIDE + 'lessons/multiple-markets/', t: { fr: 'Et si les Sentries cessent de signer ? (en anglais)', en: 'What if Sentries stop signing?' } },
  jumeaux: { fr: GUIDE + 'fr/core/#execution', en: GUIDE + 'core/#execution', t: { fr: 'Paiements et contrats, une même base', en: 'Payments and contracts share a base layer' } },
  genesis: { fr: GUIDE + 'fr/course/', en: GUIDE + 'en/course/', t: { fr: 'De l’échange à la finalité, en six étapes', en: 'From swap to finality, in six steps' } },
  pali: { fr: GUIDE + 'fr/zksys/?topic=keys#accounts', en: GUIDE + 'lessons/account-rotation/', t: { fr: 'Changer de clé, garder son adresse', en: 'Change keys and keep your address' } },
  observatoire: { fr: GUIDE + 'episodes/syscoin-stack/', en: GUIDE + 'episodes/syscoin-stack/', t: { fr: 'Que se passe-t-il après « Envoyer » ? (en anglais)', en: 'What happens after Send?' } },
};

const nb = s => s.replace(/(\d) (?=\d{3}(?!\d))/g, '$1\u00a0').replace(/ (?=[:;!?»%])/g, '\u00a0').replace(/« /g, '«\u00a0');
for (const f of FIELD) for (const k of ['t', 'd', 'see']) f.fr[k] = nb(f.fr[k]);
for (const j of Object.values(JAG)) if (j.t) j.t.fr = nb(j.t.fr);
