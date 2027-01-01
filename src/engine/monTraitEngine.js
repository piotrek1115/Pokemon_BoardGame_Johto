// R26 item 1 — INDIVIDUAL POKÉMON TRAITS (rules.monTraits, a DEV pilot, OFF in every set; ?dev=montraits 't1').
// Docs: docs/design/MON_TRAITS.md; the five traits and their numbers: data/monTraits.js.
//
// Not to be mixed up with what already exists (docs/design/F8_SYSTEMS.md §B2): a SPECIES' trait (data/traits.js, ⚡ First
// Strike), a species' temperament (data/temperament.js), a CHARACTER's trait (traitEngine.js: Ash, Misty, Brock, Gary), the
// moves an instance knows (combatMoves.giveMoves) and a final form's mastery (masteryEngine.js). This is the INSTANCE's own
// small quirk, outside battle.
//
// WHO: a WILD Pokémon a player CATCHES with a ball (captureEngine.throwBall) — never a legend (enc.legend), a hunt's
// exceptional one (wild.exceptional), a gift (a quest reward, a Game Corner prize, a starter), a trainer's or Team Rocket's
// Pokémon. The AI's catches too: every trait is passive — aiEngine.js never reads it (AI v2e frozen).
// HOW OFTEN: the TRAIT DIE, rolled once at the catch on the engine's own seeded stream `state.traitRng` (createRng of the
// seed + ':montraits', like the quests' / Team Rocket's streams — made at the first eligible catch, saved with the game): 't1'
// a d6, a 6 gives a trait (1 in 6); 't1q' (a measurement variant) a d4, a 4 (1 in 4). Which trait: one of the five the player
// does not have yet in the team or the Box (all five already there: any of the five) — pickWith on the same stream. The
// main dice stream (state.rng) never moves for it, so with the switch on the world spawns the same Pokémon as without it
// until a trait first changes something.
// The trait is `mon.trait` (an id of data/monTraits.js): written once, never changed, never growing; plain JSON on the
// instance — it stays through evolution (evolutionEngine changes `species` of the same object), the Box (boxIn / boxOut move
// the object), both trades (tradeEngine.swap / trade2Engine move the object), Oak's swap and jobs, a save, a replay.
// WHERE IT ACTS — only while its Pokémon is IN THE TEAM and awake (hp > 0; the Box and Oak's jobs: asleep); one hook each, in
// code that already runs:
//   💤 sleeper    turnEngine rest: ITS OWN rest heals +1 more (restTraitBonus / noteRestTrait)
//   🎒 collector  turnEngine explore: the encounter die said „nothing” (not a tired place's quiet, no encounter / event began)
//                 → +💰1, once a turn (afterExploreTraits; state.turn.traitFound)
//   🐾 tracker    turnEngine explore → encounterEngine explore / exploreMixed: the turn's FIRST wild Pokémon from an Explore
//                 gets +1 on the rarity die (the same die — no new draw); once a turn (trackerBonus; state.turn.traitTracked)
//   🎯 hunter     captureEngine.throwDie: it shares a type with the wild Pokémon → the Catch Die one colour easier (hunterEase;
//                 never a legend; the AI's own estimate, throwChance, never sees it)
//   🤝 friend     captureEngine.throwBall: a failed ball's escape says „flee” → the wild Pokémon stays, ONCE an encounter
//                 (friendKeeps; encounter.traitStayed) — the escape die is rolled as always (no draw saved or added); never a
//                 legend
// NO UNFAIR DUPLICATES: a trait counts ONCE for its player — two Collectors find 💰1 once a turn, two Trackers +1 once a turn,
// two Hunters one colour (never two), two Friends one stay an encounter; a Sleeper helps only its own rest (one Pokémon a
// rest). A character's trait (Brock's +1 ❤ on a rest, Misty's / Brock's easier die) is another source and adds as before.
// Every use logs { monTrait: { event, id, player, uid, species, … } } — the table says it in one line (table/flow.js).
import { getSpecies } from '../data/pokemon.js';
import { MON_TRAIT_DEFS, MON_TRAITS, TRAIT_DIE, TRAIT_NUMBERS } from '../data/monTraits.js';
import { createRng, pickWith, randomInt } from './rng.js';
import { log } from './log.js';

export const usesMonTraits = (config) => Boolean(config?.rules?.monTraits);
export const traitDie = (config) => TRAIT_DIE[config?.rules?.monTraits] ?? TRAIT_DIE.t1;
export const monTrait = (mon) => (mon?.trait && MON_TRAIT_DEFS[mon.trait] ? mon.trait : null);

// May this catch carry a trait at all?
export const traitEligible = (enc, wild) => Boolean(wild) && !enc?.legend && !wild.exceptional && !wild.trait;

const stream = (state) => (state.traitRng ??= createRng(`${state.seed}:montraits`));

// captureEngine.throwBall, after a successful catch (once, the Pokémon already in the team / the Box): the trait die.
// Returns the trait given, or null.
export function giveTraitOnCatch(state, player, wild, enc) {
  if (!usesMonTraits(state.config) || !traitEligible(enc, wild)) return null;
  const sides = traitDie(state.config);
  const value = randomInt(stream(state), sides) + 1;
  const hit = value === sides;
  log(state, 'roll', `Trait d${sides}: ${value} -> ${hit ? 'a trait!' : 'no trait'}`, { label: 'Trait', value, of: sides, stream: 'traitRng', draws: 1, kind: 'system', source: 'digital' });
  if (!hit) return null;
  const owned = new Set([...player.team, ...player.reserve].map(monTrait).filter(Boolean));
  const fresh = MON_TRAITS.filter((t) => !owned.has(t));
  const id = pickWith(state, 'traitRng', 'Trait kind', fresh.length ? fresh : MON_TRAITS, (t) => MON_TRAIT_DEFS[t].en);
  wild.trait = id;
  const def = MON_TRAIT_DEFS[id];
  log(state, 'capture', `✨ This ${getSpecies(wild.species).name} is a ${def.en} (${def.icon}) — a trait for good.`, { monTrait: { event: 'got', id, player: player.id, uid: wild.uid, species: wild.species } });
  return id;
}

