// JOHTO-02 | the board-game data of the Johto species of batch 1 (New Bark → Violet), batch 2 (Violet → Azalea →
// Goldenrod, docs/johto/POKEDEX_BATCH2.md) and the DEV fixtures.
//
// PLAYTEST PROPOSALS, NOT OWNER-APPROVED: every HP, attack, rarity, Growth threshold and learnset here is a first value
// for playtests (Piotr decides after play). They follow the same bands as Kanto's early species (data/pokemon.js header):
//   the three starters = Kanto's starter parity (DQ-01): 4 HP / +1 → 6 / +2 → 7 / +3, Growth 4 → 6, like Charmander's line;
//   Sentret / Furret ≈ Rattata / Raticate; Hoothoot / Noctowl ≈ Pidgey's first two stages (a bulkier owl);
//   Ledyba / Ledian and Spinarak / Ariados ≈ the first bug stages (Caterpie / Weedle) and a stage-2 bug;
//   Mareep's line ≈ a three-stage line like Oddish's; Wooper / Quagsire ≈ Psyduck / Golduck;
//   Togepi → Togetic and Crobat: a gift egg (rare) and a third stage (super rare).
// Batch 2 (the same bands): Hoppip's line ≈ Pidgey's three stages (a frail flier, Growth 3 → 5); Natu / Xatu ≈ Ekans /
//   Arbok (3 / +1 → 5 / +2); Snubbull / Granbull ≈ Sandshrew / Sandslash (4 / +1 → 6 / +2, Growth 4); Dunsparce ≈ a
//   single-stage rare (Farfetch'd / Lickitung, 5 / +1); Miltank ≈ Tauros (6 / +2, rare) — Whitney's, no wild one in batch 2.
// The shape is data/pokemon.js's (one species = { id, dex, name, types, hp, attack, rarity, biomes, family, stage,
// evolution? }) plus `region: 'johto'`. Johto species are NOT in data/pokemon.js POKEMON / ROSTER_151 (nothing Kanto
// iterates changes); they are only known to the species lookup (getSpecies), and only Johto pools ever offer them.
// `wild: false` (Kanto's content lever) marks the ones no wild pool or trainer ever fields — the starters, the egg,
// Crobat (only from Golbat), the Murkrow fixture, Miltank (Whitney's gym in batch 2; Route 38 / 39 later); the wild ones
// come only from the Johto pools of the game's campaign (data/johto/pools.js — a batch-2 species only in a 'b2' game).
//
// Gen 2 evolutions that need friendship (Golbat → Crobat, Togepi → Togetic) use the board game's own Growth (EXP) here —
// the game has no friendship; a judgement call recorded in docs/johto/POKEDEX_BATCH1.md. Golbat's own Kanto data never
// changes: its edge to Crobat exists only in a Johto game (JOHTO_KANTO_EDGES, read through kantoEdgeOf).

// `evolvesTo` derived from the edge, as data/pokemon.js does for Kanto's species
const J = (o) => Object.freeze({ region: 'johto', ...o, ...(o.evolution ? { evolution: Object.freeze(o.evolution) } : {}), evolvesTo: o.evolution?.to ?? null });

