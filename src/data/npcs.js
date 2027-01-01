// LIVING NPCs (owner 27.12.2026 „żyjących NPC … każda nowość ma mieć czytelną ścieżkę w zwykłej grze”; rules.livingNpcs 'n1',
// the DEV pilot `npcs`, OFF in every set; docs/design/LIVING_NPCS.md): four travelling trainers of Kanto. Each one walks its
// own loop of places — one stop a week — and is drawn on the board with an EXISTING trainer token (assets/tokens/: no new
// person art; Jessie / James / Meowth stay Team Rocket's, their battles already use them).
//   id        the NPC's key (state.npcs.met[playerId][id] = the week a player met them)
//   token     its portrait in assets/tokens/ (the table's portrait list) — and its trainer class (data/trainers.js)
//   name      the English name for the log (the table says it in Polish: table/npcs.js)
//   kind      what a meeting does: 'water' (show a Water Pokémon → a Poké Ball, else a tip where they live) · 'gift' (a Potion
//             and a hint about the Pokémon of his next stop) · 'picnic' (+1 ❤ for every hurt Pokémon of the team, else a Potion)
//             · 'battle' (a quick trainer battle — the ordinary battle path, 1 action; a win pays its prize money)
//   stops     the loop, in walking order (a week each); a game starts each NPC at a stop of its own seed (npcEngine.npcPlace)
// Every number here is a PROPOSAL (docs/design/LIVING_NPCS.md §Propozycje), never approved.
export const NPC_RULES = Object.freeze({
  n1: Object.freeze({
    battleCost: 1, // the Bug Catcher's battle: one action, like a quest's challenge
    // the Bug Catcher's team by the player's badges (0–1, 2–4, 5+) and its prize money (as a random trainer: easy 2 · medium 3 · hard 4)
    battleTiers: Object.freeze([
      Object.freeze({ upTo: 1, team: Object.freeze(['caterpie']), difficulty: 'easy', reward: 2 }),
      Object.freeze({ upTo: 4, team: Object.freeze(['metapod', 'kakuna']), difficulty: 'medium', reward: 3 }),
      Object.freeze({ upTo: 99, team: Object.freeze(['butterfree', 'beedrill']), difficulty: 'hard', reward: 4 }),
    ]),
  }),
});

export const NPCS = Object.freeze([
  // the Fisherman: the coasts and waters — Cerulean's river, Route 6's pond, Vermilion's harbour, then by boat along the south
  // coast: Fuchsia's bay, the sea of Route 19, Cinnabar's beach, Pallet's shore
  Object.freeze({ id: 'ned', token: 'fisherman', name: 'Fisherman Ned', kind: 'water', stops: Object.freeze(['cerulean-city', 'route-6', 'vermilion-city', 'fuchsia-city', 'route-19', 'cinnabar-island', 'pallet-town']) }),
  // the Hiker: the mountains and caves — Pewter's rocks, Route 3, Mt. Moon, Route 4, Cerulean, Diglett's Cave, the icy caves of
  // the Seafoam Islands and Cinnabar's volcano
  Object.freeze({ id: 'marcos', token: 'hiker', name: 'Hiker Marcos', kind: 'gift', stops: Object.freeze(['pewter-city', 'route-3', 'mt-moon', 'route-4', 'cerulean-city', 'digletts-cave', 'seafoam-islands', 'cinnabar-island']) }),
  // the Bug Catcher: the forests and long grass — Viridian Forest (Route 2), Viridian, Route 1, then the grass roads round
  // Saffron and Celadon, and the Safari Zone (Scyther and Pinsir!)
  Object.freeze({ id: 'rick', token: 'bug-catcher', name: 'Bug Catcher Rick', kind: 'battle', stops: Object.freeze(['route-2', 'viridian-city', 'route-1', 'route-5', 'route-6', 'route-7', 'route-16', 'safari-zone']) }),
  // the Picnicker: the parks and meadows — Celadon's gardens, Route 16, down the Cycling Road's beaches (17, 18) to Fuchsia,
  // Saffron and Route 7 back
  Object.freeze({ id: 'diana', token: 'picnicker', name: 'Picnicker Diana', kind: 'picnic', stops: Object.freeze(['celadon-city', 'route-16', 'route-17', 'route-18', 'fuchsia-city', 'saffron-city', 'route-7']) }),
]);
export const NPCS_BY_ID = Object.freeze(Object.fromEntries(NPCS.map((n) => [n.id, n])));
export const NPC_IDS = Object.freeze(NPCS.map((n) => n.id));
