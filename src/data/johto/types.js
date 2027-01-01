// JOHTO-02 | Steel and Dark in the Johto campaign (rules.johtoTypes 'g2', saved with the game's config).
//
// The SAME simplified model as Kanto (data/types.js, combatEngine.typeModifier): an attack type is strong (+1) or weak
// (−1) against each defender type, summed and clamped to CONFIG.combat.typeModifierClamp; an immunity counts as weak.
// What 'g2' changes, and nothing else:
//   - two more types, Steel and Dark, with their Gen 2 relations, both as attackers and as defenders;
//   - Kanto species whose Johto typing differs (Gen 2 retyped Magnemite and Magneton to Electric / Steel) — kept here,
//     never in data/pokemon.js: a Kanto game reads the Kanto types;
//   - move rules: a Steel Pokémon cannot be poisoned (Gen 2), like a Poison one.
// Kanto's 15 rows keep every relation they have today (the Gen 2 changes inside Kanto's types — Bug ↔ Poison, Ice vs
// Fire — are NOT applied: an open decision for Piotr, docs/johto/POKEDEX_BATCH1.md). Without the switch every helper
// below returns exactly the Kanto table / types, so a Kanto game plays, logs and saves as before.
import { TYPE_CHART } from '../types.js';

export const JOHTO_TYPES_VERSIONS = Object.freeze(['g2']);
export const usesJohtoTypes = (config) => config?.rules?.johtoTypes === 'g2';

// Gen 2: Steel (strong vs Ice, Rock; weak vs Fire, Water, Electric, Steel) and Dark (strong vs Psychic, Ghost; weak vs
// Fighting, Dark, Steel). As defenders: Steel takes −1 from Normal, Grass, Ice, Flying, Psychic, Bug, Rock, Ghost,
// Dragon, Dark, Steel and Poison (immune) and +1 from Fire, Fighting, Ground; Dark takes −1 from Psychic (immune),
// Ghost, Dark and +1 from Fighting, Bug.
const ADD_STRONG = { fire: ['steel'], fighting: ['steel', 'dark'], ground: ['steel'], bug: ['dark'] };
const ADD_WEAK = {
  normal: ['steel'], grass: ['steel'], ice: ['steel'], poison: ['steel'], flying: ['steel'], psychic: ['steel', 'dark'],
  bug: ['steel'], rock: ['steel'], ghost: ['steel', 'dark'], dragon: ['steel'],
};
export const TYPE_CHART_G2 = Object.freeze({
  ...Object.fromEntries(Object.entries(TYPE_CHART).map(([t, row]) => [t, Object.freeze({
    strong: Object.freeze([...row.strong, ...(ADD_STRONG[t] ?? [])]),
    weak: Object.freeze([...row.weak, ...(ADD_WEAK[t] ?? [])]),
  })])),
  steel: Object.freeze({ strong: Object.freeze(['ice', 'rock']), weak: Object.freeze(['fire', 'water', 'electric', 'steel']) }),
  dark: Object.freeze({ strong: Object.freeze(['psychic', 'ghost']), weak: Object.freeze(['fighting', 'dark', 'steel']) }),
});
export const TYPE_IDS_G2 = Object.freeze(Object.keys(TYPE_CHART_G2));
// The two new types' text icons sit in data/types.js TYPE_ICONS (the table draws its own SVG icons: table/icons.js
// 'type.steel' / 'type.dark').

// Kanto species with a different typing in the Johto campaign (Gen 2).
export const JOHTO_RETYPES = Object.freeze({
  magnemite: Object.freeze(['electric', 'steel']),
  magneton: Object.freeze(['electric', 'steel']),
});

// The game's chart / type list / a species' types — Kanto's own objects when the switch is off.
export const typeChartOf = (config) => (usesJohtoTypes(config) ? TYPE_CHART_G2 : TYPE_CHART);
export const typeIdsOf = (config) => Object.keys(typeChartOf(config));
export function speciesTypes(species, config) {
  return (usesJohtoTypes(config) && JOHTO_RETYPES[species.id]) || species.types;
}
// A species record as this game sees it (its Johto types) — the same object when nothing changes.
export function speciesInGame(species, config) {
  const types = speciesTypes(species, config);
  return types === species.types ? species : { ...species, types };
}

// Move rules (Gen 2): a Steel Pokémon cannot be poisoned. Kanto's own immunities stay in combat2/statuses.js; this only
// adds the Johto one (false whenever the switch is off).
export function johtoStatusImmune(species, statusId, config) {
  return usesJohtoTypes(config) && statusId === 'poison' && speciesTypes(species, config).includes('steel');
}
