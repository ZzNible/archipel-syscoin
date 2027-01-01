// Short lines that only the code of the interface needs. A key of the same name in content/ui.js wins over these. Same keys in both languages.
export const WORDS = {
  fr: {
    leaveNote: 'Ce chapitre recommencera du début.', leaveDefi: 'Cette partie sera perdue.', tangled: 'Cette île s’est emmêlée et t’a rendu la barre. Rien n’est perdu : reviens quand tu veux.', haze: 'L’île sort de la brume…',
    scoreIs: 'Les figures rapportent des **lueurs**, pour décorer ton bateau.', firstIsle: 'Île à découvrir d’abord : {isle}', allSettings: 'Tous les réglages', soon: 'Attends le bon moment',
  },
  en: {
    leaveNote: 'This chapter will start again from the beginning.', leaveDefi: 'This game will be lost.', tangled: 'This island got into a tangle, so the helm is yours again. Nothing is lost: come back whenever you like.', haze: 'The island is coming out of the mist…',
    scoreIs: 'Tricks earn **glimmers**, to decorate your boat.', firstIsle: 'Island to discover first: {isle}', allSettings: 'All settings', soon: 'Wait for the right moment',
  },
};
// French typography: a line never breaks before : ; ! ? » nor after «
for (const k in WORDS.fr) WORDS.fr[k] = WORDS.fr[k].replace(/ (?=[:;!?»])/g, '\u00a0').replace(/« /g, '«\u00a0');
