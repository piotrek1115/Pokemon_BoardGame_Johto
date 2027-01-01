// Where the Poké Stops are (rules.pokeStops). Every network keeps the
// 'pokeStop' feature hubs of data/locations.js (v1) and only adds places.
//   v1  the 6 hubs since DQ-33: Viridian, Cerulean, Vermilion, Celadon,
//       Fuchsia and Indigo Plateau (the League) — Phase 2 … Build 3.0
//   v2  Macro 01: every gym city has one — + Pewter City, Saffron City
//   v3  Macro 01 variant: v2 + Lavender Town and Cinnabar Island (every city
//       and town except Pallet Town, Professor Oak's own hub)
//   v2c NIGHTSHIFT_015 D (PLAYTEST_014 PT014-06 — a DEV pilot, OFF in every set; ?dev=cinnabar): v2 + Cinnabar Island
//       only — Blaine's gym gets a whole Poké Stop (Leczenie, Sklep with its regional stock, the Oak contracts, rumours,
//       the Box, the kit); Lavender stays without one (v3 adds both). Cinnabar is reached by sea only, so the Living Kanto
//       boards (land Poké Stops) stay the same.
import { LOCATIONS } from './locations.js';
import { JOHTO_DEV_PLACES, JOHTO_DEV_PLACE_IDS, JOHTO_DEV2_PLACE_IDS } from './johto/devBoard.js';

const HUBS = LOCATIONS.filter((l) => (l.features ?? []).includes('pokeStop')).map((l) => l.id);

export const POKE_STOP_NETWORKS = Object.freeze({
  v1: Object.freeze([...HUBS]),
  v2: Object.freeze([...HUBS, 'pewter-city', 'saffron-city']),
  v3: Object.freeze([...HUBS, 'pewter-city', 'saffron-city', 'lavender-town', 'cinnabar-island']),
  v2c: Object.freeze([...HUBS, 'pewter-city', 'saffron-city', 'cinnabar-island']),
});

// JOHTO-02 (rules.johto 'b1' / 'b2'): the Johto DEV board's Poké Stops — the places of the game's board with the 'pokeStop'
// feature (Pokémon Center + Mart): 'b1' Cherrygrove and Violet; 'b2' + Azalea and Goldenrod
const stopsOn = (ids) => Object.freeze(JOHTO_DEV_PLACES.filter((l) => ids.includes(l.id) && (l.features ?? []).includes('pokeStop')).map((l) => l.id));
const JOHTO_STOPS = Object.freeze({ b1: stopsOn(JOHTO_DEV_PLACE_IDS), b2: stopsOn(JOHTO_DEV2_PLACE_IDS) });

// The Poké Stops of a game (its rules.pokeStops; a config without the switch is 'v1').
export function pokeStopPlaces(config) {
  if (Object.hasOwn(JOHTO_STOPS, config?.rules?.johto)) return JOHTO_STOPS[config.rules.johto]; // JOHTO-02: the Johto DEV board's
  const version = config?.rules?.pokeStops ?? 'v1';
  const places = POKE_STOP_NETWORKS[version];
  if (!places) throw new Error(`No Poké Stop network ${version}`);
  return places;
}
