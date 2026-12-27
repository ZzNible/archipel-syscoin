// What is said on this island, in the order in which it is said.
export const text = {
  fr: {
    _name: 'La Serre Genesis',
    _teach: 'Calculer à côté de la chaîne, puis vérifier sans tout refaire.',
    _question: 'Comment servir des milliers d’applications ?',
    _answer: 'En calculant à côté de la chaîne. Une preuve permet ensuite de vérifier sans tout refaire.',

    _points: ['Les paiements se traitent par lots, à côté de la chaîne.', 'Les données du lot sont publiées, chacun peut les lire.', 'Une preuve se vérifie sans refaire le calcul.'],
    _next: 'Et si quelqu’un paie en bitcoins, Syscoin peut-il le voir ?',
    _w1: 'zkSYS tourne sur un réseau d’essai public, où l’argent ne vaut rien. Ses preuves sont encore factices.',
    _w2: 'Publier des données sur Core est déjà en service.',
    _w3: 'La vérification des preuves par Core est en intégration.',

    g1: 'Voici **zkSYS**, un réseau relié à Syscoin. Il calcule à côté de la chaîne, pour ne pas la ralentir.',
    g2: 'Les paiements passent par **lots**. Ici, ton compte part de 0, reçoit deux paiements et en fait un.',
    o1: 'Range les perles sans passer sous 0',
    e1: 'Il n’y a pas encore 80 sur le compte. Il faut recevoir avant de payer.',
    g3: '50 et 30 entrent, 80 sortent : le compte tombe juste.',

    g4: 'Sans les données du lot, personne ne saurait qui possède quoi. Elles sont donc publiées sur Core.',
    o2: 'Verse les données dans le bassin bleu',
    e2: 'Au sec, personne ne les lira. Le bassin de Core est juste en dessous.',
    g5: 'Tout le monde peut les lire. Et ça, c’est déjà en service.',

    g6: 'Le calcul est-il juste ? Pour l’exercice, j’ai caché un mensonge dans ses seize étapes.',
    g7: 'Au lieu de tout relire, étire le calcul. Chaque nouveau point mélange les seize étapes, mensonge compris.',
    o3: 'Étire le calcul, puis lâche n’importe où',
    e3: 'Là, c’est encore le calcul d’origine. Étire-le bien vers le bas.',
    g8: 'Pris : presque tous les points étaient faux. Vérifier sans refaire, c’est l’idée d’une **preuve**.',

    g9: 'Une preuve est longue à fabriquer. Plusieurs machines s’y mettent, chacune sur son lot.',
    o4: 'Porte la preuve de notre lot à Core',
    e4: 'La fleur est encore fermée : la preuve n’est pas prête. Attends qu’elle s’ouvre.',
    e5: 'Cette preuve parle d’un autre lot. Le nôtre est au milieu.',
    g10: 'Voilà le but : Core vérifie le lot sans refaire un seul calcul.',
    g11: 'On n’y est pas encore. Sur le réseau d’essai, les preuves sont factices, et Core ne les vérifie pas.',

    q: 'Que t’apprend une bonne preuve ?',
    q1: 'Que le calcul est juste',
    q2: 'Que le calcul est resté secret',
    q3: 'Que le calcul était facile',
    why: 'Elle dit que le résultat est juste, rien de plus. Les données, elles, sont publiées.',
  },
  en: {
    _name: 'The Genesis Greenhouse',
    _teach: 'Compute next to the chain, then check without redoing it all.',
    _question: 'How can one chain serve thousands of applications?',
    _answer: 'By computing next to the chain. A proof then makes it possible to check without redoing it all.',

    _points: ['Payments are handled in batches, next to the chain.', 'The batch’s data is published, and anyone can read it.', 'A proof can be checked without redoing the computation.'],
    _next: 'And if someone pays in bitcoin, can Syscoin see it?',
    _w1: 'zkSYS runs on a public test network, where the money is worth nothing. Its proofs are still placeholders.',
    _w2: 'Publishing data on Core is already live.',
    _w3: 'Proof checking by Core is in integration.',

    g1: 'This is **zkSYS**, a network connected to Syscoin. It computes next to the chain, to avoid slowing it down.',
    g2: 'Payments go through in **batches**. Your account starts at 0, receives two payments and makes one.',
    o1: 'Arrange the pearls without going below 0',
    e1: 'There isn’t 80 in the account yet. It has to receive before it can pay.',
    g3: '50 and 30 in, 80 out: the account adds up.',

    g4: 'Without the batch’s data, nobody could tell who owns what. So it’s published on Core.',
    o2: 'Drop the data into the blue basin',
    e2: 'Nobody will read it on dry land. Core’s basin is right below.',
    g5: 'Everyone can read it. And that part is already live.',

    g6: 'Is the computation right? For practice, I hid one lie in its sixteen steps.',
    g7: 'Don’t reread it all: stretch the computation. Each new dot mixes all sixteen steps, including the lie.',
    o3: 'Stretch the computation, then let go anywhere',
    e3: 'That’s still the original computation. Pull it all the way down.',
    g8: 'Caught: almost every dot was wrong. Checking without redoing: that’s the idea of a **proof**.',

    g9: 'A proof takes a while to make. Several machines share the job, one batch each.',
    o4: 'Take our batch’s proof to Core',
    e4: 'The flower is still closed: the proof isn’t ready. Wait for it to open.',
    e5: 'That proof is about another batch. Ours is in the middle.',
    g10: 'That’s the goal: Core checks the batch without redoing a single computation.',
    g11: 'We’re not there yet. The test network uses placeholder proofs, and Core doesn’t check them.',

    q: 'What does a valid proof tell you?',
    q1: 'That the computation is right',
    q2: 'That the computation stayed secret',
    q3: 'That the computation was easy',
    why: 'It says the result is right, nothing more. The data itself is published.',
  },
};
/** where each thing runs today */
export const where = [['testnet', '_w1'], ['mainnet', '_w2'], ['integration', '_w3']];
