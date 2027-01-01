// R26 (owner order 12.12 „lekkie próby sal … we wszystkich ośmiu salach”) — the lighter Gym Trial (rules.gymTrials 'light',
// ?dev=trialsl) told BEFORE arriving, in kid words: the gym's card on the map, the gym mark's row in a place card, the Journal's
// „Próby sal”. Every family player knows the game's ONE trial (at one of the game's gyms — all eight with gymSet 'kanto8') from
// the start (questBookEngine.setupLightTrials); here only its words and where to look — nothing changes the game.
// Without 'light' (OFF, or the pilot 'pilot'): nothing (null) — the pilot keeps its „???” until the city is visited.
import '../engine/gameState.js'; // first: the engine's modules load in their usual order (questBookEngine ⇄ huntEngine)
import { questOf, usesLightTrials } from '../engine/questBookEngine.js';
import { travelDistances } from '../engine/travelEngine.js';
import { poolsOf } from '../data/pools.js';
import { getSpecies } from '../data/pokemon.js';
import { bookStepPl, placeName } from './content-pl.js';

// Where to go for a Pokémon of these types: a place whose own (signature) species have the type — the Explore guarantee meets one
// of them within three Explores (once a place: until the player meets one of its own species there). In this order, the
// nearest reachable place: where EVERY own species has the type and the guarantee still holds (Diglett's Cave, Route 24,
// Saffron City …); where one of them has it and the guarantee holds (the next try is a new place, never the same one again);
// a place of the type; null with no such pool.
export function trialPlaceFor(state, player, types) {
  const d = travelDistances(player, player.location, state.config);
  const typed = (sp) => getSpecies(sp)?.types.some((t) => types.includes(t));
  const fresh = ([id]) => !player.signature?.seen?.includes(id);
  const sure = ([, pool]) => pool.signature.every(typed);
  const pools = Object.entries(poolsOf(state.config) ?? {}).filter(([id, pool]) => (pool.signature ?? []).some(typed) && (id === player.location || d[id] !== undefined));
  const far = (x) => (x === player.location ? -1 : d[x]);
  const nearest = (list) => list.map(([id]) => id).sort((a, b) => far(a) - far(b) || (a < b ? -1 : 1))[0] ?? null;
  return nearest(pools.filter((x) => sure(x) && fresh(x))) ?? nearest(pools.filter(fresh)) ?? nearest(pools.filter(sure)) ?? nearest(pools);
}

// The trial of this gym for this player, in one line: null (no trial game, or not the 'light' one), „bez próby”, „zaliczona ✓”,
// or its step(s) — „Pokaż Pokémona typu Wodny — wystarczy, że jest w drużynie” / „Eksploruj: Route 11” — and `where`: the place
// to go for it (a „📍” button), with its words in `whereText`. An AI seat takes no lighter trial: its gyms read as open.
export function lightTrialLine(state, player, gymId) {
  if (!usesLightTrials(state.config) || !state.gymTrials || !player) return null;
  const entry = state.gymTrials.byGym?.[gymId];
  if (!entry) return null;
  if (entry.mode === 'open' || player.controller === 'ai') return { done: false, open: true, text: 'Bez próby — możesz od razu wyzwać lidera.' };
  if (player.trialsDone?.includes(gymId)) return { done: true, open: false, text: 'Próba zaliczona ✓ — możesz wyzwać lidera.' };
  const t = (player.questBook?.trials ?? []).find((x) => x.gym === gymId);
  const q = t ? questOf(t) : null;
  const objectives = q?.stages?.[Math.min(t.stage, q.stages.length - 1)]?.objectives ?? [];
  const steps = objectives.map((o, i) => bookStepPl(o, t.progress?.[i] ?? 0, o.count ?? o.times ?? 1, true).replace(/ \(\d+\/\d+\)$/, '')).join(' · ');
  const o = objectives.find((x, i) => (t.progress?.[i] ?? 0) < (x.count ?? x.times ?? 1));
  const where = o?.kind === 'explore' ? o.place : o?.kind === 'catch' && o.types ? trialPlaceFor(state, player, o.types) : null;
  const whereText = where && o?.kind === 'catch' ? `Nie masz takiego? Złapiesz go np. tutaj: ${placeName(where)}.` : '';
  return { done: false, open: false, text: `Najpierw próba: ${steps || '???'}.`, where, whereText };
}
