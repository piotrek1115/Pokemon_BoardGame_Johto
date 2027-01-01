// LIVING NPCs (owner 27.12.2026; rules.livingNpcs 'n1', the DEV pilot `npcs`, OFF in every set; docs/design/LIVING_NPCS.md):
// four travelling trainers walk their loops of Kanto (data/npcs.js), one stop a week.
//
// WHERE: a pure function of the game's seed and the week (state.turn.round) — `hashIndex` of the seed picks each NPC's first
// stop, then one stop a week along its loop. Nothing is stored and nothing is drawn: no RNG stream moves, a replay, a reload
// and every device of an online room see the same NPC at the same place, and a game with the switch OFF never reads any of it.
// MEETING (a FAMILY player only — never the AI, like `family` quests, Mew and the gear):
//   - the helpers (the Fisherman, the Hiker, the Picnicker) greet a family player standing at their place during that
//     player's turn — after the step that brought them there (even the turn's last one), or at the turn's start —
//     once per player per NPC per week (npcGreet, called by turnEngine.dispatch). A greeting gives a small gift or a tip; it
//     never rolls a die.
//   - the Bug Catcher asks for a quick battle: „⚔️ Walcz” (the action npcBattle, 1 action) starts the ORDINARY trainer battle
//     (combatEngine untouched: its prize money is the trainer's reward; no loot die — lootEngine skips `enc.npc`), once per
//     player per week.
// The record `state.npcs = { met: { [playerId]: { [npcId]: week } } }` appears only at a game's first meeting — an old save,
// an OFF game and an ON game nobody met anyone in never gain the field.
import { NPC_IDS, NPC_RULES, NPCS_BY_ID } from '../data/npcs.js';
import { getSpecies } from '../data/pokemon.js';
import { isLocationEnabled } from '../data/locations.js';
import { pickVersion } from '../rules.js';
import { createPokemonInstance, currentPlayer, hasHealthyPokemon, markSeen } from './gameState.js';
import { addItem } from './itemEngine.js';
import { hashIndex } from './rng.js';
import { log } from './log.js';
import { localPool } from './localPoolEngine.js';
import { markLeadPick } from './leadPickEngine.js';

export const usesNpcs = (config) => Boolean(NPC_RULES[config?.rules?.livingNpcs]);
export const npcSpec = (config) => pickVersion(NPC_RULES, config.rules.livingNpcs, 'living NPCs');
export const NPC_ACTIONS = Object.freeze(['npcBattle']);
const family = (player) => Boolean(player) && player.controller !== 'ai';
const week = (state) => state.turn.round;

// ---- where they are --------------------------------------------------------------------------------------------------------
// The NPC's loop on this game's board (a stop another topology lacks is skipped).
export function npcStops(config, id) {
  return NPCS_BY_ID[id].stops.filter((place) => isLocationEnabled(place, config));
}
// The NPC's place in a week (default: this week) — the seed's first stop, then one stop a week.
export function npcPlace(state, id, w = week(state)) {
  const stops = npcStops(state.config, id);
  if (!stops.length) return null;
  const start = hashIndex(`${state.seed}:npc:${id}`, stops.length);
  return stops[(start + Math.max(0, w - 1)) % stops.length];
}
// Every NPC and its place this week (the board's tokens, the Journal's strip) — [] without the switch.
export function npcPlaces(state, w = week(state)) {
  if (!usesNpcs(state.config)) return [];
  return NPC_IDS.map((id) => ({ id, place: npcPlace(state, id, w) })).filter((x) => x.place);
}
export function npcsAt(state, place, w = week(state)) {
  return npcPlaces(state, w).filter((x) => x.place === place).map((x) => x.id);
}

