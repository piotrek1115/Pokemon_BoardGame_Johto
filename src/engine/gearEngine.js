// R26 item 2 — EQUIPMENT (rules.gear 'g1', a DEV pilot, OFF in every set; ?dev=gear; data/gear.js; docs/design/GEAR.md).
// Owner 12.12 / 26.12: one slot per Pokémon, one simple protective effect, Combat 2.2 untouched, the AI never buys or equips.
//
//   the record   `player.gear = { bag: { shield: n }, on: { [uid]: 'shield' }, rewards: n }` — ONLY in a gear game and only
//                once the player got a piece (a buy or the reward): every other game, every old save, never has it, and a gear
//                game nobody bought in is the OFF game but its config. The piece lives in the PLAYER's record, keyed by the
//                Pokémon's uid — the Pokémon object itself is never touched, so an evolution (the same uid), a faint, the Box,
//                a Research Job keep it on that Pokémon; a trade never carries it (settleGear below).
//   the actions  (only a HUMAN player is ever offered one — an AI seat never: AI v2e's code is untouched)
//                `{ type: 'buyGear', item }`            in Celadon's Sklep: the price, the visit's action with the first
//                                                       transaction (PT009-06, like a buy), only below maxOwned
//                `{ type: 'equipGear', item, target }`  FREE, on the player's own turn outside a battle: a piece from the bag
//                                                       onto a team Pokémon that holds nothing (one slot — never two)
//                `{ type: 'unequipGear', target }`      FREE, the same moments: back into the bag (a team or a Box Pokémon)
//   the battle   armGear: when a battle against the game begins (any state.encounter), every team Pokémon of the player in it
//                that holds a Shield gets the arena's own guard token `encounter.guard[uid] = 1` — once per battle
//                (`encounter.gear` lists them; never set again in that battle). Combat reads and takes it on the next attack on
//                that Pokémon exactly as a Withdraw's shield. Not in a duel between players (state.pvp — no encounter).
//   the reward   afterBattleGear (encounterEngine.endEncounter): a battle with Team Rocket won by a human player → one Shield
//                into the bag, `perPlayer` times a game, only below maxOwned (no die, no RNG draw).
//   the trade    settleGear (after every dispatch): a piece on a Pokémon the player no longer has (it was traded away) goes back
//                into that player's bag — the piece never changes hands, nothing is ever duplicated.
// The log: English, with `{ gear: { event, player, … } }` — the table says it in Polish (flow.js gearNoticePl).
import { GEAR, GEAR_RULES } from '../data/gear.js';
import { getSpecies } from '../data/pokemon.js';
import { pickVersion } from '../rules.js';
import { currentPlayer } from './gameState.js';
import { canTransact } from './pokeStopEngine.js';
import { log } from './log.js';

export const usesGear = (config) => Boolean(GEAR_RULES[config?.rules?.gear]) && config.rules.combatMoves === GEAR_RULES[config.rules.gear].combatMoves;
export const gearSpec = (config) => pickVersion(GEAR_RULES, config.rules.gear, 'gear rules');
export const GEAR_ACTIONS = Object.freeze(['buyGear', 'equipGear', 'unequipGear']);
const human = (player) => Boolean(player) && player.controller !== 'ai';
const name = (mon) => getSpecies(mon.species).name;

// ---- the record ------------------------------------------------------------------------------------------------------------
const recordOf = (player) => (player.gear ??= { bag: {}, on: {}, rewards: 0 });
export const bagGear = (player, kind) => player?.gear?.bag?.[kind] ?? 0;
export const gearOn = (player, uid) => player?.gear?.on?.[uid] ?? null;
// every Pokémon the player has: the team, Oak's Box, a Research Job
export const possessed = (player) => [...player.team, ...(player.reserve ?? []), ...(player.oakJob?.pokemon ?? [])];
// how many pieces this player has now — the bag and the held ones (the limit counts both)
export function ownedGear(player) {
  if (!player?.gear) return 0;
  return Object.values(player.gear.bag).reduce((a, n) => a + n, 0) + Object.keys(player.gear.on).length;
}
function addToBag(player, kind, n = 1) {
  const g = recordOf(player);
  g.bag[kind] = (g.bag[kind] ?? 0) + n;
  if (g.bag[kind] <= 0) delete g.bag[kind];
}

