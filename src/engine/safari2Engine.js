// SAFARI ZONE 2 (R26; rules.safari2 's2', a DEV pilot, OFF in every set; ?dev=safari2; data/safari2.js has the numbers —
// PROPOZYCJA; docs/design/SAFARI2.md). „🎟️ Wycieczka po Safari”: an opt-in trip into the Safari Zone. Without a ticket the
// Safari Zone works exactly as before (Explore, battle, Poké Balls, the Scyther expedition, the hunt, the Warden, Surf,
// Strength — nothing of them changes).
// Actions (only for a HUMAN player — an AI seat is never offered one; AI v2e untouched):
//   safariTicket    at the gate (Fuchsia City — it walks you in, an ordinary arrival) or inside the Safari Zone: 1 action + the
//                   fee, one ticket per own turn (= per week). The trip gets its own Safari Balls and steps.
//   safariStep      a trip's Explore — free (the ticket paid): always one wild Pokémon of the Safari Zone (its local pool, the
//                   same dice as an Explore's Pokémon). It counts as exploring the Safari Zone for quests (the Scyther
//                   expedition's / Surf's / the Warden's explore steps). Never Team Rocket, a hunt, a trainer, an event.
//   safariThrow     in a trip's encounter: a Safari Ball (the trip's own; never in the bag) — the Catch Die one step easier
//                   (the Pokémon is never fought: full HP). A miss → the Escape Die by the Pokémon's rarity; the last ball
//                   missed → the Pokémon wanders off (no die: nothing could follow).
//   run             (the ordinary action) in a trip's encounter: let it go — the trip goes on.
//   safariLeave     out of the trip early: the steps and balls left are lost (nothing is refunded).
// While a trip runs (no encounter) only safariStep / safariLeave (+ a quest taken / collected right here, free) are legal and
// the turn waits (like the Game Corner); in a
// trip's encounter only safariThrow / run. The trip ends by itself when its steps or its balls are gone (after the
// encounter): the log line says so — never a silent no-op. A trip never crosses a turn.
// Special Pokémon keep their own rules: a trip's step never meets the hunt, the expedition's Pokémon or a legend; a Safari
// Ball is never offered in any other encounter. safariGrind ('s1'): the Safari's Rares get harder per Rare caught there —
// a trip's catches count and its throws feel it, like a Poké Ball's.
// Determinism: every die from the game's main stream (an Explore's rarity / pick, the Catch / Escape Dice), physical dice
// as everywhere. State only in a game with the switch ON: state.safari2 { trip } (createGame) and player.safari2 (the
// first ticket); an older or OFF game has neither and never reads them.
import { SAFARI2 } from '../data/safari2.js';
import { getSpecies, RARITY_LABELS } from '../data/pokemon.js';
import { getLocation, locationBiomes } from '../data/locations.js';
import { log } from './log.js';
import { rollCatchDie, rollEscapeDie } from './rng.js';
import { addCaughtPokemon, currentPlayer } from './gameState.js';
import { arrive } from './arrivalEngine.js';
import { recordQuestEvent } from './questEngine.js';
import { endEncounter, spawnHere } from './encounterEngine.js';
import { catchDie, escapeColour, SAFARI_RARE, safariSteps, vigilanceAfterCatch, vigilanceSteps } from './captureEngine.js';
import { giveTraitOnCatch } from './monTraitEngine.js'; // PT026 integration: a trip's catch is a wild Pokémon caught with a ball — the trait die too
import { afterCatch, catchEase, noteCatchEase } from './traitEngine.js';
import { offerBoxChoice } from './boxEngine.js';
import { placeFatigue, stampBattle } from './fatigueEngine.js';
import { activePlot, catchBlocked, plotCard } from './rocketEngine.js';
import { occupiedAt } from './rocketCampaignEngine.js';
import { legalMoves } from './graphEngine.js';
import { bookActions } from './questBookEngine.js';