// ---- the record ------------------------------------------------------------------------------------------------------------
export const metWeek = (state, player, id) => state.npcs?.met?.[player.id]?.[id] ?? null;
export const metThisWeek = (state, player, id) => metWeek(state, player, id) === week(state);
function markMet(state, player, id) {
  const rec = (state.npcs ??= { met: {} });
  (rec.met[player.id] ??= {})[id] = week(state);
}

// Nothing happens with an NPC while another step waits (a battle, a choice, the shop, a trade, a duel, a Safari trip).
export const npcBusy = (state) => state.phase !== 'turn' || Boolean(state.encounter || state.growthChoice || state.boxChoice || state.oakJobDraft || state.trade || state.pvp || state.battlePrep || state.barter || state.gameCorner?.inside || state.gameCorner?.play || state.safari2?.trip || state.pendingEvent);

// ---- the helpers' greeting -------------------------------------------------------------------------------------------------
// The Pokémon of a place (its local pool) that a tip may name: [species ids], signature first.
function placePokemon(state, place) {
  const pool = localPool(place, state.config);
  return pool ? [...new Set([...pool.signature, ...pool.background])] : [];
}

// What a helper does for this player now — the log's data (no die, no draw)
function greetingOf(state, player, npc, place) {
  if (npc.kind === 'water') {
    // the Fisherman: „show me a Water Pokémon!” — one in the team → a Poké Ball; none → where Water Pokémon live here
    const water = player.team.find((m) => getSpecies(m.species).types.includes('water'));
    if (water) {
      addItem(player, 'pokeball', 1);
      return { event: 'water', species: water.species, gift: 'pokeball' };
    }
    const tip = placePokemon(state, place).filter((id) => getSpecies(id).types.includes('water')).slice(0, 2);
    return { event: 'tip', tip, place };
  }
  if (npc.kind === 'gift') {
    // the Hiker: a Potion for the road, and the Pokémon of his next stop (one the player has not caught yet, the rarer first)
    addItem(player, 'potion', 1);
    const next = npcPlace(state, npc.id, week(state) + 1);
    const pool = next ? localPool(next, state.config) : null;
    const caught = player.pokedex?.caught ?? [];
    const order = { superRare: 0, rare: 1, common: 2 };
    const pick = pool ? [...pool.signature].filter((id) => !getSpecies(id).legendary).sort((a, b) => (caught.includes(a) - caught.includes(b)) || ((order[getSpecies(a).rarity] ?? 3) - (order[getSpecies(b).rarity] ?? 3)))[0] : null;
    return { event: 'gift', gift: 'potion', ...(next ? { next } : {}), ...(pick ? { hint: pick } : {}) };
  }
  if (npc.kind === 'picnic') {
    // the Picnicker: a picnic — +1 ❤ for every hurt Pokémon of the team (a fainted one gets up with 1 ❤); all healthy → a Potion
    const hurt = player.team.filter((m) => m.hp < m.maxHp);
    for (const m of hurt) m.hp = Math.min(m.maxHp, m.hp + 1);
    if (hurt.length) return { event: 'picnic', healed: hurt.map((m) => m.uid) };
    addItem(player, 'potion', 1);
    return { event: 'picnic', healed: [], gift: 'potion' };
  }
  return null;
}

// turnEngine.dispatch (after the action's step, before the turn passes; and again for the player whose turn starts): a family
// player at a helper's place, nothing else waiting, not greeted by that helper this week → the greeting. A no-op without the
// switch. Returns the greeted NPCs' ids.
export function npcGreet(state) {
  if (!usesNpcs(state.config) || npcBusy(state)) return [];
  const player = currentPlayer(state);
  if (!family(player)) return [];
  const out = [];
  for (const id of npcsAt(state, player.location)) {
    const npc = NPCS_BY_ID[id];
    if (npc.kind === 'battle' || metThisWeek(state, player, id)) continue;
    markMet(state, player, id);
    const data = greetingOf(state, player, npc, player.location);
    log(state, 'npc', `👋 ${npc.name} meets ${player.name} at ${player.location}${data.gift ? ` — a ${data.gift}` : ''}.`, { npc: { ...data, id, player: player.id, place: player.location, week: week(state) } });
    out.push(id);
  }
  return out;
}

