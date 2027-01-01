// ONLINE (rules.online 'o1', docs/design/ONLINE.md) — the room's rules, shared by BOTH servers: tools/online-relay.js (Node,
// local / LAN) and server/cloudflare/ (a Worker + one Durable Object per room). Pure: no clock, no randomness and no
// storage of its own — the server hands in `now`, `random(n)` (n random bytes) and a small synchronous store:
//   store.load() → { room, game } | null      store.create(room, game)     store.saveRoom(room)
//   store.count() → n                          store.entry(seq) → entry      store.entries(from, to) → [entry]
//   store.append(entry)                        store.destroy()
// A room is the game's initial serialized state (`game`, written once by the device that made the room) and an ordered
// log of entries { seq, actor, dice, action, meta, digest } — the server never runs the engine, it only orders the log,
// checks who may write it and keeps it. Every device plays each entry through the same engine (src/net/lockstep.js).
//
// Who may write: a device proves itself with its secret (only a SHA-256 of it is stored); it holds seats (players). An
// entry's `actor` must be a seat of the sending device — or an AI seat when the sender is the room's host (the host's
// device plays the AI). The devices check the actor against the game itself too (lockstep.actorsFor): an entry whose actor
// is not the one the rules expect is void on every device alike.
import { sha256Hex, sameText } from './hash.js';

export const PROTOCOL = 1;
// 32 characters, no 0 / O / 1 / I (a child reads the code aloud): 5 bits a character
export const CODE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
export const LIMITS = Object.freeze({
  codeLength: 6, // 32^6 ≈ 1.07 billion codes; a guess also needs the server to answer — rate limits below
  maxCreateChars: 1_200_000, // the one big message: the game's initial state (≈ 55 kB for 4 players)
  maxGameChars: 1_000_000,
  maxMessageChars: 65_536, // every other message
  maxEntryChars: 16_384, // one entry as JSON (an action ≤ 100 chars, an AI's reasons ≤ ~1 kB)
  maxEntries: 50_000, // a long 4-player game ≈ 3 000
  maxDevices: 12,
  maxSeats: 4,
  maxDice: 24,
  idleMs: 30 * 24 * 3600 * 1000, // a room nobody touched for 30 days is gone
  touchEveryMs: 3600 * 1000, // the idle clock is written at most once an hour
  ratePerSec: 20, // messages a connection may send (a burst of `rateBurst`, then this many a second)
  rateBurst: 120,
  rateKick: -60, // far past the limit: the connection is closed
  batchChars: 400_000, // entries sent to a device in pieces of about this size
});

export const ERROR_PL = Object.freeze({
  noroom: 'Nie ma takiego pokoju (zły kod albo pokój wygasł).',
  exists: 'Taki pokój już jest.',
  taken: 'Tę postać wybrał już ktoś inny.',
  online: 'To urządzenie jest połączone — nie można przejąć jego postaci.',
  seat: 'To nie jest Twoja postać.',
  conflict: 'Chwila — stół się zmienił.',
  full: 'Ta gra jest za długa dla serwera.',
  devices: 'W tym pokoju jest już za dużo urządzeń.',
  rate: 'Za szybko — zwolnij.',
  size: 'Za duża wiadomość.',
  shape: 'Zła wiadomość.',
  version: 'Inna wersja gry przez internet — odśwież stronę.',
  hello: 'Najpierw połącz się z pokojem.',
  host: 'Gospodarz pokoju jest połączony.',
  type: 'Nieznana wiadomość.',
});

const ID_RE = /^[a-z0-9-]{1,24}$/;
const HEX_RE = /^[0-9a-f]{16,64}$/;
const DIE_SYMBOLS = new Set(['ball', 'blank', 'flee', 'stay']);

// ---- codes and secrets --------------------------------------------------------------------------------------------------

function chars(random, n) {
  const bytes = random(n);
  let out = '';
  for (let i = 0; i < n; i++) out += CODE_ALPHABET[bytes[i] & 31]; // 256 is a multiple of 32: every character equally likely
  return out;
}
export const newCode = (random) => chars(random, LIMITS.codeLength);
// what a person typed → the code, or null: case and spaces / dashes do not matter
export function normalizeCode(input) {
  const code = String(input ?? '').toUpperCase().replace(/[\s\-_.]/g, '');
  return code.length === LIMITS.codeLength && [...code].every((c) => CODE_ALPHABET.includes(c)) ? code : null;
}
// „K7M-Q2X” — two halves are easier to read out
export const formatCode = (code) => `${code.slice(0, 3)}-${code.slice(3)}`;
const keyOf = (secret) => sha256Hex(`kanto-online:${secret}`);

