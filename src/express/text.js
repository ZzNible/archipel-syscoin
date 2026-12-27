// Words of the two-minute version. One idea per bubble, three lines at most on a phone, and the words of the lessons.
export const text = {
  fr: {
    _name: 'Un paiement, trois gestes', _teach: 'Syscoin en deux minutes',
    a1: '**Syscoin** est un livre de comptes copié dans le monde entier. Notre paiement, c’est cette **perle dorée** : 80 SYS.',
    a2: 'Accrocher un bloc à la chaîne demande un énorme calcul : c’est **miner**. **Bitcoin**, la chaîne orange, fait déjà ce calcul.',
    o1: 'Frappe quand l’aiguille est dans la cible', miss: 'Raté, rien n’est perdu. Attends que l’aiguille entre dans la cible.', mined: 'Miné !',
    a3: 'Un même calcul peut servir aux deux chaînes. Mais un bloc tout neuf peut encore être remplacé.',
    five: 'Cinq blocs plus tard',
    b1: 'Un phare, c’est un groupe de 400 **Sentries**, des machines de garde. Si trois phares sur quatre sont d’accord, le bloc est verrouillé.',
    o2: 'Garde le doigt appuyé pour réunir trois phares', more: 'Pas encore trois phares. Garde le doigt appuyé.',
    b2: 'Verrouillé, avec tous les blocs en dessous. Notre paiement est **définitif**. En vrai, compte 20 minutes en moyenne.',
    c1: 'Un tricheur a refait l’histoire **sans notre paiement**. Aide notre **nœud**, l’ordinateur qui vérifie tout, à la refuser !',
    o3: 'Tranche les chaînes rouges', alone: 'Elle est passée, et s’est brisée sur le verrou.',
    c2: 'D’habitude, un nœud suit la chaîne qui a demandé le plus de travail. Celle-ci en a plus que la nôtre… **Ne touche à rien.**', hands: 'Pas besoin de toi : le nœud s’en charge.', refused: 'Refusée, sans toi !',
    c3: 'Un nœud regarde d’abord le **verrou**, ensuite le travail. Une histoire sans notre bloc ne passe plus, même la plus lourde.',
  },
  en: {
    _name: 'One payment, three moves', _teach: 'Syscoin in two minutes',
    a1: '**Syscoin** is one big account book, copied all over the world. Our payment is this **golden pearl**: 80 SYS.',
    a2: 'Hooking a block to the chain takes a huge computation: that’s **mining**. **Bitcoin**, the orange chain, already does it.',
    o1: 'Strike when the needle is in the target', miss: 'Missed, no harm done. Wait until the needle enters the target.', mined: 'Mined!',
    a3: 'The same computation can serve both chains. But a brand-new block can still be replaced.',
    five: 'Five blocks later',
    b1: 'Each lighthouse is a group of 400 **Sentries**, machines on guard duty. If three out of four agree, the block is locked.',
    o2: 'Hold to bring three lighthouses together', more: 'Not three lighthouses yet. Keep holding.',
    b2: 'Locked, with every block below it. Our payment is **final**. In real life, that takes 20 minutes on average.',
    c1: 'A cheater has rebuilt the story **without our payment**. Help our **node**, the computer that checks everything, refuse it!',
    o3: 'Slice the red chains', alone: 'It got through, and broke against the lock.',
    c2: 'Normally, a node follows the chain that took the most work. This one took more than ours… **Don’t touch anything.**', hands: 'No need for you: the node has this.', refused: 'Refused, without you!',
    c3: 'A node checks the **lock** first, then the work. A story without our block no longer gets through, not even the heaviest one.',
  },
};

/** what is written around the game: the three moves, the title, the last card */
export const words = {
  fr: {
    steps: ['Miner', 'Verrouiller', 'Défendre'], quit: 'Quitter', leave: 'Tu pourras recommencer quand tu veux.',
    kick: 'Bravo !', end: 'Paiement définitif', why: 'Assez de Sentries ont signé son bloc. Désormais, les nœuds refusent toute histoire qui l’oublie.', zero: 'Pendant la dernière attaque, tu n’as touché à rien : le verrou a suffi.',
    time: 'Ton temps : {t}', best: 'ton meilleur : {t}', min: '{m} min {s}', sec: '{s} s',
    pts: ['**Miné avec Bitcoin.** Un même calcul peut servir aux deux chaînes.', '**Verrouillé par les Sentries.** Trois groupes sur quatre suffisent.', '**Défendu par les nœuds.** Un nœud qui applique le verrou refuse toute histoire sans ce bloc.'],
    note: 'Ces trois étapes fonctionnent aujourd’hui sur Syscoin. Jeu communautaire, non officiel.',
    tease: 'Et si les Sentries tombent en panne ? Et si un ordinateur quantique imite leur signature ?', full: 'Jouer l’histoire complète', fullD: '8 îles, environ 5 min chacune',
    share: 'Partager', copied: 'Lien copié', again: 'Rejouer', voice: 'Mon avis', shareText: 'Dans ce jeu, j’ai suivi un paiement Syscoin jusqu’à ce que plus personne ne puisse l’effacer. Trois gestes, deux minutes.', shareTime: ' Mon temps : {t}.', turn: ' À toi :',
    open: 'Version express', openD: 'Un paiement, trois gestes, 2 min',
  },
  en: {
    steps: ['Mine', 'Lock', 'Defend'], quit: 'Leave', leave: 'You can start again whenever you like.',
    kick: 'Well done!', end: 'Payment final', why: 'Enough Sentries signed its block. From now on, the nodes refuse any story that leaves it out.', zero: 'During the last attack, you touched nothing: the lock was enough.',
    time: 'Your time: {t}', best: 'your best: {t}', min: '{m} min {s} s', sec: '{s} s',
    pts: ['**Mined with Bitcoin.** The same computation can serve both chains.', '**Locked by the Sentries.** Three groups out of four are enough.', '**Defended by the nodes.** A node that enforces the lock refuses any story without this block.'],
    note: 'These three steps run on Syscoin today. Unofficial community game.',
    tease: 'What if the Sentries go silent? What if a quantum computer fakes their signature?', full: 'Play the full story', fullD: '8 islands, about 5 min each',
    share: 'Share', copied: 'Link copied', again: 'Play again', voice: 'Feedback', shareText: 'In this game, I followed a Syscoin payment until nobody could erase it. Three moves, two minutes.', shareTime: ' My time: {t}.', turn: ' Your turn:',
    open: 'Two-minute version', openD: 'One payment, three moves',
  },
};
