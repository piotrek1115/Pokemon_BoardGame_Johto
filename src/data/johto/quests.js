// JOHTO FIRST PLAYABLE (27.12) — the Johto quest book of batch 1 (New Bark → Violet) and its two rumours. A Johto game (rules.johto
// 'b1', data/johto/campaign.js) plays THIS book instead of Kanto's (engine/questBookEngine.bookQuests); a Kanto game never reads it.
// Every quest uses objective kinds the engine already has (data/questBook.js header): visit · explore · catch · seeSignature ·
// defeatTrainer · challenge. No key item, no new mechanic. The Polish words: table/content-pl.js QUESTBOOK_PL / RUMOUR_PL.
//
// Lore (the Gold / Silver / HGSS stretch from New Bark to Violet), drawn as board-game quests:
//   jo-elm-research     Professor Elm's first request in his lab: catch two Pokémon and come back
//   jo-mr-pokemon       Elm sends the player to Mr. Pokémon's house on Route 30 (the egg itself: Elm's aide in Violet, data/eggs.js j1)
//   jo-guide-gent       the Guide Gent of Cherrygrove shows the town's surroundings: see the signature Pokémon of two places
//   jo-joey             Youngster Joey on Route 30 and his "top percentage" Rattata — a quest battle (a RUMOUR with rumours on)
//   jo-dark-cave        the dark cave by Route 31: explore it twice (a RUMOUR with rumours on)
//   jo-sprout-tower     the Sprout Tower in Violet: Elder Li and his Bellsprout — a quest battle (in the games he gives Flash)
//   jo-falkner-training a trainer by the Violet gym: win two trainer battles before Falkner (the Growth ⭐ comes from them)
// JOHTO batch 2 (rules.johto 'b2' — Violet → Azalea → Goldenrod): the book 'j2' = 'j1' + the stretch's lore, on the same kinds
// plus two reward kinds the engine has (a key item, a Pokémon). A 'b1' game keeps 'j1' word for word (bookQuests picks by campaign).
//   jo-slowpoke-well    Azalea: Team Rocket cuts the Slowpoke tails in the Slowpoke Well — Kurt asks for help: look into the
//                       well (Explore in Azalea) and beat the Rocket Grunts (a quest battle)
//   jo-kurt-apricorns   Kurt the Poké Ball maker wants Apricorns: Explore Route 33 and Ilex Forest — his balls as the reward
//   jo-ilex-farfetchd   the charcoal maker's Farfetch'd ran off into Ilex Forest: find it (two Explores there) → the HM Cut
//                       (family: never an AI's). The Cut tree closes Ilex Forest ↔ Route 34 (data/johto/edges.js, data/cut.js j1:
//                       the HM + Bugsy's Hive Badge + a Pokémon taught Cut)
//   jo-bill-eevee       Goldenrod: Bill's Eevee wandered off to Route 34 — find it (Explore there) and he lets you keep it
//                       (family; Eevee, Kanto #133, evolves by the Kanto stones; Espeon / Umbreon later)
//   jo-radio-quiz       the Radio Tower's Pokémon quiz in Goldenrod: see the signature Pokémon of three places
//   jo-whitney-training a trainer by Whitney's gym: win two trainer battles before the Plain Badge
//   jo-union-cave       the deep Union Cave between Route 32 and 33: explore it twice (a RUMOUR with rumours on)
//   jo-ruins-alph       the Ruins of Alph's stone panels: explore the Ruins twice (a RUMOUR; Unown itself stays in the catalog)
// EVERYTHING HERE IS A PROPOSAL for the first Johto playtest (rewards, places, teams) — never owner-approved.
const NB = 'johto-new-bark-town';
const CG = 'johto-cherrygrove-city';
const R30 = 'johto-route-30';
const R31 = 'johto-route-31';
const VIOLET = 'johto-violet-city';
const CAVE = 'johto-dark-cave-west';
const AZALEA = 'johto-azalea-town';
const GOLDENROD = 'johto-goldenrod-city';
const R33 = 'johto-route-33';
const R34 = 'johto-route-34';
const ILEX = 'johto-ilex-forest';
const UNION = 'johto-union-cave';
const RUINS = 'johto-ruins-of-alph';
const R32 = 'johto-route-32';

