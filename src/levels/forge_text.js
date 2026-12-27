// What is said on this island, in the order in which it is said.
export const text = {
  fr: {
    _name: 'La Forge',
    _teach: 'Signer un paiement, remplir un bloc, l’accrocher à la chaîne.',
    _question: 'Comment un paiement entre-t-il dans la chaîne ?',
    _answer: 'Dans un bloc, accroché à la chaîne par un énorme calcul. Pour effacer le paiement, il faudrait refaire ce calcul.',

    _points: ['Ta signature montre que le paiement vient de toi.', 'Un énorme calcul accroche chaque bloc à la chaîne.', 'Le calcul fait pour Bitcoin peut aussi protéger Syscoin.'],
    _next: 'Et si deux mineurs accrochent chacun un bloc en même temps ?',
    _w1: 'Signature, blocs et minage fusionné : tout tourne aujourd’hui.',

    f1: 'Moi, c’est Ferro. Voici ta **clé** : personne d’autre ne l’a, et c’est elle qui signe.',
    o1: 'Pose ta clé sur la perle',
    e1: 'Amène la clé jusqu’à la perle, elle fera le reste.',
    f2: 'Signé. Tout le monde peut vérifier que ce paiement vient de toi.',

    f3: 'Dans le livre, les paiements s’écrivent par paquets. Un paquet, c’est un **bloc**.',
    o2: 'Glisse la perle dans le bloc ouvert',
    e2: 'Le bloc est ouvert par le haut : lâche la perle au-dessus.',
    f4: 'Elle y est. Les perles blanches, ce sont les paiements des autres.',

    f5: 'Un bloc seul ne compte pas encore. L’accrocher à la chaîne demande un énorme calcul.',
    f6: 'Les machines des **mineurs** essaient des nombres, jusqu’au bon. C’est ça, **miner**. Toi, tu as un marteau.',
    o3: 'Frappe quand l’aiguille est dans la cible',
    e3: 'Raté, comme presque tous les essais des machines. Attends que l’aiguille entre dans la cible.',
    f7: 'Miné. Le bloc est accroché : notre paiement est dans la chaîne.',

    f8: 'Bitcoin, la chaîne orange, fait déjà ce calcul avec des machines du monde entier. Pourquoi le refaire ?',
    f9: 'Chaque bloc a son **empreinte**, un dessin unique. Glissons celle du prochain bloc bleu chez Bitcoin.',
    o4: 'Glisse l’empreinte dans le bloc orange',
    l1: 'Syscoin',
    l2: 'Bitcoin',
    e4: 'C’est Bitcoin qui va calculer. Glisse l’empreinte dans son bloc orange.',
    f10: 'Ainsi, un même coup peut protéger les deux chaînes ! C’est le **minage fusionné**, ou [[auxpow|AuxPoW]].',

    q: 'Notre paiement est miné. Que faudrait-il faire pour l’effacer ?',
    q1: 'Le demander gentiment à Syscoin',
    q2: 'Refaire l’énorme calcul de son bloc',
    q3: 'Copier ta signature',
    why: 'Personne ne tient la gomme. Il faut refaire le calcul du bloc, et celui de tous les suivants.',
  },
  en: {
    _name: 'The Forge',
    _teach: 'Sign a payment, fill a block, hook it to the chain.',
    _question: 'How does a payment get into the chain?',
    _answer: 'Inside a block, hooked to the chain by a huge computation. Erasing the payment would mean redoing that computation.',

    _points: ['Your signature shows that the payment comes from you.', 'A huge computation hooks each block to the chain.', 'The computation done for Bitcoin can also protect Syscoin.'],
    _next: 'What if two miners each hook on a block at the same time?',
    _w1: 'Signatures, blocks and merged mining: all of it runs today.',

    f1: 'I’m Ferro. Here’s your **key**. Only you have it, and it signs your payments.',
    o1: 'Put your key on the pearl',
    e1: 'Bring the key all the way to the pearl. It will do the rest.',
    f2: 'Signed. Anyone can check that this payment comes from you.',

    f3: 'In the book, payments are written in bundles. A bundle is called a **block**.',
    o2: 'Slide the pearl into the open block',
    e2: 'The block is open at the top. Let go of the pearl right above it.',
    f4: 'It’s in. The white pearls are other people’s payments.',

    f5: 'A block on its own doesn’t count yet. Hooking it to the chain takes a huge computation.',
    f6: '**Miners** run machines that try numbers until one works. That’s **mining**. You get a hammer.',
    o3: 'Strike when the needle is on target',
    e3: 'Missed, like almost every try the machines make. Wait until the needle enters the target.',
    f7: 'Mined. The block is hooked on: our payment is in the chain.',

    f8: 'Bitcoin, the orange chain, already has machines all over the world doing this. Why do it twice?',
    f9: 'Every block has a **fingerprint**, a unique pattern. Let’s give Bitcoin the one from the next blue block.',
    o4: 'Slide the fingerprint into the orange block',
    l1: 'Syscoin',
    l2: 'Bitcoin',
    e4: 'Bitcoin is about to do the computing. Slide the fingerprint into its orange block.',
    f10: 'Thanks to that fingerprint, one strike can protect both chains! That’s **merged mining**, or [[auxpow|AuxPoW]].',

    q: 'Our payment has been mined. What would it take to erase it?',
    q1: 'Asking Syscoin nicely',
    q2: 'Redoing the huge computation behind its block',
    q3: 'Copying your signature',
    why: 'Nobody holds an eraser. You’d have to redo that block’s computation, and every one after it.',
  },
};
/** where each thing runs today */
export const where = [['mainnet', '_w1']];
