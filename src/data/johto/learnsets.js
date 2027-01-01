// JOHTO-02 | the Combat 2.2 learnsets of the Johto species (rules.combatMoves 'mvp1'), and the lookup every move module
// reads so a Johto Pokémon has moves too.
//
// Combat 2.2 is frozen (combat2/learnsets.js byte for byte, tests/c23div.test.js): no new move, no Steel / Dark move —
// the Johto families use EXISTING moves only, by the same rules as Kanto's (combat2/learnsets.js header): written per
// evolution family, a later stage only ADDS options ([move, minStage]), the first Special is what a starter / caught
// Pokémon knows, and every Special / Powerful move is type-consistent (tests/johtoSpecies.test.js). In Combat 2.2 a
// Pokémon attacks with its species' attack type (the basic attack's type is the user's), so Murkrow's attacks are Dark
// without a Dark move. PLAYTEST PROPOSALS, like the stats (data/johto/species.js).
//
// learnsetFor / speciesCanKnow: Kanto's own functions for every Kanto species (the very same frozen objects, so nothing
// Kanto changes); the Johto table only for a Johto species. Crobat (family zubat) shares Zubat's Kanto family moves, so a
// Golbat keeps everything it knows when it evolves.
import { FAMILY_MOVES, learnsetFor as kantoLearnsetFor } from '../../combat2/learnsets.js';
import { MOVE_DEFINITIONS } from '../../combat2/moves.js';
import { JOHTO_SPECIES } from './species.js';

export const JOHTO_FAMILY_MOVES = Object.freeze({
  chikorita: { basic: 'tackle', special: ['growl', 'absorb', ['sleepPowder', 2]], powerful: ['razorLeaf', ['bodySlam', 2], ['solarBeam', 3]] },
  cyndaquil: { basic: 'tackle', special: ['ember', 'smokescreen', ['quickAttack', 2]], powerful: ['flamethrower', ['fireBlast', 3]] },
  totodile: { basic: 'bite', special: ['leer', ['screech', 2]], powerful: ['bubbleBeam', ['slash', 2], ['hydroPump', 3]] },
  sentret: { basic: 'scratch', special: ['defenseCurl', 'quickAttack'], powerful: ['furySwipes', ['slam', 2]] },
  hoothoot: { basic: 'peck', special: ['growl', 'doubleTeam'], powerful: ['wingAttack', ['takeDown', 2]] },
  ledyba: { basic: 'cometPunch', special: ['supersonic', 'swift'], powerful: [['wingAttack', 2]] },
  spinarak: { basic: 'bite', special: ['poisonSting', 'stringShot', ['leechLife', 2]], powerful: ['furySwipes', ['pinMissile', 2]] },
  mareep: { basic: 'thundershock', special: ['growl', 'thunderWave'], powerful: ['thunderPunch', ['thunder', 3]] },
  wooper: { basic: 'waterGun', special: ['tailWhip'], powerful: ['slam', ['earthquake', 2]] },
  // batch 2 (PLAYTEST PROPOSALS — the nearest EXISTING move where the Gen 2 one is missing: Hoppip's Mega Drain → Razor
  // Leaf, Natu's Night Shade / Confuse Ray → Supersonic + Psybeam, Snubbull's Scary Face → Leer, Granbull's punches → Mega Punch)
  hoppip: { basic: 'tackle', special: ['stunSpore', 'tailWhip', ['sleepPowder', 2]], powerful: ['razorLeaf', ['solarBeam', 3]] },
  natu: { basic: 'peck', special: ['leer', 'supersonic'], powerful: ['psybeam', ['psychic', 2]] },
  snubbull: { basic: 'bite', special: ['tailWhip', 'leer'], powerful: ['takeDown', ['megaPunch', 2]] },
  dunsparce: { basic: 'tackle', special: ['glare', 'defenseCurl'], powerful: ['takeDown'] },
  miltank: { basic: 'tackle', special: ['growl', 'defenseCurl'], powerful: ['stomp', 'bodySlam'] },
  togepi: { basic: 'pound', special: ['growl', 'swift'], powerful: [['doubleEdge', 2], ['wingAttack', 2]] },
  murkrow: { basic: 'peck', special: ['leer', 'swift'], powerful: ['wingAttack', 'furyAttack'] },
  zubat: FAMILY_MOVES.zubat, // Crobat: Zubat / Golbat's own (Kanto) family moves
});

const entry = (e) => (Array.isArray(e) ? { move: e[0], minStage: e[1] } : { move: e, minStage: 1 });
const open = (list, stage) => list.map(entry).filter((e) => e.minStage <= stage).map((e) => e.move);
function learnsetOf(species) {
  const fam = JOHTO_FAMILY_MOVES[species.family];
  if (!fam) throw new Error(`No Johto family moves for ${species.id} (family ${species.family})`);
  return Object.freeze({ basic: fam.basic, special: Object.freeze(open(fam.special, species.stage)), powerful: Object.freeze(open(fam.powerful, species.stage)) });
}
export const JOHTO_LEARNSETS = Object.freeze(Object.fromEntries(JOHTO_SPECIES.map((s) => [s.id, learnsetOf(s)])));

export function learnsetFor(speciesId) {
  return JOHTO_LEARNSETS[speciesId] ?? kantoLearnsetFor(speciesId);
}

// May this species ever know `moveId` (in its slot)? — combat2/learnsets.js speciesCanKnow over both tables
export function speciesCanKnow(speciesId, moveId) {
  const m = MOVE_DEFINITIONS[moveId];
  if (!m || m.slot === 'basic') return false;
  return learnsetFor(speciesId)[m.slot].includes(moveId);
}
