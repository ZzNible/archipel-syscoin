// Chapter 1. How a payment enters the chain: signed, put in a block, mined; and Bitcoin's work serves Syscoin too.
import { stage } from '../core/stage.js';
import { THREE } from '../core/kit.js';
import { landmark, crew } from './set_forge.js';

const text = {
  fr: {
    t1: 'Signe ton paiement.', o1: 'Trace la ligne', o2: 'Glisse le paiement dans le bloc', o3: 'Frappe au bon moment', o4: 'Maintiens', o5: 'Touche le nouveau bloc', e2: 'Ce bloc est déjà fermé.', e3: 'Trop tôt.', e4: 'Trop tard.', 
    _name: 'La Forge', _teach: 'Un seul travail pour Bitcoin et Syscoin', _done: 'La Forge travaille pour deux chaînes', _keep: 'Un seul coup, deux juges : chaque chaîne a **sa propre cible**.',
    _points: ['Le même calcul SHA-256 sert à Bitcoin **et** à Syscoin, sans hachage en plus.', 'On remplit la capsule **avant** de frapper : un octet changé, et tout est perdu.'],
    _next: 'Le bloc est né, mais les derniers peuvent encore changer. Qui peut les figer ?',
    _w1: 'Le minage fusionné AuxPoW est en service. L’étiquette sys y est obligatoire depuis le bloc 2 010 345.', _w2: 'Les hash du jeu sont de vrais SHA-256 doubles, mais les cibles sont élargies : les vraies sont incomparablement plus basses. Et dans une vraie mine, c’est le hasard qui frappe, pas ton geste.',
    n1: 'La **Forge** ! Ici naissent les [[block|blocs]], des pages de paiements accrochées en **chaîne**. Chacun demande un énorme calcul, le [[miner|minage]]. Ici, miner, c’est frapper.', o0: 'Frappe **trois coups** sur l’enclume',
    f1: 'Quelle frappe ! Mais elle n’a servi qu’à [[bitcoin|Bitcoin]], une autre chaîne, la plus ancienne. **Syscoin** reste éteinte. Un même coup peut servir aux deux : c’est [[auxpow|AuxPoW]], le minage fusionné.',
    f2: 'Voici la [[coinbase|coinbase]], la première transaction du bloc Bitcoin. Le mineur a le droit d’y écrire : mettons-y l’**empreinte** de ton bloc Syscoin.', o1: 'Glisse l’**empreinte** de ton bloc dans la capsule', c_print: 'Empreinte de ton bloc Syscoin', w_out: 'Cette case attend l’étiquette sys. L’**empreinte** va de l’autre côté.',
    f3: 'L’[[tag|étiquette sys]] nomme un bloc Syscoin récent. Sans elle, Syscoin refuse ton bloc.', o2: 'Pose l’**étiquette sys** dans la dernière case', c_seal: 'Étiquette sys', f6: 'Capsule fermée : son empreinte entre dans le bloc Bitcoin. Désormais, **on n’y touche plus**.',
    f7: 'Chaque coup essaie un numéro, le [[nonce|nonce]]. Il en sort un [[hash|hash]], un nombre imprévisible : plus il est bas, plus l’aiguille va au milieu. **Bleu** : Syscoin accepte. Cœur **orange** : Bitcoin aussi.', o4: 'Garde le doigt sur l’enclume : la machine essaie nonce après nonce', o4k: 'Garde le bouton enfoncé : la machine essaie nonce après nonce', t_sys: 'Cible Syscoin', t_btc: 'Cible Bitcoin', strikes: 'Nonces essayés',
    f8: '**{v}** ! La cible bleue dit oui, l’orange dit non. À qui livrer ce bloc ?', o5: 'Glisse la lanterne vers la bonne porte : **Syscoin** ou **Bitcoin** ?', g_sys: 'Syscoin', g_btc: 'Bitcoin', e_btc: 'Bitcoin refuse : {v} dépasse **sa** cible. Chaque réseau juge seul.',
    f9: 'Un bloc **Syscoin** est né, et Bitcoin n’a rien vu : c’est le cas le plus fréquent. Nouveau bloc, nouvelle capsule. À toi le marteau : ton geste remplace le hasard.', o6: 'Frappe quand l’aiguille est dans le cœur **orange**', m_high: '**{v}** : au-dessus des deux cibles. Ça arrive tout le temps.', m_sys: '**{v}** : encore un bloc **Syscoin**. Bitcoin est plus exigeant.', both: 'Deux mondes !',
    f11: '**{v}**, sous **les deux** cibles ! Un seul coup, deux chaînes qui avancent. Plus Syscoin reçoit de travail, plus il coûte cher de réécrire ses derniers blocs.',
    f12: 'Oh… une faute dans la capsule, juste là. Je la corrige vite, avant que quelqu’un la voie ?', a_fix: 'Oui, corrige-la', a_no: 'Non, on n’y touche plus', ok_no: 'Bien vu ! Regarde ce qui se serait passé.', f13: 'Aïe ! Les deux réseaux refusent. Vite, je remets l’octet d’avant…', f14: 'Un octet changé, et le hash saute de {a} à **{b}** : tout est perdu. On écrit **avant** de frapper, jamais après.',
    q: 'Demain, la cible de Bitcoin devient deux fois plus dure à atteindre. Qu’est-ce que ça change dans le contrôle d’un bloc Syscoin ?', q1: 'Sa cible devient deux fois plus dure, elle aussi', q2: 'Rien : Syscoin compare le hash à sa propre cible', q3: 'Il faut attendre qu’un bloc Bitcoin l’accepte', why: 'La cible de Syscoin est écrite dans le bloc Syscoin lui-même. La difficulté de Bitcoin n’intervient pas dans ce contrôle : un travail, deux juges.',
  },
  en: {
    t1: 'Signe ton paiement.', o1: 'Trace la ligne', o2: 'Glisse le paiement dans le bloc', o3: 'Frappe au bon moment', o4: 'Maintiens', o5: 'Touche le nouveau bloc', e2: 'Ce bloc est déjà fermé.', e3: 'Trop tôt.', e4: 'Trop tard.', 
    _name: 'The Forge', _teach: 'One piece of work for Bitcoin and Syscoin', _done: 'The Forge now works for two chains', _keep: 'One blow, two judges: each chain has **its own target**.',
    _points: ['The same SHA-256 work serves Bitcoin **and** Syscoin, with no extra hashing.', 'Fill the capsule **before** you strike: change one byte, and all is lost.'],
    _next: 'The block is born, but the latest ones can still change. Who can freeze them?',
    _w1: 'AuxPoW merged mining is live. It has required the sys tag since block 2,010,345.', _w2: 'Hashes in this game are real double SHA-256, but the targets are widened: real ones are incomparably lower. And in a real mine, chance swings the hammer, not your timing.',
    n1: 'The **Forge**! [[block|Blocks]] are born here: pages of payments hooked together in a **chain**. Each takes a huge computation, called [[miner|mining]]. Here, mining means striking.', o0: 'Strike the anvil **three times**',
    f1: 'What a swing! But it only served [[bitcoin|Bitcoin]], another chain, the oldest one. **Syscoin** stays dark. The same blow can serve both: that is [[auxpow|AuxPoW]], merged mining.',
    f2: 'This is the [[coinbase|coinbase]], the first transaction of the Bitcoin block. The miner may write in it: let’s add the **fingerprint** of your Syscoin block.', o1: 'Drag the **fingerprint** of your block into the capsule', c_print: 'Fingerprint of your Syscoin block', w_out: 'This slot is waiting for the sys tag. The **fingerprint** goes on the other side.',
    f3: 'The [[tag|sys tag]] names a recent Syscoin block. Without it, Syscoin refuses your block.', o2: 'Put the **sys tag** in the last slot', c_seal: 'sys tag', f6: 'Capsule closed: its fingerprint goes into the Bitcoin block. From now on, **nobody touches it**.',
    f7: 'Each blow tries a number, the [[nonce|nonce]]. Out comes a [[hash|hash]], a number nobody can predict: the lower it is, the closer to the middle. **Blue**: Syscoin accepts. **Orange** heart: Bitcoin does too.', o4: 'Keep your finger on the anvil: the machine tries nonce after nonce', o4k: 'Keep the button down: the machine tries nonce after nonce', t_sys: 'Syscoin target', t_btc: 'Bitcoin target', strikes: 'Nonces tried',
    f8: '**{v}**! The blue target says yes, the orange one says no. Who gets this block?', o5: 'Drag the lantern to the correct gate: **Syscoin** or **Bitcoin**?', g_sys: 'Syscoin', g_btc: 'Bitcoin', e_btc: 'Bitcoin refuses: {v} is above **its** target. Each network judges for itself.',
    f9: 'A **Syscoin** block is born, and Bitcoin never noticed: the most common case. New block, new capsule. Your turn to strike: here, your timing stands in for chance.', o6: 'Strike when the needle is in the **orange** heart', m_high: '**{v}**: above both targets. It happens all the time.', m_sys: '**{v}**: another **Syscoin** block. Bitcoin is harder to please.', both: 'Two worlds!',
    f11: '**{v}**, below **both** targets! One blow, two chains moving forward. The more work Syscoin receives, the more it costs to rewrite its latest blocks.',
    f12: 'Oh… a mistake in the capsule, right there. Shall I fix it quickly, before anybody sees?', a_fix: 'Yes, fix it', a_no: 'No, nobody touches it', ok_no: 'Well spotted! Look what would have happened.', f13: 'Ouch! Both networks refuse. Quick, I am putting the old byte back…', f14: 'One byte changed, and the hash jumps from {a} to **{b}**: all is lost. We write **before** we strike, never after.',
    q: 'Tomorrow, Bitcoin’s target becomes twice as hard to reach. What changes in the check of a Syscoin block?', q1: 'Its target becomes twice as hard too', q2: 'Nothing: Syscoin compares the hash with its own target', q3: 'It has to wait for a Bitcoin block to accept it', why: 'Syscoin’s target is written in the Syscoin block itself. Bitcoin’s difficulty plays no part in this check: one piece of work, two judges.',
  },
};

