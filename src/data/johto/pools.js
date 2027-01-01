// JOHTO-02 | the local pools of the Johto DEV boards — batch 1 (rules.johto 'b1') and batch 2 ('b2'), with rules.localPools 'v2'.
//
// PLAYTEST PROPOSALS, NOT OWNER-APPROVED — the same model as Kanto's local pools (data/pools.js): `signature` = the place's
// own species (weight 2, the guaranteed encounter after two eligible Explores), `background` = the others (weight 1), the
// rarity die picks the pool and an empty rarity falls back (CONFIG.rarityFallback). No time of day (Gen 2's day / night
// Pokémon are simply both here — the order: avoid time-of-day). Johto's signature species first; the Kanto species that
// live on these routes in Gold / Silver / HGSS are the Kanto alternatives (`background`).
//
//   Route 29   Sentret, Hoothoot (signature) · Pidgey, Rattata (Kanto) · Furret (the rare)
//   Route 30   Ledyba (signature), Hoothoot, Spinarak · Caterpie, Weedle, Pidgey (Kanto) · Metapod, Kakuna, Ledian
//   Route 31   Spinarak (signature), Ledyba, Hoothoot · Bellsprout, Weedle, Caterpie (Kanto) · Ariados, Noctowl
//   Dark Cave  Zubat, Geodude (signature, Kanto) · Golbat (the rare — Crobat's line)
//   Violet     Gastly (signature: Sprout Tower's night ghosts), Rattata, Hoothoot
// Not in a pool in batch 1: Mareep / Wooper (Route 32, Union Cave — batch 2), the starters (Elm), Togepi (an egg),
// Crobat (only from Golbat), Murkrow (a DEV fixture). The catalog (data/johto/dex.js) names each one's path.
import { withTownPools } from './towns.js';

export const JOHTO_POOLS = Object.freeze({
  'johto-route-29': { signature: ['sentret', 'hoothoot'], background: ['pidgey', 'rattata', 'furret'] },
  'johto-route-30': { signature: ['ledyba'], background: ['hoothoot', 'spinarak', 'caterpie', 'weedle', 'pidgey', 'metapod', 'kakuna', 'ledian'] },
  'johto-route-31': { signature: ['spinarak'], background: ['ledyba', 'hoothoot', 'bellsprout', 'weedle', 'caterpie', 'ariados', 'noctowl'] },
  'johto-dark-cave-west': { signature: ['zubat', 'geodude'], background: ['golbat'] },
  'johto-violet-city': { signature: ['gastly'], background: ['rattata', 'hoothoot'] },
});

// Every species a wild encounter or a route trainer may field on the batch-1 board (the trainers' pool in a Johto game).
export const JOHTO_B1_WILD = Object.freeze([...new Set(Object.values(JOHTO_POOLS).flatMap((p) => [...p.signature, ...p.background]))]);

// ---- JOHTO batch 2 (rules.johto 'b2', the board 'johto-dev2' — docs/johto/POKEDEX_BATCH2.md) -------------------------------
// A SUPERSET: batch 1's pools as they are (a 'b1' game keeps reading JOHTO_POOLS above, byte for byte), Dark Cave + Dunsparce
// (its rare one, Gen 2's Violet side), and the eight new places. The same model and the same PLAYTEST-PROPOSAL status;
// Gold / Silver / Crystal / HGSS lore, versions combined, no time of day (night-only Wooper on Route 32 is simply there):
//   Route 32       Mareep (signature) · Hoppip, Wooper · Rattata, Bellsprout, Ekans, Zubat (Kanto)
//   Ruins of Alph  Natu (signature: the grass outside the Ruins) · Wooper, Quagsire (Crystal) — Unown / Smeargle wait for the
//                  Ruins puzzle (gameplay; data/johto/dex.js)
//   Union Cave     Wooper (signature: the cave's underground lake) · Geodude, Sandshrew, Zubat, Rattata (Kanto) · Onix,
//                  Quagsire (the rare ones)
//   Route 33       Hoppip (signature) · Spearow, Rattata, Ekans, Zubat (Kanto)
//   Azalea Town    Slowpoke (signature: the Slowpoke Well) · Zubat · Slowbro (the rare one)
//   Ilex Forest    Oddish, Paras (signature, Kanto) · Caterpie, Weedle, Zubat, Hoothoot · Metapod, Kakuna (the rare ones)
//   Route 34       Snubbull (signature, Crystal) · Drowzee, Rattata, Abra, Pidgey, Jigglypuff, Hoothoot
//   Goldenrod City no wild Pokémon (a city: no Explore — explore 'none' on the board)
// Not a plain wild slot (no Headbutt / fishing / puzzle in the game): Aipom, Heracross, Pineco (Headbutt trees), Qwilfish
// (fishing), Unown / Smeargle (the Ruins puzzle); Ditto (Route 34 in Gold / Silver) is outside Kanto's 129 (data/pokemon.js).
export const JOHTO_POOLS_B2 = Object.freeze({
  ...JOHTO_POOLS,
  'johto-dark-cave-west': { signature: ['zubat', 'geodude'], background: ['golbat', 'dunsparce'] },
  'johto-route-32': { signature: ['mareep'], background: ['hoppip', 'wooper', 'rattata', 'bellsprout', 'ekans', 'zubat'] },
  'johto-ruins-of-alph': { signature: ['natu'], background: ['wooper', 'quagsire'] },
  'johto-union-cave': { signature: ['wooper'], background: ['geodude', 'sandshrew', 'zubat', 'rattata', 'onix', 'quagsire'] },
  'johto-route-33': { signature: ['hoppip'], background: ['spearow', 'rattata', 'ekans', 'zubat'] },
  'johto-azalea-town': { signature: ['slowpoke'], background: ['zubat', 'slowbro'] },
  'johto-ilex-forest': { signature: ['oddish', 'paras'], background: ['caterpie', 'weedle', 'zubat', 'hoothoot', 'metapod', 'kakuna'] },
  'johto-route-34': { signature: ['snubbull'], background: ['drowzee', 'rattata', 'abra', 'pidgey', 'jigglypuff', 'hoothoot'] },
});
// Every species a wild encounter or a route trainer may field on the batch-2 board (the trainers' pool in a 'b2' game).
export const JOHTO_B2_WILD = Object.freeze([...new Set(Object.values(JOHTO_POOLS_B2).flatMap((p) => [...p.signature, ...p.background]))]);

const POOLS_OF = Object.freeze({ b1: JOHTO_POOLS, b2: JOHTO_POOLS_B2 });
const WILD_OF = Object.freeze({ b1: JOHTO_B1_WILD, b2: JOHTO_B2_WILD });
// The Johto pools / wild species of this game's campaign (null: not a Johto game).
const campaignPools = (config) => (Object.hasOwn(POOLS_OF, config?.rules?.johto) ? POOLS_OF[config.rules.johto] : null);
export const johtoPoolsOf = (config) => withTownPools(campaignPools(config), config); // + the towns of a new game (data/johto/towns.js)
export const johtoWildOf = (config) => (Object.hasOwn(WILD_OF, config?.rules?.johto) ? WILD_OF[config.rules.johto] : null);