// The player's awake team Pokémon with trait `id` that `ok` accepts — the first one (a trait counts once), or null.
export function traitHolder(state, player, id, ok = () => true) {
  if (!usesMonTraits(state.config)) return null;
  return player.team.find((m) => m.hp > 0 && monTrait(m) === id && ok(m)) ?? null;
}
const note = (state, kind, text, data) => log(state, kind, text, { monTrait: data });
const who = (player, mon) => ({ player: player.id, uid: mon.uid, species: mon.species });

// 💤 sleeper: its own rest +1 ❤ (0 for every other Pokémon and without the switch).
export const restTraitBonus = (state, mon) => (usesMonTraits(state.config) && monTrait(mon) === 'sleeper' ? TRAIT_NUMBERS.restHp : 0);
// … said only when the extra heart really healed (`base`: what the rest gives without it)
export function noteRestTrait(state, player, mon, healed, base) {
  if (!restTraitBonus(state, mon) || healed <= base) return;
  note(state, 'action', `💤 ${getSpecies(mon.species).name} the Sleeper rests well: +${healed - base} HP more.`, { event: 'rest', id: 'sleeper', ...who(player, mon), hp: healed - base });
}

// 🐾 tracker: the rarity step this Explore may give (the turn's first wild Pokémon from an Explore) — 0 without it.
export const trackerBonus = (state, player) => (usesMonTraits(state.config) && !state.turn.traitTracked && traitHolder(state, player, 'tracker') ? TRAIT_NUMBERS.rarity : 0);

// turnEngine explore, at its end: 🐾 the rarer wild Pokémon said (and the turn's one used); 🎒 a find of 💰 on „nothing”.
export function afterExploreTraits(state, player, outcome, fatigue, rarity) {
  if (!usesMonTraits(state.config)) return;
  const tracker = rarity ? traitHolder(state, player, 'tracker') : null;
  if (tracker && (outcome === 'pokemon' || outcome === 'pokemonBonus') && state.encounter?.kind === 'wild') {
    state.turn.traitTracked = true;
    note(state, 'encounter', `🐾 ${getSpecies(tracker.species).name} the Tracker follows rare tracks: +${rarity} on the rarity die.`, { event: 'track', id: 'tracker', ...who(player, tracker), wild: state.encounter.pokemon.species, steps: rarity });
  }
  const collector = traitHolder(state, player, 'collector');
  if (!collector || outcome !== 'nothing' || fatigue || state.turn.traitFound || state.encounter || state.pendingEvent) return;
  state.turn.traitFound = true;
  player.money += TRAIT_NUMBERS.money;
  note(state, 'action', `🎒 ${getSpecies(collector.species).name} the Collector finds something: +${TRAIT_NUMBERS.money} money.`, { event: 'find', id: 'collector', ...who(player, collector), money: TRAIT_NUMBERS.money });
}

// 🎯 hunter: the Hunter of the team that shares a type with the wild Pokémon (never a legend), or null.
function hunterFor(state, player, wild) {
  if (!wild || state.encounter?.legend) return null;
  const types = getSpecies(wild.species).types;
  return traitHolder(state, player, 'hunter', (m) => getSpecies(m.species).types.some((t) => types.includes(t)));
}
// … the Catch Die steps easier (0 otherwise) — captureEngine.throwDie, so every screen that shows the die shows it
export const hunterEase = (state, player, wild) => (usesMonTraits(state.config) && hunterFor(state, player, wild) ? TRAIT_NUMBERS.catchSteps : 0);
export function noteHunterEase(state, player, wild) {
  if (!usesMonTraits(state.config)) return;
  const hunter = hunterFor(state, player, wild);
  if (!hunter) return;
  note(state, 'action', `🎯 ${getSpecies(hunter.species).name} the Hunter knows its own kind: the Catch Die one colour easier.`, { event: 'catchEase', id: 'hunter', ...who(player, hunter), wild: wild.species });
}

// 🤝 friend: a failed ball's „flee” becomes „stay” — once an encounter, never a legend. True when it did (and says so).
export function friendKeeps(state, player, enc) {
  if (!usesMonTraits(state.config) || enc?.kind !== 'wild' || enc.legend || enc.traitStayed) return false;
  const friend = traitHolder(state, player, 'friend');
  if (!friend) return false;
  enc.traitStayed = true;
  note(state, 'capture', `🤝 ${getSpecies(friend.species).name} the Friend calms the wild ${getSpecies(enc.pokemon.species).name} — it stays!`, { event: 'stay', id: 'friend', ...who(player, friend), wild: enc.pokemon.species });
  return true;
}

// Every trait the player's team uses now (tests, tools): ids of the awake team's traits, each once.
export const activeTraits = (state, player) => (usesMonTraits(state.config) ? [...new Set(player.team.filter((m) => m.hp > 0).map(monTrait).filter(Boolean))] : []);
