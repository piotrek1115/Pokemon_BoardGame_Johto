// R26 MEW (owner's order 12.12.2026 item 6; 26.12 „Mew. Domknij opcjonalną misję endgame jako osobny pilot DEV.”) — rules.mewLine
// 'm1', a DEV pilot, OFF in every set (?dev=mew); data/questBook.js MEW_QUESTS / MEW; docs/design/MEW.md.
// The myth of Mew as ONE optional endgame line of a family player: the clue (Cinnabar's Mansion, from 8 badges) → Professor Oak
// reads it (Pallet Town, a Pokédex of MEW.dex species) → Mew in Vermilion's harbour: a legend's encounter (legendEngine.js —
// DEC-01: one per world, Ultra Ball only, never gone), except that a battle without the catch makes Mew HIDE: one Explore in
// Vermilion finds it again (the quest book's `hides` step — questBookEngine.advance).
// The quest book runs the line (its steps, the encounter, the world's one record); this module only says whether the game plays
// it, counts the Pokédex the way the table shows it, and logs the line's moments for the table's notices (`data.mew`). Pure: no
// browser globals, no randomness. With the switch OFF nothing here is ever called with a Mew line — no state, no log, no draw.
import { getSpecies } from '../data/pokemon.js';
import { getLocation } from '../data/locations.js';
import { MEW } from '../data/questBook.js';
import { log } from './log.js';

// the line needs the quest book and a legend that can be caught (DEC-01 'v2' / 'v3' — ?dev=mew turns 'v3' on with it)
export const usesMewLine = (config) => config?.rules?.mewLine === 'm1' && config.rules.questBook === 'v2' && ['v2', 'v3'].includes(config.rules.legendStory);
export const isMewQuest = (q) => Boolean(q?.mew);
// the Pokédex's „w kolekcji” (table/tableLayer.js sceneDex: caught + evolved) — what Professor Oak looks at
export const dexCollection = (player) => new Set([...(player.pokedex?.caught ?? []), ...(player.pokedex?.evolved ?? [])]).size;

const where = (place) => getLocation(place)?.name ?? place;
// The line's moments, one log entry each (data.mew — the table's notices; nothing else reads them):
//   clue      the journal found (stage 1 done)            → take it to Professor Oak
//   sighting  Oak read it (stage 2 done)                  → Mew was seen in Vermilion's harbour (the map's mark)
//   hides     a battle without the catch                  → Mew hid: one Explore in Vermilion finds it again
//   found     that Explore                                → Mew is near again: the encounter is open
const TEXT = {
  clue: (p) => `📔 ${p.name} finds an old journal in the Cinnabar Mansion: it tells of a small, pink Pokémon — Mew. Professor Oak should read it (${where(MEW.oakAt)}).`,
  sighting: (p) => `🔬 Professor Oak reads the journal and looks at ${p.name}'s Pokédex: Mew was seen in ${where(MEW.place)}, by the old truck at the harbour!`,
  hides: (p) => `🙈 ${getSpecies('mew').name} is not caught — it hides somewhere in ${where(MEW.place)}. One Explore there finds it again (${p.name}).`,
  found: (p) => `👀 ${p.name} finds ${getSpecies('mew').name} again in ${where(MEW.place)} — the encounter is open.`,
};
export function mewMoment(state, player, event, occ) {
  log(state, 'quest', TEXT[event](player), { mew: { event, player: player.id, occ, place: event === 'clue' ? MEW.clueAt : event === 'sighting' || event === 'hides' || event === 'found' ? MEW.place : null } });
}
// A stage of the Mew line done (questBookEngine.checkStage, after its own log): the clue (stage 0) and Oak's reading (stage 1)
export function mewStageDone(state, player, a, stage) {
  if (stage === 0) mewMoment(state, player, 'clue', a.occ);
  else if (stage === 1) mewMoment(state, player, 'sighting', a.occ);
}