export const JOHTO_SPECIES = Object.freeze([
  // ---- the three starters (New Bark Town, Professor Elm) ----
  J({ id: 'chikorita', dex: 152, name: 'Chikorita', types: ['grass'], hp: 4, attack: 1, rarity: 'common', biomes: ['grass'], wild: false, family: 'chikorita', stage: 1, evolution: { to: 'bayleef', growth: 4, mode: 'participation' } }),
  J({ id: 'bayleef', dex: 153, name: 'Bayleef', types: ['grass'], hp: 6, attack: 2, rarity: 'rare', biomes: ['grass'], wild: false, family: 'chikorita', stage: 2, evolution: { to: 'meganium', growth: 6, mode: 'participation' } }),
  J({ id: 'meganium', dex: 154, name: 'Meganium', types: ['grass'], hp: 7, attack: 3, rarity: 'superRare', biomes: ['grass'], wild: false, family: 'chikorita', stage: 3 }),
  J({ id: 'cyndaquil', dex: 155, name: 'Cyndaquil', types: ['fire'], hp: 4, attack: 1, rarity: 'common', biomes: ['grass'], wild: false, family: 'cyndaquil', stage: 1, evolution: { to: 'quilava', growth: 4, mode: 'participation' } }),
  J({ id: 'quilava', dex: 156, name: 'Quilava', types: ['fire'], hp: 6, attack: 2, rarity: 'rare', biomes: ['grass'], wild: false, family: 'cyndaquil', stage: 2, evolution: { to: 'typhlosion', growth: 6, mode: 'participation' } }),
  J({ id: 'typhlosion', dex: 157, name: 'Typhlosion', types: ['fire'], hp: 7, attack: 3, rarity: 'superRare', biomes: ['grass'], wild: false, family: 'cyndaquil', stage: 3 }),
  J({ id: 'totodile', dex: 158, name: 'Totodile', types: ['water'], hp: 4, attack: 1, rarity: 'common', biomes: ['beach'], wild: false, family: 'totodile', stage: 1, evolution: { to: 'croconaw', growth: 4, mode: 'participation' } }),
  J({ id: 'croconaw', dex: 159, name: 'Croconaw', types: ['water'], hp: 6, attack: 2, rarity: 'rare', biomes: ['beach'], wild: false, family: 'totodile', stage: 2, evolution: { to: 'feraligatr', growth: 6, mode: 'participation' } }),
  J({ id: 'feraligatr', dex: 160, name: 'Feraligatr', types: ['water'], hp: 7, attack: 3, rarity: 'superRare', biomes: ['beach'], wild: false, family: 'totodile', stage: 3 }),
  // ---- Route 29 / 30 / 31 ----
  J({ id: 'sentret', dex: 161, name: 'Sentret', types: ['normal'], hp: 3, attack: 0, rarity: 'common', biomes: ['grass'], family: 'sentret', stage: 1, evolution: { to: 'furret', growth: 3, mode: 'participation' } }),
  J({ id: 'furret', dex: 162, name: 'Furret', types: ['normal'], hp: 5, attack: 1, rarity: 'rare', biomes: ['grass'], family: 'sentret', stage: 2 }),
  J({ id: 'hoothoot', dex: 163, name: 'Hoothoot', types: ['normal', 'flying'], attackType: 'flying', hp: 3, attack: 0, rarity: 'common', biomes: ['grass', 'forest'], family: 'hoothoot', stage: 1, evolution: { to: 'noctowl', growth: 4, mode: 'participation' } }),
  J({ id: 'noctowl', dex: 164, name: 'Noctowl', types: ['normal', 'flying'], attackType: 'flying', hp: 6, attack: 1, rarity: 'rare', biomes: ['grass', 'forest'], family: 'hoothoot', stage: 2 }),
  J({ id: 'ledyba', dex: 165, name: 'Ledyba', types: ['bug', 'flying'], hp: 2, attack: 0, rarity: 'common', biomes: ['forest', 'grass'], family: 'ledyba', stage: 1, evolution: { to: 'ledian', growth: 3, mode: 'participation' } }),
  J({ id: 'ledian', dex: 166, name: 'Ledian', types: ['bug', 'flying'], hp: 4, attack: 1, rarity: 'rare', biomes: ['forest', 'grass'], family: 'ledyba', stage: 2 }),
  J({ id: 'spinarak', dex: 167, name: 'Spinarak', types: ['bug', 'poison'], hp: 3, attack: 0, rarity: 'common', biomes: ['forest', 'grass'], family: 'spinarak', stage: 1, evolution: { to: 'ariados', growth: 3, mode: 'participation' } }),
  J({ id: 'ariados', dex: 168, name: 'Ariados', types: ['bug', 'poison'], hp: 5, attack: 1, rarity: 'rare', biomes: ['forest', 'grass'], family: 'spinarak', stage: 2 }),
  // ---- Kanto → Johto: Golbat's third stage (JOHTO_KANTO_EDGES) ----
  J({ id: 'crobat', dex: 169, name: 'Crobat', types: ['poison', 'flying'], hp: 7, attack: 2, rarity: 'superRare', biomes: ['cave'], wild: false, family: 'zubat', stage: 3 }),
  // ---- batch-1 data, ACTIVE since batch 2 (Route 32, Union Cave — the 'b2' pools; a 'b1' game never offers them) ----
  J({ id: 'mareep', dex: 179, name: 'Mareep', types: ['electric'], hp: 3, attack: 0, rarity: 'common', biomes: ['grass'], family: 'mareep', stage: 1, evolution: { to: 'flaaffy', growth: 3, mode: 'participation' } }),
  J({ id: 'flaaffy', dex: 180, name: 'Flaaffy', types: ['electric'], hp: 5, attack: 1, rarity: 'rare', biomes: ['grass'], family: 'mareep', stage: 2, evolution: { to: 'ampharos', growth: 5, mode: 'participation' } }),
  J({ id: 'ampharos', dex: 181, name: 'Ampharos', types: ['electric'], hp: 7, attack: 2, rarity: 'superRare', biomes: ['grass'], family: 'mareep', stage: 3 }),
  J({ id: 'wooper', dex: 194, name: 'Wooper', types: ['water', 'ground'], hp: 4, attack: 0, rarity: 'common', biomes: ['water', 'cave'], family: 'wooper', stage: 1, evolution: { to: 'quagsire', growth: 4, mode: 'participation' } }),
  J({ id: 'quagsire', dex: 195, name: 'Quagsire', types: ['water', 'ground'], hp: 6, attack: 2, rarity: 'rare', biomes: ['water', 'cave'], family: 'wooper', stage: 2 }),
  // ---- batch 2: Route 32 / 33 (Hoppip), the Ruins of Alph (Natu), Route 34 (Snubbull), Dark Cave (Dunsparce) ----
  J({ id: 'hoppip', dex: 187, name: 'Hoppip', types: ['grass', 'flying'], hp: 3, attack: 0, rarity: 'common', biomes: ['grass'], family: 'hoppip', stage: 1, evolution: { to: 'skiploom', growth: 3, mode: 'participation' } }),
  J({ id: 'skiploom', dex: 188, name: 'Skiploom', types: ['grass', 'flying'], hp: 5, attack: 1, rarity: 'rare', biomes: ['grass'], family: 'hoppip', stage: 2, evolution: { to: 'jumpluff', growth: 5, mode: 'participation' } }),
  J({ id: 'jumpluff', dex: 189, name: 'Jumpluff', types: ['grass', 'flying'], hp: 6, attack: 2, rarity: 'superRare', biomes: ['grass'], family: 'hoppip', stage: 3 }),
  J({ id: 'natu', dex: 177, name: 'Natu', types: ['psychic', 'flying'], hp: 3, attack: 1, rarity: 'common', biomes: ['grass'], family: 'natu', stage: 1, evolution: { to: 'xatu', growth: 4, mode: 'participation' } }),
  J({ id: 'xatu', dex: 178, name: 'Xatu', types: ['psychic', 'flying'], hp: 5, attack: 2, rarity: 'rare', biomes: ['grass'], family: 'natu', stage: 2 }),
  J({ id: 'snubbull', dex: 209, name: 'Snubbull', types: ['normal'], hp: 4, attack: 1, rarity: 'common', biomes: ['grass', 'city'], family: 'snubbull', stage: 1, evolution: { to: 'granbull', growth: 4, mode: 'participation' } }),
  J({ id: 'granbull', dex: 210, name: 'Granbull', types: ['normal'], hp: 6, attack: 2, rarity: 'rare', biomes: ['grass', 'city'], family: 'snubbull', stage: 2 }),
  J({ id: 'dunsparce', dex: 206, name: 'Dunsparce', types: ['normal'], hp: 5, attack: 1, rarity: 'rare', biomes: ['cave'], family: 'dunsparce', stage: 1 }),
  // ---- batch 2, data only: Whitney's Miltank (a gym Pokémon — no wild Miltank until Route 38 / 39, batch 3) ----
  J({ id: 'miltank', dex: 241, name: 'Miltank', types: ['normal'], hp: 6, attack: 2, rarity: 'rare', biomes: ['grass'], wild: false, family: 'miltank', stage: 1 }),
  // ---- the Violet egg (Mr. Pokémon's egg in Gen 2): only the DEV scenario gives it until the eggs mechanic is wired ----
  J({ id: 'togepi', dex: 175, name: 'Togepi', types: ['normal'], hp: 3, attack: 0, rarity: 'rare', rarityException: 'JOHTO-02 egg gift', biomes: [], wild: false, family: 'togepi', stage: 1, evolution: { to: 'togetic', growth: 4, mode: 'participation' } }),
  J({ id: 'togetic', dex: 176, name: 'Togetic', types: ['normal', 'flying'], hp: 6, attack: 1, rarity: 'superRare', rarityException: 'JOHTO-02 egg gift', biomes: [], wild: false, family: 'togepi', stage: 2 }),
  // ---- DEV fixture outside batch 1: the one Dark species of the Steel / Dark scenario (catalog: Kanto routes, open) ----
  J({ id: 'murkrow', dex: 198, name: 'Murkrow', types: ['dark', 'flying'], hp: 4, attack: 1, rarity: 'rare', biomes: ['city'], wild: false, family: 'murkrow', stage: 1 }),
]);

