// R27 EGGS — „Jaja Pokémonów” (rules.eggs 'e1', a DEV pilot, OFF in every set; ?dev=eggs). Docs: docs/design/EGGS.md.
// Owner 27.12.2026: „Jaja z pełnym przebiegiem od zdobycia do wyklucia … Każda nowość ma mieć czytelną ścieżkę w zwykłej grze.”
// Every number here is a PROPOSAL (conservative defaults), never approved.
//
// The source: the Pokémon Day Care („Przedszkole Pokémonów”) on Route 6 — the board's own Day Care (the quest „Przedszkole na
// Route 6”, data/questBook.js w-route6-daycare, and its picture q-w-route6-daycare: a house, a slide and a sandpit, no people).
// The Day Care couple are never drawn — text only.
//
// The egg list: twelve basic (stage 1) Pokémon of the game's own 129 (data/pokemon.js POKEMON — in every roster), all of them
// wild somewhere in Kanto and all with an evolution ahead (a child's hatchling can grow). Left out on purpose:
//   · legendary / superRare / rare (only `common` basics), Mew and Mewtwo, the 19 never-wild Pokémon (KANTO151_EXTRA: fossils,
//     Porygon, Lapras is superRare, Snorlax, Ditto, the Hitmons, Mr. Mime, Jynx, the Dratini line, the three birds)
//   · Eevee (a gift / branching path), Magikarp (its own growth rule), the three Kanto starters (a character's partner) and
//     Pikachu (Ash's partner) — an egg never duplicates a story Pokémon
//   · Caterpie / Weedle / Rattata (everywhere from the first route — no surprise) and the trainer-characters' own starters
//     (Misty's Staryu / Psyduck / Goldeen, Brock's Geodude / Zubat / Onix)
// Lore: Clefairy and Jigglypuff are the Day Care's classic baby lines (Cleffa / Igglybuff come from eggs in the later games);
// the others breed at a Day Care in every game that has one.
export const EGG_SPECIES = Object.freeze([
  'pidgey', 'clefairy', 'jigglypuff', 'oddish', 'bellsprout', 'vulpix',
  'growlithe', 'ponyta', 'poliwag', 'horsea', 'abra', 'cubone',
]);

// What each value of rules.eggs plays (PROPOSALS):
//   place       where the egg is taken: the Day Care on Route 6
//   badges      the mid-game gate: from this many badges (not the first thing a child does; the family bots reach it ~week 16–18 — docs/design/eggs/measure.md)
//   perPlayer   eggs a player may take in one game (one: a special moment, not a farm)
//   hatchTurns  the player's own turns the egg rides in the bag — counted at the start of each own turn; on the last one it
//               hatches. Turns (not fields walked): the same with Fly, Surf, the ferry and the bicycle, and readable as
//               „a few of your turns”. Stages for the picture (no numbers for the child): 'whole' → 'cracks' → 'soon'
//   actions     what taking it costs (one action of the turn)
//   species     the list (above); one is rolled AT THE TAKING on the game's own stream `${seed}:eggs` — replay- and
//               online-safe, every other stream unchanged
export const EGG_RULES = Object.freeze({
  e1: Object.freeze({
    place: 'route-6',
    badges: 2,
    perPlayer: 1,
    hatchTurns: 4,
    actions: 1,
    species: EGG_SPECIES,
  }),
  // JOHTO FIRST PLAYABLE (27.12, the Johto DEV campaign — data/johto/campaign.js sets it; no token of its own): the Mystery Egg
  // of the Johto games — Mr. Pokémon found it, Professor Elm's aide hands it over in Violet City once the player has the Zephyr
  // Badge; Togepi hatches (→ Togetic through Growth, data/johto/species.js). PROPOSALS like e1's numbers.
  j1: Object.freeze({
    place: 'johto-violet-city',
    badges: 1,
    perPlayer: 1,
    hatchTurns: 4,
    actions: 1,
    species: Object.freeze(['togepi']),
    giver: 'elm',
  }),
});
