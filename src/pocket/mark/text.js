// The words of "Imite-moi". Short: most people read them while they play.
export const text = {
  fr: {
    _title: 'Imite-moi', _game: 'Archipel Syscoin', mute: 'Couper le son', unmute: 'Remettre le son', about: 'À propos', close: 'Fermer', early: 'Aperçu : le lien marchera une fois en ligne. Voici ce que l’autre verra.', early2: 'Aperçu : l’envoi marchera une fois le jeu en ligne.', back: 'Retour', door: 'Découvrir l’Archipel', next: 'Autre petit jeu : Une seule touche',
    _about: 'Imite-moi|Une perle trace une marque dans le verre, puis la lumière s’éteint. Refais la marque de mémoire, d’un seul trait.|Les cinq marques du jour sont les mêmes pour tout le monde.|Ici, à 95 %, ça passe. Une vraie signature est un calcul fait avec ta clé, différent pour chaque paiement. Presque juste, c’est faux, et tout le monde peut le vérifier.|Jeu communautaire non officiel autour de Syscoin, réalisé avec l’aide d’une IA. Rien à acheter, rien à gagner, aucun compte. Tes dessins restent sur ton appareil et dans les liens que tu envoies.',
    look: 'Regarde bien', turn: 'À toi, de mémoire', turn1: 'Refais la même marque', turn1m: 'D’un seul trait, sans lâcher', again: 'Regarde encore', short: 'Un peu plus long',
    v98: 'Impossible à distinguer', v95: 'Ça passe !', v90: 'À un cheveu', v80: 'Ça se voit un peu', v65: 'Ça se voit', v40: 'Mémoire de poisson rouge', v0: 'C’est très personnel',
    done: '{n} sur 500', day: 'jour {d}', dayof: 'Jour {d}. Les mêmes marques pour tout le monde.', best: 'ton record du jour : {n}', streak: '{n} jours de suite', truth: 'Une vraie signature est un calcul : presque juste, c’est faux.',
    t480: 'Main de maître', t450: 'Œil de lynx', t400: 'Bonne mémoire', t300: 'Style très libre', t0: 'Art abstrait',
    dare: 'Défier quelqu’un', share: 'Partager l’image', replay: 'Rejouer', five: 'Les cinq du jour',
    invent: 'Invente une marque, d’un seul trait', never: 'Un dessin, jamais ta vraie signature', yours: 'Trois essais pour la refaire. À qui l’envoies-tu ?', send: 'Envoyer', redo: 'Recommencer',
    dared: 'Quelqu’un a dessiné cette marque pour toi', dared2: 'Regarde bien, puis refais-la. Trois essais.', try_: 'Essai {i} sur 3', best3: 'Ton meilleur essai : {n} %', got: 'Imitation parfaite, ou presque', reply: 'Renvoyer la réponse', mine: 'Invente la tienne',
    answer: 'Ta marque a été refaite à {n} %', answer2: 'En blanc, le trait de l’autre', other: 'Invente une autre marque',
    copied: 'Lien copié', saved: 'Image enregistrée', msg_dare: 'J’ai dessiné une marque. Trois essais pour la refaire de mémoire :', msg_reply: 'J’ai refait ta marque à {n} %. Regarde :', msg_day: 'Imite-moi, jour {d} : {l}. {n} sur 500.', bad: 'Ce lien est abîmé. Voici les marques du jour.', seen: 'Marque {i} sur 5',
  },
  en: {
    _title: 'Copy Me', _game: 'Syscoin Archipelago', mute: 'Mute', unmute: 'Unmute', about: 'About', close: 'Close', early: 'Preview: the link will work once the game is online. Here’s what they’ll see.', early2: 'Preview: sending will work once the game is online.', back: 'Back', door: 'Discover the Archipelago', next: 'Another small game: One Touch',
    _about: 'Copy Me|A pearl draws a mark in the glass, then the light goes out. Draw it again from memory, in one stroke.|The five marks of the day are the same for everybody.|Here, 95% gets through. A real signature is a calculation made with your key, different for each payment. Almost right is wrong, and anyone can check it.|An unofficial community game about Syscoin, made with the help of an AI. Nothing to buy, nothing to win, no account. Your drawings stay on your device and in the links you send.',
    look: 'Watch closely', turn: 'Your turn, from memory', turn1: 'Now draw the same mark', turn1m: 'One stroke, without letting go', again: 'Watch again', short: 'A little longer',
    v98: 'Can’t tell them apart', v95: 'It gets through!', v90: 'So close', v80: 'It shows a little', v65: 'It shows', v40: 'Goldfish memory', v0: 'That’s very personal',
    done: '{n} out of 500', day: 'day {d}', dayof: 'Day {d}. The same marks for everybody.', best: 'your best today: {n}', streak: '{n} days in a row', truth: 'A real signature is a calculation: almost right is wrong.',
    t480: 'Master’s hand', t450: 'Eagle eye', t400: 'Good memory', t300: 'Very free style', t0: 'Abstract art',
    dare: 'Challenge someone', share: 'Share the picture', replay: 'Play again', five: 'Today’s five',
    invent: 'Invent a mark, in one stroke', never: 'A drawing, never your real signature', yours: 'Three tries to copy it. Who gets it?', send: 'Send', redo: 'Start over',
    dared: 'Someone drew this mark for you', dared2: 'Watch closely, then draw it again. Three tries.', try_: 'Try {i} of 3', best3: 'Your best try: {n}%', got: 'A perfect copy, or close to it', reply: 'Send your answer', mine: 'Invent your own',
    answer: 'Your mark was copied at {n}%', answer2: 'In white, their stroke', other: 'Invent another mark',
    copied: 'Link copied', saved: 'Picture saved', msg_dare: 'I drew a mark. You get three tries to copy it from memory:', msg_reply: 'I copied your mark at {n}%. Take a look:', msg_day: 'Copy Me, day {d}: {l}. {n} out of 500.', bad: 'This link is damaged. Here are today’s marks.', seen: 'Mark {i} of 5',
  },
};
// French typography: a line never breaks before : ; ! ? %
for (const k in text.fr) text.fr[k] = text.fr[k].replace(/ (?=[:;!?%])/g, '\u00a0');
