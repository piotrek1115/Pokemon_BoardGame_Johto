// JOHTO | the towns with nothing to explore get their own wild Pokémon (config.map.towns 't1' — 30.12.2026, Piotr: „Nie da się
// eksplorować w miastach”; as every Kanto town). applyJohtoCampaign sets it in a NEW game; a game begun before has no such key and keeps
// its towns, pools and replays byte for byte. PLAYTEST PROPOSALS: common Pokémon the game already has, from the road or water next to the town.
//   `from`: the first batch whose board has the town
const TOWNS = Object.freeze({
  'johto-new-bark-town': { from: 1, biomes: ['grass'], pool: { signature: ['sentret'], background: ['pidgey', 'rattata', 'hoothoot'] } },
  'johto-cherrygrove-city': { from: 1, biomes: ['beach'], pool: { signature: ['krabby'], background: ['tentacool', 'pidgey'] } },
  'johto-goldenrod-city': { from: 2, biomes: ['city'], pool: { signature: ['meowth'], background: ['rattata', 'magnemite', 'abra', 'drowzee'] } },
  'johto-olivine-city': { from: 3, biomes: ['beach'], pool: { signature: ['krabby'], background: ['tentacool', 'staryu', 'shellder', 'tentacruel'] } },
  'johto-mahogany-town': { from: 4, biomes: ['grass'], pool: { signature: ['venonat'], background: ['pidgey', 'mareep', 'pidgeotto', 'flaaffy'] } },
});
export const JOHTO_TOWNS_RULE = 't1';
const batch = (config) => (config?.map?.towns === JOHTO_TOWNS_RULE && config.rules?.johto ? Number(config.rules.johto.slice(1)) : 0);

// the town's biomes in this game (null: as the board says)
export const townBiomes = (id, config) => (Object.hasOwn(TOWNS, id) && batch(config) >= TOWNS[id].from ? TOWNS[id].biomes : null);

// a campaign's pools + its towns' (one object per campaign's pools, as they are)
const merged = new WeakMap();
export function withTownPools(pools, config) {
  const n = batch(config);
  if (!n || !pools) return pools;
  if (!merged.has(pools)) merged.set(pools, Object.freeze({ ...pools, ...Object.fromEntries(Object.entries(TOWNS).filter(([, t]) => n >= t.from).map(([id, t]) => [id, t.pool])) }));
  return merged.get(pools);
}