// Kanto species whose next form is a Johto one — the edge exists only in a Johto game (Golbat's Kanto data has none).
// Growth 5 (participation) = Golbat's stage-2 band; Gen 2 uses friendship (see the header).
export const JOHTO_KANTO_EDGES = Object.freeze({
  golbat: Object.freeze({ to: 'crobat', growth: 5, mode: 'participation' }),
});
// Every Johto campaign ('b1', 'b2') has the same Kanto → Johto edges; a Kanto game none.
const JOHTO_EDGE_CAMPAIGNS = Object.freeze(['b1', 'b2']);
export const kantoEdgeOf = (speciesId, rules) => (JOHTO_EDGE_CAMPAIGNS.includes(rules?.johto) ? JOHTO_KANTO_EDGES[speciesId] ?? null : null);

// Elm's three, for every character (Gen 2: the player picks one). The default when no pick is given (an AI seat, an old
// setup) — a judgement call so two humans on Ash and Misty begin with different types: Ash Cyndaquil, Misty Totodile,
// Brock and Gary Chikorita.
export const JOHTO_STARTERS = Object.freeze(['chikorita', 'cyndaquil', 'totodile']);
export const JOHTO_DEFAULT_STARTER = Object.freeze({ ash: 'cyndaquil', misty: 'totodile', brock: 'chikorita', gary: 'chikorita' });
