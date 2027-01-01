// ONLINE (rules.online 'o1', docs/design/ONLINE.md) — one device's connection to a room: the transport (a WebSocket to
// tools/online-relay.js or the Cloudflare Worker), reconnecting with a growing pause, resuming from the last entry this
// device played, joining mid-game by replaying the whole log, and the lockstep's bookkeeping (which entries wait, which
// seats are this device's, the digest check after each entry). No DOM: the table (src/table/online.js) and the tests
// (a „headless device” in tests/onlineRelay.test.js) drive the same class.
//
// The flow of one action (the table's perform): mayAct → the device gathers its dice → submit (the digest is computed on a
// copy, the entry goes to the server, the server's „ack” comes back) → the device plays the entry → accept (digest check).
// Another device's entry: it waits in `queue` → takeNext → played → accept. A digest that differs: resync — the whole room
// is replayed from the server (event „ready” with the new state) and the table says so (never a silent divergence).
import { PROTOCOL } from './roomCore.js';
import { actorsFor, digestAfter, replayRoom, seatsOf, stateDigest, trimMeta } from './lockstep.js';
import { deserialize, serialize } from '../engine/gameState.js';
import { SAVE_TIERS, serializeForSave } from '../engine/saveCompaction.js';

export const RECONNECT = Object.freeze({ firstMs: 500, maxMs: 15_000 });
export const REQUEST_MS = 12_000;
// a quiet connection is checked: {"t":"ping"} every 25 s (on Cloudflare answered without waking the room); nothing heard
// for 60 s → the connection is dead (a phone that slept) → reconnect
export const HEARTBEAT = Object.freeze({ everyMs: 25_000, deadMs: 60_000 });
const FATAL = new Set(['noroom', 'version', 'exists']);

export const roomUrl = (base, code) => `${String(base).replace(/\/+$/, '')}/api/rooms/${code ?? 'new'}`;

export class OnlineRoom {
  // url: the server's base (ws://<this computer>:8270 — tools/online-relay.js — or wss://<name>.workers.dev); creds: { device, secret } this device holds for
  // the room; onEvent(type, data): 'status' | 'seats' | 'presence' | 'you' | 'entries' | 'synced' | 'ready' | 'problem'
  constructor({ url, code = null, creds = null, WebSocketImpl = globalThis.WebSocket, timers = globalThis, onEvent = () => {}, random = Math.random } = {}) {
    Object.assign(this, { url, code, WebSocketImpl, timers, onEvent });
    this.device = creds?.device ?? null;
    this.secret = creds?.secret ?? null;
    this.host = null;
    this.seats = [];
    this.online = new Set();
    this.status = 'idle';
    this.gameText = null;
    this.digest0 = null;
    this.seq = 0; // entries this device has played
    this.localDigest = null; // the digest of the state at `seq` (a resume checks it against the server's)
    this.queue = []; // entries received, not played yet (contiguous, from seq + 1)
    this.pending = new Map();
    this.tag = Math.floor(random() * 36 ** 6).toString(36);
    this.n = 0;
    this.tries = 0;
    this.ws = null;
    this.want = null; // 'create' | 'hello'
    this.full = false; // the next hello asks for the whole room (since -1)
    this.collect = null; // a whole room arriving: its entries until „synced”
    this.closedByUs = false;
  }

  emit(type, data) {
    try {
      this.onEvent(type, data);
    } catch (err) {
      console.error(err);
    }
  }

  setStatus(status) {
    if (this.status === status) return;
    this.status = status;
    this.emit('status', status);
  }

  // ---- the room's seats ---------------------------------------------------------------------------------------------
  mine(seatId) {
    const s = this.seats.find((x) => x.id === seatId);
    return Boolean(s && this.device && (s.ai ? this.host === this.device : s.device === this.device));
  }
  isHost() {
    return Boolean(this.device) && this.host === this.device;
  }
  mySeats() {
    return this.seats.filter((s) => !s.ai && s.device && s.device === this.device).map((s) => s.id);
  }
  // the seat this device would act as for `action` now (null: not this device's)
  mayAct(state, action) {
    return actorsFor(state, action).find((id) => this.mine(id)) ?? null;
  }
  seatOnline(seatId) {
    const s = this.seats.find((x) => x.id === seatId);
    return Boolean(s?.device && this.online.has(s.device));
  }

