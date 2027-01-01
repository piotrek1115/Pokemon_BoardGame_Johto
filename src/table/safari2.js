// SAFARI ZONE 2 (R26; rules.safari2 's2', the DEV pilot `safari2`, OFF in every set; docs/design/SAFARI2.md): the table's
// side of „🎟️ Wycieczka po Safari”, kid-simple (a 6-year-old plays it): Safari Balls as balls, steps as footprints, one
// sentence — never a number to work out.
//   safariChip          the dock's / chips' button at the Fuchsia gate and in the Safari Zone (dimmed when no ticket now —
//                       a tap opens the panel that says why)
//   sceneSafariInfo     the panel 'safari': what the trip is, what it costs, „🎟️ Kup bilet” (or why not now)
//   sceneSafariTrip     a trip running (the turn waits): balls, footprints, who was caught, „👣 Idź dalej” / „🚪 Wyjdź”
//   sceneSafariEncounter a trip's Pokémon: its card, the Catch Die, „Rzuć Safari Ballem” / „Puść wolno”
//   safariSummary       the result card after a Safari action (flow.outcomeSummary)
// Nothing here decides a rule: every button is a legal action of turnEngine.getLegalActions; the reasons come from the
// engine's block codes (engine/safari2Engine.js).
import { getSpecies } from '../data/pokemon.js';
import { getLegalActions } from '../engine/turnEngine.js';
import { currentPlayer } from '../engine/gameState.js';
import { safari2Spec, safariDie, safariEscapeColour, ticketBlock, tripOf, usesSafari2 } from '../engine/safari2Engine.js';
import { actAttr, esc } from '../ui/dom.js';
import { artLoaded, artUrlFor } from './art.js';
import { catchDieHtml, catchDieLabel, escapeDieHtml } from './dice.js';
import { placeName, QUESTBOOK_PL } from './content-pl.js';
import { RARITY_PL } from './i18n.js';

const btn = (action, label, cls = '') => `<button class="${cls}" ${actAttr(action)}>${label}</button>`;

// A Safari Ball: green and khaki (never a Poké Ball of the bag)
export function safariBallSvg(size = 26, { used = false } = {}) {
  return `<svg class="s2-ball-svg${used ? ' used' : ''}" viewBox="0 0 40 40" width="${size}" height="${size}" aria-hidden="true">
    <circle cx="20" cy="20" r="18" fill="#f4f1e4" stroke="#1d2433" stroke-width="2.5"/>
    <path d="M2 20a18 18 0 0 1 36 0z" fill="#5f9e3a" stroke="#1d2433" stroke-width="2.5"/>
    <path d="M9 11l5 4M27 8l-3 6M31 15l-5 1" stroke="#c9b458" stroke-width="3" stroke-linecap="round"/>
    <line x1="2" y1="20" x2="38" y2="20" stroke="#1d2433" stroke-width="2.5"/>
    <circle cx="20" cy="20" r="5" fill="#f4f1e4" stroke="#1d2433" stroke-width="2.5"/></svg>`;
}
// the trip's balls: the ones left bright, the thrown ones faded (no number)
function ballsRow(left, total) {
  return `<span class="s2-balls" aria-label="Safari Balle: ${left} z ${total}">${Array.from({ length: total }, (_, i) => safariBallSvg(24, { used: i >= left })).join('')}</span>`;
}
function stepsRow(left, total) {
  return `<span class="s2-steps" aria-label="Kroki: ${left} z ${total}">${Array.from({ length: total }, (_, i) => `<span class="s2-step${i < total - left ? ' used' : ''}">👣</span>`).join('')}</span>`;
}
function pic(id) {
  const s = getSpecies(id);
  const url = artUrlFor(s);
  const img = url ? `<img class="art art-hero" src="${esc(url)}" alt="" loading="eager" decoding="async" crossorigin="anonymous" referrerpolicy="no-referrer" draggable="false">` : '';
  return `<span class="s2-pic${url && artLoaded(url) ? ' has-art' : ''}"><span class="s2-fb">${esc(s.name)}</span>${img}</span>`;
}

