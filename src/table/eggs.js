// R27 EGGS (rules.eggs 'e1', the DEV pilot `eggs`, OFF in every set; docs/design/EGGS.md): the table's side of „🥚 Jajo”,
// kid-simple (a 6-year-old plays it): the egg is a picture that changes — whole → cracks → wobbling — never a number.
//   eggSvg           the egg drawn in place (no generated art): cream with green spots; cracks; a wobble when it is close
//   eggChip          the dock's / chips' button on Route 6 (the Day Care) — dimmed when no egg now (a tap says why)
//   sceneEgg         the panel 'egg': the Day Care's picture (q-w-route6-daycare: a house, a slide, no people), one sentence,
//                    „🥚 Weź jajo · 1 akcja” — or why not now
//   eggSummary       the result card after taking it (flow.outcomeSummary)
//   eggNotePl        a reveal note when the egg moves / cracks / wobbles (flow.buildReveal)
//   isEggNotice / eggNoticeOf   the IMPORTANT notices: „Przedszkole … ma dla Ciebie jajo!” and „🐣 Jajo się wykluło!”
//   eggHeroMark      the small egg on the hero token (the player's bar / widget) — no extra HUD space
//   eggSection       the player board's „🥚 JAJO” box (the big egg and one sentence)
// Nothing here decides a rule: the button is a legal action of turnEngine.getLegalActions; the reasons come from the engine's
// block codes (engine/eggEngine.js eggBlock).
import { getSpecies } from '../data/pokemon.js';
import { MON_TRAIT_DEFS } from '../data/monTraits.js';
import { currentPlayer } from '../engine/gameState.js';
import { carriedEgg, eggBlock, eggSpec, eggStage, eggsTaken, usesEggs } from '../engine/eggEngine.js';
import { actAttr, esc } from '../ui/dom.js';
import { pokemonArtUrl } from './art.js';
import { placeName } from './content-pl.js';
import { artFrame, questArt } from './worldArt.js';

const DAYCARE_QUEST = 'w-route6-daycare'; // its picture: the Day Care on Route 6 (data/questBook.js „Przedszkole na Route 6”)
const btn = (action, label, cls = '') => `<button class="${cls}" ${actAttr(action)}>${label}</button>`;
const human = (p) => Boolean(p) && p.controller !== 'ai';
export const daycareArt = () => ({ url: questArt(DAYCARE_QUEST)?.url ?? null, icon: '🥚', cls: 'event' });
// JOHTO FIRST PLAYABLE (27.12, rules.eggs 'j1'): the giver's words — the Day Care on Route 6 (e1, unchanged) or Professor Elm's
// aide in Violet City (Johto: the Mystery Egg Mr. Pokémon found; Togepi hatches, still a surprise for the table)
const ELM = (config) => eggSpec(config)?.giver === 'elm';
const eggArt = (config) => (config && ELM(config) ? { url: null, icon: '🥚', cls: 'event' } : daycareArt());

// ---- the egg, drawn ----------------------------------------------------------------------------------------------------------
const CRACK_SMALL = '<path d="M14 18 l4 3 l3 -3 l3 3 l3 -2" fill="none" stroke="#6b4f2a" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>';
const CRACK_BIG = '<path d="M10 19 l4 3 l3 -4 l4 4 l3 -3 l4 3 l3 -2" fill="none" stroke="#6b4f2a" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M17 27 l3 3 l3 -2" fill="none" stroke="#6b4f2a" stroke-width="1.4" stroke-linecap="round"/>';
export function eggSvg(stage = 'whole', size = 40) {
  const crack = stage === 'cracks' ? CRACK_SMALL : stage === 'soon' ? CRACK_BIG : '';
  return `<svg class="egg-svg egg-${esc(stage)}" width="${size}" height="${Math.round(size * 1.2)}" viewBox="0 0 40 48" aria-hidden="true">
    <path d="M20 2 C31 2 38 18 38 29 C38 40 30 46 20 46 C10 46 2 40 2 29 C2 18 9 2 20 2 Z" fill="#fdf3d8" stroke="#8a6a3a" stroke-width="2"/>
    <ellipse cx="13" cy="15" rx="4" ry="3" fill="#7cc47c"/><ellipse cx="27" cy="22" rx="5" ry="3.6" fill="#7cc47c"/><ellipse cx="15" cy="35" rx="4.4" ry="3.2" fill="#7cc47c"/><ellipse cx="29" cy="37" rx="3" ry="2.4" fill="#7cc47c"/>
    ${crack}</svg>`;
}