// ---- the Bug Catcher's battle ----------------------------------------------------------------------------------------------
// Why not now (a code for the table's words), or null: the battle may start.
export function npcBattleBlock(state, player, id) {
  const npc = NPCS_BY_ID[id];
  if (!usesNpcs(state.config) || !npc || npc.kind !== 'battle') return { code: 'none' };
  if (!family(player)) return { code: 'ai' };
  if (npcPlace(state, id) !== player.location) return { code: 'place', place: npcPlace(state, id) };
  if (npcBusy(state)) return { code: 'busy' };
  if (metThisWeek(state, player, id)) return { code: 'week' };
  if (state.turn.actionsRemaining < npcSpec(state.config).battleCost) return { code: 'actions' };
  if (!hasHealthyPokemon(player)) return { code: 'team' };
  return null;
}
// turnEngine.getLegalActions (the turn's steps): „⚔️ Walcz” with the Bug Catcher here — [] without the switch
export function npcActions(state, player) {
  if (!usesNpcs(state.config) || !family(player)) return [];
  return npcsAt(state, player.location).filter((id) => NPCS_BY_ID[id].kind === 'battle' && !npcBattleBlock(state, player, id)).map((id) => ({ type: 'npcBattle', target: id }));
}
// the Bug Catcher's team and prize by the player's badges
export function npcBattleTier(state, player) {
  return npcSpec(state.config).battleTiers.find((t) => player.badges.length <= t.upTo);
}
export function startNpcBattle(state, player, id) {
  const npc = NPCS_BY_ID[id];
  const tier = npcBattleTier(state, player);
  state.turn.actionsRemaining -= npcSpec(state.config).battleCost;
  markMet(state, player, id);
  const pokemonTeam = tier.team.map((species) => createPokemonInstance(state, species));
  for (const p of pokemonTeam) markSeen(player, p.species);
  state.encounter = {
    kind: 'trainer', biome: null, index: 0, playerFainted: false,
    npc: { id },
    trainer: { name: npc.name, archetype: npc.token, difficulty: tier.difficulty, pokemonTeam, reward: tier.reward },
  };
  state.phase = 'encounter';
  log(state, 'npc', `⚔ ${npc.name} battles ${player.name}! (team: ${pokemonTeam.map((p) => getSpecies(p.species).name).join(', ')}, reward ${tier.reward})`, { npc: { event: 'battle', id, player: player.id, place: player.location, week: week(state) } });
  markLeadPick(state); // who starts the battle (DQ-107)
}
// encounterEngine.endEncounter: the Bug Catcher's farewell after his battle (won or not) — nothing in any other battle
export function afterBattleNpc(state, player, enc, result) {
  if (!enc?.npc || !usesNpcs(state.config)) return;
  log(state, 'npc', `${NPCS_BY_ID[enc.npc.id].name}: ${result === 'trainerWon' ? 'a great battle!' : 'see you next week!'}`, { npc: { event: 'farewell', id: enc.npc.id, player: player.id, won: result === 'trainerWon' } });
}

// turnEngine.explainIllegal
export function npcIllegalText(state, player, action) {
  const b = npcBattleBlock(state, player, action.target);
  switch (b?.code) {
    case 'ai': return 'The travelling trainers meet the family only — never an AI player.';
    case 'place': return `${NPCS_BY_ID[action.target].name} is not here this week.`;
    case 'busy': return 'Finish what is happening first.';
    case 'week': return `${player.name} already battled ${NPCS_BY_ID[action.target].name} this week.`;
    case 'actions': return 'The battle takes 1 action — none left this turn.';
    case 'team': return 'No healthy Pokémon to battle with.';
    default: return 'No travelling trainer to battle here.';
  }
}