const Q = (q) => Object.freeze({ giver: 'npc', repeat: 'never', ...q });
const J1_BOOK = Object.freeze([
    Q({
      id: 'jo-elm-research', takeAt: NB, claimAt: NB,
      stages: [{ objectives: [{ kind: 'catch', count: 2 }] }],
      reward: [{ type: 'pokeballs', amount: 2 }, { type: 'potion', amount: 1 }],
    }),
    Q({
      id: 'jo-mr-pokemon', takeAt: NB, claimAt: NB,
      stages: [{ objectives: [{ kind: 'visit', place: R30 }] }],
      reward: [{ type: 'money', amount: 3 }, { type: 'pokeballs', amount: 1 }],
    }),
    Q({
      id: 'jo-guide-gent', takeAt: CG, claimAt: CG,
      stages: [{ objectives: [{ kind: 'seeSignature', places: 2 }] }],
      reward: [{ type: 'money', amount: 3 }, { type: 'potion', amount: 1 }],
    }),
    Q({
      id: 'jo-joey', rumour: 'opp-jo-joey', takeAt: R30, claimAt: R30,
      stages: [{ objectives: [{ kind: 'challenge', place: R30, name: 'Youngster Joey', archetype: 'youngster', teams: [['rattata'], ['rattata', 'pidgey'], ['raticate', 'pidgey']] }] }],
      reward: [{ type: 'potion', amount: 1 }, { type: 'money', amount: 2 }],
    }),
    Q({
      id: 'jo-dark-cave', rumour: 'opp-jo-dark-cave', takeAt: R31, claimAt: R31,
      stages: [{ objectives: [{ kind: 'explore', place: CAVE, times: 2 }] }],
      reward: [{ type: 'superball', amount: 1 }, { type: 'money', amount: 2 }],
    }),
    Q({
      id: 'jo-sprout-tower', takeAt: VIOLET, claimAt: VIOLET,
      stages: [{ objectives: [{ kind: 'challenge', place: VIOLET, name: 'Elder Li', archetype: 'psychic', teams: [['bellsprout'], ['bellsprout', 'bellsprout'], ['bellsprout', 'hoothoot']] }] }],
      reward: [{ type: 'superpotion', amount: 1 }, { type: 'pokeballs', amount: 2 }],
    }),
    Q({
      id: 'jo-falkner-training', takeAt: VIOLET, claimAt: VIOLET,
      stages: [{ objectives: [{ kind: 'defeatTrainer', count: 2 }] }],
      reward: [{ type: 'superpotion', amount: 1 }, { type: 'money', amount: 2 }],
    }),
]);
// JOHTO batch 2: the stretch's quests (above) — the book 'j2' = 'j1' + these
const J2_ADD = Object.freeze([
  Q({
    id: 'jo-slowpoke-well', takeAt: AZALEA, claimAt: AZALEA,
    stages: [
      { objectives: [{ kind: 'explore', place: AZALEA, times: 1 }] }, // the Slowpoke Well
      { objectives: [{ kind: 'challenge', place: AZALEA, name: 'Rocket Grunt', archetype: 'scientist', teams: [['rattata', 'zubat'], ['koffing', 'zubat', 'rattata'], ['raticate', 'koffing', 'ekans']] }] },
    ],
    reward: [{ type: 'superball', amount: 1 }, { type: 'pokeballs', amount: 2 }, { type: 'money', amount: 2 }],
  }),
  Q({
    id: 'jo-kurt-apricorns', takeAt: AZALEA, claimAt: AZALEA,
    stages: [{ objectives: [{ kind: 'explore', place: R33, times: 1 }, { kind: 'explore', place: ILEX, times: 1 }] }],
    reward: [{ type: 'superball', amount: 2 }],
  }),
  Q({
    id: 'jo-ilex-farfetchd', family: true, takeAt: AZALEA, claimAt: AZALEA,
    stages: [{ objectives: [{ kind: 'explore', place: ILEX, times: 2 }] }],
    reward: [{ type: 'keyItem', id: 'hmCut' }],
  }),
  Q({
    id: 'jo-bill-eevee', family: true, takeAt: GOLDENROD, claimAt: GOLDENROD,
    stages: [{ objectives: [{ kind: 'explore', place: R34, times: 1 }] }],
    reward: [{ type: 'pokemon', species: 'eevee' }],
  }),
  Q({
    id: 'jo-radio-quiz', takeAt: GOLDENROD, claimAt: GOLDENROD,
    stages: [{ objectives: [{ kind: 'seeSignature', places: 3 }] }],
    reward: [{ type: 'money', amount: 3 }, { type: 'superpotion', amount: 1 }],
  }),
  Q({
    id: 'jo-whitney-training', takeAt: GOLDENROD, claimAt: GOLDENROD,
    stages: [{ objectives: [{ kind: 'defeatTrainer', count: 2 }] }],
    reward: [{ type: 'superpotion', amount: 1 }, { type: 'money', amount: 2 }],
  }),
  Q({
    id: 'jo-union-cave', rumour: 'opp-jo-union-cave', takeAt: R32, claimAt: R32,
    stages: [{ objectives: [{ kind: 'explore', place: UNION, times: 2 }] }],
    reward: [{ type: 'superball', amount: 1 }, { type: 'money', amount: 2 }],
  }),
  Q({
    id: 'jo-ruins-alph', rumour: 'opp-jo-ruins', takeAt: RUINS, claimAt: RUINS,
    stages: [{ objectives: [{ kind: 'explore', place: RUINS, times: 2 }] }],
    reward: [{ type: 'superball', amount: 1 }, { type: 'money', amount: 3 }],
  }),
]);
// the book of each Johto campaign: 'b1' → j1, 'b2' → j2
export const JOHTO_QUESTS = Object.freeze({ j1: J1_BOOK, j2: Object.freeze([...J1_BOOK, ...J2_ADD]) });
export const JOHTO_QUEST_IDS = Object.freeze(JOHTO_QUESTS.j2.map((q) => q.id));
export const johtoQuest = (id) => JOHTO_QUESTS.j2.find((q) => q.id === id) ?? null; // j2 ⊃ j1: one lookup for both campaigns
const BOOK_OF = Object.freeze({ b1: 'j1', b2: 'j2' });
export const johtoBookOf = (config) => JOHTO_QUESTS[BOOK_OF[config?.rules?.johto]] ?? null;

