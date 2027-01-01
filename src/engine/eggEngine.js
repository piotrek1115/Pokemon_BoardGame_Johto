// R27 EGGS — „Jaja Pokémonów” (rules.eggs 'e1', a DEV pilot, OFF in every set; ?dev=eggs; data/eggs.js; docs/design/EGGS.md).
// Owner 27.12.2026: „Jaja z pełnym przebiegiem od zdobycia do wyklucia”. A family-only side moment, the AI never sees it.
//
//   the record   `player.eggs = { taken: n, egg: { species, turns, week } | null, hatched: [{ species, uid, week, where }] }` —
//                ONLY in an eggs game and only once the player took an egg: every other game, every old save, never has it,
//                and an eggs game in which nobody took one is the OFF game but its config. The egg is NOT a Pokémon and NOT an
//                item: it never fills a team slot, never counts in the Pokédex before it hatches, is never traded or sold.
//   the action   `{ type: 'takeEgg' }` — a HUMAN player (an AI seat is never offered it: AI v2e's code is untouched) on the
//                Day Care's place (Route 6), from `badges` badges, with an action left, carrying no egg, below `perPlayer`:
//                costs `actions`. The species is rolled NOW on the game's own stream (`state.eggRng`, `${seed}:eggs`, created
//                by the first egg — no other stream ever moves), logged without its name (a surprise for the table).
//   the hatch    eggTurnStart (turnEngine.advanceTurn, after oakTurnStart): at the start of each of the carrier's own turns the
//                egg counts one; on the `hatchTurns`-th it hatches — a new Pokémon instance of that species into the TEAM, or
//                the Box when the team is full (gameState.addCaughtPokemon, as a catch: Pokédex seen + caught, score,
//                achievements and trades see it as any other Pokémon) — with Oak's Box, the catch's own choice „Do drużyny” /
//                „Wyślij do Oaka” (boxEngine.offerBoxChoice) when nothing else waits (the hatch is advanceTurn's LAST step). Gary's „new species” (traitEngine.afterCatch) and, with `montraits` on, the trait die
//                (monTraitEngine.giveTraitOnCatch on its own stream) — as a catch.
//   the invite   eggInvites (turnEngine.dispatch): the moment a human player's badges reach the gate, one log line
//                `{ egg: { event: 'invite' } }` — the table's IMPORTANT notice „Przedszkole … ma dla Ciebie jajo!”. Stateless:
//                the badges before the action against after it (nothing stored).
// The log: English, with `{ egg: { event, player, … } }` — the table says it in Polish (table/eggs.js).
import { EGG_RULES } from '../data/eggs.js';
import { getSpecies } from '../data/pokemon.js';
import { getLocation } from '../data/locations.js';
import { pickVersion } from '../rules.js';
import { addCaughtPokemon, createPokemonInstance, currentPlayer, markSeen } from './gameState.js';
import { createRng, randomInt } from './rng.js';
import { afterCatch } from './traitEngine.js';
import { offerBoxChoice } from './boxEngine.js';
import { giveTraitOnCatch } from './monTraitEngine.js';
import { log } from './log.js';

export const usesEggs = (config) => Boolean(EGG_RULES[config?.rules?.eggs]);
export const eggSpec = (config) => pickVersion(EGG_RULES, config.rules.eggs, 'egg rules');
export const EGG_ACTIONS = Object.freeze(['takeEgg']);
const human = (player) => Boolean(player) && player.controller !== 'ai';
const stream = (state) => (state.eggRng ??= createRng(`${state.seed}:eggs`));
// who hands the egg over (English, the log): the Day Care (e1) or Professor Elm's aide (JOHTO FIRST PLAYABLE j1)
const giverEn = (spec, start = false) => (spec.giver === 'elm' ? `Professor Elm's aide in ${getLocation(spec.place).name}` : `${start ? 'T' : 't'}he Pokémon Day Care on ${getLocation(spec.place).name}`);

