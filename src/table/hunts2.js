// R26 HUNTS 2 (rules.hunts 'h2', ?dev=hunts2; engine/huntEngine.js h2*, data/hunts.js HUNTS.h2; docs/design/HUNTS2.md)
// — the table's words for the rare hunt, in the child's language. Words and pictures only: nothing here changes the game.
//   chip     the action bar's line for the player whose turn it is: where to look, how many own turns are left
//   card     the hunt's card (the world card's tap, the map mark's tap): what, where, how — one step
//   marks    where its marks go on the map for this player: the region (tracks to find) or the place (they know it)
//   notices  the moments that wait for „Dalej”: the world announcement and its end (everyone at the table), a player's
//            tracks and the extension (a human player's own)
// Nothing is told that the engine keeps from the player: without tracks only the region, never its exact place.
import { getSpecies } from '../data/pokemon.js';
import { sceneArtFor } from '../data/sceneArt.js';
import { huntDef, huntTurnsLeft, h2Rules, usesHunts2 } from '../engine/huntEngine.js';
import { placeName } from './content-pl.js';
import { turnsPl } from './i18n.js';
import { pokemonArtUrl } from './art.js';

// The running hunt as THIS player sees it — null without an h2 hunt running.
export function hunt2View(state, player) {
  if (!usesHunts2(state.config) || !state.hunts?.active || !player) return null;
  const h = state.hunts.active;
  const def = huntDef(state.config, h.id);
  const name = getSpecies(h.species).name;
  const known = Boolean(player.clues?.includes(h.id));
  const meets = h.meets?.[player.id] ?? 0;
  const left = huntTurnsLeft(state, player) ?? 0;
  const open = left > 0; // still theirs — before their first own turn too (huntOpenFor: only within a turn of the window)
  return { h, def, name, species: h.species, known, meets, open, left, last: open && meets === h2Rules(state).meets - 1 && meets > 0, place: h.place, region: def.region };
}

const leftPl = (n) => (n <= 1 ? 'ostatnia tura' : `jeszcze ${turnsPl(n)}`);
const regionPl = (v) => v.region.map(placeName).join(' / ');

// The action bar's line (hud.js — the classic bar and the ux dock): one short sentence.
export function hunt2ChipText(state, player) {
  const v = hunt2View(state, player);
  if (!v) return null;
  if (!v.open) return `🎯 ${v.name} — Twoje polowanie się skończyło`;
  const when = `${leftPl(v.left)}${v.last ? ' · druga szansa' : ''}`;
  return v.known ? `🐾 ${v.name} jest na: ${placeName(v.place)} · ${when}` : `🎯 ${v.name} — szukaj śladów: ${regionPl(v)} · ${when}`;
}

// The hunt's picture: its approved card (Studio „Ilustracje kart”, encounter:hunt-*) — else the species' own art.
export const hunt2Art = (id, species) => sceneArtFor('encounter', id)?.url ?? pokemonArtUrl(getSpecies(species));

// The hunt's card (mapInfo.mapInfoCard): the title, one line, one step; `place` — the mark tapped (optional).
export function hunt2Card(state, player, place = null) {
  const v = hunt2View(state, player);
  if (!v) return null;
  const here = player.location;
  const locate = (p) => ({ ui: 'locate-place', label: `📍 ${placeName(p)}`, data: { place: p } });
  const card = { icon: '🎯', art: v.species, title: `Polowanie: wyjątkowy ${v.name}`, text: '', effect: '', how: '', more: '', buttons: [] };
  card.more = `Wyjątkowy ${v.name} jest silniejszy (+${h2Rules(state).hpBonus} ❤, ⚡ atakuje pierwszy) i trudniej go złapać. Kto złapie go pierwszy, ten go ma — potem polowanie się kończy.`;
  if (!v.open) {
    card.text = v.meets >= h2Rules(state).meets ? `${v.name} uciekł — tym razem się nie udało.` : `Twój czas na to polowanie minął.`;
    card.how = 'Może następne polowanie się uda!';
    return card;
  }
  if (v.known) {
    card.text = `Ślady prowadzą tutaj: ${placeName(v.place)}. ${leftPl(v.left)[0].toUpperCase()}${leftPl(v.left).slice(1)}.`;
    card.how = here === v.place ? 'Jesteś na miejscu — Eksploruj, a go spotkasz.' : `Idź do: ${placeName(v.place)} i Eksploruj tam.`;
    if (v.last) card.how += ' To Twoja druga szansa.';
    if (here !== v.place) card.buttons.push(locate(v.place));
    return card;
  }
  card.text = `Widziano go w okolicy: ${v.region.map(placeName).join(', ')}. ${leftPl(v.left)[0].toUpperCase()}${leftPl(v.left).slice(1)}.`;
  card.how = v.region.includes(here) ? 'Jesteś w okolicy — Eksploruj tutaj, a znajdziesz ślady.' : 'Idź w tę okolicę i Eksploruj — ślady pokażą, gdzie jest.';
  const to = place && v.region.includes(place) ? place : v.region[0];
  if (here !== to) card.buttons.push(locate(to));
  return card;
}

