// Build 3.3 E4 — rare hunts + personal clues (rules.hunts 'pilot', data/hunts.js).
//
// The clock (CONFIG.hunts.clock — DEC-30 OPEN: Piotr said „3 tury”, not „3 weeks”):
//   'ownTurns'   every player gets `length` own turns from the hunt's start;
//   'worldWeeks' it ends `length` weeks after the week it started;
//   'tableTurns' it ends after `length` turns of the table (anyone's) — with 4
//                players someone may get no turn at all (measured in the A/B).
// A hunt starts in a scheduled week (CONFIG.hunts.startWeeks) at the turn of a
// player drawn from its own stream (state.huntRng), so the three clocks differ.
// One hunt at a time; each hunt runs once a game; whoever catches it ends it.
// State: state.hunts { active, done: [{ id, result, by?, round }], pending }; a
// player's clues: player.clues [huntId…] (personal; another's clue reveals
// nothing). The guaranteed meeting with a clue happens once per player per hunt
// (player.huntsMet); afterwards it is the hunt die, like without a clue.
import { HUNTS, HUNTS2_RULES } from '../data/hunts.js';
import { getSpecies } from '../data/pokemon.js';
import { getLocation } from '../data/locations.js';
import { pickVersion } from '../rules.js';
import { createRng, d6With, randomInt } from './rng.js';
import { log } from './log.js';
import { currentPlayer } from './gameState.js';
import { appearWild } from './encounterEngine.js';
import { setClueHook } from './questBookEngine.js';
import { travelDistances } from './travelEngine.js';

export function usesHunts(config) {
  return Boolean(config.rules.hunts);
}

export function huntDefs(config) {
  return pickVersion(HUNTS, config.rules.hunts, 'hunts');
}

export const huntDef = (config, id) => huntDefs(config).find((h) => h.id === id) ?? null;

export function setupHunts(state) {
  if (!usesHunts(state.config)) return;
  state.huntRng = createRng(`${state.seed}:hunts`);
  state.hunts = { active: null, done: [], pending: null, ...(usesHunts2(state.config) ? { rules: { ...HUNTS2_RULES, ...(state.config.hunts?.h2 ?? {}) } } : {}) }; // R26: an 'h2' game keeps its numbers
  for (const p of state.players) {
    p.clues = [];
    p.huntsMet = [];
  }
}

const cfgOf = (state) => state.config.hunts;

// May this player still meet the active hunt (its clock, for them)?
export function huntOpenFor(state, player) {
  if (usesHunts2(state.config)) return h2Open(state, player); // R26 HUNTS 2
  const h = state.hunts?.active;
  if (!h) return false;
  const { clock, length } = cfgOf(state);
  if (clock === 'ownTurns') return (h.turnsSeen[player.id] ?? 0) <= length && (h.turnsSeen[player.id] ?? 0) > 0;
  if (clock === 'worldWeeks') return state.turn.round < h.startRound + length;
  return h.tableTurns <= length; // 'tableTurns'
}

// The OWN turns this player still has to act on the hunt — the current one included
// when it is theirs (for the table; null when none runs). EREV-04: a player whose first
// turn of the hunt has not begun yet has all `length` of them (it used to read length + 1).
export function huntTurnsLeft(state, player) {
  if (usesHunts2(state.config)) return h2TurnsLeft(state, player); // R26 HUNTS 2
  const h = state.hunts?.active;
  if (!h) return null;
  const { clock, length } = cfgOf(state);
  const seat = state.players.indexOf(player);
  const now = state.turn.playerIndex;
  const mine = seat === now;
  if (clock === 'ownTurns') {
    const seen = h.turnsSeen[player.id] ?? 0;
    return Math.max(0, length - seen + (mine && seen > 0 ? 1 : 0));
  }
  if (clock === 'worldWeeks') {
    const weeks = h.startRound + length - state.turn.round; // this week included
    return Math.max(0, weeks - (seat < now ? 1 : 0)); // this week's turn already gone
  }
  // 'tableTurns': the turns of the table still to come, this one included — whose are they?
  let own = 0;
  for (let k = 0; k <= length - h.tableTurns; k++) if ((now + k) % state.players.length === seat) own += 1;
  return own;
}