// ---- the actions -----------------------------------------------------------------------------------------------------------
// No gear step while another one waits (a battle, a choice, the shop, a trade, a duel) — the TM rule (tmEngine.tmBusy).
export const gearBusy = (state) => state.phase !== 'turn' || Boolean(state.growthChoice || state.boxChoice || state.oakJobDraft || state.trade || state.pvp || state.battlePrep || state.barter || state.gameCorner?.inside || state.gameCorner?.play);

// turnEngine.getLegalActions (the turn's free steps): a piece in the bag × a team Pokémon with an empty slot; a held piece off.
export function gearActions(state, player) {
  if (!usesGear(state.config) || !human(player) || !player.gear || gearBusy(state)) return [];
  const out = [];
  for (const kind of gearSpec(state.config).kinds) {
    if (bagGear(player, kind) <= 0) continue;
    for (const mon of player.team) if (!gearOn(player, mon.uid)) out.push({ type: 'equipGear', item: kind, target: mon.uid });
  }
  for (const mon of [...player.team, ...(player.reserve ?? [])]) if (gearOn(player, mon.uid)) out.push({ type: 'unequipGear', target: mon.uid });
  return out;
}

// turnEngine.getLegalActions (the shop phase): what this player may buy here now — [] outside Celadon, at the limit, short of
// money, with no action left to pay an unpaid visit, and always for an AI seat.
export function buyableGear(state) {
  if (!usesGear(state.config) || state.phase !== 'shop') return [];
  const player = currentPlayer(state);
  const spec = gearSpec(state.config);
  if (!human(player) || player.location !== spec.shop.place || !canTransact(state) || ownedGear(player) >= spec.maxOwned) return [];
  return spec.shop.kinds.filter((kind) => player.money >= GEAR[kind].price);
}
export const gearPrice = (kind) => GEAR[kind].price;

// The actions (legal — turnEngine checked them; the shop's action is charged there first, as for a buy).
export function buyGear(state, kind) {
  const player = currentPlayer(state);
  const cost = gearPrice(kind);
  player.money -= cost;
  addToBag(player, kind);
  log(state, 'action', `${player.name} buys a ${GEAR[kind].name} for ${cost} (money ${player.money}; gear ${ownedGear(player)}/${gearSpec(state.config).maxOwned})`, { gear: { event: 'buy', player: player.id, kind, cost } });
}
export function equipGear(state, player, kind, uid) {
  const mon = player.team.find((m) => m.uid === uid);
  addToBag(player, kind, -1);
  player.gear.on[uid] = kind;
  log(state, 'action', `${player.name} gives ${name(mon)} the ${GEAR[kind].name} (free — no action)`, { gear: { event: 'equip', player: player.id, kind, uid, species: mon.species } });
}
export function unequipGear(state, player, uid) {
  const mon = [...player.team, ...(player.reserve ?? [])].find((m) => m.uid === uid);
  const kind = player.gear.on[uid];
  delete player.gear.on[uid];
  addToBag(player, kind);
  log(state, 'action', `${player.name} takes the ${GEAR[kind].name} off ${name(mon)} — back in the bag (free — no action)`, { gear: { event: 'unequip', player: player.id, kind, uid, species: mon.species } });
}