// ---- why not (Polish, short) ---------------------------------------------------------------------------------------------
export function ticketBlockPl(b, config) {
  switch (b?.code) {
    case 'ai': return 'Wycieczki po Safari są dla rodziny.';
    case 'place': return `Bilety są przy bramie Safari w: ${placeName(b.place)}.`;
    case 'rocket': return `Team Rocket zajął Safari Zone! Najpierw ich pokonaj${b.quest && QUESTBOOK_PL[b.quest] ? ` (misja „${QUESTBOOK_PL[b.quest].title}”)` : ''}.`;
    case 'poachers': return 'Kłusownicy Team Rocket są w Safari — teraz nikt tam nie łapie. Przegoń ich, a brama się otworzy.';
    case 'plot': return 'Team Rocket jest w Safari Zone — teraz bez wycieczek.';
    case 'busy': return 'Najpierw dokończ to, co się dzieje.';
    case 'week': return 'Jedna wycieczka w tygodniu — następna w Twojej kolejnej turze.';
    case 'gate': return 'Droga do Safari jest teraz zamknięta.';
    case 'actions': return 'Bilet to 1 akcja — w tej turze już ich nie masz.';
    case 'money': return `Bilet kosztuje 💰${b.need}. Masz 💰${b.have}.`;
    default: return config && !usesSafari2(config) ? 'W tej grze nie ma wycieczek po Safari.' : '';
  }
}

// ---- the dock's button ---------------------------------------------------------------------------------------------------
// At the gate (Fuchsia) or in the Safari Zone, for a human player of a Safari 2 game: the panel with „Kup bilet” (lit when a
// ticket can be bought now) — dimmed otherwise, a tap says why
export function safariChip(state, player, legal, chip) {
  if (!usesSafari2(state.config) || !state.safari2 || player.controller === 'ai' || tripOf(state)) return null;
  if (!safari2Spec(state.config).gates.includes(player.location)) return null;
  return legal.some((a) => a.type === 'safariTicket') ? chip('data-ui="open-safari"', '🎟️ Safari <small>1 akcja</small>') : chip('data-ui="open-safari"', '🎟️ Safari', 'off');
}

// ---- the panel 'safari' (outside a trip) ----------------------------------------------------------------------------------
export function sceneSafariInfo(view, canAct) {
  if (!usesSafari2(view.config) || !view.safari2) return '';
  const player = currentPlayer(view);
  const spec = safari2Spec(view.config);
  const b = ticketBlock(view, player);
  const go = canAct && !b ? `<div class="row center">${btn({ type: 'safariTicket' }, `🎟️ Kup bilet <small>1 akcja · 💰${spec.fee}</small>`, 'primary big s2-buy')}</div>` : '';
  return `<div class="scene s2-scene"><div class="scene-head"><span class="scene-tag">${esc(placeName(spec.place))}</span><h2>🎟️ Wycieczka po Safari</h2><span class="tag">bilet 💰${spec.fee}</span></div>
    ${b ? `<p class="s2-closed">${esc(ticketBlockPl(b, view.config))}</p>` : ''}
    <div class="s2-kit"><div class="s2-kit-row">${ballsRow(spec.balls, spec.balls)}<span>Safari Balle</span></div><div class="s2-kit-row">${stepsRow(spec.steps, spec.steps)}<span>kroki</span></div></div>
    <p class="center">Na każdym kroku spotkasz dzikiego Pokémona. Rzucasz Safari Ballem — <b>bez walki</b>!</p>
    <p class="small center muted">Po pudle Pokémon może uciec. Jedna wycieczka w tygodniu.</p>${go}</div>`;
}

