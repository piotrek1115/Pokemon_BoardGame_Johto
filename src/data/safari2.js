// SAFARI ZONE 2 (R26; rules.safari2 's2', a DEV pilot, OFF in every set; ?dev=safari2 — docs/design/SAFARI2.md): the data of
// „🎟️ Wycieczka po Safari” — an opt-in trip into the Safari Zone. Every number here is a PROPOZYCJA (Piotr decides).
//   place      where the trip happens (the Safari Zone's own Pokémon: data/pools.js, the place's local pool)
//   gates      where the ticket is sold: Fuchsia City (the gate — the ticket walks you in through it) and the Safari Zone itself
//   fee        the ticket's money (+ 1 action)
//   balls      Safari Balls for the trip — the trip's own balls: never in the bag, never traded, sold, stolen or kept after it
//   steps      the trip's Explores (free: the ticket paid the action) — each finds one wild Pokémon of the Safari Zone
//   ballSteps  a Safari Ball's Catch Die step (one colour easier, like a Great Ball); the Pokémon is never fought (full HP)
//   escape     the Escape Die after a miss — by the Pokémon's rarity (the rarer, the quicker to run off), never by its HP
//   perTurn    tickets per own turn (one trip a week: no re-entry farming)
export const SAFARI2 = Object.freeze({
  s2: Object.freeze({
    place: 'safari-zone',
    gates: Object.freeze(['fuchsia-city', 'safari-zone']),
    fee: 5,
    balls: 5,
    steps: 3,
    ballSteps: 1,
    escape: Object.freeze({ common: 'green', rare: 'yellow', superRare: 'red' }),
    perTurn: 1,
  }),
});