// ---- reading the record (the table and the tests) --------------------------------------------------------------------------
export const carriedEgg = (player) => player?.eggs?.egg ?? null;
export const eggsTaken = (player) => player?.eggs?.taken ?? 0;
// the egg's look — never a number for the child: 'whole' (just taken) → 'cracks' (half way) → 'soon' (hatches at the start of
// the next own turn)
export function eggStage(config, egg) {
  if (!egg) return null;
  const left = eggSpec(config).hatchTurns - egg.turns;
  if (left <= 1) return 'soon';
  return egg.turns * 2 >= eggSpec(config).hatchTurns ? 'cracks' : 'whole';
}

// ---- the action ------------------------------------------------------------------------------------------------------------
// No egg while another step waits (a battle, a choice, the shop, a trade, a duel) — the gear / TM rule.
export const eggBusy = (state) => state.phase !== 'turn' || Boolean(state.growthChoice || state.boxChoice || state.oakJobDraft || state.trade || state.pvp || state.battlePrep || state.barter || state.gameCorner?.inside || state.gameCorner?.play || state.safari2?.trip);

// Why this player cannot take an egg now — null: they can. { code, … } for the table (Polish there) and explainIllegal.
export function eggBlock(state, player = currentPlayer(state)) {
  if (!usesEggs(state.config)) return { code: 'off' };
  if (!human(player)) return { code: 'ai' };
  const spec = eggSpec(state.config);
  if (player.location !== spec.place) return { code: 'place', place: spec.place };
  if (carriedEgg(player)) return { code: 'carrying' };
  if (eggsTaken(player) >= spec.perPlayer) return { code: 'taken' };
  if (player.badges.length < spec.badges) return { code: 'badges', need: spec.badges, have: player.badges.length };
  if (eggBusy(state)) return { code: 'busy' };
  if (state.turn.actionsRemaining < spec.actions) return { code: 'actions' };
  return null;
}

// turnEngine.getLegalActions (the turn's actions, an action left): the one egg step
export function eggActions(state, player) {
  if (!usesEggs(state.config) || !human(player) || eggBlock(state, player)) return [];
  return [{ type: 'takeEgg' }];
}

// The action (legal — turnEngine checked it)
export function takeEgg(state, player = currentPlayer(state)) {
  const spec = eggSpec(state.config);
  state.turn.actionsRemaining -= spec.actions;
  const list = spec.species;
  const index = randomInt(stream(state), list.length);
  // the roll's log line keeps the surprise: no species in the text or the data (the save holds it, the table never shows it)
  log(state, 'roll', `Egg: a surprise (1 of ${list.length})`, { label: 'Egg', stream: 'eggRng', options: list.length, draws: 1, kind: 'system', source: 'digital' });
  const rec = (player.eggs ??= { taken: 0, egg: null, hatched: [] });
  rec.taken += 1;
  rec.egg = { species: list[index], turns: 0, week: state.turn.round };
  log(state, 'action', `🥚 ${player.name} takes an Egg from ${giverEn(spec)} — it will hatch after ${spec.hatchTurns} of ${player.name}'s turns.`, { egg: { event: 'take', player: player.id, place: spec.place } });
}

// ---- the hatch -------------------------------------------------------------------------------------------------------------
// turnEngine.advanceTurn: the start of `player`'s own turn
export function eggTurnStart(state, player) {
  if (!usesEggs(state.config)) return;
  const egg = carriedEgg(player);
  if (!egg) return;
  egg.turns += 1;
  if (egg.turns < eggSpec(state.config).hatchTurns) {
    log(state, 'info', `🥚 ${player.name}'s Egg ${eggStage(state.config, egg) === 'soon' ? 'wobbles — it will hatch at the start of the next turn!' : 'moves a little.'}`, { egg: { event: 'stage', player: player.id, stage: eggStage(state.config, egg) } });
    return;
  }
  hatch(state, player, egg);
}

