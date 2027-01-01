// JOHTO-02 | Johto's gyms in the Johto DEV campaign — batch 1: Falkner's Flying gym in Violet City (rules.johto 'b1');
// batch 2 ('b2'): + Bugsy's Bug gym in Azalea Town and Whitney's Normal gym in Goldenrod City (JOHTO_GYMS_B2 below).
//
// The same gym card as Kanto's (data/gyms.js header): tiers by the challenger's badges, rosters v1 / v2 by
// rules.gymRoster, a chain of gym trainers before the leader (rules.gymChallenge 'v2', CONFIG.gyms.chainTrainers), the
// badge's item by rules.gymReward. The badge is earned the existing way (gymEngine), and the table's requirement hints are
// the existing ones. PLAYTEST PROPOSALS, NOT OWNER-APPROVED: the rows sit in Kanto's power bands (Σ HP + 2 × attack —
// roster v2: T1 9–11, T2 12–16, T3 24–28), Falkner's canon Pidgey / Pidgeotto (Gold / Silver / HGSS) first:
//   v2  T1 Pidgey + Pidgeotto (3 + 7 = 10) · T2 Pidgey + Hoothoot + Pidgeotto (13) · T3 Pidgeotto + Noctowl + Pidgeot (26)
//   v1  T1 Pidgey · T2 Pidgey + Hoothoot · T3 Pidgeotto + Noctowl
// Weak to: Electric, Ice, Rock (a Flying team) — in batch 1 Geodude from Dark Cave, Pikachu-less; the starters' answers are
// in docs/johto/POKEDEX_BATCH1.md („Sala Falknera”). The gym trainers are Bird Keepers (the Youngster / Camper art until
// the table has a Bird Keeper). The leader is no player character (no hometown rule in Johto).
export const JOHTO_GYMS_B1 = Object.freeze([
  Object.freeze({
    id: 'violet', city: 'johto-violet-city', leader: 'Falkner', type: 'flying', icon: '🪶', badge: 'Zephyr Badge', region: 'johto',
    rosters: { v1: [['pidgey'], ['pidgey', 'hoothoot'], ['pidgeotto', 'noctowl']], v2: [['pidgey', 'pidgeotto'], ['pidgey', 'hoothoot', 'pidgeotto'], ['pidgeotto', 'noctowl', 'pidgeot']] },
    chain: { v1: [{ archetype: 'youngster', name: 'Bird Keeper Rod', teams: [['pidgey'], ['pidgey', 'spearow'], ['pidgeotto', 'spearow']] },
      { archetype: 'camper', name: 'Bird Keeper Abe', teams: [['spearow'], ['hoothoot', 'pidgey'], ['noctowl', 'pidgeotto']] }] },
    rewards: { v1: { item: null }, v2: { item: 'superball' } },
  }),
]);

// ---- JOHTO batch 2 (rules.johto 'b2' — docs/johto/POKEDEX_BATCH2.md) ------------------------------------------------------
// The canon order Falkner → Bugsy → Whitney is the road's (Violet → Route 32 → Union Cave → Azalea → Ilex → Goldenrod); the
// gyms stay open like Kanto's (no `unlock`): the tier is the challenger's badge count, so the row a family usually meets is
// the canon one — Bugsy as the 2nd gym (T2), Whitney as the 3rd (T3). Kanto's observed bands (roster v2): T1 9–13, T2 12–19,
// T3 24–30. PLAYTEST PROPOSALS, NOT OWNER-APPROVED.
//   Bugsy (Hive Badge, Bug — Gold / Silver / HGSS: Metapod, Kakuna, Scyther)
//     v2  T1 Metapod + Kakuna + Ledyba (10) · T2 Metapod + Kakuna + Scyther (18, the canon team) · T3 Ariados + Beedrill + Scyther (27)
//     v1  T1 Kakuna · T2 Metapod + Kakuna · T3 Metapod + Scyther
//     Weak to: Fire, Flying, Rock (Cyndaquil's line; Hoothoot / Natu / Hoppip fly; Geodude / Onix from the caves).
//     Gym trainers: Bug Catchers Al (Caterpie's line) and Benny (Weedle's line). Reward v2: a Leaf Stone (Ilex Forest's
//     Oddish → Gloom → Vileplume, Route 32's Bellsprout line).
//   Whitney (Plain Badge, Normal — Gold / Silver / HGSS: Clefairy, Miltank)
//     v2  T1 Clefairy + Jigglypuff (9) · T2 Clefairy + Miltank (14, the canon team) · T3 Clefairy + Granbull + Miltank (24)
//     v1  T1 Jigglypuff · T2 Clefairy + Jigglypuff · T3 Clefairy + Miltank
//     Weak to: Fighting only (none wild on the batch-2 board — a fair fight of numbers, as in the games: Whitney is hard).
//     Gym trainers: Lasses Carrie (Snubbull's line) and Bridget (Jigglypuff / Clefairy). Reward v2: a Moon Stone (her
//     Clefairy's and Route 34's Jigglypuff's stone).
// The leaders are no player character (no hometown rule in Johto); the gym trainers' art is the Bug Catcher's / the Lass's.
export const JOHTO_GYMS_B2_NEW = Object.freeze([
  Object.freeze({
    id: 'azalea', city: 'johto-azalea-town', leader: 'Bugsy', type: 'bug', icon: '🐛', badge: 'Hive Badge', region: 'johto',
    rosters: { v1: [['kakuna'], ['metapod', 'kakuna'], ['metapod', 'scyther']], v2: [['metapod', 'kakuna', 'ledyba'], ['metapod', 'kakuna', 'scyther'], ['ariados', 'beedrill', 'scyther']] },
    chain: { v1: [{ archetype: 'bug-catcher', name: 'Bug Catcher Al', teams: [['caterpie'], ['caterpie', 'metapod'], ['metapod', 'butterfree']] },
      { archetype: 'bug-catcher', name: 'Bug Catcher Benny', teams: [['weedle'], ['weedle', 'kakuna'], ['kakuna', 'beedrill']] }] },
    rewards: { v1: { item: null }, v2: { item: 'leafstone' } },
  }),
  Object.freeze({
    id: 'goldenrod', city: 'johto-goldenrod-city', leader: 'Whitney', type: 'normal', icon: '🐄', badge: 'Plain Badge', region: 'johto',
    rosters: { v1: [['jigglypuff'], ['clefairy', 'jigglypuff'], ['clefairy', 'miltank']], v2: [['clefairy', 'jigglypuff'], ['clefairy', 'miltank'], ['clefairy', 'granbull', 'miltank']] },
    chain: { v1: [{ archetype: 'lass', name: 'Lass Carrie', teams: [['snubbull'], ['snubbull', 'jigglypuff'], ['granbull', 'jigglypuff']] },
      { archetype: 'lass', name: 'Lass Bridget', teams: [['jigglypuff'], ['jigglypuff', 'clefairy'], ['wigglytuff', 'clefairy']] }] },
    rewards: { v1: { item: null }, v2: { item: 'moonstone' } },
  }),
]);
// The gyms of a 'b2' game, in the road's order (Falkner's record is batch 1's own, unchanged).
export const JOHTO_GYMS_B2 = Object.freeze([...JOHTO_GYMS_B1, ...JOHTO_GYMS_B2_NEW]);
const GYMS_OF = Object.freeze({ b1: JOHTO_GYMS_B1, b2: JOHTO_GYMS_B2 });
// The Johto gyms of this game's campaign (null: not a Johto game).
export const johtoGymsOf = (config) => (Object.hasOwn(GYMS_OF, config?.rules?.johto) ? GYMS_OF[config.rules.johto] : null);
