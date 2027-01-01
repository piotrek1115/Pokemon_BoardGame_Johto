// R26 item 1 — INDIVIDUAL POKÉMON TRAITS (rules.monTraits 't1', a DEV pilot, OFF in every set; ?dev=montraits).
// Docs: docs/design/MON_TRAITS.md; the rules: engine/monTraitEngine.js. Five small traits a caught wild Pokémon may carry —
// ONE each, for good, never growing. None touches a battle's numbers (Combat 2.2 untouched): resting, exploring, catching.
// `pl` / `line`: the table's words (one icon + one word on the card, one sentence on tap); `en`: the engine's log.
// Łowca's sentence names the Pokémon's own types (table/cards.js monTraitLinePl fills `{types}`).
// The NUMBERS are PROPOSALS for the owner (PROPOZYCJA), never approved.
export const MON_TRAIT_DEFS = Object.freeze({
  sleeper: Object.freeze({ id: 'sleeper', icon: '💤', pl: 'Śpioch', en: 'Sleeper', line: 'Gdy odpoczywa, leczy się o 1 ❤ więcej.' }),
  collector: Object.freeze({ id: 'collector', icon: '🎒', pl: 'Zbieracz', en: 'Collector', line: 'W drużynie: gdy Eksploracja nic nie da, znajduje 💰1 (raz na turę).' }),
  tracker: Object.freeze({ id: 'tracker', icon: '🐾', pl: 'Tropiciel', en: 'Tracker', line: 'W drużynie: pierwszy dziki Pokémon z Eksploracji w turze jest rzadszy.' }),
  hunter: Object.freeze({ id: 'hunter', icon: '🎯', pl: 'Łowca', en: 'Hunter', line: 'W drużynie: łatwiej złapiesz Pokémona jego typu ({types}).' }),
  friend: Object.freeze({ id: 'friend', icon: '🤝', pl: 'Przyjaciel', en: 'Friend', line: 'W drużynie: dziki Pokémon raz zostaje, zamiast uciec po nieudanym rzucie.' }),
});
export const MON_TRAITS = Object.freeze(Object.keys(MON_TRAIT_DEFS));

// How rare (PROPOZYCJA): the trait die at a catch — 't1' a d6, a 6 gives a trait (1 in 6); 't1q' (a measurement variant for
// the owner's choice, no token of its own) a d4, a 4 gives one (1 in 4).
export const TRAIT_DIE = Object.freeze({ t1: 6, t1q: 4 });
// Śpioch's extra ❤ on its rest; Zbieracz's 💰; Tropiciel's step on the rarity die; Łowca's Catch Die steps (PROPOZYCJA)
export const TRAIT_NUMBERS = Object.freeze({ restHp: 1, money: 1, rarity: 1, catchSteps: 1 });