export const usesSafari2 = (config) => Boolean(SAFARI2[config?.rules?.safari2]);
export const safari2Spec = (config) => SAFARI2[config.rules.safari2];
export const SAFARI2_ACTIONS = Object.freeze(['safariTicket', 'safariStep', 'safariThrow', 'safariLeave']);
export const isSafari2Action = (type) => SAFARI2_ACTIONS.includes(type);
export const SAFARI_BALL = 'safariball'; // a name for the log / the table — never an item (data/items.js, the bag, the shop)
const human = (p) => p.controller !== 'ai';
const emptyRecord = () => ({ tickets: 0, spent: 0, steps: 0, met: 0, throws: 0, caught: 0, fled: 0, noBalls: 0, letGo: 0, left: 0, lastWeek: null });
// A player's trip record (an older or OFF game has none: the empty one, never written)
export const tripRecordOf = (player) => player?.safari2 ?? emptyRecord();
// The trip running now (null: none)
export const tripOf = (state) => state.safari2?.trip ?? null;

// ---- setup (gameState.createGame, only with the switch ON) ---------------------------------------------------------------
export function setupSafari2(state) {
  if (!usesSafari2(state.config)) return;
  state.safari2 = { trip: null };
}

// ---- open / closed ------------------------------------------------------------------------------------------------------
// Why the Safari Zone sells no ticket now (null: open): Team Rocket holds it (the campaign's chapter: { code: 'rocket',
// quest }), or a plot stands there — the poachers (no catching there: { code: 'poachers' }) or another plot ({ code: 'plot' }).
export function safariClosed(state) {
  const place = safari2Spec(state.config).place;
  const ch = occupiedAt(state, place);
  if (ch) return { code: 'rocket', quest: ch.frees?.quest ?? null };
  const plot = activePlot(state);
  if (plot?.location === place) return { code: plotCard(plot).effect?.kind === 'noCatch' ? 'poachers' : 'plot' };
  return null;
}

// Why this player cannot buy a ticket now (null: they can):
//   off · ai · place {place} · rocket / poachers / plot (closed) · busy · week (one a week — bought this turn) ·
//   gate (the way from Fuchsia into the Safari Zone is closed) · actions (none left) · money {need, have}
export function ticketBlock(state, player) {
  if (!usesSafari2(state.config) || !state.safari2) return { code: 'off' };
  if (!human(player)) return { code: 'ai' };
  const spec = safari2Spec(state.config);
  if (!spec.gates.includes(player.location)) return { code: 'place', place: spec.gates[0] };
  const closed = safariClosed(state);
  if (closed) return closed;
  if (state.phase !== 'turn' || state.safari2.trip || state.gameCorner?.inside || state.gameCorner?.play) return { code: 'busy' };
  if (tripRecordOf(player).lastWeek === state.turn.round) return { code: 'week' };
  if (player.location !== spec.place && !legalMoves(state, player).includes(spec.place)) return { code: 'gate' };
  if (state.turn.actionsRemaining <= 0) return { code: 'actions' };
  if (player.money < spec.fee) return { code: 'money', need: spec.fee, have: player.money };
  return null;
}

// ---- legal actions ------------------------------------------------------------------------------------------------------
// Outside a trip: the ticket (turnEngine's turn actions — a human player at the gate).
export function ticketActions(state, player = currentPlayer(state)) {
  return usesSafari2(state.config) && !ticketBlock(state, player) ? [{ type: 'safariTicket' }] : [];
}
// A trip running, no encounter: only its next step or the way out (turnEngine returns them alone) — and a quest taken or
// collected right here (free: the Surf quest is taken inside the Safari Zone; its explore steps then hear the trip's steps).
const BOOK_HERE = ['takeQuest', 'claimQuest', 'claimAll'];
export function tripActions(state) {
  const trip = tripOf(state);
  if (!trip) return [];
  const book = bookActions(state, currentPlayer(state)).filter((a) => BOOK_HERE.includes(a.type));
  return [...(trip.steps > 0 && trip.balls > 0 ? [{ type: 'safariStep' }] : []), { type: 'safariLeave' }, ...book];
}
// A trip's encounter: a Safari Ball (while the trip has one) or let it go — never a fight, a switch, an item, a Poké Ball.
export function safariEncounterActions(state) {
  const trip = tripOf(state);
  const player = currentPlayer(state);
  const enc = state.encounter;
  const out = [];
  if (trip && trip.balls > 0 && !enc.legend && !catchBlocked(state, player)) out.push({ type: 'safariThrow' });
  out.push({ type: 'run' });
  return out;
}

