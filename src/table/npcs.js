// LIVING NPCs on the table (rules.livingNpcs 'n1', the DEV pilot `npcs`; docs/design/LIVING_NPCS.md) — everything the
// children see of the four travelling trainers, in Polish, kid-simple: their token on the map (the board draws it with
// npcTokenSvg), a tap on it → the panel 'npc' (who, what they do, where they are this week, the Bug Catcher's „⚔️ Walcz”),
// the Bug Catcher's button in the place's actions (npcChip), the greeting's card (npcSummary — flow.outcomeSummary).
// Nothing here runs without the pilot: every entry returns null / '' / [] for an OFF game.
import { NPC_IDS, NPCS_BY_ID } from '../data/npcs.js';
import { getSpecies } from '../data/pokemon.js';
import { currentPlayer } from '../engine/gameState.js';
import { getLegalActions } from '../engine/turnEngine.js';
import { metThisWeek, npcBattleBlock, npcBattleTier, npcPlace, npcPlaces, npcsAt, usesNpcs } from '../engine/npcEngine.js';
import { actAttr, esc } from '../ui/dom.js';
import { placeName } from './content-pl.js';
import { characterTokenUrl } from './tokens.js';

// name (nominative), the accusative and the instrumental for the sentences, the class's icon (in HTML: tableLayer's iconText may
// draw it as the game's icon), the token's badge (an emoji iconText never touches — it sits in an SVG <text>), the offer
export const NPC_PL = Object.freeze({
  ned: { name: 'Wędkarz Ned', acc: 'Wędkarza Neda', ins: 'Wędkarzem Nedem', short: 'Ned', icon: '🎣', badge: '🐟', offer: 'Pokaż mu wodnego Pokémona — dostaniesz Poké Balla.' },
  marcos: { name: 'Wędrowiec Marcos', acc: 'Wędrowca Marcosa', ins: 'Wędrowcem Marcosem', short: 'Marcos', icon: '🥾', badge: '🥾', offer: 'Daje Potion na drogę i mówi, kogo spotkasz tam, dokąd idzie.' },
  rick: { name: 'Łapacz robaków Rick', acc: 'Łapacza robaków Ricka', ins: 'Łapaczem robaków Rickiem', short: 'Rick', icon: '🐛', badge: '🐛', offer: 'Szybka walka z jego robakami. Wygrasz — dostaniesz 💰.' },
  diana: { name: 'Piknikowiczka Diana', acc: 'Piknikowiczkę Dianę', ins: 'Piknikowiczką Dianą', short: 'Diana', icon: '🧺', badge: '🧺', offer: 'Piknik! Każdy zmęczony Pokémon dostaje ❤.' },
});
const spName = (id) => getSpecies(id)?.name ?? id;
const and = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} i ${list.at(-1)}` : list[0] ?? '');

// ---- the map's token --------------------------------------------------------------------------------------------------------
// The trainer's existing portrait token (assets/tokens/ — no new picture), a cream ring, the class's icon in a small badge.
export function npcTokenSvg(id, { r = 11 } = {}) {
  const url = characterTokenUrl(NPCS_BY_ID[id].token);
  const clip = `npc-clip-${id}`;
  const face = url
    ? `<clipPath id="${clip}"><circle r="${r}"/></clipPath><circle class="npc-face" r="${r}"/><image class="npc-art" href="${esc(url)}" x="${-r}" y="${-r}" width="${2 * r}" height="${2 * r}" clip-path="url(#${clip})" preserveAspectRatio="xMidYMid slice"/>`
    : `<circle class="npc-face" r="${r}"/><text class="npc-initial" dy="4">${esc(NPC_PL[id].short[0])}</text>`;
  const b = Math.round(r * 0.85);
  return `<circle class="hit" r="${r + 8}"/><circle class="npc-ring" r="${r + 2.5}"/>${face}<g class="npc-badge" transform="translate(${b} ${b})"><circle r="6.5"/><text dy="3.5">${NPC_PL[id].badge}</text></g>`;
}

// ---- the place's button (hud.js: the chips / the UX dock's „here” list) -----------------------------------------------------
// The Bug Catcher here and not battled this week → „🐛 Rick” (a tap: the panel with „⚔️ Walcz”); dimmed when the battle cannot
// start now (no action left, a tired team). A family player only.
export function npcChip(state, player, legal, chip) {
  if (!usesNpcs(state.config) || player.controller === 'ai') return null;
  const id = npcsAt(state, player.location).find((x) => NPCS_BY_ID[x].kind === 'battle' && !metThisWeek(state, player, x));
  if (!id) return null;
  const can = legal.some((a) => a.type === 'npcBattle' && a.target === id);
  return can ? chip(`data-ui="open-npc" data-id="${id}"`, `${NPC_PL[id].icon} ${esc(NPC_PL[id].short)} <small>walka</small>`) : chip(`data-ui="open-npc" data-id="${id}"`, `${NPC_PL[id].icon} ${esc(NPC_PL[id].short)}`, 'off');
}

// ---- the panel 'npc' (a tap on a token, or the Bug Catcher's chip) ----------------------------------------------------------
const BLOCK_PL = {
  ai: () => 'Wędrowcy spotykają się tylko z rodziną.',
  place: (b) => `Teraz jest w: ${placeName(b.place)}. Idź tam!`,
  busy: () => 'Najpierw dokończ to, co się dzieje.',
  week: () => 'W tym tygodniu już walczyliście. Do zobaczenia za tydzień!',
  actions: () => 'Walka zabiera 1 akcję — w tej turze już jej nie masz.',
  team: () => 'Twoje Pokémony są zmęczone — najpierw Poké Center.',
};
export function npcBlockPl(b) {
  return b ? (BLOCK_PL[b.code]?.(b) ?? '') : '';
}

export function sceneNpc(view, ui, canAct) {
  if (!usesNpcs(view.config)) return '';
  const player = currentPlayer(view);
  const here = npcsAt(view, player.location);
  const id = NPCS_BY_ID[ui.npcPick] ? ui.npcPick : here[0] ?? NPC_IDS[0];
  const npc = NPCS_BY_ID[id];
  const pl = NPC_PL[id];
  const place = npcPlace(view, id);
  const next = npcPlace(view, id, view.turn.round + 1);
  const family = player.controller !== 'ai';
  let status = '';
  if (npc.kind === 'battle') {
    const legal = canAct ? getLegalActions(view) : [];
    const fight = legal.find((a) => a.type === 'npcBattle' && a.target === id);
    const tier = npcBattleTier(view, player);
    const team = tier.team.map(spName).join(' i ');
    if (fight) status = `<p class="center">Jego robaki: <b>${esc(team)}</b>. Wygrana: 💰${tier.reward}.</p><div class="row center">${`<button class="primary big npc-fight" ${actAttr(fight)}>⚔️ Walcz <small>1 akcja</small></button>`}</div>`;
    else if (family && canAct) status = `<p class="npc-why">${esc(npcBlockPl(npcBattleBlock(view, player, id)))}</p>`;
  } else if (family && place === player.location && metThisWeek(view, player, id)) status = `<p class="npc-done">✓ W tym tygodniu już się spotkaliście.</p>`;
  else if (family && place !== player.location) status = `<p class="small center muted">Wejdź na jego pole w swojej turze.</p>`;
  const rows = npcPlaces(view).map((x) => `<button class="npc-row${x.id === id ? ' on' : ''}${x.place === player.location ? ' here' : ''}" data-ui="npc-pick" data-id="${x.id}"><svg class="npc-mini" viewBox="-15 -15 30 30" aria-hidden="true">${npcTokenSvg(x.id, { r: 10 })}</svg><b>${esc(NPC_PL[x.id].name)}</b><span>📍 ${esc(placeName(x.place))}</span></button>`).join('');
  return `<div class="scene npc-scene"><div class="scene-head"><span class="scene-tag">👣 Wędrowcy</span><h2>${pl.icon} ${esc(pl.name)}</h2><span class="tag">📍 ${esc(placeName(place))}</span></div>
    <div class="npc-hero"><svg class="npc-big" viewBox="-30 -30 60 60" aria-hidden="true">${npcTokenSvg(id, { r: 22 })}</svg><p>${esc(pl.offer)}</p></div>
    ${status}
    ${next && next !== place ? `<p class="small center muted">Za tydzień idzie do: ${esc(placeName(next))}</p>` : ''}
    <h3>W tym tygodniu</h3><div class="npc-list">${rows}</div>
    <div class="row center"><button class="ghost" data-ui="close-panel">Zamknij</button></div></div>`;
}

// ---- what a meeting says (flow.outcomeSummary: a card when the action has none, else one more line on its card) ------------
function lineOf(state, d) {
  const who = state.players.find((p) => p.id === d.player)?.name ?? '';
  const pl = NPC_PL[d.id];
  switch (d.event) {
    case 'water': return { title: `👋 ${pl.name}`, text: `${who} spotyka ${pl.acc}! „Jaki piękny ${spName(d.species)}! Masz Poké Balla.”`, item: 'pokeball', tone: 'win' };
    case 'tip': return { title: `👋 ${pl.name}`, text: d.tip?.length ? `${who} spotyka ${pl.acc}! „Tu w wodzie pływa ${and(d.tip.map(spName))}. Pokaż mi wodnego Pokémona, a dam Ci Poké Balla!”` : `${who} spotyka ${pl.acc}! „Złap wodnego Pokémona i pokaż mi go — dam Ci Poké Balla!”`, tone: 'neutral' };
    case 'gift': return { title: `👋 ${pl.name}`, text: `${who} spotyka ${pl.acc}! „Masz Potion na drogę.${d.next && d.hint ? ` Idę do: ${placeName(d.next)} — tam żyje ${spName(d.hint)}!` : ''}”`, item: 'potion', tone: 'win' };
    case 'picnic': return d.healed?.length
      ? { title: `👋 ${pl.name}`, text: `${who} spotyka ${pl.acc}! „Piknik! Twoje Pokémony odpoczywają: +❤.”`, tone: 'win' }
      : { title: `👋 ${pl.name}`, text: `${who} spotyka ${pl.acc}! „Piknik! Wszyscy zdrowi — weź Potion na drogę.”`, item: 'potion', tone: 'win' };
    case 'farewell': return { title: `${pl.icon} ${pl.name}`, text: d.won ? `${pl.short}: „Super walka! Do zobaczenia za tydzień!”` : `${pl.short}: „Moje robaki wygrały! Do zobaczenia za tydzień!”`, tone: d.won ? 'win' : 'neutral' };
    default: return null;
  }
}
// The meetings an action brought (its new log entries): null without the pilot or without a meeting. `card`: the result
// card of the first one (its gift's token); `line`: every meeting's words, for the action's own card.
export function npcSummary(before, after) {
  if (!usesNpcs(after.config)) return null;
  const lines = after.log.slice(before.log.length).map((e) => e.data?.npc && lineOf(after, e.data.npc)).filter(Boolean);
  if (!lines.length) return null;
  const [first] = lines;
  const text = lines.map((l) => l.text).join(' ');
  return { line: text, card: { tone: first.tone, title: lines.length > 1 ? '👋 Wędrowcy' : first.title, text, ...(first.item && lines.length === 1 ? { item: first.item } : {}) } };
}
// the battle's start, as a reveal note (flow.buildReveal)
export function npcNotePl(state, d) {
  if (d.event !== 'battle') return null;
  const who = state.players.find((p) => p.id === d.player)?.name ?? '';
  return `⚔️ ${who} walczy z ${NPC_PL[d.id].ins}!`;
}

// a token's words for a plain info line (the board's tap without the panel)
export function npcInfoPl(state, id) {
  return `${NPC_PL[id].icon} ${NPC_PL[id].name} · 📍 ${placeName(npcPlace(state, id))} — ${NPC_PL[id].offer}`;
}
