// Words of the two-minute version. One idea per bubble, three lines at most on a phone, and the words of the lessons.
// a1, a2 and a2b are also read on the first screen, over still pictures, while the world is being built (src/start/start.js): each of them must be understood there too.
export const text = {
  fr: {
    _name: 'Un paiement, trois gestes', _teach: 'Syscoin en deux minutes',
    a1: '**Syscoin** est un livre de comptes copié partout. Cette **perle dorée**, c’est notre paiement : 80 SYS.',
    a2: 'Le voici dans un **bloc**, une page du livre. L’accrocher à la **chaîne**, c’est **miner** : un énorme calcul.',
    a2b: '**Bitcoin**, la chaîne orange, fait déjà ce calcul. On y glisse l’**empreinte** de notre bloc.',
    o1: 'Frappe quand l’aiguille est dans la cible', miss: 'Raté, rien n’est perdu. Attends que l’aiguille entre dans la cible.', mined: 'Miné !',
    a3: 'Un même calcul peut servir aux deux chaînes. Mais un bloc tout neuf peut encore être remplacé.',
    five: 'Quatre blocs plus tard',
    b1: 'Un phare, c’est 400 **Sentries**, des machines de garde. Trois phares sur quatre **verrouillent** un bloc.',
    o2: 'Garde le doigt appuyé pour réunir trois phares', more: 'Pas encore trois phares. Garde le doigt appuyé.',
    b2: 'Verrouillé, et les blocs d’avant aussi : paiement **définitif** ! En vrai, 20 minutes en moyenne.',
    c1: 'Quelqu’un triche et envoie des chaînes **sans notre paiement**. Aide notre **nœud**, l’ordinateur qui vérifie !', node: 'Notre nœud',
    o3: 'Tranche les chaînes rouges', alone: 'Elle est passée, et s’est brisée sur le verrou.',
    c2: 'D’habitude, un nœud suit la chaîne qui a demandé le plus de calcul. Celle-ci en a plus que la nôtre… **Ne touche à rien.**', hands: 'Pas besoin de toi : le nœud s’en charge.', refused: 'Refusée, sans toi !',
    c3: 'Un nœud regarde le **verrou** avant le calcul. Sans notre bloc, aucune chaîne ne passe, même énorme.',
  },
  en: {
    _name: 'One payment, three moves', _teach: 'Syscoin in two minutes',
    a1: '**Syscoin** is an account book copied worldwide. This **golden pearl** is our payment: 80 SYS.',
    a2: 'It’s now in a **block**, a page of the book. A huge computation hooks it to the **chain**: that’s **mining**.',
    a2b: '**Bitcoin**, the orange chain, already does this. Its next block will carry our block’s **fingerprint**.',
    o1: 'Strike when the needle is in the target', miss: 'Missed, no harm done. Wait until the needle enters the target.', mined: 'Mined!',
    a3: 'The same computation can serve both chains. But a brand-new block can still be replaced.',
    five: 'Four blocks later',
    b1: 'A lighthouse is 400 **Sentries**, machines on guard. Three of the four lighthouses **lock** a block.',
    o2: 'Hold to bring three lighthouses together', more: 'Not three lighthouses yet. Keep holding.',
    b2: 'Locked, and so are the blocks before it: our payment is **final**! In real life, 20 minutes on average.',
    c1: 'A cheater sends chains **without our payment**. Help our **node**, the computer that checks them!', node: 'Our node',
    o3: 'Slice the red chains', alone: 'It got through, and broke against the lock.',
    c2: 'Normally, a node follows the chain that took the most computation. This one took more than ours… **Don’t touch anything.**', hands: 'No need for you: the node has this.', refused: 'Refused, without you!',
    c3: 'A node checks the **lock** first. Without our block, no chain gets through, however huge.',
  },
};

/** what is written around the game: the three moves, the title, the last card */
export const words = {
  fr: {
    steps: ['Miner', 'Verrouiller', 'Défendre'], quit: 'Quitter', leave: 'Tu pourras recommencer quand tu veux.',
    kick: 'Bravo !', end: 'Paiement définitif', why: 'Assez de Sentries ont signé son bloc. Désormais, les nœuds refusent toute chaîne qui l’oublie.', zero: 'Pendant la dernière attaque, tu n’as touché à rien : le verrou a suffi.',
    time: 'Ton temps : {t}', best: 'ton meilleur : {t}', min: '{m} min {s}', sec: '{s} s',
    pts: ['**Miné avec Bitcoin.** Un même calcul peut servir aux deux chaînes.', '**Verrouillé par les Sentries.** Trois groupes sur quatre suffisent.', '**Défendu par les nœuds.** Un nœud qui applique le verrou refuse toute chaîne sans ce bloc.'],
    note: 'Ces trois étapes fonctionnent aujourd’hui sur Syscoin. Jeu communautaire, non officiel.',
    tease: 'Et si les Sentries tombent en panne ? Et si un ordinateur quantique imite leur signature ?', full: 'Jouer l’histoire complète', go: 'Passer au grand voyage',
    share: 'Partager', copied: 'Lien copié', again: 'Rejouer', voice: 'Mon avis', shareText: 'Dans ce jeu, j’ai suivi un paiement Syscoin jusqu’à ce que plus personne ne puisse l’effacer. Trois gestes, deux minutes.', shareTime: ' Mon temps : {t}.', turn: ' À toi :',
  },
  en: {
    steps: ['Mine', 'Lock', 'Defend'], quit: 'Leave', leave: 'You can start again whenever you like.',
    kick: 'Well done!', end: 'Payment final', why: 'Enough Sentries signed its block. From now on, the nodes refuse any chain that leaves it out.', zero: 'During the last attack, you touched nothing: the lock was enough.',
    time: 'Your time: {t}', best: 'your best: {t}', min: '{m} min {s} s', sec: '{s} s',
    pts: ['**Mined with Bitcoin.** The same computation can serve both chains.', '**Locked by the Sentries.** Three groups out of four are enough.', '**Defended by the nodes.** A node that enforces the lock refuses any chain without this block.'],
    note: 'These three steps run on Syscoin today. Unofficial community game.',
    tease: 'What if the Sentries go silent? What if a quantum computer fakes their signature?', full: 'Play the full story', go: 'Go to the full voyage',
    share: 'Share', copied: 'Link copied', again: 'Play again', voice: 'Feedback', shareText: 'In this game, I followed a Syscoin payment until nobody could erase it. Three moves, two minutes.', shareTime: ' My time: {t}.', turn: ' Your turn:',
  },
};
