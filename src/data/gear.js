// R26 item 2 — EQUIPMENT („Wyposażenie”; rules.gear 'g1', a DEV pilot, OFF in every set; ?dev=gear). Docs: docs/design/GEAR.md.
// Owner 12.12: „lightweight held gear, one slot per Pokémon, no stacking, Combat 2.2 untouched”; 26.12: „zacznij od jednego
// slotu i prostego efektu ochronnego, który da się wyjaśnić przy stole jednym zdaniem”. Every number here is a PROPOSAL.
//
// ONE slot per Pokémon: a Pokémon holds at most one piece. A piece is held, NOT used up. The one piece of v1:
//   shield 🛡️ „Tarcza” — „pierwszy cios w tego Pokémona w każdej walce zadaje o 1 ❤ mniej”. At the start of EVERY battle
//          against the game (a wild Pokémon, a trainer, Team Rocket, a gym, the League, a quest's battle) each team Pokémon
//          holding one gets the arena's own guard token `encounter.guard[uid] = 1` — Combat 2.2 / 2.3 / 2.3 d2 read and take
//          it on the next attack on that Pokémon (combatEngine strikeWithMove / strikeWithMove23, combatC23d) — so the code
//          of combat is untouched (engine/gearEngine.js armGear). Never in a duel between players (state.pvp has its own arena).
// No X Attack in v1 (the owner's one protective effect first; 2.2 has no attack token — it would need Combat changed).
export const GEAR = Object.freeze({
  shield: Object.freeze({ id: 'shield', icon: '🛡️', name: 'Shield', pl: 'Tarcza', price: 8, reduce: 1 }),
});
export const GEAR_IDS = Object.freeze(Object.keys(GEAR));

// What each value of rules.gear plays (PROPOSALS):
//   kinds        the gear of this game
//   combatMoves  the Combat MVP's arena it needs (its guard token) — every family set has it; ?dev=gear turns it on without
//   shop         where it is sold: Celadon's Poké Stop shop (the Department Store — the big shop of Kanto, like the TMs)
//   maxOwned     how many pieces ONE player may have at a time — in the bag + held (team, Box, a Research Job); buying and the
//                reward stop there (nothing ever moves a piece to another player: a traded Pokémon leaves its piece behind)
//   reward       the second source: a battle with Team Rocket WON by a human player gives one into the bag — `perPlayer` times a
//                game, only below maxOwned. No die, no draw: the same game always gives the same.
export const GEAR_RULES = Object.freeze({
  g1: Object.freeze({
    kinds: Object.freeze(['shield']),
    combatMoves: 'mvp1',
    shop: Object.freeze({ place: 'celadon-city', kinds: Object.freeze(['shield']) }),
    maxOwned: 2,
    reward: Object.freeze({ result: 'rocketWon', kind: 'shield', perPlayer: 1 }),
  }),
});
