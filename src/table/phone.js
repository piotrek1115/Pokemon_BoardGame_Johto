// PHONE (R26, Piotr 12.12: „dostosujmy widok do telefonów, bo tam kiepsko działa”; docs/design/PHONE.md) — the table's phone
// layout. Presentation only: it never reads or writes a game save, never draws a die, never changes what a tap does.
//   · ON only on a phone-sized screen (PHONE_QUERY: narrower than 600 px, or a landscape phone — lower than 500 px and narrower
//     than 1000 px), so the iPad (≥ 744 px both ways) and a computer render exactly as before;
//   · OFF by choice: Ustawienia → „📱 Widok na telefon” (kept on this device, `kanto.table.phone.v1`), or `?phone=off` for one
//     page load (`?phone=on` shows it on any screen — a developer's look on a computer; never kept);
//   · ON: body.phone (+ phone-p portrait / phone-l landscape) — table.css „PHONE” does the rest: the map big and pannable
//     (the board scrolls between the HUD strips), the windows as bottom sheets that scroll, ≥ 44 px targets;
//   · the map follows the player: when the current player's place changes (a move, the next turn) or the Pokédex locates a
//     place, the board scrolls it into the clear middle of the screen.
// Imported for its effect by main.js (before the table's first render).
import { SITE_ID, siteStorage } from '../ui/saveSlot.js';

export const PHONE_QUERY = '(max-width: 599px), (max-height: 499px) and (max-width: 999px)';
export const PHONE_KEY = 'kanto.table.phone.v1';
export const PHONE_SETTING_PL = '📱 Widok na telefon — duża mapa, okna od dołu ekranu';

// The decision: the URL's word for this load, else the device's choice, else the screen's size.
export function phoneMode({ matches, pref = null, param = null }) {
  const p = param === 'on' || param === 'off' ? param : pref === 'off' ? 'off' : null;
  if (p === 'off') return false;
  if (p === 'on') return true;
  return Boolean(matches);
}

// The map's zoom on a phone (CSS px per map unit, the board 1000 units wide): from the screen's short side — 0.85 on an
// iPhone SE (375), 0.89 on a 393, 0.98 on a 430; a city's name (13 units) then reads 11–13 px. Never below 0.8, never above 1.
export function phoneUnit(width, height) {
  const short = Math.min(width, height);
  return Math.round(Math.min(1, Math.max(0.8, short / 440)) * 1000) / 1000;
}

// The board's size on a phone, in CSS px (the art's aspect: 5000 × 3453)
export function phoneMap(width, height, aspect = 5000 / 3453) {
  const u = phoneUnit(width, height);
  return { u, w: Math.round(1000 * u), h: Math.round((1000 * u) / aspect) };
}

const hasDom = typeof window !== 'undefined' && typeof document !== 'undefined';

function storage() {
  try {
    const site = document.querySelector('meta[name="kanto-site"]')?.content;
    return SITE_ID.test(site ?? '') ? siteStorage(window.localStorage, site) : window.localStorage;
  } catch {
    return null;
  }
}
const readPref = () => { try { return storage()?.getItem(PHONE_KEY) ?? null; } catch { return null; } };
const writePref = (v) => { try { storage()?.setItem(PHONE_KEY, v); } catch { /* storage unavailable */ } };

let lastCentered = null;
let lastLocated = null;
let lastOrient = null;

// The clear middle of the screen (between the HUD strips — the board's scroll padding) and a place's centre, both on screen
function centreOn(node, smooth = true) {
  const board = document.querySelector('#board');
  if (!board || !node) return;
  const cs = getComputedStyle(board);
  const pad = (k) => parseFloat(cs.getPropertyValue(`scroll-padding-${k}`)) || 0;
  const b = board.getBoundingClientRect();
  const r = node.getBoundingClientRect();
  if (!r.width && !r.height) return;
  const cx = b.left + pad('left') + (b.width - pad('left') - pad('right')) / 2;
  const cy = b.top + pad('top') + (b.height - pad('top') - pad('bottom')) / 2;
  board.scrollTo({ left: board.scrollLeft + (r.left + r.width / 2 - cx), top: board.scrollTop + (r.top + r.height / 2 - cy), behavior: smooth ? 'smooth' : 'auto' });
}

