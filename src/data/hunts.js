// Build 3.3 E4 — rare hunts MVP (rules.hunts 'pilot'; docs/BUILD_3_3_SPEC.md §11.2).
// A hunt is a SHARED world event: an exceptional strong (never legendary) Pokémon at
// one place for a limited time. A clue is PERSONAL knowledge: its holder knows the
// place and meets the Pokémon on the first Explore there; without one, the hunt
// shows only its region, and an Explore at the place meets it on a 6 (a hunt die).
// Never a sure catch: the exceptional Pokémon has +HP, ⚡ First Strike, and its
// Catch Die is one step harder. Whoever catches it ends the hunt for everyone.
// CONTENT AND NUMBERS ARE A PROVISIONAL DEV PILOT (3 curated hunts; DEC-10, DEC-30).
export const HUNTS = {
  pilot: [
    { id: 'hunt-arcanine', species: 'arcanine', place: 'route-8', region: ['route-7', 'route-8', 'lavender-town'] },
    { id: 'hunt-gyarados', species: 'gyarados', place: 'route-12', region: ['route-11', 'route-12', 'route-13'] },
    { id: 'hunt-scyther', species: 'scyther', place: 'safari-zone', region: ['fuchsia-city', 'safari-zone', 'route-14'] },
  ],
  // R26 HUNTS 2 (rules.hunts 'h2', ?dev=hunts2; docs/design/HUNTS2.md) — the same three exceptional Pokémon, made realistically
  // discoverable (the pilot's 3-turn windows from weeks 6 / 14 / 22 met 0.06–0.13 per player, 0 caught — F8 measurement):
  //   start     a WORLD announcement to every player at the start of a week once the week AND the table's progress allow it
  //             (`week`, and the leading family player has `badges`) — one hunt at a time, each once, in this order;
  //   window    counted in each player's OWN turns from their first turn after the announcement: `search` turns + the walk
  //             from where they stand (`ceil(moves / 2)`, at most `travelCap`) — a player far away gets the turns to get
  //             there; once, a player standing in the region when their window ends gets `extend` more („świeże ślady”);
  //   tracks    an Explore anywhere in the REGION finds its tracks — they tell this player the exact place (a quest's clue tells
  //             it in advance, as in the pilot); an Explore AT the place meets it, at most `meets` times a player;
  //   catch     never awarded: the exceptional Pokémon (+`hpBonus` ❤, ⚡ first strike, one Catch Die step harder — as the pilot)
  //             must be met, battled and caught; whoever catches it ends the hunt for everyone.
  // The family's adventure: an AI seat (controller 'ai') never hunts (huntEngine — passive; aiEngine untouched).
  // EVERY NUMBER IS A PROPOSAL (owner decision; measured in docs/design/hunts2/). A new game copies HUNTS2_RULES into its state
  // (state.hunts.rules — a game keeps the numbers it started with); `config.hunts.h2` (the measurement tool only) may override
  // them — no set and no dev token writes it.
  h2: [
    { id: 'hunt-arcanine', species: 'arcanine', place: 'route-8', region: ['route-7', 'route-8', 'lavender-town'], week: 8, badges: 1 },
    { id: 'hunt-gyarados', species: 'gyarados', place: 'route-12', region: ['route-11', 'route-12', 'route-13'], week: 18, badges: 2 },
    { id: 'hunt-scyther', species: 'scyther', place: 'safari-zone', region: ['fuchsia-city', 'safari-zone', 'route-14'], week: 28, badges: 3 },
  ],
};

export const HUNTS2_RULES = Object.freeze({ search: 4, travelCap: 6, extend: 2, meets: 2, hpBonus: 2 });