// ---- a trip running ---------------------------------------------------------------------------------------------------------
const BOOK_PL = { takeQuest: '📜 Weź misję', claimQuest: '🎁 Odbierz', claimAll: '🎁 Odbierz nagrody' };
function bookLabel(view, a) {
  if (a.type === 'claimAll') return BOOK_PL.claimAll;
  const id = a.type === 'takeQuest' ? a.quest : currentPlayer(view).questBook?.active.find((x) => x.occ === a.occ)?.questId;
  return `${BOOK_PL[a.type]}: ${esc(QUESTBOOK_PL[id]?.title ?? id ?? '')}`;
}
export function sceneSafariTrip(view, ui, canAct) {
  const trip = tripOf(view);
  const player = currentPlayer(view);
  const spec = safari2Spec(view.config);
  const legal = canAct ? getLegalActions(view) : [];
  const step = legal.find((a) => a.type === 'safariStep');
  const leave = legal.find((a) => a.type === 'safariLeave');
  const book = legal.filter((a) => BOOK_PL[a.type]);
  const caught = trip.caught.length
    ? `<div class="s2-caught">${trip.caught.map((sp) => `<span class="s2-got">${pic(sp)}<b>${esc(getSpecies(sp).name)}</b></span>`).join('')}</div>`
    : '<p class="small center muted">Jeszcze nikogo — idź dalej!</p>';
  return `<div class="scene s2-scene s2-trip"><div class="scene-head"><span class="scene-tag">${esc(placeName(spec.place))}</span><h2>🎟️ Wycieczka po Safari</h2><span class="tag">${esc(player.name)}</span></div>
    <div class="s2-kit"><div class="s2-kit-row">${ballsRow(trip.balls, spec.balls)}<span>Safari Balle</span></div><div class="s2-kit-row">${stepsRow(trip.steps, spec.steps)}<span>kroki</span></div></div>
    <h3>Złapane na tej wycieczce</h3>${caught}
    ${book.length ? `<div class="s2-book">${book.map((a) => btn(a, bookLabel(view, a), 'chip glass quest-act')).join('')}</div>` : ''}
    <div class="row center s2-go">${step ? btn(step, '👣 Idź dalej', 'primary big') : ''}${leave ? btn(leave, '🚪 Wyjdź z Safari', 'ghost big') : ''}</div>
    ${leave ? '<p class="small center muted">Wyjście kończy wycieczkę — Safari Balle zostają przy bramie.</p>' : ''}</div>`;
}

// ---- a trip's Pokémon (tableLayer.sceneEncounter hands it over) -------------------------------------------------------------
// `card(opp)`: the battle card of the Pokémon (tableLayer.pokemonCard with its options); `table`: the die tray of a reveal or ''
export function sceneSafariEncounter(view, ui, canAct, { card, table = '' } = {}) {
  const enc = view.encounter;
  const trip = tripOf(view);
  const spec = safari2Spec(view.config);
  const mon = enc.pokemon;
  const s = getSpecies(mon.species);
  const legal = canAct ? getLegalActions(view) : [];
  const throwA = legal.find((a) => a.type === 'safariThrow');
  const run = legal.find((a) => a.type === 'run');
  const die = safariDie(view);
  const preview = table || `<div class="tray s2-odds"><div class="tray-title">Kostka łapania ${catchDieLabel(die.colour, { reroll: die.rerolls > 0 })}</div>${catchDieHtml(die.colour)}
      <div class="s2-flee"><span>Po pudle może uciec:</span>${escapeDieHtml(safariEscapeColour(view), { small: true })}</div></div>`;
  const choices = canAct || table ? `<div class="battle-actions s2-actions">
      ${throwA ? btn(throwA, `${safariBallSvg(28)} Rzuć Safari Ballem`, 'primary big s2-throw') : `<button class="s2-throw" disabled>${safariBallSvg(28, { used: true })} Rzuć Safari Ballem</button>`}
      ${run ? btn(run, '🍃 Puść wolno', 'ghost s2-run') : '<button class="ghost s2-run" disabled>🍃 Puść wolno</button>'}
    </div>` : `<div class="battle-actions"><span class="thinking">${esc(currentPlayer(view).name)}…</span></div>`;
  return `<div class="scene encounter compact k-wild s2-enc">
    <div class="scene-head"><span class="scene-tag">🎟️ Safari</span><h2>Dziki ${esc(s.name)}!</h2><span class="tag">${esc(RARITY_PL[s.rarity] ?? '')}</span></div>
    <div class="arena s2-arena">
      <div class="side theirs">${card}</div>
      <div class="middle"><div class="exchange-area">${preview}</div>${choices}
        <div class="s2-kit small"><div class="s2-kit-row">${ballsRow(trip?.balls ?? 0, spec.balls)}</div><div class="s2-kit-row">${stepsRow(trip?.steps ?? 0, spec.steps)}</div></div></div>
    </div></div>`;
}

