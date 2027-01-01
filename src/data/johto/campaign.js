// JOHTO-02 | the Johto DEV campaign's configuration (?dev=johto, rules.johto 'b1' / 'b2' + rules.johtoTypes 'g2').
//
// One place that turns a new game's config into the Johto DEV campaign. Everything it decides is in the config, so a
// save keeps it and a replay re-reads it; a Kanto game (both switches false) never reaches any of it.
// Batch 1 (New Bark → Violet): the integration agent wires the real Johto board into the table later
// (docs/johto/POKEDEX_BATCH1.md, „Przekazanie do integracji”); this campaign plays on the engine's DEV board
// (data/johto/devBoard.js, topology 'johto-dev1' — data/locations.js topologyOf reads it from rules.johto).
// JOHTO batch 2 (Violet → Azalea → Goldenrod, Bugsy and Whitney — docs/johto/POKEDEX_BATCH2.md): rules.johto 'b2', a SUPERSET
// of 'b1' on the board 'johto-dev2' (15 places, 3 gyms, the batch-2 pools and species). A NEW game of the DEV pilot `johto`
// plays 'b2'; a saved 'b1' game keeps its config (rules.johto 'b1', topology 'johto-dev1') and so plays and replays exactly
// as before — every place that reads the campaign asks for the version (devBoard johtoPlaceIdsOf / johtoTopologyOf,
// pools, gyms, trainers, the Kanto → Johto edges).
import { JOHTO_START, JOHTO_TOPOLOGY_OF } from './devBoard.js';
import { JOHTO_TOWNS_RULE } from './towns.js';

export const JOHTO_CAMPAIGNS = Object.freeze(['b1', 'b2']);
// the campaign a new Johto game plays (?dev=johto)
export const JOHTO_LATEST = 'b2';
export const usesJohto = (config) => JOHTO_CAMPAIGNS.includes(config?.rules?.johto);

// The DEV pilot `johto` (ui/setup.js applyDevPilots), on top of any set (the family set fam311 is the reference: Combat
// 2.2, AI v2e, local pools, Growth / EXP, the gym chain). The Kanto systems that are tied to Kanto's places are off in
// batch 1 — their content names Kanto places and has no Johto version yet (open items in docs/johto/POKEDEX_BATCH1.md).
//   the quest book and its decks (questBook, questPack, twoDecks, questStart, bookRewards 'v1', journalGroups, claimAll), the
//   world / epic / legend quests and expeditions / rumours (worldQuests, worldDist, epicQuests, legendStory, expeditions,
//   rumours, rumourSlots), Living Kanto, Team Rocket's Kanto plots (config.rocket, rocketCampaign, rocketEntry,
//   powerPlant), Kanto's stone sources (stoneSources, stoneTrade), the Kanto trophies (achievements), Oak's Kanto research
//   (oakResearch). Oak's Box / jobs / kit stay — at Professor Elm's lab in New Bark Town (config.oak.location).
export const JOHTO_B1_KANTO_SYSTEMS_OFF = Object.freeze({
  questBook: false, questPack: false, twoDecks: false, questStart: false, bookRewards: 'v1', journalGroups: false, claimAll: false,
  worldQuests: false, worldDist: false, epicQuests: false, legendStory: false, expeditions: false, rumours: false, rumourSlots: false,
  livingKanto: false, rocketCampaign: false, rocketEntry: false, powerPlant: false, stoneSources: false, stoneTrade: false,
  achievements: false, oakResearch: false,
});
// `campaign`: 'b2' for every new game; 'b1' only to rebuild a batch-1 game (tests, tools/johto-b1-digest.mjs).
export function applyJohtoCampaign(config, campaign = JOHTO_LATEST) {
  if (!JOHTO_CAMPAIGNS.includes(campaign)) throw new Error(`Unknown Johto campaign: ${campaign}`);
  config.rules.johto = campaign;
  config.rules.johtoTypes = 'g2';
  Object.assign(config.rules, JOHTO_B1_KANTO_SYSTEMS_OFF);
  config.map.topology = JOHTO_TOPOLOGY_OF[campaign];
  config.startLocation = JOHTO_START;
  config.oak.location = JOHTO_START; // Professor Elm's lab
  config.quests.enabled = false;
  // JOHTO FIRST PLAYABLE: the Johto quest book (data/johto/quests.js — bookQuests plays only it in a Johto game) and its two rumours
  config.rules.questBook = 'v2';
  config.rules.rumours = 'pilot';
  config.rules.eggs = 'j1'; // JOHTO FIRST PLAYABLE: Elm's Togepi egg in Violet after the Zephyr Badge (data/eggs.js j1)
  config.rocket.enabled = false;
  // JOHTO batch 2: Cut the Johto way — the Ilex Forest tree, Bugsy's Hive Badge, a Pokémon taught Cut (data/cut.js j1); 'b1' as before
  if (campaign === 'b2') config.rules.cut = 'j1';
  // 30.12.2026: every town can be explored (data/johto/towns.js) — new games only; an older campaign, rebuilt, has no such key
  if (campaign === JOHTO_LATEST) config.map.towns = JOHTO_TOWNS_RULE;
  else delete config.map.towns;
  return config;
}