// ---- why not (Polish, short) ---------------------------------------------------------------------------------------------
export function eggBlockPl(b, config) {
  if (config && usesEggs(config) && ELM(config)) {
    switch (b?.code) {
      case 'place': return `Asystent profesora Elma czeka w: ${placeName(b.place)}.`;
      case 'taken': return 'Asystent profesora Elma dał Ci już jajo w tej grze.';
      case 'badges': return 'Asystent profesora Elma da Ci jajo, gdy zdobędziesz odznakę w Violet City.';
      default: break;
    }
  }
  switch (b?.code) {
    case 'ai': return 'Jaja są dla rodziny.';
    case 'place': return `Przedszkole Pokémonów jest na: ${placeName(b.place)}.`;
    case 'carrying': return 'Masz już jajo w plecaku. Poczekaj, aż się wykluje!';
    case 'taken': return 'Przedszkole dało Ci już jajo w tej grze.';
    case 'badges': return b.need - b.have === 1 && b.have > 0 ? 'Przedszkole da Ci jajo, gdy zdobędziesz jeszcze jedną odznakę.' : 'Przedszkole da Ci jajo, gdy zdobędziesz dwie odznaki.';
    case 'busy': return 'Najpierw dokończ to, co się dzieje.';
    case 'actions': return 'Jajo to 1 akcja — w tej turze już ich nie masz.';
    default: return config && !usesEggs(config) ? 'W tej grze nie ma jaj.' : '';
  }
}

// ---- the dock's button ---------------------------------------------------------------------------------------------------
// On Route 6, for a human player of an eggs game who has not had an egg yet: lit when it can be taken now, dimmed otherwise
export function eggChip(state, player, legal, chip) {
  if (!usesEggs(state.config) || !human(player)) return null;
  const spec = eggSpec(state.config);
  if (player.location !== spec.place || carriedEgg(player) || eggsTaken(player) >= spec.perPlayer) return null;
  const word = ELM(state.config) ? '🥚 Jajo od Elma' : '🥚 Przedszkole';
  return legal.some((a) => a.type === 'takeEgg') ? chip('data-ui="open-egg"', `${word} <small>1 akcja</small>`) : chip('data-ui="open-egg"', word, 'off');
}

// ---- the panel 'egg' ---------------------------------------------------------------------------------------------------------
export function sceneEgg(view, canAct) {
  if (!usesEggs(view.config)) return '';
  const player = currentPlayer(view);
  const spec = eggSpec(view.config);
  const b = eggBlock(view, player);
  const mine = carriedEgg(player);
  const go = canAct && !b ? `<div class="row center">${btn({ type: 'takeEgg' }, '🥚 Weź jajo <small>1 akcja</small>', 'primary big egg-take')}</div>` : '';
  const elm = ELM(view.config);
  return `<div class="scene egg-scene"><div class="scene-head"><span class="scene-tag">${esc(placeName(spec.place))}</span><h2>${elm ? '🥚 Jajo od profesora Elma' : '🥚 Przedszkole Pokémonów'}</h2></div>
    <div class="egg-intro">${artFrame(eggArt(view.config), 'egg-art')}<div class="egg-text">
      <p>${elm ? 'Pan Pokémon znalazł tajemnicze jajo, a asystent profesora Elma przywiózł je do Violet City. Kto je weźmie, wiezie je w plecaku.' : 'Opiekunowie Przedszkola znaleźli jajo Pokémona. Kto je weźmie, wiezie je w plecaku.'}</p>
      <p>Po kilku Twoich turach jajo pęka i wykluwa się <b>Pokémon-niespodzianka</b>!</p>
      <div class="egg-steps" aria-label="jajo, pęknięcia, zaraz się wykluje">${eggSvg('whole', 34)}<span>→</span>${eggSvg('cracks', 34)}<span>→</span>${eggSvg('soon', 34)}<span>→</span><b>🐣</b></div>
    </div></div>
    ${b && !mine ? `<p class="egg-closed">${esc(eggBlockPl(b, view.config))}</p>` : ''}
    ${mine ? `<p class="egg-closed mine">${esc(eggBlockPl({ code: 'carrying' }))}</p>` : ''}
    <p class="small center muted">Jedno jajo dla każdego gracza.</p>${go}</div>`;
}