  // ---- connecting ---------------------------------------------------------------------------------------------------
  // A new room from a game just made on this device: → Promise<{ code, device, secret }>
  create(state, { claim = [] } = {}) {
    this.gameText = serialize(state);
    this.digest0 = stateDigest(state);
    this.seatList = seatsOf(state);
    this.localDigest = this.digest0;
    this.seq = 0;
    this.want = 'create';
    this.createClaim = claim;
    return new Promise((resolve, reject) => {
      this.created = { resolve, reject };
      this.open();
    });
  }
  // Into a room: `state` + `seq` this device already holds (a resume) or none (the whole room comes and „ready” fires).
  // → Promise resolved at the first „synced” (or rejected: no such room).
  join({ state = null, seq = 0 } = {}) {
    this.want = 'hello';
    if (state) {
      this.seq = seq;
      this.localDigest = stateDigest(state);
      this.full = false;
    } else this.full = true;
    return new Promise((resolve, reject) => {
      this.joined = { resolve, reject };
      this.open();
    });
  }
  open() {
    this.closedByUs = false;
    this.setStatus('connecting');
    let ws;
    try {
      ws = new this.WebSocketImpl(roomUrl(this.url, this.want === 'create' ? null : this.code));
    } catch (err) {
      this.fail('offline', String(err?.message ?? err));
      return;
    }
    this.ws = ws;
    ws.onopen = () => {
      if (this.ws !== ws) return;
      this.heard = Date.now();
      this.timers.clearInterval?.(this.beat);
      this.beat = this.timers.setInterval?.(() => {
        if (this.ws !== ws) return;
        if (Date.now() - this.heard > HEARTBEAT.deadMs) {
          try {
            ws.close();
          } catch {
            /* closed */
          }
          ws.onclose?.({ code: 1006 }); // some browsers never fire close for a dead socket
          return;
        }
        this.send({ t: 'ping' });
      }, HEARTBEAT.everyMs);
      this.beat?.unref?.(); // Node (tests): never keeps the process alive
      if (this.want === 'create') this.send({ t: 'create', v: PROTOCOL, game: this.gameText, digest0: this.digest0, seats: this.seatList, claim: this.createClaim });
      else this.send({ t: 'hello', v: PROTOCOL, device: this.device ?? undefined, secret: this.secret ?? undefined, since: this.full ? -1 : this.seq });
    };
    ws.onmessage = (ev) => {
      if (this.ws !== ws) return;
      this.heard = Date.now();
      let msg;
      try {
        msg = JSON.parse(typeof ev.data === 'string' ? ev.data : String(ev.data));
      } catch {
        return;
      }
      this.receive(msg);
    };
    ws.onclose = () => {
      if (this.ws !== ws) return;
      this.ws = null;
      this.timers.clearInterval?.(this.beat);
      this.collect = null;
      for (const [ref, p] of this.pending) {
        this.timers.clearTimeout(p.timer);
        p.resolve({ ok: false, code: 'offline' });
        this.pending.delete(ref);
      }
      if (this.closedByUs || this.status === 'gone') return;
      this.setStatus('retry');
      const wait = Math.min(RECONNECT.maxMs, RECONNECT.firstMs * 2 ** this.tries) * (0.8 + 0.4 * Math.random());
      this.tries += 1;
      this.retryTimer = this.timers.setTimeout(() => {
        if (this.created) { // a room never made: nothing to come back to
          this.setStatus('idle');
          return this.fail('offline', 'no connection');
        }
        this.want = 'hello';
        this.open();
      }, wait);
    };
    ws.onerror = () => {};
  }
  close() {
    this.closedByUs = true;
    this.timers.clearTimeout(this.retryTimer);
    this.timers.clearInterval?.(this.beat);
    try {
      this.ws?.close(1000);
    } catch {
      /* already closed */
    }
    this.ws = null;
    this.setStatus('idle');
  }
  // the whole room again (after a digest that differs): a new connection asking since -1
  resync() {
    this.full = true;
    this.queue = [];
    this.want = 'hello';
    try {
      this.ws?.close(1000);
    } catch {
      /* closed */
    }
    this.ws = null;
    this.timers.clearTimeout(this.retryTimer);
    this.open();
  }
  fail(code, message = '') {
    if (FATAL.has(code)) {
      this.setStatus('gone');
      this.closedByUs = true;
      try {
        this.ws?.close(1000);
      } catch {
        /* closed */
      }
    }
    this.created?.reject(Object.assign(new Error(message || code), { code }));
    this.created = null;
    this.joined?.reject(Object.assign(new Error(message || code), { code }));
    this.joined = null;
    this.emit('problem', { kind: code, message });
  }
  send(msg) {
    if (!this.ws || this.ws.readyState !== 1) return false;
    this.ws.send(JSON.stringify(msg));
    return true;
  }
  request(msg) {
    const ref = `${this.tag}:${++this.n}`;
    return new Promise((resolve) => {
      if (!this.send({ ...msg, ref })) return resolve({ ok: false, code: 'offline' });
      const timer = this.timers.setTimeout(() => {
        this.pending.delete(ref);
        resolve({ ok: false, code: 'timeout' });
      }, REQUEST_MS);
      this.pending.set(ref, { resolve, timer });
    });
  }
  settle(ref, value) {
    const p = ref !== undefined && this.pending.get(ref);
    if (!p) return;
    this.timers.clearTimeout(p.timer);
    this.pending.delete(ref);
    p.resolve(value);
  }