// ---- the ticket ---------------------------------------------------------------------------------------------------------
export function buyTicket(state) {
  const player = currentPlayer(state);
  const spec = safari2Spec(state.config);
  state.turn.actionsRemaining -= 1;
  player.money -= spec.fee;
  const rec = (player.safari2 ??= emptyRecord());
  rec.tickets += 1;
  rec.spent += spec.fee;
  rec.lastWeek = state.turn.round;
  const from = player.location;
  state.safari2.trip = { player: player.id, week: state.turn.round, balls: spec.balls, steps: spec.steps, caught: [] };
  log(state, 'action', `🎟️ ${player.name} buys a Safari ticket (${spec.fee} money): ${spec.balls} Safari Balls and ${spec.steps} steps into the Safari Zone.`, { safari2: { event: 'ticket', player: player.id, fee: spec.fee, balls: spec.balls, steps: spec.steps, from } });
  if (from !== spec.place) {
    log(state, 'action', `${player.name} walks through the gate: ${getLocation(from).name} → ${getLocation(spec.place).name}`);
    arrive(state, player, spec.place); // the ONE ordinary arrival (visited, Vigilance, quests / rumours; no Rocket here — safariClosed)
  }
}

// ---- a step -------------------------------------------------------------------------------------------------------------
export function tripStep(state) {
  const player = currentPlayer(state);
  const trip = tripOf(state);
  const spec = safari2Spec(state.config);
  const place = player.location;
  trip.steps -= 1;
  const n = spec.steps - trip.steps;
  const rec = (player.safari2 ??= emptyRecord());
  rec.steps += 1;
  player.exploreCounts[place] = (player.exploreCounts[place] ?? 0) + 1;
  const biomes = locationBiomes(place, state.config);
  log(state, 'action', `👣 ${player.name} walks deeper into the ${getLocation(place).name} (step ${n} of ${spec.steps}).`, { safari2: { event: 'step', player: player.id, step: n, of: spec.steps } });
  recordQuestEvent(state, player, { kind: 'explore', location: place, biomes }); // exploring the Safari Zone — every quest's explore step hears it
  const fatigue = placeFatigue(player, place, state.config); // M02-2: the place's tiredness makes the throw harder (a step never adds to it)
  const wild = spawnHere(state, biomes, 0);
  if (wild && state.encounter) {
    state.encounter.safari = true;
    state.encounter.ballsAtStart = trip.balls; // the trip's balls (the bag's never count here)
    stampBattle(state, fatigue);
    rec.met += 1;
  } else log(state, 'encounter', 'Only grass sways in the wind — no Pokémon this time.', { safari2: { event: 'empty', player: player.id, step: n } });
  settleTrip(state);
}

// ---- a Safari Ball -----------------------------------------------------------------------------------------------------
// The Catch Die of a Safari Ball at the trip's Pokémon right now (the throw and every screen that shows the die): the
// ordinary die (rarity, HP colour, Misty's ease, warier Pokémon / a tired place, safariGrind) + the Safari Ball's step.
export function safariDie(state, player = currentPlayer(state)) {
  const spec = safari2Spec(state.config);
  const wild = state.encounter.pokemon;
  const ease = catchEase(state, player, wild);
  const die = catchDie(wild, null, state.config, vigilanceSteps(state, player), ease + spec.ballSteps, safariSteps(state, player));
  const hp = state.config.capture.hpSteps[die.hpColour];
  const steps = [hp && { label: `${die.hpColour} HP`, steps: hp }, { label: 'Safari Ball', steps: spec.ballSteps }, ease && { label: 'Misty', steps: ease }].filter(Boolean);
  return { ...die, steps, ballEffect: 'colour' };
}
// The Escape Die after a miss: by the Pokémon's rarity (the rarer, the quicker to run off)
export function safariEscapeColour(state, pokemon = state.encounter.pokemon) {
  return safari2Spec(state.config).escape[getSpecies(pokemon.species).rarity];
}