function follow() {
  if (!document.body.classList.contains('phone')) return;
  const located = document.querySelector('#board .node.located');
  if (located && located.dataset.node !== lastLocated) {
    lastLocated = located.dataset.node;
    centreOn(located.querySelector('.shape') ?? located);
    return;
  }
  if (!located) lastLocated = null;
  const cur = document.querySelector('#board .node.current');
  if (!cur || cur.dataset.node === lastCentered) return;
  const first = lastCentered === null;
  lastCentered = cur.dataset.node;
  centreOn(cur.querySelector('.shape') ?? cur, !first);
}

export function applyPhone() {
  if (!hasDom || !document.body) return false;
  const param = new URLSearchParams(location.search).get('phone');
  const matches = window.matchMedia?.(PHONE_QUERY).matches ?? false;
  const on = phoneMode({ matches, pref: readPref(), param });
  const w = window.innerWidth;
  const h = window.innerHeight;
  const body = document.body;
  const was = body.classList.contains('phone');
  body.classList.toggle('phone', on);
  body.classList.toggle('phone-p', on && h >= w);
  body.classList.toggle('phone-l', on && w > h);
  const root = document.documentElement.style;
  if (on) {
    const m = phoneMap(w, h);
    root.setProperty('--ph-u', String(m.u));
    root.setProperty('--pmw', `${m.w}px`);
    root.setProperty('--pmh', `${m.h}px`);
  } else for (const k of ['--ph-u', '--pmw', '--pmh']) root.removeProperty(k);
  // the board lays its marks out again for its new size (board.js watches its own class)
  document.querySelector('#board')?.classList.toggle('ph-board', on);
  // Ustawienia: the switch only on a phone-sized screen (on the iPad the dialog stays exactly as it was)
  const setting = document.querySelector('#settings-dialog .phone-setting');
  if (setting) {
    setting.hidden = !matches && param !== 'on';
    const box = setting.querySelector('input');
    if (box) box.checked = on;
  }
  // switched on, or the phone turned: the current place back in the clear middle
  const orient = on ? (h >= w ? 'p' : 'l') : null;
  if (on !== was || orient !== lastOrient) { lastCentered = null; requestAnimationFrame(follow); }
  lastOrient = orient;
  return on;
}

function addSetting() {
  const dialog = document.querySelector('#settings-dialog');
  if (!dialog || dialog.querySelector('.phone-setting')) return;
  const label = document.createElement('label');
  label.className = 'setting phone-setting';
  label.hidden = true;
  label.innerHTML = `<input type="checkbox" name="phoneLayout"> ${PHONE_SETTING_PL}`;
  const settings = dialog.querySelectorAll('label.setting');
  (settings[settings.length - 1] ?? dialog.querySelector('h2')).after(label);
  label.querySelector('input').addEventListener('change', (e) => {
    writePref(e.target.checked ? 'auto' : 'off');
    applyPhone();
  });
}

if (hasDom) {
  addSetting();
  applyPhone();
  let t = null;
  const again = () => { clearTimeout(t); t = setTimeout(applyPhone, 60); };
  window.addEventListener('resize', again);
  window.addEventListener('orientationchange', again);
  window.matchMedia?.(PHONE_QUERY).addEventListener?.('change', again);
  // the map follows the current player (and a located place) — only the board's own classes are watched
  const board = document.querySelector('#board');
  if (board && typeof MutationObserver !== 'undefined') {
    let queued = false;
    new MutationObserver(() => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; follow(); }); })
      .observe(board, { subtree: true, attributes: true, attributeFilter: ['class'], childList: true });
  }
}