function nextHunt(state) {
  return huntDefs(state.config).find((d) => !state.hunts.done.some((x) => x.id === d.id) && state.hunts.active?.id !== d.id) ?? null;
}

// Every turn start (turnEngine.advanceTurn), and the first turn (createGame).
export function huntTurnStart(state, player) {
  if (!usesHunts(state.config)) return;
  if (usesHunts2(state.config)) return h2TurnStart(state, player); // R26 HUNTS 2
  const hs = state.hunts;
  const { startWeeks, length, clock } = cfgOf(state);
  if (state.turn.playerIndex === 0 && !hs.active && !hs.pending && startWeeks.includes(state.turn.round) && nextHunt(state)) {
    hs.pending = { week: state.turn.round, at: randomInt(state.huntRng, state.players.length) };
  }
  if (hs.pending && hs.pending.week === state.turn.round && hs.pending.at === state.turn.playerIndex && !hs.active) {
    const def = nextHunt(state);
    hs.pending = null;
    if (def) {
      hs.active = { id: def.id, species: def.species, place: def.place, startRound: state.turn.round, startIndex: state.turn.playerIndex, turnsSeen: {}, tableTurns: 0 };
      log(state, 'event', `🎯 A rare hunt begins: an exceptional ${getSpecies(def.species).name} has been seen around ${def.region.join(' / ')}!`, { hunt: { event: 'start', id: def.id, species: def.species } });
    }
  }
  const h = hs.active;
  if (!h) return;
  h.tableTurns += 1;
  h.turnsSeen[player.id] = (h.turnsSeen[player.id] ?? 0) + 1;
  const expired = clock === 'ownTurns'
    ? h.turnsSeen[player.id] > length && state.players.every((p) => (h.turnsSeen[p.id] ?? 0) >= length)
    : clock === 'worldWeeks' ? state.turn.round >= h.startRound + length : h.tableTurns > length;
  if (expired) endHunt(state, 'expired');
}

function endHunt(state, result, by = null, byId = null) {
  const h = state.hunts.active;
  state.hunts.done.push({ id: h.id, result, ...(by ? { by } : {}), round: state.turn.round });
  state.hunts.active = null;
  log(state, 'event', result === 'caught' ? `🎯 The hunt is over: ${by} caught the exceptional ${getSpecies(h.species).name}!` : `🎯 The exceptional ${getSpecies(h.species).name} has gone — the hunt is over.`, { hunt: { event: result, id: h.id, ...(usesHunts2(state.config) ? { v: 'h2', species: h.species, place: h.place, ...(by ? { by, player: byId } : {}) } : {}) } });
}

// An Explore at the hunt's place: with a clue (and no meeting yet) a sure meeting;
// otherwise the hunt die — a 6 meets it. Called before the ordinary Explore.
export function exploreFindsHunt(state, player) {
  if (!usesHunts(state.config)) return false;
  if (usesHunts2(state.config)) return h2Explore(state, player); // R26 HUNTS 2: tracks in the region, the meeting at the place
  const h = state.hunts.active;
  if (!h || h.place !== player.location || !huntOpenFor(state, player)) return false;
  if (player.clues.includes(h.id) && !player.huntsMet.includes(h.id)) return true;
  return d6With(state, 'huntRng', 'Hunt', (v) => (v >= cfgOf(state).noClueFace ? 'the exceptional Pokémon!' : 'not here now')) >= cfgOf(state).noClueFace;
}

