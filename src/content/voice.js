// Words of the feedback card. The answers are written once: on the buttons, and in the text that the player sends. Both languages hold the same keys.
export const VOICE = {
  fr: {
    open: 'Donner mon avis', title: 'Ton avis', intro: 'Vingt secondes suffisent, et rien n’est obligatoire.',
    mark: 'C’était comment ?', marks: ['décevant', 'moyen', 'correct', 'bien', 'excellent'], hint: 'De une à cinq perles', lan: '1 perle sur 5', lans: '{n} perles sur 5', rate: '{n} sur 5',
    got: 'Tu comprends mieux Syscoin ?', gots: { yes: 'oui', some: 'un peu', no: 'non' },
    stuck: 'Où ça a coincé ?', several: 'Plusieurs choix possibles', stucks: { none: 'nulle part', start: 'trop lent à démarrer', long: 'trop long', text: 'trop de texte', move: 'un geste pas clair', tech: 'trop technique', slow: 'image lente ou saccadée', bug: 'un bug' },
    word: 'Une idée, un bug, un mot ?', optional: 'Facultatif', where: 'Sur quelle île, et à quel moment ?', most: '500 caractères au plus',
    letter: 'Voici exactement ce qui part', wait: 'Réponds à une question, et le texte s’écrit ici.',
    safe: 'Le jeu n’envoie jamais rien tout seul. C’est toi qui choisis où va ce texte : le mieux est là où tu as trouvé le jeu.',
    share: 'Partager', copy: 'Copier', git: 'Ouvrir sur GitHub', gitNote: 'Il faut un compte GitHub, et ce que tu y écris est public.',
    thanks: 'Merci !', shared: 'C’est avec des retours comme le tien que le jeu s’améliore.', copied: 'Le texte est copié. Colle-le là où tu as trouvé le jeu, ou envoie-le à la personne qui te l’a fait découvrir.',
    head: 'Mon avis sur le jeu Archipel Syscoin', issue: 'Avis sur le jeu', version: 'Version {v}, en français', noVersion: 'Jeu en français',
    device: '{d}, fenêtre {w} × {h}, qualité d’image {q}', phone: 'Téléphone', tablet: 'Tablette', computer: 'Ordinateur',
    isle: '{n} île terminée sur {t}', isles: '{n} îles terminées sur {t}', express: 'version express terminée', noExpress: 'version express pas terminée', start: 'Démarrage : accueil affiché en {a} s, monde prêt {b} s après le choix',
  },
  en: {
    open: 'Give feedback', title: 'Feedback', intro: 'Twenty seconds is enough, and nothing is required.',
    mark: 'How was it?', marks: ['disappointing', 'so-so', 'okay', 'good', 'excellent'], hint: 'From one to five pearls', lan: '1 pearl out of 5', lans: '{n} pearls out of 5', rate: '{n} out of 5',
    got: 'Do you understand Syscoin better?', gots: { yes: 'yes', some: 'a little', no: 'no' },
    stuck: 'What got in the way?', several: 'Pick all that apply', stucks: { none: 'nothing', start: 'slow to start', long: 'too long', text: 'too much text', move: 'an unclear gesture', tech: 'too technical', slow: 'slow or choppy picture', bug: 'a bug' },
    word: 'An idea, a bug, anything else?', optional: 'Optional', where: 'On which island, and at what moment?', most: '500 characters at most',
    letter: 'Here is exactly what gets sent', wait: 'Answer one question, and the text writes itself here.',
    safe: 'The game never sends anything by itself. You choose where this text goes: the best place is where you found the game.',
    share: 'Share', copy: 'Copy', git: 'Open on GitHub', gitNote: 'You need a GitHub account, and what you write there is public.',
    thanks: 'Thank you!', shared: 'Feedback like yours is how the game gets better.', copied: 'The text is copied. Paste it where you found the game, or send it to the person who told you about it.',
    head: 'My feedback on the game Syscoin Archipelago', issue: 'Feedback on the game', version: 'Version {v}, in English', noVersion: 'Game in English',
    device: '{d}, {w} × {h} window, {q} picture quality', phone: 'Phone', tablet: 'Tablet', computer: 'Computer',
    isle: '{n} island finished out of {t}', isles: '{n} islands finished out of {t}', express: 'express version finished', noExpress: 'express version not finished', start: 'Start: welcome screen after {a} s, world ready {b} s after the choice',
  },
};
// French typography: a line never breaks before : ; ! ?
for (const k in VOICE.fr) if (typeof VOICE.fr[k] === 'string') VOICE.fr[k] = VOICE.fr[k].replace(/ (?=[:;!?])/g, '\u00a0');