// ---- the result card (flow.outcomeSummary) -----------------------------------------------------------------------------------
export function eggSummary(before, after, action) {
  if (action.type !== 'takeEgg') return null;
  return { tone: 'win', title: '🥚 Masz jajo!', text: 'Jedzie w Twoim plecaku. Po kilku Twoich turach coś się z niego wykluje — niespodzianka!', art: eggArt(after?.config) };
}

// ---- reveal notes ----------------------------------------------------------------------------------------------------------
const STAGE_PL = {
  whole: (who) => `🥚 ${who}: jajo lekko się poruszyło.`,
  cracks: (who) => `🥚 ${who}: jajo pęka! Już niedługo.`,
  soon: (who) => `🥚 ${who}: jajo się trzęsie — wykluje się na początku Twojej następnej tury!`,
};
export function eggNotePl(state, d) {
  const who = state.players.find((p) => p.id === d.player)?.name ?? '';
  if (d.event === 'stage') return STAGE_PL[d.stage]?.(who) ?? null;
  return null; // take: the result card; invite / hatch: the notices
}

// ---- the IMPORTANT notices -------------------------------------------------------------------------------------------------
export const isEggNotice = (state, e) => ['invite', 'hatch'].includes(e?.data?.egg?.event) && human(state.players.find((p) => p.id === e.data.egg.player));
export function eggNoticeOf(state, e) {
  const d = e.data.egg;
  const owner = state.players.find((p) => p.id === d.player);
  const who = owner?.name ?? '';
  if (d.event === 'invite') {
    if (ELM(state.config)) return { seq: e.seq, icon: '🥚', title: 'Asystent profesora Elma ma dla Ciebie jajo!', text: `${who}: w Violet City czeka tajemnicze jajo, które znalazł Pan Pokémon. Przyjdź tam i weź je (1 akcja) — po kilku Twoich turach coś się z niego wykluje!`, place: d.place, where: `📍 ${placeName(d.place)}`, art: eggArt(state.config) };
    return { seq: e.seq, icon: '🥚', title: 'Przedszkole Pokémonów ma dla Ciebie jajo!', text: `${who}: opiekunowie z Przedszkola na trasie 6 mają jajo Pokémona. Przyjdź tam i weź je (1 akcja) — po kilku Twoich turach wykluje się niespodzianka!`, place: d.place, where: `📍 ${placeName(d.place)}`, art: daycareArt() };
  }
  const sp = getSpecies(d.species);
  const mon = owner ? [...owner.team, ...(owner.reserve ?? [])].find((m) => m.uid === d.uid) : null;
  const def = mon?.trait ? MON_TRAIT_DEFS[mon.trait] : null;
  const where = d.where !== 'reserve' ? `${sp.name} dołącza do Twojej drużyny.` : d.choice ? `Drużyna jest pełna — zaraz wybierzesz: ${sp.name} do drużyny czy do Oaka?` : `${sp.name} czeka w Boxie — drużyna jest pełna.`;
  return { seq: e.seq, icon: '🐣', title: `Jajo się wykluło! To ${sp.name}!`, text: `${who}: ${where}${def ? ` Ma cechę: ${def.icon} ${def.pl}!` : ''}`, place: owner?.location ?? null, where: '', art: { url: pokemonArtUrl(sp), icon: '🐣', cls: 'event' } };
}

// ---- the player's egg on the HUD -------------------------------------------------------------------------------------------
export function eggHeroMark(state, player) {
  const egg = usesEggs(state?.config) ? carriedEgg(player) : null;
  if (!egg) return '';
  const stage = eggStage(state.config, egg);
  return `<i class="egg-mark egg-${stage}" title="Jajo">${eggSvg(stage, 16)}</i>`;
}
const SECTION_PL = {
  whole: 'Jajo jedzie z Tobą w plecaku.',
  cracks: 'Jajo pęka! Już niedługo.',
  soon: 'Jajo się trzęsie — wykluje się na początku Twojej następnej tury!',
};
export function eggSection(state, player) {
  const egg = usesEggs(state?.config) ? carriedEgg(player) : null;
  if (!egg) return '';
  const stage = eggStage(state.config, egg);
  return `<section class="pop-box egg-box"><h4>🥚 JAJO</h4><div class="egg-row"><span class="egg-big egg-${stage}">${eggSvg(stage, 44)}</span><p class="small">${esc(SECTION_PL[stage])}</p></div></section>`;
}