export function startHuntEncounter(state, player) {
  const h = state.hunts.active;
  const species = getSpecies(h.species);
  const wild = appearWild(state, species, species.biomes[0]);
  const bonus = usesHunts2(state.config) ? h2Rules(state).hpBonus : cfgOf(state).hpBonus;
  wild.maxHp += bonus;
  wild.hp = wild.maxHp;
  wild.exceptional = true;
  wild.traits = ['firstStrike'];
  state.encounter.hunt = h.id;
  if (!player.huntsMet.includes(h.id)) player.huntsMet.push(h.id);
  if (usesHunts2(state.config)) {
    h.meets[player.id] = (h.meets[player.id] ?? 0) + 1; // R26: its chances (h2Rules.meets)
    if (!player.clues.includes(h.id)) player.clues.push(h.id); // … and the player knows the place now
  }
  log(state, 'encounter', `🎯 It is the exceptional ${species.name}! (+${bonus} HP, ⚡, harder to catch)`, { hunt: { event: 'met', id: h.id, ...(usesHunts2(state.config) ? { v: 'h2', by: player.id, meet: h.meets[player.id] } : {}) } });
}

// captureEngine: the hunted Pokémon was caught → the hunt ends for everyone.
export function huntCaught(state, player, enc) {
  if (enc?.hunt && state.hunts?.active?.id === enc.hunt) endHunt(state, 'caught', player.name, player.id);
}

// A clue (a quest reward): the active hunt, or the next one to come.
export function giveClue(state, player, source = 'quest') {
  if (!usesHunts(state.config)) {
    log(state, 'quest', `${player.name} hears a rumour (no hunts in this game).`);
    return null;
  }
  const target = state.hunts.active ?? nextHunt(state);
  if (!target) return null;
  if (!player.clues.includes(target.id)) player.clues.push(target.id);
  log(state, 'quest', `🔎 ${player.name} gets a clue about a rare Pokémon (${source}).`, { hunt: { event: 'clue', id: target.id, by: player.id } });
  return target.id;
}

// EREV-01: a clue helps this player only when a hunt is running or to come that they have
// no clue for and have not met yet (otherwise the quest pays its stated alternative).
export function clueUseful(state, player) {
  if (!usesHunts(state.config)) return false;
  const target = state.hunts.active ?? nextHunt(state);
  return Boolean(target) && !player.clues.includes(target.id) && !player.huntsMet.includes(target.id);
}

// ---- R26 HUNTS 2 (rules.hunts 'h2', ?dev=hunts2; data/hunts.js HUNTS.h2 + HUNTS2_RULES; docs/design/HUNTS2.md) ---------------
// The same state as the pilot (state.hunts { active, done, pending }, player.clues / huntsMet) + state.hunts.rules (the game's
// numbers, copied at its start) and, on the active hunt, optional fields of its own: v 'h2', window { playerId: own turns },
// extra { playerId: the extension }, meets { playerId: meetings }. No die and no draw: the start is the week + the table's
// progress, each window the player's own walk; the tracks and the meeting are what the player does (their own Explore).
export const usesHunts2 = (config) => config.rules.hunts === 'h2';
export const h2Rules = (state) => state.hunts?.rules ?? { ...HUNTS2_RULES, ...(state.config.hunts?.h2 ?? {}) };
// the family's adventure: an AI seat never hunts (its huntOpenFor is false — aiEngine's hunt pull reads it and stays still)
export const isHunter = (player) => Boolean(player) && player.controller !== 'ai';
const h2Window = (h, player) => (h.window?.[player.id] ?? 0) + (h.extra?.[player.id] ?? 0);
// this player's own turns from where they stand to the hunt's place (2 moves a turn), at most travelCap
export function h2TravelTurns(state, player, place) {
  const d = travelDistances(player, player.location, state.config)[place];
  return d === undefined ? h2Rules(state).travelCap : Math.min(h2Rules(state).travelCap, Math.ceil(d / 2));
}
// The next hunt (the data's order) and whether the table may begin it now: its week, and the leading family player's badges.
export function h2Ready(state) {
  const def = nextHunt(state);
  const hunters = state.players.filter(isHunter);
  if (!def || !hunters.length) return null;
  const lead = Math.max(0, ...hunters.map((p) => p.badges.length));
  return state.turn.round >= def.week && lead >= def.badges ? def : null;
}