// ---- the room -----------------------------------------------------------------------------------------------------------

export function publicSeats(room) {
  return room.seats.map((s) => ({ id: s.id, name: s.name, character: s.character, ai: s.ai, device: s.device }));
}
export const expired = (room, now) => now - room.touched > LIMITS.idleMs;
function touch(room, now, store) {
  if (now - room.touched < LIMITS.touchEveryMs) return;
  room.touched = now;
  store.saveRoom(room);
}
function addDevice(room, now, random, online) {
  if (Object.keys(room.devices).length >= LIMITS.maxDevices) {
    // a full room forgets a device that holds no seat and is not connected (never the host)
    const idle = Object.keys(room.devices).find((d) => d !== room.host && !online.has(d) && !room.seats.some((s) => s.device === d));
    if (!idle) return null;
    delete room.devices[idle];
  }
  let id;
  do id = `d${chars(random, 10).toLowerCase()}`; while (room.devices[id]);
  const secret = chars(random, 26); // 130 bits
  room.devices[id] = { key: keyOf(secret), since: now };
  return { id, secret };
}
// the room as it is now, or null (none, or idle past the limit: then it is deleted here)
function live(store, now) {
  const got = store.load();
  if (!got) return null;
  if (expired(got.room, now)) {
    store.destroy();
    return null;
  }
  return got;
}

function validSeats(seats) {
  if (!Array.isArray(seats) || seats.length < 1 || seats.length > LIMITS.maxSeats) return false;
  const ids = new Set();
  for (const s of seats) {
    if (!s || typeof s !== 'object' || !ID_RE.test(s.id ?? '') || !ID_RE.test(s.character ?? '') || typeof s.ai !== 'boolean') return false;
    if (typeof s.name !== 'string' || !s.name || s.name.length > 24 || ids.has(s.id)) return false;
    ids.add(s.id);
  }
  return true;
}
function validDice(dice) {
  return Array.isArray(dice) && dice.length <= LIMITS.maxDice && dice.every((v) => (Number.isInteger(v) && v >= 1 && v <= 6) || DIE_SYMBOLS.has(v));
}
// an entry's shape — the engine's own checks happen on every device (lockstep.applyEntry)
export function entryProblem(msg) {
  if (!Number.isInteger(msg.seq) || msg.seq < 1) return 'shape';
  if (!ID_RE.test(msg.actor ?? '')) return 'shape';
  if (!validDice(msg.dice ?? [])) return 'shape';
  const a = msg.action;
  if (!a || typeof a !== 'object' || Array.isArray(a) || typeof a.type !== 'string' || !/^[a-zA-Z0-9]{1,40}$/.test(a.type)) return 'shape';
  if (a.type === 'enterDice' || a.type.startsWith('debug')) return 'shape'; // dice only in `dice`; the developer's actions never online
  if (msg.meta !== undefined && msg.meta !== null && (typeof msg.meta !== 'object' || Array.isArray(msg.meta))) return 'shape';
  if (typeof msg.digest !== 'string' || !HEX_RE.test(msg.digest)) return 'shape';
  if (JSON.stringify({ a, m: msg.meta ?? null, d: msg.dice ?? [] }).length > LIMITS.maxEntryChars) return 'size';
  return null;
}

// ---- rate ---------------------------------------------------------------------------------------------------------------

// a token bucket on the connection's session: true = the message may be handled
export function takeToken(session, now) {
  const b = (session.bucket ??= { tokens: LIMITS.rateBurst, at: now });
  b.tokens = Math.min(LIMITS.rateBurst, b.tokens + ((now - b.at) / 1000) * LIMITS.ratePerSec);
  b.at = now;
  b.tokens -= 1;
  return b.tokens >= 0;
}

// ---- one message --------------------------------------------------------------------------------------------------------

const err = (code, extra = {}) => ({ t: 'error', code, ...extra });

