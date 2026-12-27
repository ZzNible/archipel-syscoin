// What is said on this island, in the order in which it is said.
export const text = {
  fr: {
    _name: 'L’Observatoire',
    _teach: 'Envoyer le vrai paiement, avant que la comète passe.',
    _question: 'Quand un paiement est-il vraiment arrivé ?',
    _answer: 'Quand plus personne ne peut l’effacer : signé, miné, verrouillé.',

    _points: ['Tu as fait les quatre gestes dans le bon ordre.', 'Tu as attendu le verrou, pas seulement des blocs.', 'La branche plus lourde est arrivée trop tard.'],
    _next: 'Le ciel est ouvert, l’archipel aussi. Reviens quand tu veux.',
    _w1: 'Signer, miner, relier, verrouiller : tout cela tourne aujourd’hui.',

    v1: 'Te voilà, et la comète arrive. J’ouvrirai quand plus personne ne pourra effacer ton paiement.',
    o1: 'Pose le premier outil sur la perle',
    e1: 'Sans signature, aucun bloc n’en voudra. Commence par signer.',
    e2: 'Un jumeau va avec un bloc, et la perle n’est encore dans aucun.',
    e3: 'Un verrou se pose sur un bloc, et la perle n’est encore dans aucun.',
    v2: '80 SYS, pour l’observatoire. Lu, et signé.',

    o2: 'Pose le deuxième outil sur le bloc',
    e4: 'Le bloc porte déjà l’empreinte de son jumeau. Mais il faut d’abord miner ce bloc.',
    e5: 'On ne verrouille que ce qui est déjà dans la chaîne.',
    v3: 'Miné, d’un seul coup avec Bitcoin. Notre perle est dans la chaîne.',

    o3: 'Pose le troisième outil près du bloc',
    e6: 'Bientôt. Les Sentries attendent d’abord que d’autres blocs arrivent.',
    v4: 'Voici le jumeau violet de notre bloc. Son empreinte y était déjà avant le coup de marteau.',
    v5: 'La serre et l’ancre ? Elles servent à autre chose : un simple paiement s’en passe.',

    v6: 'Un bloc est déjà posé sur ton paiement. J’ouvre ?',
    o4: 'Réponds à Astra : ouvrir, ou attendre ?',
    l1: 'Ouvre',
    l2: 'Attends',
    e7: 'Une branche plus lourde arrive, et la perle s’efface. Revenons juste avant.',

    v7: 'Six blocs, maintenant. Effacer ton paiement coûterait très cher. J’ouvre ?',
    o5: 'Réponds encore : ouvrir, ou attendre ?',
    l3: 'Ouvre',
    l4: 'Attends',
    e8: 'Très cher, mais pas impossible. Revenons juste avant.',
    v8: 'Cher ne veut pas dire impossible. On attend le verrou.',

    o6: 'Appuie, et relâche au troisième phare',
    e9: 'Pas encore. Il faut trois phares sur quatre.',
    v9: 'Verrouillé : notre paiement, et tous les blocs d’avant.',
    v10: 'Voilà la branche plus lourde… Refusée. Un verrou passe avant le travail.',

    v11: 'J’ai promis. Plus personne ne peut effacer ton paiement : à toi d’ouvrir la coupole.',
    o7: 'Glisse vers le haut pour ouvrir',
    v12: 'La voilà.',

    q: 'Si les Sentries étaient restés muets toute la nuit, qu’aurait dû faire Astra ?',
    q1: 'Ouvrir tout de suite : un bloc suffit',
    q2: 'Attendre bien plus de blocs, ou le retour des verrous',
    q3: 'Demander 80 SYS de plus, au cas où',
    why: 'Sans nouveau verrou, seul le travail protège la perle. Chaque bloc de plus réduit le risque.',
  },
  en: {
    _name: 'The Observatory',
    _teach: 'Send the real payment before the comet passes.',
    _question: 'When has a payment truly arrived?',
    _answer: 'When nobody can erase it anymore: signed, mined, locked.',

    _points: ['You made the four moves in the right order.', 'You waited for the lock, not just for blocks.', 'The heavier branch came too late.'],
    _next: 'The sky is open, and so is the archipelago. Come back anytime.',
    _w1: 'Signing, mining, linking, locking: all of it runs today.',

    v1: 'There you are, and here comes the comet. I’ll open when nobody can erase your payment.',
    o1: 'Put the first tool on the pearl',
    e1: 'No block will take it without a signature. Start by signing.',
    e2: 'A twin goes with a block, and the pearl isn’t in one yet.',
    e3: 'A lock closes around a block, and the pearl isn’t in one yet.',
    v2: '80 SYS, for the observatory. Read, and signed.',

    o2: 'Put the second tool on the block',
    e4: 'The block already carries its twin’s fingerprint. But it has to be mined first.',
    e5: 'You can only lock what is already in the chain.',
    v3: 'Mined, in the same strike as Bitcoin. Our pearl is in the chain.',

    o3: 'Set the third tool beside the block',
    e6: 'Soon. The Sentries are waiting for more blocks to arrive first.',
    v4: 'Here’s our block’s violet twin. Its fingerprint was already in our block before the hammer fell.',
    v5: 'The greenhouse and the anchor? They do other jobs. A simple payment doesn’t need them.',

    v6: 'One block has already come after your payment. Shall I open?',
    o4: 'Answer Astra: open, or wait?',
    l1: 'Open',
    l2: 'Wait',
    e7: 'A heavier branch shows up, and the pearl is erased. Let’s go back a moment.',

    v7: 'Six blocks now. Erasing your payment would be very expensive. Shall I open?',
    o5: 'Answer again: open, or wait?',
    l3: 'Open',
    l4: 'Wait',
    e8: 'Very expensive, but not impossible. Let’s go back a moment.',
    v8: 'Expensive doesn’t mean impossible. We wait for the lock.',

    o6: 'Press, and let go at the third lighthouse',
    e9: 'Not yet. It takes three lighthouses out of four.',
    v9: 'Locked: our payment, and every block before it.',
    v10: 'Here comes the heavier branch… Refused. A lock outranks work.',

    v11: 'A promise is a promise. Nobody can erase your payment now: go ahead, open the dome.',
    o7: 'Swipe up to open the dome',
    v12: 'There it is.',

    q: 'If the Sentries had stayed silent all night, what should Astra have done?',
    q1: 'Open right away: one block is enough',
    q2: 'Wait for many more blocks, or for the locks to return',
    q3: 'Ask for another 80 SYS, just in case',
    why: 'Without a new lock, only work protects the pearl. Every extra block lowers the risk.',
  },
};
/** where each thing runs today */
export const where = [['mainnet', '_w1']];