function h2Open(state, player) {
  const h = state.hunts?.active;
  if (!h || !isHunter(player)) return false;
  const seen = h.turnsSeen[player.id] ?? 0;
  return seen > 0 && seen <= h2Window(h, player) && (h.meets?.[player.id] ?? 0) < h2Rules(state).meets;
}
// this player's own turns left, this one included when it is theirs (0: the hunt is over for them, or not theirs at all)
function h2TurnsLeft(state, player) {
  const h = state.hunts?.active;
  if (!h) return null;
  if (!isHunter(player) || (h.meets?.[player.id] ?? 0) >= h2Rules(state).meets) return 0;
  const seen = h.turnsSeen[player.id] ?? 0;
  const mine = state.players.indexOf(player) === state.turn.playerIndex;
  return Math.max(0, h2Window(h, player) - seen + (mine && seen > 0 ? 1 : 0));
}

function h2TurnStart(state, player) {
  const hs = state.hunts;
  const R = h2Rules(state);
  if (state.turn.playerIndex === 0 && !hs.active) {
    const def = h2Ready(state);
    if (def) {
      const walk = Object.fromEntries(state.players.filter(isHunter).map((p) => [p.id, R.search + h2TravelTurns(state, p, def.place)]));
      hs.active = { id: def.id, species: def.species, place: def.place, startRound: state.turn.round, startIndex: state.turn.playerIndex, turnsSeen: {}, tableTurns: 0, v: 'h2', window: walk, extra: {}, meets: {} };
      log(state, 'event', `🎯 A rare hunt begins: an exceptional ${getSpecies(def.species).name} has been seen around ${def.region.map((x) => getLocation(x).name).join(' / ')}! Explore there to find its tracks.`, { hunt: { event: 'start', id: def.id, species: def.species, region: def.region, v: 'h2', window: walk } });
    }
  }
  const h = hs.active;
  if (!h) return;
  h.tableTurns += 1;
  h.turnsSeen[player.id] = (h.turnsSeen[player.id] ?? 0) + 1;
  // the limited extension: once, for a player whose window ends while they stand in the hunt's region (they made the trip)
  const def = huntDef(state.config, h.id);
  if (isHunter(player) && h.turnsSeen[player.id] === h2Window(h, player) + 1 && !h.extra[player.id] && (h.meets[player.id] ?? 0) < R.meets && def.region.includes(player.location)) {
    h.extra[player.id] = R.extend;
    log(state, 'event', `🐾 Fresh tracks — ${player.name} may hunt the exceptional ${getSpecies(h.species).name} ${R.extend} turns more.`, { hunt: { event: 'extend', id: h.id, by: player.id, turns: R.extend } });
  }
  const over = (p) => !isHunter(p) || (h.turnsSeen[p.id] ?? 0) > h2Window(h, p) || (h.meets[p.id] ?? 0) >= R.meets;
  if (state.players.every(over)) endHunt(state, 'expired');
}

// An Explore (before the ordinary one): at the hunt's place — the meeting (true); elsewhere in its region, without the place
// known yet — its tracks: this player now knows the place (a clue, as a quest's), and the Explore goes on as usual (false).
function h2Explore(state, player) {
  const h = state.hunts.active;
  if (!h || !h2Open(state, player)) return false;
  if (player.location === h.place) return true;
  if (player.clues.includes(h.id) || !huntDef(state.config, h.id).region.includes(player.location)) return false;
  player.clues.push(h.id);
  log(state, 'event', `🐾 ${player.name} finds the tracks of the exceptional ${getSpecies(h.species).name}: it is at ${getLocation(h.place).name}!`, { hunt: { event: 'track', id: h.id, by: player.id, place: h.place } });
  return false;
}

setClueHook((state, player) => giveClue(state, player, 'quest'), clueUseful);