  // ---- what the server says -----------------------------------------------------------------------------------------
  receive(msg) {
    switch (msg.t) {
      case 'created':
        Object.assign(this, { code: msg.code, device: msg.device, secret: msg.secret, host: msg.host, seats: msg.seats, tries: 0, online: new Set([msg.device]) });
        this.want = 'hello';
        this.setStatus('open');
        this.emit('you', { device: msg.device, secret: msg.secret });
        this.emit('seats', this.seats);
        this.created?.resolve({ code: msg.code, device: msg.device, secret: msg.secret });
        this.created = null;
        return;
      case 'welcome':
        this.tries = 0;
        Object.assign(this, { code: msg.code, host: msg.host, seats: msg.seats });
        if (Array.isArray(msg.online)) {
          this.online = new Set(msg.online);
          this.emit('presence', this.online);
        }
        if (msg.lost) {
          this.device = null;
          this.secret = null;
          this.emit('you', null);
        }
        this.emit('seats', this.seats);
        if (msg.game) {
          this.gameText = msg.game;
          this.digest0 = msg.digest0;
          this.collect = [];
          this.queue = [];
        } else if (msg.ahead || (msg.at && this.localDigest && msg.at.digest !== this.localDigest)) {
          // this device's copy is not the room's (ahead of it, or different at the same entry): the whole room again
          this.emit('problem', { kind: 'desync', seq: this.seq, local: true });
          this.resync();
          return;
        }
        this.setStatus('open');
        return;
      case 'entries':
        if (this.collect) this.collect.push(...msg.list);
        else this.enqueue(msg.list);
        return;
      case 'synced': {
        if (this.collect) {
          const all = this.collect;
          this.collect = null;
          const r = replayRoom(this.gameText, this.digest0, all);
          this.full = false;
          if (r.problem) {
            // the room's own log does not replay here: another version of the game — the table stops and says so
            this.setStatus('gone');
            this.closedByUs = true;
            this.emit('problem', { kind: 'version', ...r.problem });
            this.joined?.reject(Object.assign(new Error('version'), { code: 'version' }));
            this.joined = null;
            return;
          }
          this.seq = r.seq;
          this.localDigest = stateDigest(r.state);
          this.emit('ready', { state: r.state, seq: r.seq });
        } else this.emit('synced', { count: msg.count });
        this.joined?.resolve({ count: msg.count });
        this.joined = null;
        return;
      }
      case 'entry':
        this.enqueue([msg.entry]);
        return;
      case 'ack':
        // this device's own entry is the next one to play — it waits in the queue like any other (the caller takes it)
        this.enqueue([msg.entry]);
        this.settle(msg.ref, { ok: true, entry: msg.entry });
        return;
      case 'reject':
        this.settle(msg.ref, { ok: false, code: msg.code, count: msg.count });
        if (msg.code === 'conflict' && msg.count > this.known()) this.send({ t: 'sync', since: this.known() });
        return;
      case 'error':
        if (msg.ref !== undefined && this.pending.has(msg.ref)) this.settle(msg.ref, { ok: false, code: msg.code });
        else if (FATAL.has(msg.code)) this.fail(msg.code);
        else this.emit('problem', { kind: msg.code });
        return;
      case 'seats':
        this.seats = msg.seats;
        this.host = msg.host;
        this.emit('seats', this.seats);
        this.settle(msg.ref, { ok: true });
        return;
      case 'presence':
        this.online = new Set(msg.online);
        this.emit('presence', this.online);
        return;
      case 'you':
        this.device = msg.device;
        this.secret = msg.secret;
        this.emit('you', { device: msg.device, secret: msg.secret });
        return;
      default:
    }
  }
  known() {
    return this.seq + this.queue.length;
  }
  enqueue(list) {
    let added = 0;
    for (const e of list) {
      if (e.seq <= this.known()) continue; // already here
      if (e.seq !== this.known() + 1) {
        this.send({ t: 'sync', since: this.known() }); // a gap: ask for what is missing
        break;
      }
      this.queue.push(e);
      added += 1;
    }
    if (added) this.emit('entries', this.queue.length);
  }

