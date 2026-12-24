import { defi as forge } from './forge.js'; import { defi as phares } from './phares.js'; import { defi as ancre } from './ancre.js'; import { defi as fourches } from './fourches.js';
import { defi as jumeaux } from './jumeaux.js'; import { defi as genesis } from './genesis.js'; import { defi as pali } from './pali.js'; import { defi as observatoire } from './observatoire.js';
/** the challenges that exist, by island */
export const DEFIS = Object.fromEntries([forge, phares, ancre, fourches, jumeaux, genesis, pali, observatoire].filter(Boolean).map(d => [d.id, d]));