async function play(ctx) {
  const S = stage(ctx), port = ctx.portrait, V = (x, y, z) => new THREE.Vector3(x, y, z); S.steps = 5; const { ferro } = crew(ctx); void ferro; S.calm(0.75, { r0: 9 });
  // 1. sign: a line drawn from the key to the payment
  const p = S.pearl({ ours: false, r: 0.24 }), C = port ? V(0, 1.7, 3) : V(1.4, 1.6, 3); p.position.copy(C).add(V(1.55, 0.2, 0)); const way = [[-1.6, -0.35], [-1.1, 0.35], [-0.75, -0.3], [-0.35, 0.3], [0, -0.2], [0.35, 0.2], [0.8, 0], [1.3, 0.16]].map(([x, y]) => C.clone().add(V(x, y, 0)));
  S.frame([{ at: C.toArray(), w: 3.8, h: 1.4, d: 0.4 }], { dur: 1.6 }); await S.enter(p); await ctx.say('t1', { who: 'ferro' }); const ink = await S.trace(way, { key: 'o1' }); void ink; await ctx.wait(0.6);
  // 2. into the open block
  const A = S.chain({ at: port ? [0, 0.95, 0] : [1.4, 1.1, 0], first: 2997, count: 2 }); const b = S.block({ kind: 'clear', n: S.num(2999), pays: 4 }); b.position.set(port ? 0 : 4.6, port ? 5.4 : 1.1, 0.4); S.frame([A, b], { dur: 1.4 }); await S.slide(p, b, { key: 'o2', no: [[A.blocks[1], 'e2']] });
  // 3. strike
  const q = await S.beat(b, { key: 'o3', miss: ['e3', 'e4'], reps: 2 }); void q;
  // 4. hold, 5. choose
  await S.press(b, { key: 'o4', time: 1.4, onTick: k => b.lit(k) }); await S.pick([A.blocks[0], b], { key: 'o5', ok: 1, no: 'e2' }); return { noRecap: false };
}

export const level = { id: 'forge', steps: 5, cast: { ferro: { fr: 'Ferro, maître de forge', en: 'Ferro, forge master', color: '#b4552d' } }, where: [['mainnet', '_w1']], text, landmark, play };