  // ---- the lockstep -------------------------------------------------------------------------------------------------
  // the next entry to play (in order), or null
  takeNext() {
    if (this.queue[0]?.seq === this.seq + 1) return this.queue.shift();
    return null;
  }
  // after the caller played `entry` on `state` (applied = lockstep.applyEntry's result): the digest check
  accept(state, entry, applied) {
    if (applied?.ok) {
      const d = stateDigest(state);
      if (d !== entry.digest) return { ok: false, kind: 'digest', seq: entry.seq };
      this.localDigest = d;
    }
    this.seq = entry.seq;
    return { ok: true };
  }
  // this device's action → the room. → { ok: true, entry } (it is now first in the queue: takeNext gives it) | { ok: false, code }
  async submit(state, { actor, dice = [], action, meta }) {
    if (this.status !== 'open') return { ok: false, code: 'offline' };
    if (this.queue.length) return { ok: false, code: 'behind' };
    const entry = { seq: this.seq + 1, actor, dice, action, ...(trimMeta(meta) ? { meta: trimMeta(meta) } : {}) };
    entry.digest = digestAfter(state, entry);
    if (!entry.digest) return { ok: false, code: 'illegal' };
    return this.request({ t: 'append', ...entry });
  }
  claim(seat, { takeover = false } = {}) {
    return this.request({ t: 'claim', seat, ...(takeover ? { takeover: true } : {}) });
  }
  release(seat) {
    return this.request({ t: 'release', seat });
  }
  takeHost() {
    return this.request({ t: 'host' });
  }
}

// ---- this device's own copies (localStorage-like `storage`) ---------------------------------------------------------------
// The online game never touches the device's single-device autosave: its own keys, per room.
export const ROOMS_KEY = 'kanto.online.v1.rooms';
export const gameKey = (code) => `kanto.online.v1.${code}.game`;
export const seqKey = (code) => `kanto.online.v1.${code}.seq`;

export function readRooms(storage) {
  try {
    const all = JSON.parse(storage.getItem(ROOMS_KEY) ?? '{}');
    return all && typeof all === 'object' ? all : {};
  } catch {
    return {};
  }
}
// the device's identity in a room (its secret stays on this device only), and when it was last there
export function rememberRoom(storage, code, info, now = Date.now()) {
  const all = readRooms(storage);
  all[code] = { ...all[code], ...info, at: now };
  try {
    storage.setItem(ROOMS_KEY, JSON.stringify(all));
    return true;
  } catch {
    return false;
  }
}
// the game as this device has it after entry `seq` — the full save, else the tight one; the seq note last (a save cut
// short by a full storage is never read as complete: the note's digest must match)
export function saveRoomGame(storage, code, state, seq) {
  for (const tier of SAVE_TIERS) {
    try {
      storage.setItem(gameKey(code), serializeForSave(state, tier));
      storage.setItem(seqKey(code), JSON.stringify({ seq, digest: stateDigest(state) }));
      return { ok: true, tier: tier.name };
    } catch {
      /* the next, tighter tier */
    }
  }
  return { ok: false };
}
export function loadRoomGame(storage, code) {
  try {
    const note = JSON.parse(storage.getItem(seqKey(code)) ?? 'null');
    const text = storage.getItem(gameKey(code));
    if (!note || !text) return null;
    const state = deserialize(text);
    return stateDigest(state) === note.digest ? { state, seq: note.seq } : null;
  } catch {
    return null;
  }
}
