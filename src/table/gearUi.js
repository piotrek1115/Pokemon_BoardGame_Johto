// R26 item 2 — EQUIPMENT on the table (rules.gear 'g1', a DEV pilot; engine/gearEngine.js; docs/design/GEAR.md).
// Kid-simple (a 6-year-old at the table): the 🛡️ token, one sentence, no numbers but the price. Nothing here changes the
// game — every button is a legal action of the engine (getLegalActions), sent through the normal dispatch path.
import { GEAR } from '../data/gear.js';
import { getSpecies } from '../data/pokemon.js';
import { bagGear, gearOn, gearSpec, ownedGear, usesGear } from '../engine/gearEngine.js';
import { actAttr, esc } from '../ui/dom.js';

export const GEAR_SENTENCE_PL = 'Tarcza: pierwszy cios w tego Pokémona w każdej walce zadaje o 1 ❤ mniej.';
const nameOf = (mon) => getSpecies(mon.species).name;

// The shop's tile: only in Celadon, only for a human player of a gear game
export const gearShopPlace = (view, player) => usesGear(view.config) && player?.controller !== 'ai' && player?.location === gearSpec(view.config).shop.place;
export function gearTileState(view, player, legal) {
  const spec = gearSpec(view.config);
  const ok = legal.some((a) => a.type === 'buyGear' && a.item === 'shield');
  const at = ownedGear(player) >= spec.maxOwned;
  const note = at ? `masz już ${spec.maxOwned} — więcej się nie da` : player.money < GEAR.shield.price ? 'za mało pieniędzy' : bagGear(player, 'shield') ? 'jedna czeka w plecaku' : '';
  return { ok, price: GEAR.shield.price, note };
}

// The small 🛡️ on a Pokémon's token / card (the player plate, the popup's team, the Box)
export const gearMark = (state, player, mon) => (usesGear(state.config) && gearOn(player, mon.uid) ? `<i class="mt-gear" title="${esc(GEAR_SENTENCE_PL)}" aria-label="trzyma Tarczę">🛡️</i>` : '');

// The popup's PRZEDMIOTY grid: the Shields waiting in the bag
export const gearBagCells = (state, player) => (usesGear(state.config) && bagGear(player, 'shield') > 0 ? [['🛡️', 'Tarcza (w plecaku)', bagGear(player, 'shield')]] : []);

// The Pokémon's detail (tap a card): what it holds, and the free „Załóż / Zdejmij” of the player whose turn it is
export function gearDetail(state, player, mon, legal) {
  if (!usesGear(state.config) || !player || player.controller === 'ai') return '';
  const held = gearOn(player, mon.uid);
  const on = legal.find((a) => a.type === 'equipGear' && a.target === mon.uid);
  const off = legal.find((a) => a.type === 'unequipGear' && a.target === mon.uid);
  const line = held ? `<p class="small gear-line">🛡️ ${esc(nameOf(mon))} trzyma Tarczę: pierwszy cios w każdej walce −1 ❤.</p>` : '';
  const buttons = `${on ? `<button class="primary gear-btn" ${actAttr(on)}>🛡️ Załóż Tarczę <small>(za darmo)</small></button>` : ''}${off ? `<button class="gear-btn" ${actAttr(off)}>🛡️ Zdejmij Tarczę <small>(do plecaka)</small></button>` : ''}`;
  return line + buttons;
}

// The reveal's notes (flow.buildReveal): what the gear did, in one line each
export function gearNotePl(state, d) {
  const who = state.players.find((p) => p.id === d.player)?.name ?? '';
  const mon = d.species ? getSpecies(d.species).name : '';
  switch (d.event) {
    case 'equip': return `🛡️ ${mon} trzyma Tarczę.`;
    case 'unequip': return `🛡️ Tarcza wraca do plecaka.`;
    case 'reward': return `🛡️ ${who} znajduje Tarczę zostawioną przez Team Rocket!`;
    case 'returned': return `🛡️ Tarcza zostaje u ${who} — wraca do plecaka.`;
    case 'armed': return d.uids.length > 1 ? '🛡️ Tarcze gotowe: pierwszy cios w każdego z nich −1 ❤.' : '🛡️ Tarcza gotowa: pierwszy cios −1 ❤.';
    default: return null;
  }
}