// The rumours (data/rumours.js format; engine/rumourEngine.js plays them with the Kanto rules: K fresh at a time, heard at the Poké
// Stops near the start place, a week drawn once per game from the seed). Weeks fit the first trip (the Zephyr Badge ~week 10–20).
const J1_RUMOURS = Object.freeze([
  Object.freeze({ id: 'opp-jo-joey', category: 'short', quest: 'jo-joey', start: R30, hear: { region: 3 }, appearsIn: [2, 6], openWeeks: 5 }),
  Object.freeze({ id: 'opp-jo-dark-cave', category: 'regional', quest: 'jo-dark-cave', start: R31, hear: { region: 3 }, appearsIn: [4, 10], openWeeks: 5 }),
]);
// JOHTO batch 2: + the stretch's two rumours (weeks fit the road past Violet: the Hive Badge ~week 20)
const J2_RUMOURS_ADD = Object.freeze([
  Object.freeze({ id: 'opp-jo-union-cave', category: 'regional', quest: 'jo-union-cave', start: R32, hear: { region: 3 }, appearsIn: [8, 16], openWeeks: 6 }),
  Object.freeze({ id: 'opp-jo-ruins', category: 'regional', quest: 'jo-ruins-alph', start: RUINS, hear: { region: 3 }, appearsIn: [10, 20], openWeeks: 6 }),
]);
export const JOHTO_OPPORTUNITIES = Object.freeze({ j1: J1_RUMOURS, j2: Object.freeze([...J1_RUMOURS, ...J2_RUMOURS_ADD]) });
export const johtoRumoursOf = (config) => JOHTO_OPPORTUNITIES[BOOK_OF[config?.rules?.johto]] ?? null;
