// JOHTO-02 | the engine's DEV boards of the Johto DEV campaign — batch 1 New Bark Town → Cherrygrove City → Violet City
// (topology 'johto-dev1', rules.johto 'b1') and, since JOHTO batch 2, its superset Violet City → Azalea Town → Goldenrod City
// (topology 'johto-dev2', rules.johto 'b2').
//
// The real Johto board picture draws every Johto place (data/johto/boardLayout.js); the campaign plays on the places listed
// here through the ordinary engine actions (move, explore, catch, battle, gym). Ids and edges are the canonical Johto ones
// (data/johto/locations.js JOHTO_LOCATIONS / JOHTO_EDGES): every connection below is one of their two-way edges, so nothing is
// renamed when a later batch adds places. A place lists ALL its connections of the newest board; a board keeps only the ones
// whose both ends are on it (data/locations.js getNeighbors — isLocationEnabled), so a batch-1 game ('johto-dev1') sees its
// seven places and their edges exactly as before (Violet City's Route 32 is not on its board).
//   batch 1 (both boards)  New Bark → Route 29 → Cherrygrove → Route 30 → Route 31 → Violet City (+ Dark Cave west)
//   batch 2 ('johto-dev2') Violet City → Route 32 → Union Cave → Route 33 → Azalea Town → Ilex Forest → Route 34 → Goldenrod
//                          City, and the Ruins of Alph off Route 32
// Closed on both boards: Route 36 East (Sudowoodo; the Ruins' north gate leads there), Route 35 (north of Goldenrod — batch 3),
// Route 46 (one-way ledge into Route 29), the deeper Dark Cave (Surf / Rock Smash / Strength), the Ruins ↔ Union Cave water
// passage (Surf). OPEN for now: Ilex Forest ↔ Route 34, whose canonical edge needs Cut (JOHTO_EDGES) — the gameplay lead adds the
// Cut tree on the same engine later (docs/johto/POKEDEX_BATCH2.md, handoff).
//
// The shape is data/locations.js's (`type`, `features`, `biomes`, `explore`, `connections`), plus `boards` (the Johto DEV
// boards the place is on — a Kanto game never sees these places) and `region: 'johto'`. The pools live in data/johto/pools.js
// (PLAYTEST PROPOSALS). `devPos`: batch 1's placeholder spot from before the Johto picture (table/board.js reads
// JOHTO_POSITIONS first; the batch-2 places have only their picture spot).
export const JOHTO_DEV_TOPOLOGY = 'johto-dev1';
export const JOHTO_DEV2_TOPOLOGY = 'johto-dev2';
export const JOHTO_BOARDS = Object.freeze([JOHTO_DEV_TOPOLOGY, JOHTO_DEV2_TOPOLOGY]);
// the board each campaign plays on (rules.johto → topology)
export const JOHTO_TOPOLOGY_OF = Object.freeze({ b1: JOHTO_DEV_TOPOLOGY, b2: JOHTO_DEV2_TOPOLOGY });
export const JOHTO_START = 'johto-new-bark-town';

