// Every word of the interface, in both languages. Same keys on both sides.
export const UI = {
  fr: {
    title: 'Archipel Syscoin',
    start: 'Embarquer', resume: 'Reprendre le voyage', restart: 'Recommencer à zéro', langLabel: 'Switch to English',
    credits: 'Jeu communautaire, non officiel. Il ne demande jamais de vraie clé et ne connecte aucun portefeuille. Faits vérifiés dans le code et la documentation publics de Syscoin.',
    next: 'Suite', land: 'Se poser', menu: 'Menu', map: 'Carte', sound: 'Son', soundOff: 'Son coupé', hint: 'Indice', hintDo: 'Montre-moi', quit: 'Quitter l’île', close: 'Fermer', cont: 'Continuer', autopilot: 'Pilote auto', heading: 'En route', langSure: 'Changer de langue relance cette île. Touche encore pour continuer en français.',
    done: 'Terminé', of: 'sur', wellDone: 'Île allumée', where: 'Aujourd’hui', source: 'Source',
    quizTitle: 'Une dernière question', right: 'Exact', wrong: 'Pas tout à fait', shard: 'Éclat de savoir',
    st_mainnet: 'En service sur le mainnet', st_testnet: 'Sur le réseau d’essai public', st_integration: 'En intégration', st_design: 'Conception de référence', st_timeless: 'Principe général',
    st_mainnet_d: 'Le mainnet est le réseau principal, celui des vrais SYS. Ce mécanisme y tourne aujourd’hui.', st_testnet_d: 'Tout le monde peut l’essayer sur un réseau d’essai (testnet), où l’argent ne vaut rien.', st_integration_d: 'En préparation dans le code public de Syscoin. Ce n’est pas encore en service, et aucune date n’est fixée.', st_design_d: 'Un plan publié avec son code, pour montrer comment cela pourrait marcher. Ce n’est pas un service ouvert.', st_timeless_d: 'Une idée générale, montrée avec un exemple simple. Elle ne dépend d’aucun réseau.',
    all: 'Tout',
    copy: 'Copier le texte', copied: 'Copié', replay: 'Explorer encore', result: 'Mon voyage', leftShards: 'Toutes les îles brillent. Éclats de savoir encore à trouver en vol : {n}', quality: 'Qualité', q_high: 'Haute', q_medium: 'Moyenne', q_low: 'Légère', settings: 'Réglages', loading: 'L’archipel sort de la brume', nowebgl: 'Ton navigateur n’arrive pas à ouvrir la 3D (WebGL 2). Essaie avec une version récente de Chrome, Edge, Firefox ou Safari.', crash: 'Le jeu n’a pas réussi à démarrer. Recharge la page, ou essaie avec un autre navigateur.',
    // title, pause, settings
    fresh: 'Nouveau voyage', keep: 'Garder mon voyage',
    challenges: 'Défis', pause: 'Pause', back: 'Reprendre', backTitle: 'Retour', settingsIntro: 'Chaque réglage s’applique tout de suite et reste sur cet appareil.',
    set_lang: 'Langue', set_sound: 'Son', set_music: 'Musique', set_fx: 'Effets et ambiance', set_text: 'Taille du texte', set_motion: 'Mouvements réduits', set_motion_d: 'Moins de secousses, de flou et de balancements.', set_easy: 'Vol facile', set_easy_d: 'La Luciole évite les collines toute seule et t’aide à viser les anneaux des régates.', set_hand: 'Boutons à gauche', set_hand_d: 'Les commandes passent du côté de la main gauche.', set_quality_d: 'Si l’image saccade, choisis un niveau plus léger.', t_s: 'Normale', t_m: 'Grande', t_l: 'Très grande', play: 'Voyage', access: 'Confort', langHere: 'Changer de langue relance l’île en cours.',
    // dialogue and play
    log: 'Relire les dernières bulles', logTitle: 'Derniers dialogues', logIntro: 'Du plus récent au plus ancien.', logEmpty: 'Personne n’a encore parlé.', g_tap: 'À toucher', g_drag: 'À faire glisser', g_hold: 'Appui maintenu', g_swipe: 'D’un geste', g_pick: 'À choisir', g_eye: 'Observe', statusAsk: 'Est-ce déjà en service ?', step: 'Étape {n} sur {of}',
    // arrival, end of an island: where a mechanism stands in a word or two, and how far the payment has gone
    ashore: 'Débarquer', act: 'Acte {n} sur {t}', isleOf: 'Île {n} sur {t}', s_mainnet: 'En service', s_testnet: 'Réseau d’essai', s_integration: 'En intégration', s_design: 'Conception', s_timeless: 'Principe', w_signed: 'Signé', w_mined: 'Miné', w_locked: 'Verrouillé', w_arrived: 'Arrivé', wayIs: 'Notre paiement : {s}',
    // map
    mapTitle: 'Carte de l’archipel', here: 'Tu es ici', best: 'Record',
    // codex
    search: 'Chercher un mot', noResult: 'Aucune fiche ne correspond. Essaie un autre mot.', fam_all: 'Toutes', fam_base: 'Les bases', fam_bitcoin: 'Minage et Bitcoin', fam_sentries: 'Sentries et verrous', fam_core: 'Core et NEVM', fam_zksys: 'zkSYS', fam_pali: 'Pali et comptes', fam_shards: 'Éclats de savoir', seeAlso: 'Voir aussi', toIsle: 'Aller sur cette île', filterBy: 'Filtrer par état', backList: 'Toutes les fiches', openBook: 'Ouvrir la fiche', inPractice: 'Concrètement',
    // result
    savePic: 'Enregistrer l’image', sharePic: 'Partager', saved: 'Image enregistrée', holdPic: 'Appui long sur l’image pour la garder', clickPic: 'Clic droit sur l’image pour la garder',
    // challenges
    aimFor: 'Prochain objectif : {n} points', lookAgain: 'À revoir', turnedT: 'Tu as tourné ton écran', turnedP: 'Le chrono attend. Tu peux repartir du début avec le même tirage, mis en page pour ce sens.', turnedAgain: 'Recommencer', turnedGo: 'Continuer',
    challenge: 'Défi', dailyDefi: 'Le défi du jour', rivalSays: 'Score à battre : {n}', rival: 'À battre', rivalBeaten: 'Battu !', ready: 'Commencer', streak: 'D’affilée', perfects: 'Coups parfaits', again2: 'Rejouer', dare: 'Défier quelqu’un', learnIt: 'Apprendre la règle', toSea: 'Reprendre la mer', quitDefi: 'Quitter le défi', dareText: 'J’ai fait {n} points au défi « {t} » de l’Archipel Syscoin, un jeu communautaire non officiel. À toi, avec le même tirage.', dareCode: 'Code du défi : {c}', code: 'Code', byHand: 'La page n’a pas le droit de copier. Voici le texte, à copier à la main :',
    rank0: 'Pas encore de médaille', rank1: 'Médaille de bronze', rank2: 'Médaille d’argent', rank3: 'Médaille d’or', record: 'Nouveau record', goNow: 'C’est parti !', boost: 'Élan', key_enter: 'Entrée', key_space: 'Espace',
    // the board of challenges
    boardIntro: 'Des jeux d’adresse d’une minute environ. Chacun reprend la règle d’une île.', medalsOf: '{n} médailles sur {t}', dailyNote: 'Le même tirage pour tout le monde, jusqu’à minuit.', dailyBest: 'Ton score du jour : {n}', dailyAgain: 'Faire mieux', playIt: 'Jouer', streak1: 'Premier jour', streakN: '{n} jours de suite',
    haveCode: 'J’ai un code', codeHelp: 'Colle le code ou le lien reçu', codeGo: 'Relever', codeBad: 'Ce code ne mène à aucun défi. Il ressemble à forge.123.4500.', metal1: 'le bronze', metal2: 'l’argent', metal3: 'l’or', toMetal: 'Encore {n} points pour {m}', firstMetal: 'Le bronze à {n} points', goldGot: 'L’or est à toi', regattas: 'Régates autour des îles', notRun: 'À courir', isleDefis: 'Les défis des huit îles', sec: '{n} secondes',
    takeDefi: 'Relever le défi', defiHere: 'Défi', tStory: 'L’île qui l’explique', tFresh: 'Un défi à découvrir', tClose: 'Tout près d’une médaille', tRace: 'Une régate à gagner',
    sameDraw: 'Le même tirage que pour le score à battre', later: 'Plus tard', allBoard: 'Tous les défis', gotMedal: 'Nouvelle médaille', points: 'points', rivalLost: 'Il manque {n} points pour passer devant',
    // for real: checks outside the game, and the other guide
    fam_field: 'Pour de vrai', fieldTitle: 'Vérifie-le pour de vrai', fieldIntro: 'Neuf vérifications à faire toi-même, hors du jeu. Les commandes ne font que lire : elles ne déplacent aucun argent et ne coûtent rien.', lvl1: 'Un navigateur suffit', lvl2: 'Dans un terminal', lvl3: 'Avec ton propre nœud', seeIt: 'Ce que tu dois voir', copyCmd: 'Copier', openAt: 'Ouvrir {s}',
    jagLine: 'Vois-le autrement : le guide illustré de Jag', jagNote: 'Un autre projet de la communauté, indépendant de ce jeu. Il s’ouvre dans un nouvel onglet.',
    // opened inside another page
    fullGame: 'Jeu complet', fullGameD: 'Huit îles, le vol, les défis et le carnet.', playStory: 'Jouer l’histoire', replayStory: 'Rejouer l’histoire', unofficial: 'Jeu communautaire, non officiel',
  },
  en: {
    title: 'Syscoin Archipelago',
    start: 'Set sail', resume: 'Resume the journey', restart: 'Start over', langLabel: 'Passer en français',
    credits: 'Unofficial community game. It never asks for a real key and never connects a wallet. Facts checked against Syscoin’s public code and documentation.',
    next: 'Next', land: 'Land', menu: 'Menu', map: 'Map', sound: 'Sound', soundOff: 'Sound off', hint: 'Hint', hintDo: 'Show me', quit: 'Leave the island', close: 'Close', cont: 'Continue', autopilot: 'Autopilot', heading: 'On course', langSure: 'Changing the language restarts this island. Tap again to continue in English.',
    done: 'Done', of: 'of', wellDone: 'Island lit', where: 'Today', source: 'Source',
    quizTitle: 'One last question', right: 'Correct', wrong: 'Not quite', shard: 'Shard of knowledge',
    st_mainnet: 'Live on mainnet', st_testnet: 'On the public test network', st_integration: 'In integration', st_design: 'Reference design', st_timeless: 'General principle',
    st_mainnet_d: 'Mainnet is the main network, the one with real SYS. This already runs there today.', st_testnet_d: 'Anyone can try it on a test network (testnet), where the money is worth nothing.', st_integration_d: 'Being prepared in Syscoin’s public code. It isn’t live yet, and no date has been set.', st_design_d: 'A plan published with its code, to show how this could work. It isn’t an open service.', st_timeless_d: 'A general idea, shown with a simple example. It doesn’t depend on any network.',
    all: 'All',
    copy: 'Copy the text', copied: 'Copied', replay: 'Keep exploring', result: 'My journey', leftShards: 'Every island is lit. Shards of knowledge still to find in flight: {n}', quality: 'Quality', q_high: 'High', q_medium: 'Medium', q_low: 'Low', settings: 'Settings', loading: 'The archipelago rises from the mist', nowebgl: 'Your browser could not open 3D graphics (WebGL 2). Try a recent Chrome, Edge, Firefox or Safari.', crash: 'The game could not start. Reload the page, or try another browser.',
    // title, pause, settings
    fresh: 'New journey', keep: 'Keep my journey',
    challenges: 'Challenges', pause: 'Paused', back: 'Resume', backTitle: 'Back', settingsIntro: 'Every setting applies right away and stays on this device.',
    set_lang: 'Language', set_sound: 'Sound', set_music: 'Music', set_fx: 'Effects and ambience', set_text: 'Text size', set_motion: 'Reduced motion', set_motion_d: 'Less shaking, blur and swaying.', set_easy: 'Easy flight', set_easy_d: 'The Firefly avoids the hills on its own and helps you aim for the rings in regattas.', set_hand: 'Buttons on the left', set_hand_d: 'The controls move to the left-hand side.', set_quality_d: 'If the picture stutters, pick a lighter level.', t_s: 'Normal', t_m: 'Large', t_l: 'Very large', play: 'Journey', access: 'Comfort', langHere: 'Changing the language restarts the current island.',
    // dialogue and play
    log: 'Read the last lines again', logTitle: 'Recent dialogue', logIntro: 'Latest first.', logEmpty: 'Nobody has spoken yet.', g_tap: 'Tap', g_drag: 'Drag', g_hold: 'Press and hold', g_swipe: 'Swipe', g_pick: 'Choose', g_eye: 'Watch', statusAsk: 'Is it live yet?', step: 'Step {n} of {of}',
    // arrival, end of an island: where a mechanism stands in a word or two, and how far the payment has gone
    ashore: 'Go ashore', act: 'Act {n} of {t}', isleOf: 'Island {n} of {t}', s_mainnet: 'Live', s_testnet: 'Test network', s_integration: 'In integration', s_design: 'Design', s_timeless: 'Principle', w_signed: 'Signed', w_mined: 'Mined', w_locked: 'Locked', w_arrived: 'Arrived', wayIs: 'Our payment: {s}',
    // map
    mapTitle: 'Map of the archipelago', here: 'You are here', best: 'Best',
    // codex
    search: 'Look up a word', noResult: 'No entry matches. Try another word.', fam_all: 'All', fam_base: 'The basics', fam_bitcoin: 'Mining and Bitcoin', fam_sentries: 'Sentries and locks', fam_core: 'Core and NEVM', fam_zksys: 'zkSYS', fam_pali: 'Pali and accounts', fam_shards: 'Shards of knowledge', seeAlso: 'See also', toIsle: 'Go to this island', filterBy: 'Filter by status', backList: 'All entries', openBook: 'Open the entry', inPractice: 'In practice',
    // result
    savePic: 'Save the picture', sharePic: 'Share', saved: 'Picture saved', holdPic: 'Long-press the picture to keep it', clickPic: 'Right-click the picture to keep it',
    // challenges
    aimFor: 'Next goal: {n} points', lookAgain: 'Worth another look', turnedT: 'You turned your screen', turnedP: 'The clock is waiting. You can start over with the same draw, laid out for this direction.', turnedAgain: 'Start over', turnedGo: 'Carry on',
    challenge: 'Challenge', dailyDefi: 'Today’s challenge', rivalSays: 'Score to beat: {n}', rival: 'To beat', rivalBeaten: 'Beaten!', ready: 'Start', streak: 'In a row', perfects: 'Perfect moves', again2: 'Play again', dare: 'Challenge a friend', learnIt: 'Learn the rule', toSea: 'Back to the sea', quitDefi: 'Leave the challenge', dareText: 'I scored {n} points in the “{t}” challenge of the Syscoin Archipelago, an unofficial community game. Your turn, with the same draw.', dareCode: 'Challenge code: {c}', code: 'Code', byHand: 'This page isn’t allowed to copy. Here is the text, to copy by hand:',
    rank0: 'No medal yet', rank1: 'Bronze medal', rank2: 'Silver medal', rank3: 'Gold medal', record: 'New best', goNow: 'Go!', boost: 'Boost', key_enter: 'Enter', key_space: 'Space',
    // the board of challenges
    boardIntro: 'Games of skill, about a minute each. Each one uses the rule of an island.', medalsOf: '{n} medals out of {t}', dailyNote: 'The same draw for everyone, until midnight.', dailyBest: 'Your score today: {n}', dailyAgain: 'Do better', playIt: 'Play', streak1: 'First day', streakN: '{n} days in a row',
    haveCode: 'I have a code', codeHelp: 'Paste the code or link you received', codeGo: 'Take it on', codeBad: 'This code doesn’t lead to a challenge. It should look like forge.123.4500.', metal1: 'bronze', metal2: 'silver', metal3: 'gold', toMetal: '{n} points to {m}', firstMetal: 'Bronze at {n} points', goldGot: 'The gold is yours', regattas: 'Regattas around the islands', notRun: 'Not raced', isleDefis: 'The challenges of the eight islands', sec: '{n} seconds',
    takeDefi: 'Take the challenge', defiHere: 'Challenge', tStory: 'The island that explains it', tFresh: 'A challenge to discover', tClose: 'Very close to a medal', tRace: 'A regatta to win',
    sameDraw: 'The same draw as the score to beat', later: 'Later', allBoard: 'All challenges', gotMedal: 'New medal', points: 'points', rivalLost: '{n} points short of the lead',
    // for real: checks outside the game, and the other guide
    fam_field: 'For real', fieldTitle: 'Check it for real', fieldIntro: 'Nine checks to do yourself, outside the game. The commands only read: they move no money and cost nothing.', lvl1: 'A browser is enough', lvl2: 'In a terminal', lvl3: 'With your own node', seeIt: 'What you should see', copyCmd: 'Copy', openAt: 'Open {s}',
    jagLine: 'See it another way: Jag’s illustrated guide', jagNote: 'Another community project, independent of this game. It opens in a new tab.',
    // opened inside another page
    fullGame: 'Full game', fullGameD: 'Eight islands, the flight, the challenges and the notebook.', playStory: 'Play the story', replayStory: 'Replay the story', unofficial: 'Unofficial community game',
  },
};
// French typography: a line never breaks before : ; ! ? » nor after «
for (const k in UI.fr) UI.fr[k] = UI.fr[k].replace(/ (?=[:;!?»])/g, '\u00a0').replace(/« /g, '«\u00a0');
