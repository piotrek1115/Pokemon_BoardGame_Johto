// JOHTO batch 2 — the Johto board's edges with a travel contract of their own (engine/travelEngine.js getEdgeMeta; the shape of
// data/travelConnections.js entries). Johto ids only, so no Kanto game ever meets one; on the 'b1' board none of these places is.
//   johto-ilex-forest ↔ johto-route-34   the Cut tree (canon: Gold / Silver / HGSS — the small tree at Ilex Forest's north gate):
//                                        requires the derived capability `cut` (rules.cut 'j1': the HM Cut from the charcoal maker,
//                                        Bugsy's Hive Badge, a Pokémon of the team that knows Cut — engine/cutEngine.js canCutPass)
// = docs/johto/topology (johto_topologia.json): edge('ilex-forest', 34, { requires: ['cut'] }) — data/johto/locations.js JOHTO_EDGES.
export const JOHTO_EDGE_META = Object.freeze([
  Object.freeze({ a: 'johto-ilex-forest', b: 'johto-route-34', kind: 'cutTree', label: 'Drzewo do ścięcia', traversal: 'land', requires: Object.freeze(['cut']), note: 'Cut tree at the north gate of Ilex Forest (Gold / Silver / HGSS)' }),
]);
