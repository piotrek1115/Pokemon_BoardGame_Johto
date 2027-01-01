// ONLINE (rules.online 'o1', docs/design/ONLINE.md) — the lockstep: every device keeps the whole game and plays the room's
// entries one by one through the SAME engine (dispatch), so all of them hold the same state. Pure (no DOM, no network):
// the table (src/table/main.js), the client (src/net/onlineClient.js) and the tests use these functions.
//
// An entry: { seq, actor, dice, action, meta, digest }
//   dice    the physical dice the acting device gathered for the action (the table's nextPhysicalNeed / askDice / rollFor),
//           played first as { type: 'enterDice', values } — exactly the single-device table's order
//   meta    { ai } for an AI seat's action (the host's aiEngine decision: it goes into history as on one device)
//   digest  stateDigest after the entry, computed by the sender on a copy before sending; every device compares its own
//           (a mismatch is never silent: the table reloads the game from the server and says so)
// The engine is unchanged; aiEngine.js is untouched.
import { canonicalJson, sha256Hex } from './hash.js';
import { currentPlayer, deserialize } from '../engine/gameState.js';
import { dispatch, isLegal } from '../engine/turnEngine.js';

// What the digest leaves out: the log's TEXT (a save keeps only its latest part — saveCompaction), the history's AI
// reasons (compacted in saves too) and the table's own notes (state.tableUx: tracked quest, seen TMs — never read by the
// engine). Their sizes stay in: the log's length (logBase + kept lines) and the history's length (it seeds AI tie-breaks).
const SKIP = new Set(['log', 'logBase', 'history', 'tableUx']);
export function stateDigest(state) {
  const o = {};
  for (const k of Object.keys(state)) if (!SKIP.has(k)) o[k] = state[k];
  o.$log = (state.logBase ?? 0) + (state.log?.length ?? 0);
  o.$history = state.history?.length ?? 0;
  return sha256Hex(canonicalJson(o)).slice(0, 32);
}

// Who may send this action now (player ids). The player whose turn it is — or, for a two-player step, the player in its
// `by` (trade, barter, duel: each side answers for itself). Closing an open trade / barter / duel (no `by`) may come from
// either of its two players: on one table anyone can tap „Anuluj”; online the other side's device must be able to say no.
const SESSION_OF = { tradeCancel: 'trade', pvpCancel: 'pvp', barterCancel: 'barter' };
export function actorsFor(state, action) {
  if (action?.by) return [action.by];
  const open = SESSION_OF[action?.type] ? state[SESSION_OF[action.type]] : null;
  if (open?.a && open?.b) return [open.a, open.b];
  return [currentPlayer(state).id];
}

// The seats a room is made with (one per player).
export function seatsOf(state) {
  return state.players.map((p) => ({ id: p.id, name: p.name, character: p.character ?? p.id, ai: p.controller === 'ai' }));
}

// An AI decision's reasons can be long; the room keeps at most ~4 kB of them (the same trimmed copy goes into every
// device's history — the host plays the trimmed entry too).
export function trimMeta(meta) {
  if (!meta?.ai) return undefined;
  const ai = meta.ai;
  if (JSON.stringify(ai).length <= 4000) return { ai };
  return { ai: { archetype: ai.archetype, score: ai.score, reasons: (ai.reasons ?? []).slice(0, 8), ...(ai.tiebreak ? { tiebreak: ai.tiebreak } : {}), trimmed: true } };
}

// Plays one entry on `state` (mutated). → { ok: true } | { ok: false, reason, dirty } — a void entry (its actor is not one
// the rules allow, or the action is not legal now) changes nothing: the checks come before any dispatch. `dirty` (never
// expected): the dice went in but the action then failed — the caller must restore its copy.
// Why `entry` would be void now — 'actor' (not the seat the rules expect) | 'illegal' — or null. Nothing is changed.
export function checkEntry(state, entry) {
  if (!entry?.action || !actorsFor(state, entry.action).includes(entry.actor)) return 'actor';
  const asked = entry.action.type === 'throwBall' && !entry.action.ball ? { ...entry.action, ball: 'pokeball' } : entry.action; // dispatch's own default
  return isLegal(state, asked) ? null : 'illegal';
}

export function applyEntry(state, entry) {
  const why = checkEntry(state, entry);
  if (why) return { ok: false, reason: why, dirty: false };
  if (entry.dice?.length) {
    const d = dispatch(state, { type: 'enterDice', values: entry.dice });
    if (!d.ok) return { ok: false, reason: 'dice', dirty: false };
  }
  const r = dispatch(state, entry.action, entry.meta ?? {});
  if (!r.ok) return { ok: false, reason: 'illegal', dirty: Boolean(entry.dice?.length), error: r.error };
  return { ok: true };
}

// The digest the state WILL have after `entry` (a copy is played; the log's lines are left behind — only their count
// matters). null: the entry would be void.
export function digestAfter(state, entry) {
  const sim = structuredClone({ ...state, log: [], logBase: (state.logBase ?? 0) + state.log.length });
  return applyEntry(sim, entry).ok ? stateDigest(sim) : null;
}

// A whole room from its first state: the game (serialized) and the entries in order. Digests are compared at every
// `every`-th entry and at the last one (void entries skipped) (a full check costs ~4 ms an entry on a long game). → { state, seq, problem }
// problem: null | { seq, kind: 'digest0' | 'digest' | 'gap' }
export function replayRoom(gameText, digest0, entries, { every = 50 } = {}) {
  const state = deserialize(gameText);
  if (digest0 && stateDigest(state) !== digest0) return { state, seq: 0, problem: { seq: 0, kind: 'digest0' } };
  let seq = 0;
  for (const e of entries) {
    if (e.seq !== seq + 1) return { state, seq, problem: { seq: e.seq, kind: 'gap' } };
    const r = applyEntry(state, e); // a void one (r.ok false) is void on every device alike — even a „dirty” one (its dice taken, the action refused)
    seq = e.seq;
    // a void entry changed nothing: its digest is not compared (only a broken or dishonest sender writes one; the next real
    // entry's digest still catches any divergence)
    if (r.ok && (seq % every === 0 || e === entries[entries.length - 1]) && stateDigest(state) !== e.digest) return { state, seq, problem: { seq, kind: 'digest' } };
  }
  return { state, seq, problem: null };
}