// The entries `from`…`to` in pieces under LIMITS.batchChars each, then „synced”.
function syncMessages(store, from, to) {
  const out = [];
  let list = [];
  let size = 0;
  for (let seq = from; seq <= to; seq += 500) {
    for (const e of store.entries(seq, Math.min(to, seq + 499))) {
      const n = JSON.stringify(e).length;
      if (list.length && size + n > LIMITS.batchChars) {
        out.push({ t: 'entries', list });
        list = [];
        size = 0;
      }
      list.push(e);
      size += n;
    }
  }
  if (list.length) out.push({ t: 'entries', list });
  out.push({ t: 'synced', count: to });
  return out;
}

// One text message of one connection. `session` (per connection, kept by the server): { code, device, hello, bucket }.
// `online`: the device ids connected to this room now. Returns what to send: `send` (this connection), `others` (every
// other connection of the room), `all`; `close` { code, reason } ends this connection; `presence` — who is connected
// changed (the server sends { t: 'presence' } to all).
export function handleMessage({ store, session, text, now, random, online = new Set() }) {
  const out = { send: [], others: [], all: [], close: null, presence: false };
  const fail = (code, close = null, extra = {}) => {
    out.send.push(err(code, extra));
    if (close) out.close = close;
    return out;
  };
  if (!takeToken(session, now)) return fail('rate', session.bucket.tokens < LIMITS.rateKick ? { code: 1008, reason: 'rate' } : null);
  if (typeof text !== 'string' || text.length > (session.hello ? LIMITS.maxMessageChars : LIMITS.maxCreateChars)) return fail('size', { code: 1009, reason: 'size' });
  let msg;
  try {
    msg = JSON.parse(text);
  } catch {
    return fail('shape');
  }
  if (!msg || typeof msg !== 'object' || typeof msg.t !== 'string') return fail('shape');
  const ref = typeof msg.ref === 'number' || typeof msg.ref === 'string' ? msg.ref : undefined;

  if (msg.t === 'ping') {
    out.send.push({ t: 'pong', ref });
    return out;
  }
  if (msg.t === 'create') {
    if (session.hello) return fail('shape');
    if (msg.v !== PROTOCOL) return fail('version', { code: 4400, reason: 'version' });
    if (store.load()) return fail('exists', { code: 4409, reason: 'exists' });
    if (typeof msg.game !== 'string' || msg.game.length > LIMITS.maxGameChars || !msg.game.startsWith('{')) return fail('size');
    if (typeof msg.digest0 !== 'string' || !HEX_RE.test(msg.digest0) || !validSeats(msg.seats)) return fail('shape');
    const claim = Array.isArray(msg.claim) ? msg.claim : [];
    if (!claim.every((id) => msg.seats.some((s) => s.id === id && !s.ai))) return fail('shape');
    const room = { v: PROTOCOL, code: session.code, created: now, touched: now, host: null, digest0: msg.digest0, seats: msg.seats.map((s) => ({ id: s.id, name: s.name, character: s.character, ai: s.ai, device: null })), devices: {} };
    const me = addDevice(room, now, random, online);
    room.host = me.id;
    for (const s of room.seats) if (claim.includes(s.id)) s.device = me.id;
    store.create(room, msg.game);
    Object.assign(session, { hello: true, device: me.id });
    out.send.push({ t: 'created', ref, code: room.code, device: me.id, secret: me.secret, host: room.host, seats: publicSeats(room), count: 0 });
    out.presence = true;
    return out;
  }
  if (msg.t === 'hello') {
    if (session.hello) return fail('shape');
    if (msg.v !== PROTOCOL) return fail('version', { code: 4400, reason: 'version' });
    const got = live(store, now);
    if (!got) return fail('noroom', { code: 4404, reason: 'noroom' });
    const { room, game } = got;
    const known = typeof msg.device === 'string' && Object.hasOwn(room.devices, msg.device) && sameText(keyOf(String(msg.secret ?? '')), room.devices[msg.device].key);
    Object.assign(session, { hello: true, device: known ? msg.device : null });
    if (known) touch(room, now, store);
    const count = store.count();
    const since = Number.isInteger(msg.since) ? msg.since : -1;
    const at = since >= 0 && since <= count ? { seq: since, digest: since === 0 ? room.digest0 : store.entry(since)?.digest ?? null } : null;
    out.send.push({ t: 'welcome', ref, code: room.code, you: session.device, lost: Boolean(msg.device) && !known, host: room.host, seats: publicSeats(room), online: [...online, ...(known ? [session.device] : [])].filter((d, i, a) => a.indexOf(d) === i).sort(), count, at, ahead: since > count, ...(since < 0 ? { game, digest0: room.digest0 } : {}) });
    if (since <= count) out.send.push(...syncMessages(store, Math.max(0, since) + 1, count));
    out.presence = known;
    return out;
  }
  if (!session.hello) return fail('hello');
  const got = live(store, now);
  if (!got) return fail('noroom', { code: 4404, reason: 'noroom' });
  const { room } = got;
  const seatsMsg = () => ({ t: 'seats', ref, seats: publicSeats(room), host: room.host }); // `ref`: the asking device's own request

  switch (msg.t) {
    case 'sync': {
      const count = store.count();
      const since = Number.isInteger(msg.since) && msg.since >= 0 ? Math.min(msg.since, count) : 0;
      out.send.push(...syncMessages(store, since + 1, count));
      return out;
    }
    case 'claim': {
      const seat = room.seats.find((s) => s.id === msg.seat);
      if (!seat || seat.ai) return fail('seat', null, { ref });
      if (!session.device) {
        const me = addDevice(room, now, random, online);
        if (!me) return fail('devices', null, { ref });
        session.device = me.id;
        out.send.push({ t: 'you', device: me.id, secret: me.secret });
        out.presence = true;
      }
      if (seat.device && seat.device !== session.device) {
        if (!msg.takeover || session.device !== room.host) return fail('taken', null, { ref });
        if (online.has(seat.device)) return fail('online', null, { ref });
      }
      seat.device = session.device;
      store.saveRoom(room);
      out.all.push(seatsMsg());
      return out;
    }
    case 'release': {
      const seat = room.seats.find((s) => s.id === msg.seat);
      if (!seat || !session.device || seat.device !== session.device) return fail('seat', null, { ref });
      seat.device = null;
      store.saveRoom(room);
      out.all.push(seatsMsg());
      return out;
    }
    case 'host': {
      // the host's device is gone: a connected device that holds a seat takes the room over (and plays the AI seats)
      if (!session.device || !room.seats.some((s) => s.device === session.device)) return fail('seat', null, { ref });
      if (room.host !== session.device && online.has(room.host)) return fail('host', null, { ref });
      room.host = session.device;
      store.saveRoom(room);
      out.all.push(seatsMsg());
      return out;
    }
    case 'append': {
      if (!session.device) return fail('seat', null, { ref });
      const problem = entryProblem(msg);
      if (problem) return fail(problem, null, { ref });
      const count = store.count();
      if (msg.seq !== count + 1) {
        out.send.push({ t: 'reject', ref, code: 'conflict', count });
        return out;
      }
      if (count >= LIMITS.maxEntries) return fail('full', null, { ref });
      const seat = room.seats.find((s) => s.id === msg.actor);
      const mine = seat && (seat.ai ? room.host === session.device : seat.device === session.device);
      if (!mine) {
        out.send.push({ t: 'reject', ref, code: 'seat', count });
        return out;
      }
      const entry = { seq: msg.seq, actor: msg.actor, dice: msg.dice ?? [], action: msg.action, ...(msg.meta ? { meta: msg.meta } : {}), digest: msg.digest };
      store.append(entry);
      touch(room, now, store);
      out.send.push({ t: 'ack', ref, entry });
      out.others.push({ t: 'entry', entry });
      return out;
    }
    default:
      return fail('type');
  }
}

// { t: 'presence' } — which devices are connected (the server sends it when that changes)
export const presenceMessage = (online) => ({ t: 'presence', online: [...online].sort() });

// An in-memory store (the Node relay's; tests use it too). `onChange(snapshot)` (optional): called after every write —
// the relay's file persistence.
export function memoryStore(initial = null, onChange = null) {
  let data = initial ? structuredClone(initial) : null; // { room, game, entries }
  const changed = () => onChange?.(data);
  return {
    load: () => (data ? { room: data.room, game: data.game } : null),
    create(room, game) {
      data = { room, game, entries: [] };
      changed();
    },
    saveRoom(room) {
      data.room = room;
      changed();
    },
    count: () => data?.entries.length ?? 0,
    entry: (seq) => data?.entries[seq - 1] ?? null,
    entries: (from, to) => (data ? data.entries.slice(from - 1, to) : []),
    append(entry) {
      data.entries.push(entry);
      changed();
    },
    destroy() {
      data = null;
      changed();
    },
    snapshot: () => data,
  };
}