// explainIllegal (English, like the engine's other answers)
export function gearIllegalText(state, player, action) {
  if (!usesGear(state.config)) return 'This game has no gear';
  if (!human(player)) return 'Gear is for the family (never an AI player)';
  const spec = gearSpec(state.config);
  if (action.type === 'buyGear') {
    if (!GEAR[action.item] || !spec.kinds.includes(action.item)) return `Unknown gear "${action.item}"`;
    if (state.phase !== 'shop' || player.location !== spec.shop.place) return 'Gear is sold in the shop of Celadon City';
    if (ownedGear(player) >= spec.maxOwned) return `You have ${spec.maxOwned} pieces of gear already — that is the most a player may have`;
    if (player.money < gearPrice(action.item)) return `Not enough money — a ${GEAR[action.item].name} costs ${gearPrice(action.item)}`;
    return 'Pay the shop visit first — no action left';
  }
  if (gearBusy(state)) return 'Finish the current step first — gear is put on or taken off on your turn, outside a battle';
  if (action.type === 'equipGear') {
    if (!GEAR[action.item] || !spec.kinds.includes(action.item)) return `Unknown gear "${action.item}"`;
    if (bagGear(player, action.item) <= 0) return `You have no ${GEAR[action.item].name} in the bag`;
    const mon = player.team.find((m) => m.uid === action.target);
    if (!mon) return 'Gear goes on a Pokémon of your active team (not in the Box)';
    return `${name(mon)} holds a ${GEAR[gearOn(player, mon.uid)].name} already — one piece per Pokémon`;
  }
  return 'That Pokémon holds no gear';
}

// ---- the battle --------------------------------------------------------------------------------------------------------------
// A battle against the game began (state.encounter) and has not been armed: the Shield holders of the player in it get the
// arena's guard token — once per battle. Called by turnEngine.dispatch after the action (before the ⚡ First Strike settles)
// and at its end (a battle begun by the next turn's start), so the first attack of the battle always meets it.
export function armGear(state) {
  if (!usesGear(state.config)) return;
  const enc = state.encounter;
  if (!enc || enc.gear) return;
  const player = currentPlayer(state);
  if (!player?.gear) return;
  const holders = player.team.filter((m) => gearOn(player, m.uid) === 'shield');
  if (!holders.length) return;
  enc.gear = holders.map((m) => m.uid);
  enc.guard ??= {};
  for (const m of holders) enc.guard[m.uid] = GEAR.shield.reduce; // one token, never stacked (a Withdraw later sets the same 1)
  log(state, 'combat', `🛡️ ${holders.map(name).join(', ')} ${holders.length > 1 ? 'hold Shields' : 'holds a Shield'}: the first attack on ${holders.length > 1 ? 'each' : 'it'} in this battle −${GEAR.shield.reduce} ❤.`, { gear: { event: 'armed', player: player.id, uids: enc.gear } });
}

// encounterEngine.endEncounter: the reward for a won battle with Team Rocket (a human player, below the limits).
export function afterBattleGear(state, player, enc, result) {
  if (!usesGear(state.config) || !human(player)) return;
  const spec = gearSpec(state.config);
  const r = spec.reward;
  if (!r || result !== r.result || (player.gear?.rewards ?? 0) >= r.perPlayer || ownedGear(player) >= spec.maxOwned) return;
  addToBag(player, r.kind);
  player.gear.rewards += 1;
  log(state, 'action', `🛡️ ${player.name} finds a ${GEAR[r.kind].name} that Team Rocket left behind! (gear ${ownedGear(player)}/${spec.maxOwned})`, { gear: { event: 'reward', player: player.id, kind: r.kind } });
}

// After every dispatch: a piece on a Pokémon its player no longer has (traded away) goes back into that player's bag. Not while
// a trade is still being agreed (its Pokémon are still at home).
export function settleGear(state) {
  if (!usesGear(state.config) || state.trade) return;
  for (const p of state.players) {
    if (!p.gear) continue;
    const mine = new Set(possessed(p).map((m) => m.uid));
    for (const [uid, kind] of Object.entries(p.gear.on)) {
      if (mine.has(uid)) continue;
      delete p.gear.on[uid];
      addToBag(p, kind);
      log(state, 'action', `${p.name}'s ${GEAR[kind].name} stays at home — back in the bag (a traded Pokémon never takes its gear)`, { gear: { event: 'returned', player: p.id, kind, uid } });
    }
  }
}
// turnEngine.dispatch: both after-steps in one call (no-op without the switch)
export function gearAfterDispatch(state) {
  if (!usesGear(state.config)) return;
  settleGear(state);
  armGear(state);
}