function hatch(state, player, egg) {
  const species = getSpecies(egg.species);
  const mon = createPokemonInstance(state, egg.species);
  const fresh = !player.pokedex.caught.includes(egg.species);
  markSeen(player, egg.species);
  const where = addCaughtPokemon(state, player, mon);
  // a full team: the catch's own choice (boxEngine.offerBoxChoice — „Do drużyny” / „Wyślij do Oaka”) when nothing else waits at
  // this turn's start (the hatch is advanceTurn's last step: a battle begun there keeps it in the Box)
  const choice = where === 'reserve' && Boolean(state.config.rules.oakBox) && state.phase === 'turn' && !state.encounter && !eggBusyChoice(state);
  player.eggs.egg = null;
  player.eggs.hatched.push({ species: egg.species, uid: mon.uid, week: state.turn.round, where });
  log(state, 'action', `🐣 ${player.name}'s Egg hatched — it is ${species.name}!${where === 'reserve' ? ` The team is full: ${choice ? 'keep it in the team or send it to the Box' : `it waits in the ${state.config.rules.oakBox ? 'Box' : 'reserve'}`}.` : ''}`, { egg: { event: 'hatch', player: player.id, species: egg.species, uid: mon.uid, where, ...(choice ? { choice: true } : {}) } });
  afterCatch(state, player, egg.species, fresh); // Gary's new species, as any new Pokémon
  giveTraitOnCatch(state, player, mon, null); // R26 item 1 (rules.monTraits, its own stream): the trait die — nothing without the pilot
  if (choice) offerBoxChoice(state, mon); // as a catch with a full team
}
const eggBusyChoice = (state) => Boolean(state.growthChoice || state.boxChoice || state.oakJobDraft || state.trade || state.pvp || state.barter || state.battlePrep || state.safari2?.trip || state.gameCorner?.inside || state.gameCorner?.play);

// ---- the invite ------------------------------------------------------------------------------------------------------------
// turnEngine.dispatch, before the handler: who is still below the gate (null: no eggs in this game — nothing to compare)
export function eggBadgeMark(state) {
  if (!usesEggs(state.config)) return null;
  const need = eggSpec(state.config).badges;
  return state.players.map((p) => p.badges.length < need);
}
// … and after it: a human player who crossed the gate in this action and never took an egg hears of the Day Care
export function eggInvites(state, below) {
  if (!below) return;
  const spec = eggSpec(state.config);
  state.players.forEach((p, i) => {
    if (!below[i] || p.badges.length < spec.badges || !human(p) || eggsTaken(p) >= spec.perPlayer) return;
    log(state, 'info', `🥚 ${giverEn(spec, true)} has an Egg for ${p.name}!`, { egg: { event: 'invite', player: p.id, place: spec.place } });
  });
}

// explainIllegal (English, like the engine's other answers)
export function eggIllegalText(state, player) {
  const b = eggBlock(state, player);
  switch (b?.code) {
    case 'off': return 'This game has no eggs';
    case 'ai': return 'Eggs are for the family (never an AI player)';
    case 'place': return eggSpec(state.config).giver === 'elm' ? `Eggs are given by ${giverEn(eggSpec(state.config))}` : `Eggs are given at the Pokémon Day Care on ${getLocation(b.place).name}`;
    case 'carrying': return 'You carry an Egg already — wait until it hatches';
    case 'taken': return eggSpec(state.config).giver === 'elm' ? `${giverEn(eggSpec(state.config), true)} gave you your Egg in this game already` : 'The Day Care gave you your Egg in this game already';
    case 'badges': return eggSpec(state.config).giver === 'elm' ? `${giverEn(eggSpec(state.config), true)} gives an Egg from the Zephyr Badge (you have ${b.have} badges)` : `The Day Care gives an Egg from ${b.need} badges (you have ${b.have})`;
    case 'busy': return 'Finish the current step first — an Egg is taken on your turn';
    case 'actions': return 'No action left this turn to take an Egg';
    default: return 'Not now';
  }
}
