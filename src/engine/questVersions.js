// A quest's VERSIONS in one place (`replaces`: PLAYTEST_016 PT016-07 powerPlant 'v2', NIGHTSHIFT_018's legend lines, INDIGO A
// kantoStories 'a1' — and INDIGO B's 'ab1', which plays the same five). A version takes its authored quest's place in a NEW game's
// book; the authored definition never changes and stays in every older game. Two questions, asked by the quest book, the rumours,
// the Living Kanto boards and the table:
//   which quest THIS game plays for an authored one     versionIn / questIdIn (config)
//   which authored quest a version stands for            baseQuestId (id) — everything keyed by a quest's id (the equal start's
//                                                        local offers, the fossil week, the quest stones, the art) reads it, so a
//                                                        version carries what its quest carried (INDIGO_A_READY §3, ChatGPT 07.11 P0)
// Pure: data and the rules only (no engine state), so every layer may import it without a cycle.
import { KANTO_STORIES, LEGEND_LINES, PT016_QUESTS } from '../data/questBook.js';
import { usesLegendCatch } from './legendEngine.js';

// R27 INDIGO C (rules.kantoStories 'abc1'): the package's three versions (`replaces`) — its eight new adventures replace nothing
export const INDIGO_C_VERSIONS = Object.freeze(KANTO_STORIES.c1.filter((q) => q.replaces));
export const QUEST_VERSIONS = Object.freeze([...PT016_QUESTS.v2, ...KANTO_STORIES.a1, ...Object.values(LEGEND_LINES).flat(), ...INDIGO_C_VERSIONS]);
const BASE = new Map(QUEST_VERSIONS.map((q) => [q.id, q.replaces]));
export const baseQuestId = (id) => BASE.get(id) ?? id;

// INDIGO A / B (rules.kantoStories): 'a1' the five versions; 'ab1' the same five AND the nine new adventures (KANTO_STORIES.b1 —
// new ids, nothing replaced: data/questBook.js; their book: questBookEngine.indigoBQuests, their rumours: rumourEngine.rumourDefs)
// R27 INDIGO C 'abc1': A and B exactly as 'ab1', and the catalog's eleven remaining stories (KANTO_STORIES.c1: three versions here,
// eight new adventures — questBookEngine.indigoCQuests)
export const usesIndigoA = (config) => ['a1', 'ab1', 'abc1'].includes(config?.rules?.kantoStories);
export const usesIndigoB = (config) => ['ab1', 'abc1'].includes(config?.rules?.kantoStories);
export const usesIndigoC = (config) => config?.rules?.kantoStories === 'abc1';
// …the id Indigo C plays for an authored quest (its version), else null — for a spec keyed by a quest's id (the Rocket campaign's
// Lavender chapter: epic-snorlax → epic-snorlax-v2, engine/rocketCampaignEngine.campaignSpec)
const C_VERSION = new Map(INDIGO_C_VERSIONS.map((q) => [q.replaces, q.id]));
export const indigoCVersionOf = (id) => C_VERSION.get(id) ?? null;
// The versions a game plays (in this order: the first that replaces a quest wins — no two versions replace the same one)
export function versionsOf(config) {
  const r = config?.rules;
  if (!r) return [];
  return [
    ...(r.powerPlant === 'v2' ? PT016_QUESTS.v2 : []),
    ...(usesIndigoA(config) ? KANTO_STORIES.a1 : []), // INDIGO B 'ab1' plays A exactly as 'a1'
    ...(usesIndigoC(config) ? INDIGO_C_VERSIONS : []), // R27 INDIGO C 'abc1': three more (none replaces a quest A or the legends replace)
    ...(usesLegendCatch(config) ? [r.mewtwoLine, r.zapdosLine].flatMap((v) => LEGEND_LINES[v] ?? []) : []), // a legend's version ends in a catch
  ];
}
export const versionIn = (config, id) => versionsOf(config).find((n) => n.replaces === id) ?? null;
export const questIdIn = (config, id) => versionIn(config, id)?.id ?? id;