// Where the hunt's marks go on the map for this player: Map(place → 'place' | 'region'). Nothing when it is not theirs.
export function hunt2Marks(state, player) {
  const v = hunt2View(state, player);
  const out = new Map();
  if (!v || !v.open) return out;
  if (v.known) out.set(v.place, 'place');
  else for (const p of v.region) out.set(p, 'region');
  return out;
}

// The world card (hud.js topLeftUx): its title and its short line.
export function hunt2WorldCard(state, player) {
  const v = hunt2View(state, player);
  if (!v) return null;
  const sub = !v.open ? 'Twoje polowanie się skończyło' : v.known ? `${placeName(v.place)} · ${leftPl(v.left)}` : `szukaj śladów · ${leftPl(v.left)}`;
  return { title: `Polowanie: ${v.name}`, sub, art: hunt2Art(v.h.id, v.species) };
}

// ---- the notices (notices.js) -----------------------------------------------------------------------------------------------
const humanById = (state, id) => { const p = state.players.find((x) => x.id === id); return p && p.controller !== 'ai' ? p : null; };
// Is this log entry an h2 hunt's notice? The announcement and the end: everyone at the table; tracks / an extension: a human's.
export function isHunt2Notice(state, e) {
  const d = e?.data?.hunt;
  if (!d || !usesHunts2(state.config)) return false;
  if (d.event === 'start' || d.event === 'caught' || d.event === 'expired') return true;
  if (d.event === 'track' || d.event === 'extend') return Boolean(humanById(state, d.by));
  return false;
}
export function hunt2NoticeOf(state, e) {
  const d = e.data.hunt;
  const def = huntDef(state.config, d.id);
  const species = d.species ?? def?.species;
  const name = getSpecies(species).name;
  const art = { url: hunt2Art(d.id, species), icon: '🎯', cls: 'event' };
  const region = (d.region ?? def.region).map(placeName);
  if (d.event === 'start') {
    return { seq: e.seq, icon: '🎯', title: `POLOWANIE: wyjątkowy ${name}!`, text: `Widziano go w okolicy: ${region.join(', ')}. Eksploruj tam, a znajdziesz ślady — ślady pokażą, gdzie jest. Spotkaj go i spróbuj złapać, zanim zniknie!`, place: null, where: `📍 ${region.join(' · ')}`, art, button: 'Dalej' };
  }
  const who = state.players.find((p) => p.id === d.by);
  if (d.event === 'track') {
    return { seq: e.seq, icon: '🐾', title: `Ślady! ${name} jest na: ${placeName(d.place)}`, text: `${who?.name ?? ''}: idź na ${placeName(d.place)} i Eksploruj — tam go spotkasz.`, place: d.place, where: `📍 ${placeName(d.place)}`, art, button: 'Dalej' };
  }
  if (d.event === 'extend') {
    return { seq: e.seq, icon: '🐾', title: 'Świeże ślady!', text: `${who?.name ?? ''}: polujesz na wyjątkowego Pokémona (${name}) jeszcze ${turnsPl(d.turns)}.`, place: null, where: '', art, button: 'Dalej' };
  }
  if (d.event === 'caught') {
    return { seq: e.seq, icon: '🎯', title: `Wyjątkowy ${name} ma trenera: ${d.by ?? ''}!`, text: `Brawo! Polowanie skończone — to był jedyny taki wyjątkowy ${name} w Kanto.`, place: null, where: '', art, button: 'Dalej' };
  }
  return { seq: e.seq, icon: '🎯', title: `Wyjątkowy ${name} zniknął`, text: 'Polowanie skończone — nikt go nie złapał. Może następnym razem!', place: null, where: '', art, button: 'Dalej' };
}
