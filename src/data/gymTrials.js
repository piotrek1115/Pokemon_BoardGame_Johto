// Build 3.3 E5 — randomized Gym Trials, a PILOT for three existing gyms (rules.gymTrials
// 'pilot'; docs/BUILD_3_3_SPEC.md §13.7.4). DESIGN DIRECTION APPROVED; the mix, the
// content and every number are NOT — this is reversible DEV content.
// At game creation each pilot gym draws ONCE (its own stream, state.trialRng) a mode:
//   open    — no trial: the gym is open as before;
//   short   — one small local goal;
//   special — a thematic pair of goals.
// A trial is a quest-book entry (the same engine — engine/questBookEngine.js) with
// repeat 'never', no mission slot, no reward: completing it is the gym's credential
// (gymEngine.gymUnlock 'trial', monotone). Knowledge is per player: a player learns a
// gym's trial on first arriving in its city (a start city counts). Every goal has a
// guaranteed path — a signature species of a reachable land place (the guarantee meets
// one within 3 Explores), an Explore, or a quest challenge that is always there; never
// a rare spawn, an event or a Rocket plot. The other three gyms keep open access.
export const GYM_TRIALS = {
  pilot: {
    pewter: {
      short: [{ id: 'trial-pewter-rock', gym: 'pewter', giver: 'gym', repeat: 'never', stages: [{ objectives: [{ kind: 'catch', types: ['rock', 'ground'], count: 1 }] }], reward: [] }],
      special: [{
        id: 'trial-pewter-mtmoon', gym: 'pewter', giver: 'gym', repeat: 'never', reward: [],
        stages: [{ objectives: [{ kind: 'explore', place: 'mt-moon', times: 1 }, { kind: 'challenge', place: 'mt-moon', name: 'Super Nerd', archetype: 'scientist', teams: [['geodude'], ['geodude', 'zubat'], ['graveler', 'golbat']] }] }],
      }],
    },
    cerulean: {
      short: [{ id: 'trial-cerulean-water', gym: 'cerulean', giver: 'gym', repeat: 'never', stages: [{ objectives: [{ kind: 'catch', types: ['water'], count: 1 }] }], reward: [] }],
      special: [{
        id: 'trial-cerulean-show', gym: 'cerulean', giver: 'gym', repeat: 'never', reward: [],
        stages: [{ objectives: [{ kind: 'explore', place: 'route-24', times: 1 }, { kind: 'challenge', place: 'cerulean-city', name: 'Sisters Show', archetype: 'swimmer', teams: [['goldeen'], ['staryu', 'horsea'], ['seaking', 'starmie']] }] }],
      }],
    },
    vermilion: {
      short: [{ id: 'trial-vermilion-route11', gym: 'vermilion', giver: 'gym', repeat: 'never', stages: [{ objectives: [{ kind: 'explore', place: 'route-11', times: 1 }] }], reward: [] }],
      special: [{
        id: 'trial-vermilion-spark', gym: 'vermilion', giver: 'gym', repeat: 'never', reward: [],
        stages: [{ objectives: [{ kind: 'catch', types: ['electric'], count: 1 }, { kind: 'challenge', place: 'route-11', name: 'Engineer', archetype: 'scientist', teams: [['voltorb'], ['magnemite', 'voltorb'], ['electrode', 'magneton']] }] }],
      }],
    },
  },
};

export const ALL_TRIALS = Object.values(GYM_TRIALS.pilot).flatMap((g) => [...g.short, ...g.special]);

// R26 (owner order 12.12 „lekkie próby sal … we wszystkich ośmiu salach”; rules.gymTrials 'light', ?dev=trialsl — a DEV variant,
// OFF in every set): the LIGHTER trial of EVERY gym of the game. Still ONE trial in a game (F8's oneShort), but drawn among all
// the game's gyms (8 with gymSet 'kanto8'), each with ONE short step a family can do BEFORE arriving: „show a Pokémon of the
// gym's type” — met by such a Pokémon already in the team (questBookEngine.trialShown) or by catching one (a signature species
// of a land place: the guarantee meets one within 3 Explores — tests/trialsl.test.js walks all eight) — or Vermilion's Explore
// of Route 11 next door (F8's short trial, kept). Pewter / Cerulean / Vermilion keep the pilot's own short trials (the same
// definitions, so an old game's trial reads the same); five new ones for the other gyms. CONTENT AND NUMBERS ARE A PROPOSAL.
// The AI never takes a lighter trial: an AI seat's gyms stay open (questBookEngine.trialMissing) — AI v2e is frozen and never
// plans a trial's step.
const lightTrial = (gym, id, types) => Object.freeze({ id, gym, giver: 'gym', repeat: 'never', stages: [{ objectives: [{ kind: 'catch', types, count: 1 }] }], reward: [] });
export const LIGHT_TRIALS = Object.freeze([
  lightTrial('celadon', 'trial-celadon-grass', ['grass']),
  lightTrial('saffron', 'trial-saffron-psychic', ['psychic']),
  lightTrial('fuchsia', 'trial-fuchsia-poison', ['poison']),
  lightTrial('cinnabar', 'trial-cinnabar-fire', ['fire']),
  lightTrial('viridian', 'trial-viridian-ground', ['ground']),
]);
GYM_TRIALS.light = Object.freeze({
  pewter: GYM_TRIALS.pilot.pewter.short[0], // Pokaż Pokémona typu Kamienny lub Ziemny (Pewter City: Geodude, Onix)
  cerulean: GYM_TRIALS.pilot.cerulean.short[0], // Pokaż Pokémona typu Wodny (Cerulean City: Psyduck, Goldeen)
  vermilion: GYM_TRIALS.pilot.vermilion.short[0], // Eksploruj Route 11 (obok Vermilion)
  ...Object.fromEntries(LIGHT_TRIALS.map((t) => [t.gym, t])), // Celadon Trawiasty (Route 7: Oddish) · Saffron Psychiczny (Saffron City: Abra) · Fuchsia Trujący (Fuchsia City: Koffing) · Cinnabar Ognisty (Cinnabar Island: Ponyta, Vulpix) · Viridian Ziemny (Route 4: Sandshrew, Diglett's Cave)
});