const DIE_NAME = { blue: '🔵 Blue', purple: '🟣 Purple', magenta: '🩷 Magenta', green: '🟢 Green' };
export function tripThrow(state) {
  const player = currentPlayer(state);
  const trip = tripOf(state);
  const enc = state.encounter;
  const wild = enc.pokemon;
  const species = getSpecies(wild.species);
  const rec = (player.safari2 ??= emptyRecord());
  trip.balls -= 1;
  enc.throws = (enc.throws ?? 0) + 1;
  rec.throws += 1;
  const die = safariDie(state, player);
  log(state, 'capture', `${player.name} throws a Safari Ball at ${species.name} (${RARITY_LABELS[species.rarity]}) → ${DIE_NAME[die.colour]} Catch Die${die.rerolls ? ' + ↻ 1 reroll' : ''}${die.vigilance ? ` (wary Pokémon: ${die.vigilance} step${die.vigilance > 1 ? 's' : ''} harder)` : ''}${die.safari ? ` (Safari Rares: ${die.safari} step${die.safari > 1 ? 's' : ''} harder)` : ''}. Safari Balls left: ${trip.balls}`, { safari2: { event: 'throw', player: player.id, ballsLeft: trip.balls } });
  noteCatchEase(state, player, wild); // Misty's easier die in the log (as a Poké Ball's throw)
  const rolls = [rollCatchDie(state, die.colour)];
  if (rolls[0] === 'blank' && die.rerolls) rolls.push(rollCatchDie(state, die.colour, { reroll: true }));
  const success = rolls.at(-1) === 'ball';
  const result = {
    die: 'catch', system: 'symbolic', base: die.base, colour: die.colour, successFaces: die.successFaces, steps: die.steps,
    reroll: die.rerolls > 0, rolls, ball: SAFARI_BALL, hpColour: escapeColour(wild), attempt: enc.throws, result: success ? 'caught' : 'brokeFree', safari2: true,
    ...(die.vigilance ? { vigilance: die.vigilance } : {}),
    ...(die.safari ? { safari: die.safari } : {}),
  };
  if (success) {
    const fresh = !player.pokedex.caught.includes(wild.species);
    const where = addCaughtPokemon(state, player, wild);
    afterCatch(state, player, wild.species, fresh); // Gary's new species, as any catch
    if (state.config.rules.safariGrind === 's1' && player.location === 'safari-zone' && SAFARI_RARE.includes(species.rarity)) player.safariRare = (player.safariRare ?? 0) + 1; // PT016-05: a trip's Rare counts too
    rec.caught += 1;
    trip.caught.push(wild.species);
    log(state, 'capture', `Gotcha! ${species.name} was caught with a Safari Ball${where === 'reserve' ? ` and sent to the ${state.config.rules.oakBox ? 'Box' : 'reserve'} (team is full)` : ''}.`, { capture: result });
    giveTraitOnCatch(state, player, wild, enc); // PT026 (rules.monTraits, its own stream): only when both pilots are ON — nothing otherwise
    vigilanceAfterCatch(state, player); // Gameplay P1: the Pokémon here get warier (as after any catch)
    endEncounter(state, 'caught');
    if (where === 'reserve') offerBoxChoice(state, wild);
  } else {
    log(state, 'capture', `${species.name} broke free!`, { capture: result });
    if (trip.balls <= 0) {
      // the last Safari Ball missed: nothing could follow — it wanders off (no Escape Die), the trip ends below
      rec.noBalls += 1;
      log(state, 'capture', `○ No Safari Balls left — ${species.name} wanders off into the grass.`, { safari2: { event: 'noBalls', player: player.id, species: wild.species } });
      endEncounter(state, 'fled');
    } else {
      const colour = safariEscapeColour(state, wild);
      const fate = rollEscapeDie(state, colour, 'system', { trigger: 'safari' }); // the table: „im rzadszy, tym łatwiej ucieka” (not the HP)
      const escape = { die: 'escape', colour, result: fate, secondChance: false, safari2: true };
      if (fate === 'flee') {
        rec.fled += 1;
        log(state, 'capture', `🌬️ ${species.name} ran away!`, { escape });
        endEncounter(state, 'fled');
      } else log(state, 'capture', `○ ${species.name} stays! Throw again?`, { escape });
    }
  }
  settleTrip(state);
}