// ---- the result card (flow.outcomeSummary) ----------------------------------------------------------------------------------
// One card after a Safari action — the catch, the flight, the last ball, the trip's end; null: the table shows it already
// (a step that met a Pokémon, a miss it stayed after)
export function safariSummary(before, after, action) {
  const fresh = after.log.slice(before.log.length);
  const ev = (event) => fresh.find((e) => e.data?.safari2?.event === event)?.data.safari2;
  const end = ev('end');
  const caughtNames = (list) => list.map((sp) => getSpecies(sp).name).join(', ');
  const endLine = end ? (end.caught.length ? `Koniec wycieczki! Złapane: ${caughtNames(end.caught)}.` : 'Koniec wycieczki — tym razem nikogo. Może za tydzień!') : '';
  if (action.type === 'safariTicket') {
    const t = ev('ticket');
    return { tone: 'neutral', title: '🎟️ Wycieczka po Safari!', text: `Masz ${t?.balls ?? ''} Safari Balli i ${t?.steps ?? ''} kroki. Na każdym kroku spotkasz Pokémona!` };
  }
  if (action.type === 'safariLeave') return { tone: end?.caught.length ? 'win' : 'neutral', title: '🎟️ Koniec wycieczki', text: end?.caught.length ? `Złapane: ${caughtNames(end.caught)}.` : 'Tym razem nikogo. Może za tydzień!' };
  if (action.type === 'safariStep') return ev('empty') ? { tone: 'neutral', title: '🌾 Tylko trawa szumi…', text: `Tym razem nikogo.${endLine ? ` ${endLine}` : ''}` } : null;
  const enc = before.encounter;
  if (!enc?.safari) return null;
  const name = getSpecies(enc.pokemon.species).name;
  if (action.type === 'run') return end ? { tone: 'neutral', title: `🍃 ${name} zostaje w trawie`, text: endLine } : null;
  if (action.type !== 'safariThrow') return null;
  const cap = fresh.find((e) => e.data?.capture?.safari2 && e.data.capture.result === 'caught')?.data.capture;
  if (cap) {
    const me = (st) => st.players.find((p) => p.id === currentPlayer(before).id);
    const where = after.boxChoice ? 'Drużyna jest pełna: do drużyny czy do Profesora Oaka?' : me(after).team.length > me(before).team.length ? `${name} dołącza do drużyny.` : `${name} trafia do Boxu.`;
    return { tone: 'win', title: `ZŁAPANY! ${name}`, text: `Safari Ball zadziałał! ${where}${endLine ? ` ${endLine}` : ''}` };
  }
  if (ev('noBalls')) return { tone: 'neutral', title: '○ Koniec Safari Balli', text: `${name} odchodzi w trawę. ${endLine}`.trim() };
  if (fresh.some((e) => e.data?.escape?.safari2 && e.data.escape.result === 'flee')) return { tone: 'lose', title: `${name.toUpperCase()} UCIEKŁ!`, text: endLine || 'Pokémon zniknął w trawie. Idziesz dalej?' };
  return null;
}