const BOTH = Object.freeze([JOHTO_DEV_TOPOLOGY, JOHTO_DEV2_TOPOLOGY]);
const B2 = Object.freeze([JOHTO_DEV2_TOPOLOGY]);
const P = (o, boards = BOTH) => Object.freeze({ boards, region: 'johto', ...o });
export const JOHTO_DEV_PLACES = Object.freeze([
  // ---- batch 1 (both boards; the order of 'johto-dev1' — topologyLocations keeps it) ----
  P({ id: 'johto-new-bark-town', name: 'New Bark Town', type: 'town', subtitle: 'Professor Elm', biomes: [], explore: 'none', connections: ['johto-route-29'], devPos: { x: 0.8, y: 0.78 } }),
  P({ id: 'johto-route-29', name: 'Route 29', type: 'route', biomes: ['grass'], explore: 'single', connections: ['johto-new-bark-town', 'johto-cherrygrove-city'], devPos: { x: 0.6, y: 0.78 } }),
  P({ id: 'johto-cherrygrove-city', name: 'Cherrygrove City', type: 'city', features: ['pokeStop'], biomes: [], explore: 'none', connections: ['johto-route-29', 'johto-route-30'], devPos: { x: 0.4, y: 0.78 } }),
  P({ id: 'johto-route-30', name: 'Route 30', type: 'route', tags: ['forest'], biomes: ['grass', 'forest'], explore: 'mixed', connections: ['johto-cherrygrove-city', 'johto-route-31'], devPos: { x: 0.4, y: 0.55 } }),
  P({ id: 'johto-route-31', name: 'Route 31', type: 'route', biomes: ['grass', 'forest'], explore: 'mixed', connections: ['johto-route-30', 'johto-violet-city', 'johto-dark-cave-west'], devPos: { x: 0.4, y: 0.32 } }),
  P({ id: 'johto-dark-cave-west', name: 'Dark Cave', type: 'special', tags: ['cave'], biomes: ['cave'], explore: 'single', connections: ['johto-route-31'], devPos: { x: 0.6, y: 0.32 } }),
  // + batch 2: Route 32 south of Violet (on 'johto-dev2' only — a batch-1 game never lists it)
  P({ id: 'johto-violet-city', name: 'Violet City', type: 'city', subtitle: 'Sprout Tower', features: ['pokeStop', 'gym'], biomes: ['city'], explore: 'single', connections: ['johto-route-31', 'johto-route-32'], devPos: { x: 0.2, y: 0.32 } }),
  // ---- batch 2 ('johto-dev2'): Violet → Azalea → Goldenrod ----
  P({ id: 'johto-route-32', name: 'Route 32', type: 'route', biomes: ['grass', 'water'], explore: 'mixed', connections: ['johto-violet-city', 'johto-ruins-of-alph', 'johto-union-cave'] }, B2),
  P({ id: 'johto-ruins-of-alph', name: 'Ruins of Alph', type: 'special', tags: ['ruins'], biomes: ['grass'], explore: 'single', connections: ['johto-route-32'] }, B2),
  P({ id: 'johto-union-cave', name: 'Union Cave', type: 'special', tags: ['cave'], biomes: ['cave'], explore: 'single', connections: ['johto-route-32', 'johto-route-33'] }, B2),
  P({ id: 'johto-route-33', name: 'Route 33', type: 'route', biomes: ['grass'], explore: 'single', connections: ['johto-union-cave', 'johto-azalea-town'] }, B2),
  P({ id: 'johto-azalea-town', name: 'Azalea Town', type: 'town', subtitle: 'Slowpoke Well', features: ['pokeStop', 'gym'], biomes: ['cave'], explore: 'single', connections: ['johto-route-33', 'johto-ilex-forest'] }, B2),
  P({ id: 'johto-ilex-forest', name: 'Ilex Forest', type: 'special', tags: ['forest'], biomes: ['forest'], explore: 'single', connections: ['johto-azalea-town', 'johto-route-34'] }, B2),
  P({ id: 'johto-route-34', name: 'Route 34', type: 'route', biomes: ['grass'], explore: 'single', connections: ['johto-ilex-forest', 'johto-goldenrod-city'] }, B2),
  P({ id: 'johto-goldenrod-city', name: 'Goldenrod City', type: 'city', subtitle: 'Radio Tower', features: ['pokeStop', 'gym'], biomes: [], explore: 'none', connections: ['johto-route-34'] }, B2),
]);
// The places of one Johto DEV board, in the list's order.
export const johtoPlacesOn = (topology) => JOHTO_DEV_PLACES.filter((l) => l.boards.includes(topology));
// The batch-1 board's seven places (a 'b1' game) and the batch-2 board's fifteen (a 'b2' game).
export const JOHTO_DEV_PLACE_IDS = Object.freeze(johtoPlacesOn(JOHTO_DEV_TOPOLOGY).map((l) => l.id));
export const JOHTO_DEV2_PLACE_IDS = Object.freeze(johtoPlacesOn(JOHTO_DEV2_TOPOLOGY).map((l) => l.id));
const PLACE_IDS_OF = Object.freeze({ b1: JOHTO_DEV_PLACE_IDS, b2: JOHTO_DEV2_PLACE_IDS });
// The places the campaign of this game plays on (null: not a Johto game).
export const johtoPlaceIdsOf = (config) => (Object.hasOwn(PLACE_IDS_OF, config?.rules?.johto) ? PLACE_IDS_OF[config.rules.johto] : null);
// The board this game's campaign plays on (null: not a Johto game).
export const johtoTopologyOf = (config) => (Object.hasOwn(JOHTO_TOPOLOGY_OF, config?.rules?.johto) ? JOHTO_TOPOLOGY_OF[config.rules.johto] : null);