// A trip's encounter let go (the ordinary `run`; turnEngine calls this after it): the trip goes on.
export function afterTripRun(state) {
  const player = currentPlayer(state);
  (player.safari2 ??= emptyRecord()).letGo += 1;
  settleTrip(state);
}

// ---- the end ------------------------------------------------------------------------------------------------------------
// After every trip action: no encounter on and no step or no ball left → the trip ends, said in the log.
export function settleTrip(state) {
  const trip = tripOf(state);
  if (!trip || state.encounter) return;
  if (trip.steps > 0 && trip.balls > 0) return;
  endTrip(state, trip.balls <= 0 ? 'balls' : 'steps');
}
export function leaveTrip(state) {
  const player = currentPlayer(state);
  (player.safari2 ??= emptyRecord()).left += 1;
  endTrip(state, 'left');
}
const WHY = { steps: 'no steps left', balls: 'no Safari Balls left', left: 'left early' };
function endTrip(state, why) {
  const player = currentPlayer(state);
  const trip = state.safari2.trip;
  state.safari2.trip = null;
  const names = trip.caught.map((sp) => getSpecies(sp).name);
  log(state, 'action', `🎟️ ${player.name}'s Safari trip is over (${WHY[why]}): ${names.length ? `caught ${names.join(', ')}` : 'nothing caught this time'}.`, { safari2: { event: 'end', player: player.id, why, caught: [...trip.caught], ballsLeft: trip.balls, stepsLeft: trip.steps } });
}

// ---- why an action is not legal (turnEngine.explainIllegal; the table says it in Polish from the codes) -----------------
const CODE_EN = {
  off: 'This game has no Safari trips', ai: 'Safari trips are for the family (never an AI player)', place: 'Safari tickets are sold at the Safari Zone gate in Fuchsia City',
  rocket: 'Team Rocket holds the Safari Zone — free it first', poachers: 'Team Rocket poachers are in the Safari Zone — no catching there now', plot: 'Team Rocket is in the Safari Zone — no trips now',
  busy: 'Finish what is going on first', week: 'One Safari trip per week', gate: 'The way into the Safari Zone is closed', actions: 'A ticket needs a free action', money: 'Not enough money for a ticket',
};
export function safari2IllegalText(state, action) {
  const player = currentPlayer(state);
  if (!usesSafari2(state.config) || !state.safari2) return CODE_EN.off;
  const trip = tripOf(state);
  if (state.encounter?.safari && !['safariThrow', 'run'].includes(action.type)) return 'Throw a Safari Ball or let the Pokémon go first';
  if (action.type === 'safariTicket') { const b = ticketBlock(state, player); return b ? `${CODE_EN[b.code]}${b.code === 'money' ? ` (${b.need} needed, ${b.have} held)` : ''}` : 'Not now'; }
  if (action.type === 'safariThrow') return !state.encounter?.safari ? 'A Safari Ball is thrown only at a Safari trip Pokémon' : trip?.balls > 0 ? 'Not now' : 'No Safari Balls left';
  if (action.type === 'safariStep') return !trip ? 'Buy a Safari ticket first' : state.encounter ? 'Finish the encounter first' : 'No steps or Safari Balls left — the trip is over';
  if (action.type === 'safariLeave') return !trip ? 'No Safari trip is running' : 'Finish the encounter first';
  if (trip) return 'Finish the Safari trip first (walk on or leave)';
  return 'Not now';
}
