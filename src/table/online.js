// ONLINE (rules.online 'o1', docs/design/ONLINE.md) — the table's side of a game over the internet: the lobby („🌐 Gra przez
// internet” in „Nowa gra”: „Załóż pokój” / „Dołącz”), the room's window (the big code, the link, who plays on this device),
// the 🌐 pill (the code, the connection, whose turn — „Twoja tura!” / „Teraz gra Misty (na innym urządzeniu)”), and the
// bookkeeping between the table and the room (src/net/onlineClient.js): who may act, sending an entry, the digest check,
// the room's own copy on this device (never the device's single-device autosave). Shown only with ?dev=online or a ?room=
// link; without them this module is never constructed. Its look is injected here (no table.css change).
import { OnlineRoom, loadRoomGame, readRooms, rememberRoom, saveRoomGame } from '../net/onlineClient.js';
import { ERROR_PL, formatCode, normalizeCode } from '../net/roomCore.js';
import { actorsFor, applyEntry, checkEntry } from '../net/lockstep.js';
import { currentPlayer } from '../engine/gameState.js';
import { esc } from '../ui/dom.js';
import { avatarToken } from './tokens.js';

export const roomParam = (params) => normalizeCode(params.get('room') ?? '');

// Where the room server is: ?relay=ws://… (testing) → <meta name="kanto-relay"> (a built package: build-tablet --relay) →
// the relay on this computer's port 8270 for a page served over http (local / LAN play) → none (no online play offered).
export function relayUrl(params, doc = document, loc = location) {
  const p = params.get('relay');
  if (p && /^wss?:\/\/[^\s]+$/.test(p)) return p.replace(/\/+$/, '');
  const meta = doc.querySelector('meta[name="kanto-relay"]')?.content?.trim();
  if (meta && /^wss?:\/\//.test(meta)) return meta.replace(/\/+$/, '');
  if (loc.protocol === 'http:' && loc.hostname) return `ws://${loc.hostname}:8270`;
  return null;
}

const CSS = `
.online-pill { position: fixed; top: calc(env(safe-area-inset-top, 0px) + 6px); left: 50%; transform: translateX(-50%); z-index: 45; display: flex; align-items: center; gap: 8px; max-width: min(560px, 70vw); padding: 6px 14px; border-radius: 999px; border: 2px solid var(--line-strong, #c9cfdb); background: var(--surface, #fff); color: var(--text, #1d2433); font: 700 0.95rem/1.2 system-ui, sans-serif; box-shadow: 0 4px 14px rgba(0,0,0,.25); cursor: pointer; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.online-pill.mine { border-color: #2e9e57; background: #e7f8ec; color: #123a20; }
.online-pill.off { border-color: #d9822b; background: #fff4e5; color: #4d2c08; }
@media (max-width: 640px) { .online-pill { max-width: calc(100vw - 170px); white-space: normal; text-align: center; font-size: .78rem; padding: 4px 10px; border-radius: 14px; } }
.online-pill .online-dot { width: 10px; height: 10px; border-radius: 50%; background: #2e9e57; flex: none; }
.online-pill.off .online-dot { background: #d9822b; }
.online-sheet { width: min(560px, 94vw); }
.online-sheet h2 { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.online-code { font: 800 clamp(2rem, 9vw, 3.2rem)/1 ui-monospace, Menlo, monospace; letter-spacing: .12em; padding: 6px 14px; border-radius: 12px; background: #fff6d6; border: 2px solid #f0cf7a; color: #1d2433; }
.online-big { display: grid; gap: 12px; margin: 14px 0; }
.online-big button, .online-join button { font-size: 1.15rem; padding: 14px 18px; border-radius: 14px; }
.online-join { display: flex; gap: 8px; flex-wrap: wrap; }
.online-join input { flex: 1 1 160px; min-width: 0; font: 800 1.5rem ui-monospace, Menlo, monospace; letter-spacing: .1em; text-transform: uppercase; padding: 10px 12px; border-radius: 12px; border: 2px solid var(--line-strong, #c9cfdb); }
.online-link { display: flex; gap: 8px; flex-wrap: wrap; margin: 6px 0 12px; }
.online-link input { flex: 1 1 200px; min-width: 0; padding: 8px 10px; border-radius: 10px; border: 1px solid var(--line-strong, #c9cfdb); font-size: .9rem; }
.online-seats { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 10px; margin: 10px 0; }
.online-seat { display: grid; justify-items: center; gap: 4px; padding: 10px 8px; border-radius: 14px; border: 2px solid var(--line-strong, #c9cfdb); background: var(--surface, #fff); color: inherit; font: 700 1rem system-ui, sans-serif; cursor: pointer; position: relative; }
.online-seat small { font-weight: 600; font-size: .8rem; opacity: .8; }
.online-seat.mine { border-color: #2e9e57; background: #e7f8ec; color: #123a20; }
.online-seat.free { border-style: dashed; }
.online-seat.taken, .online-seat.ai { opacity: .75; }
.online-seat .online-dot { position: absolute; top: 8px; right: 8px; width: 10px; height: 10px; border-radius: 50%; background: #9aa3b5; }
.online-seat .online-dot.on { background: #2e9e57; }
.online-recent { display: grid; gap: 6px; margin: 10px 0; }
.online-msg { min-height: 1.3em; font-weight: 600; color: #b5452b; }
.online-sheet .row { display: flex; gap: 8px; justify-content: flex-end; flex-wrap: wrap; }
`;

const SAY = {
  connecting: 'łączę…',
  retry: 'brak sieci — łączę ponownie…',
  idle: 'rozłączono',
  gone: 'pokój niedostępny',
};

export class OnlineTable {
  // hooks: getState() · adopt(state, { fresh }) — the room's game on the table · render() · toast(text) · drain() — play
  // what came · seatsChanged() — the AI may now run here · setupChoice() — the „Nowa gra” form's game (or null) ·
  // startOnline(choice) — „Załóż pokój”
  constructor({ storage, relay, params, hooks }) {
    Object.assign(this, { storage, relay, params, hooks });
    this.room = null;
    this.active = false;
    this.lastPill = '';
    if (!document.getElementById('online-css')) document.head.insertAdjacentHTML('beforeend', `<style id="online-css">${CSS}</style>`);
    this.dialog = document.createElement('dialog');
    this.dialog.id = 'online-dialog';
    this.dialog.className = 'sheet online-sheet';
    this.dialog.setAttribute('aria-label', 'Gra przez internet');
    document.body.append(this.dialog);
    this.dialog.addEventListener('click', (e) => this.onClick(e));
    this.dialog.addEventListener('submit', (e) => e.preventDefault());
    this.view = null;
  }

  // ---- the room ---------------------------------------------------------------------------------------------------------
  makeRoom(code) {
    this.room?.close();
    this.room = new OnlineRoom({ url: this.relay, code, creds: code ? readRooms(this.storage)[code] : null, onEvent: (type, data) => this.onEvent(type, data) });
    return this.room;
  }
  get code() {
    return this.room?.code ?? null;
  }

  onEvent(type, data) {
    const { hooks } = this;
    if (type === 'you') {
      if (data) rememberRoom(this.storage, this.room.code, { device: data.device, secret: data.secret, relay: this.relay });
    } else if (type === 'entries') hooks.drain();
    else if (type === 'ready') {
      this.persist(data.state);
      hooks.adopt(data.state, { fresh: false });
      if (!this.room.mySeats().length) this.openRoom();
    } else if (type === 'problem') this.onProblem(data);
    if (['seats', 'presence', 'status', 'you'].includes(type)) {
      if (this.view === 'room' && this.dialog.open) this.renderRoom();
      hooks.render();
      hooks.seatsChanged();
    }
  }

  onProblem(p) {
    const { hooks } = this;
    if (p.kind === 'desync') hooks.toast('Ten stół rozjechał się z pokojem — pobieram grę z serwera…');
    else if (p.kind === 'version') this.fatal('Ta gra w pokoju pochodzi z innej wersji gry. Odśwież stronę na wszystkich urządzeniach.');
    else if (p.kind === 'noroom') this.fatal(ERROR_PL.noroom);
    else if (p.kind === 'offline') hooks.toast('Nie ma połączenia z serwerem gry przez internet.');
    else if (ERROR_PL[p.kind]) hooks.toast(ERROR_PL[p.kind]);
  }

  fatal(text) {
    this.view = 'fatal';
    this.dialog.innerHTML = `<h2>🌐 Gra przez internet</h2><p>${esc(text)}</p><div class="row"><button data-online="leave" class="primary">Wróć do gry na tym urządzeniu</button></div>`;
    if (!this.dialog.open) this.dialog.showModal();
  }

  // ?room=CODE: this device's own copy of the room's game (then what it missed), or the whole room from the server
  async boot(code) {
    if (!this.relay) return this.fatal('Ta wersja gry nie ma serwera do gry przez internet.');
    this.makeRoom(code);
    this.active = true;
    const copy = loadRoomGame(this.storage, code);
    try {
      if (copy) {
        this.hooks.adopt(copy.state, { fresh: false });
        await this.room.join({ state: copy.state, seq: copy.seq });
      } else {
        this.waiting('Łączę z pokojem…');
        await this.room.join();
      }
      rememberRoom(this.storage, code, { relay: this.relay });
      if (this.view === 'wait') this.dialog.close();
      if (!this.room.mySeats().length) this.openRoom();
    } catch (err) {
      if (err?.code !== 'noroom' && err?.code !== 'version') this.fatal('Nie udało się połączyć z pokojem. Sprawdź internet i odśwież stronę.');
    }
    return true;
  }

  // „Załóż pokój”: the new game goes to the server; this device holds `claim` (the first human seat) — more in the window
  async create(state, claim) {
    if (!this.relay) {
      this.hooks.toast('Ta wersja gry nie ma serwera do gry przez internet.');
      return false;
    }
    this.makeRoom(null);
    try {
      const made = await this.room.create(state, { claim });
      rememberRoom(this.storage, made.code, { device: made.device, secret: made.secret, relay: this.relay });
      this.active = true;
      this.persist(state);
      history.replaceState(null, '', this.link(made.code, { local: true }));
      return true;
    } catch (err) {
      this.room.close();
      this.room = null;
      this.hooks.toast(err?.code === 'offline' ? 'Nie ma połączenia z serwerem gry przez internet.' : ERROR_PL[err?.code] ?? 'Nie udało się założyć pokoju.');
      return false;
    }
  }

  link(code, { local = false } = {}) {
    const q = new URLSearchParams();
    q.set('room', code);
    if (this.params.get('relay')) q.set('relay', this.params.get('relay'));
    return local ? `${location.pathname}?${q}` : `${location.origin}${location.pathname}?${q}`;
  }
  leave() {
    this.room?.close();
    const q = new URLSearchParams(this.params);
    q.delete('room');
    location.href = `${location.pathname}${[...q].length ? `?${q}` : ''}`;
  }

  // ---- the lockstep, for the table --------------------------------------------------------------------------------------
  name(state, id) {
    return state.players.find((p) => p.id === id)?.name ?? id;
  }
  // why this device may not do `action` now (a Polish sentence), or null
  blocked(state, action) {
    const r = this.room;
    if (!r || r.status !== 'open') return `Brak połączenia z pokojem — ${SAY[r?.status] ?? 'łączę…'}`;
    if (r.queue.length) return 'Chwila — stół się zmienia.';
    if (r.mayAct(state, action)) return null;
    const id = actorsFor(state, action)[0];
    const p = state.players.find((x) => x.id === id);
    return p?.controller === 'ai' ? `Teraz gra ${p.name} (AI).` : `Teraz gra ${this.name(state, id)} (na innym urządzeniu)`;
  }
  async send(state, { action, meta, dice }) {
    const actor = this.room.mayAct(state, action);
    const res = await this.room.submit(state, { actor, dice, action, meta });
    if (res.ok) return { ok: true };
    const message = { conflict: 'Chwila — stół się zmienił.', behind: 'Chwila — stół się zmienia.', offline: 'Brak połączenia — spróbuj jeszcze raz.', timeout: 'Brak połączenia — spróbuj jeszcze raz.', illegal: 'Tego nie da się teraz zrobić.' }[res.code] ?? ERROR_PL[res.code] ?? 'Nie udało się.';
    return { ok: false, message };
  }
  waitingCount() {
    return this.room?.queue.length ?? 0;
  }
  takeNext() {
    return this.room?.takeNext() ?? null;
  }
  check(state, entry) {
    return checkEntry(state, entry);
  }
  // after the table played `entry` (applied: { ok }): the digest check, then the room's copy here. false: it differed —
  // the table is fetched again from the server (and says so)
  accept(state, entry, applied) {
    const r = this.room.accept(state, entry, applied);
    if (!r.ok) {
      this.onProblem({ kind: 'desync' });
      this.room.resync();
      return false;
    }
    this.persist(state);
    return true;
  }
  // an entry played without a show (a device catching up on many)
  playQuiet(state, entry) {
    return this.accept(state, entry, applyEntry(state, entry));
  }
  persist(state) {
    if (this.room?.code) saveRoomGame(this.storage, this.room.code, state, this.room.seq);
  }
  runsAi() {
    return Boolean(this.room?.isHost()) && this.room.status === 'open' && !this.room.queue.length;
  }
  mine(id) {
    return Boolean(this.room?.mine(id));
  }
  turnText(next) {
    if (this.mine(next.id) && next.controller !== 'ai') return 'Twoja tura!';
    return next.controller === 'ai' ? `${next.name} (AI) gra…` : `Teraz gra ${next.name} (na innym urządzeniu)`;
  }

  // ---- the 🌐 pill --------------------------------------------------------------------------------------------------------
  renderPill(state) {
    if (!this.active || !this.room) return;
    let el = document.getElementById('online-pill');
    if (!el) {
      el = document.createElement('button');
      el.id = 'online-pill';
      el.type = 'button';
      el.className = 'online-pill';
      el.addEventListener('click', () => this.openRoom());
      document.body.append(el);
    }
    const r = this.room;
    const code = r.code ? formatCode(r.code) : '…';
    let text;
    let cls = '';
    if (r.status !== 'open') {
      text = SAY[r.status] ?? 'łączę…';
      cls = 'off';
    } else if (!state || state.phase === 'over') text = state ? 'koniec gry' : 'czekam na grę…';
    else {
      const p = currentPlayer(state);
      const busyPair = state.trade ?? state.pvp ?? state.barter;
      if (busyPair && (this.mine(busyPair.a) || this.mine(busyPair.b))) text = 'Twoja kolej w oknie wymiany / pojedynku';
      else text = this.turnText(p);
      if (this.mine(p.id) && p.controller !== 'ai') cls = 'mine';
    }
    const html = `<span class="online-dot"></span>🌐 ${esc(code)} · ${esc(text)}`;
    const key = `${cls}|${html}`;
    if (key === this.lastPill) return;
    this.lastPill = key;
    el.className = `online-pill ${cls}`.trim();
    el.innerHTML = html;
    el.dataset.status = r.status;
  }

  // ---- the lobby and the room's window ------------------------------------------------------------------------------------
  waiting(text) {
    this.view = 'wait';
    this.dialog.innerHTML = `<h2>🌐 Gra przez internet</h2><p>${esc(text)}</p>`;
    if (!this.dialog.open) this.dialog.showModal();
  }

  openLobby() {
    this.view = 'lobby';
    const recent = Object.entries(readRooms(this.storage)).sort((a, b) => (b[1].at ?? 0) - (a[1].at ?? 0)).slice(0, 4);
    const none = !this.relay;
    const scenario = this.hooks.scenario?.() ?? null; // a test scenario's tab: its game can become the room's
    this.dialog.innerHTML = `<h2>🌐 Gra przez internet</h2>
      <p>Każdy gra na swoim urządzeniu. Grę zapisuje serwer — jutro wrócicie tym samym kodem.</p>
      ${none ? '<p class="online-msg">Ta wersja gry nie ma serwera do gry przez internet.</p>' : ''}
      <div class="online-big">
        <button type="button" class="primary" data-online="create"${none ? ' disabled' : ''}>🏠 Załóż pokój<br><small>z postaciami wybranymi w „Nowa gra”</small></button>
        ${scenario ? `<button type="button" data-online="create-scenario"${none ? ' disabled' : ''}>🧪 Załóż pokój z tego scenariusza<br><small>scenariusz ${esc(scenario)} — gra z tego stołu</small></button>` : ''}
      </div>
      <form class="online-join" data-online-join><input name="code" placeholder="KOD" maxlength="9" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Kod pokoju"${none ? ' disabled' : ''}><button type="submit" data-online="join"${none ? ' disabled' : ''}>🔑 Dołącz</button></form>
      <p class="online-msg" data-online-msg></p>
      ${recent.length ? `<div class="online-recent"><b>Twoje pokoje</b>${recent.map(([code]) => `<a class="button-link" href="${esc(this.link(code, { local: true }))}">Wróć do pokoju ${esc(formatCode(code))}</a>`).join('')}</div>` : ''}
      <div class="row"><button type="button" data-online="close">Wróć</button></div>`;
    if (!this.dialog.open) this.dialog.showModal();
    this.dialog.querySelector('[data-online-join]').addEventListener('submit', (e) => {
      e.preventDefault();
      this.join(e.target.elements.code.value);
    });
  }

  join(text) {
    const code = normalizeCode(text);
    const msg = this.dialog.querySelector('[data-online-msg]');
    if (!code) {
      if (msg) msg.textContent = 'Kod ma 6 znaków — litery i cyfry, np. K7M-Q2X.';
      return;
    }
    location.href = this.link(code, { local: true });
  }

  openRoom() {
    if (!this.room?.code) return;
    this.view = 'room';
    this.renderRoom();
    if (!this.dialog.open) this.dialog.showModal();
  }

  renderRoom() {
    const r = this.room;
    const state = this.hooks.getState();
    const link = this.link(r.code);
    const hostOnline = r.host && r.online.has(r.host);
    const seats = r.seats.map((s) => {
      const p = state?.players.find((x) => x.id === s.id) ?? { id: s.id, name: s.name, character: s.character };
      const mine = s.device && s.device === r.device && !s.ai;
      const kind = s.ai ? 'ai' : mine ? 'mine' : s.device ? 'taken' : 'free';
      const on = s.ai ? hostOnline : Boolean(s.device && r.online.has(s.device));
      const say = { ai: 'AI — gra gospodarz', mine: 'Ty ✔', taken: on ? 'gra na innym urządzeniu' : 'urządzenie rozłączone', free: 'wolne — dotknij' }[kind];
      return `<button type="button" class="online-seat ${kind}" data-online="seat" data-seat="${esc(s.id)}" aria-label="${esc(p.name)}: ${esc(say)}"><span class="online-dot${on ? ' on' : ''}"></span>${avatarToken(p)}<span>${esc(p.name)}</span><small>${esc(say)}</small></button>`;
    }).join('');
    const canHost = !hostOnline && r.host !== r.device && r.mySeats().length > 0;
    this.dialog.innerHTML = `<h2>🌐 Pokój <span class="online-code">${esc(formatCode(r.code))}</span></h2>
      <p>Podaj ten kod innym graczom albo wyślij im link:</p>
      <div class="online-link"><input readonly value="${esc(link)}" aria-label="Link do pokoju"><button type="button" data-online="copy">📋 Kopiuj</button></div>
      <h3>Kto gra na tym urządzeniu?</h3>
      <div class="online-seats">${seats}</div>
      <p class="online-msg" data-online-msg>${r.status !== 'open' ? esc(`Połączenie: ${SAY[r.status] ?? r.status}`) : ''}</p>
      <div class="row">${canHost ? '<button type="button" data-online="host">👑 Zostań gospodarzem (AI)</button>' : ''}<button type="button" class="ghost" data-online="leave">Wyjdź z pokoju</button><button type="button" class="primary" data-online="close">Graj!</button></div>`;
  }

  async onClick(e) {
    const el = e.target.closest('[data-online]');
    if (!el) return;
    const cmd = el.dataset.online;
    const msg = (text) => {
      const m = this.dialog.querySelector('[data-online-msg]');
      if (m) m.textContent = text;
    };
    if (cmd === 'close') this.dialog.close();
    else if (cmd === 'leave') this.leave();
    else if (cmd === 'join') return; // the form's submit
    else if (cmd === 'create') {
      const choice = this.hooks.setupChoice();
      if (!choice) return this.dialog.close();
      el.disabled = true;
      msg('Zakładam pokój…');
      const ok = await this.hooks.startOnline(choice);
      el.disabled = false;
      if (ok) this.openRoom();
      else msg('Nie udało się założyć pokoju — sprawdź internet.');
    } else if (cmd === 'create-scenario') {
      el.disabled = true;
      msg('Zakładam pokój ze scenariusza…');
      const ok = await this.hooks.startOnlineScenario();
      el.disabled = false;
      if (ok) this.openRoom();
      else msg('Nie udało się założyć pokoju — sprawdź internet.');
    } else if (cmd === 'copy') {
      const input = this.dialog.querySelector('.online-link input');
      try {
        await navigator.clipboard.writeText(input.value);
        msg('Skopiowano link.');
      } catch {
        input.select();
        msg('Zaznaczono link — skopiuj go.');
      }
    } else if (cmd === 'host') {
      const res = await this.room.takeHost();
      msg(res.ok ? 'Jesteś gospodarzem — to urządzenie prowadzi AI.' : ERROR_PL[res.code] ?? 'Nie udało się.');
    } else if (cmd === 'seat') {
      const r = this.room;
      const s = r.seats.find((x) => x.id === el.dataset.seat);
      if (!s) return;
      const state = this.hooks.getState();
      const name = this.name(state, s.id);
      if (s.ai) return msg(`${name} to AI — gra na urządzeniu gospodarza.`);
      let res;
      if (s.device && s.device === r.device) res = await r.release(s.id);
      else if (!s.device) res = await r.claim(s.id);
      else if (r.isHost() && !r.online.has(s.device)) {
        if (!window.confirm(`Przejąć postać ${name}? Jej urządzenie jest rozłączone — od teraz ${name} gra na tym urządzeniu.`)) return;
        res = await r.claim(s.id, { takeover: true });
      } else return msg(r.online.has(s.device) ? ERROR_PL.taken : `${name} gra na innym urządzeniu. Przejąć postać może tylko gospodarz pokoju.`);
      if (!res.ok) msg(ERROR_PL[res.code] ?? 'Nie udało się — sprawdź internet.');
    }
  }
}
