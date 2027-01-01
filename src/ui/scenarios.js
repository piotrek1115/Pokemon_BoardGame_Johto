// One Kanto day 14.10 — DEV TEST SCENARIOS for the evening playtest (ChatGPT canonical full-day handoff, „Evening
// preparation”). FIXTURES, not saves and not rules: each builds a NEW game of the evening ruleset (applyAdventure)
// and puts the table in one test situation. The table opens one only from a developer URL (`table.html?scenario=D`)
// and keeps it in its OWN save keys (scenarioStorage: kanto.table.scenario.<X>.v2 …) — the family's game slot is
// never read or written; `&fresh` builds it again. Nothing here is reachable from the game's menus.
//   A  a normal start — two players, the evening ruleset
//   B  a rumour heard and its quest taken (Ash: the Lost Parcel, at Viridian)
//   C  the Scyther expedition at its encounter step (Ash in the Safari Zone)
//   D  two players at one Poké Stop (Pewter), ready to trade
//   E  two players at one place (Route 2), ready for a friendly duel
//   F  one step from the first achievement (Ash in Cerulean, 9 places visited — any new place next door: EXPLORER)
//   G  fishing (dev-1410b): Ash on Route 6 with the sailor's quest and two Water Pokémon — into Vermilion →
//      collect the reward (the Old Rod) → „🎣 Łów” there (the sea)
//   H  bonus 2 (dev-1410c): Ash on Route 2 — an Eevee READY to evolve and a Water, Thunder and Fire Stone (pick the
//      form in the Pokémon's card), Pikachu in the lead with „✨ Piorun” in the next battle; the 👤 card shows Ash's trait
// PLAYTEST_008 preparation (ChatGPT morning review 15.10 §10–11) — one situation per thing to check on the iPad:
//   I  the Scyther expedition from the start: the rumour heard, Ash in Fuchsia, nothing taken yet (take → the warden
//      → the trail → the encounter → again after a miss → caught)
//   J  ⚡ First Strike: the Power Plant quest taken, Ash there with two badges — the Engineer's team is Electrode ⚡ +
//      Magneton („⚔️ Wyzwanie” → the arena first, then ⚡)
//   K  a KO: a wild Raticate already out, Ash's lead Magikarp at 1 ❤, Pidgey and Rattata healthy (the pick after the KO)
//   L  type +/−: both in Pewter — Ash's Squirtle for Brock's gym, Misty's Charmander for a duel, Sandshrew for Team
//      Rocket at Mt. Moon (its plot revealed: exploring Mt. Moon finds only them), trainers on Route 3
//   M  an important notice: Ash in Viridian with no action left, the Lost Parcel rumour open but not heard — „Koniec”
//      for Ash and Misty, and Ash's next turn starts with „ROZUMIEM”
//   N  the Trainer Journal: the Scyther expedition and Oak's water research taken, Bill's rumour heard (the slot is full —
//      the Journal says why), Ash at Bill's cottage (its next step: Route 25)
//   O  the HUD's activity cards from three systems (ChatGPT review 15.10, P1): Ash in Fuchsia — the Scyther
//      expedition (its warden here: an action now), „Iskra w Vermilion” done (its reward waits in Vermilion), the mission
//      card „Dwóch nowych przyjaciół” started (1/2), and two more taken (not shown: three at most)
// PLAYTEST_009 (night shift 15.10 — the family's Combat MVP feedback, one situation per fix to check):
//   Q  O's three activity cards + a Team Rocket plot on the map: the cards and the Rocket card never cover each other
//      (PT009-09); the cards' pictures 3 : 4 (PT009-01); a card → its Journal card → ✕ / Escape / the map (PT009-02)
//   R  an event with a choice on the table (the Lost backpack, Route 1): the card art left, the text and the choices
//      right (PT009-03); the player popup's missions → the Journal (PT009-08)
//   S  Ash in Pewter's Poké Stop with money and two actions: in the dev-1610 set (`&dev=1610`) entering the Sklep,
//      looking and leaving cost nothing; the first purchase pays its one action (PT009-06); older sets: as before
// COMBAT 2.1 (Piotr 16.10 — open with `&dev=c21` / `&dev=c21b` or in the dev-1610-c21 / dev-1610-c21b package):
//   T  Ash's Pikachu poisoned at 2 ❤ (an Antidote in the bag), no action left: „Koniec” for Ash and Misty → Ash's turn
//      starts with „Pikachu traci 1 HP od trucizny!” (ROZUMIEM); the ☠️ on the card / the widget; the Antidote cures it
//   U  a wild Pidgeotto poisoned at 1 ❤: „Zmiana” → it strikes back → its poison roll (1–2) knocks it out — the battle's
//      own end („zemdlał od trucizny”)
// PLAYTEST_016 (26.10 night — the family's Build 3.10 game; DEV pilots from the URL, e.g. `&dev=fam310,catchguard`):
//   V  the Safari poachers (Team Rocket: no catching) and Ash's Scyther expedition at its encounter step in the Safari
//      Zone — 3.10: the encounter starts, the balls say why they are off; catchguard: the encounter waits, „Wyzwij”
//   W  Team Rocket's fossil thieves at Mt. Moon, Ash on Route 3, Misty in Mt. Moon — 3.10: walk through; rocketentry: a
//      battle on entry (Ash) and at Misty's turn start (she stood there when Rocket came)
//   P  the Combat MVP (its package, dev-1510-combat): Ash's Pikachu (Fala elektryczna — paraliż), Bulbasaur (Trujący pył,
//      Liście brzytwy), Charmander (Żar — oparzenie) against a wild Pidgeotto that knows a Special and a Powerful
// Positions, teams and quest stages are SET (a fixture); everything afterwards is the real game.
import { CONFIG } from '../config.js';
import { createGame, createPokemonInstance } from '../engine/gameState.js';
import { dispatch } from '../engine/turnEngine.js';
import { appearWild } from '../engine/encounterEngine.js';
import { recordQuestEvent } from '../engine/questEngine.js';
import { debugSetPlot } from '../engine/rocketEngine.js';
import { getSpecies } from '../data/pokemon.js';
import { applyAdventure, applyDevPilots } from './setup.js';
import { growthEdge } from '../engine/growthEngine.js';
import { onChampion } from '../engine/endgameEngine.js';
import { setWorldFlag } from '../engine/incidentEngine.js';
import { openChapter } from '../engine/rocketCampaignEngine.js';
import { bookQuest, takeQuest, worldFromWeek } from '../engine/questBookEngine.js';
import { mewMoment } from '../engine/mewEngine.js';
import { POKEMON } from '../data/pokemon.js';
import { eggSpec } from '../engine/eggEngine.js'; // R27 EGGS (scenario EGG)
import { canStep, legalMoves } from '../engine/graphEngine.js';
import { npcPlace, npcPlaces } from '../engine/npcEngine.js'; // LIVING NPCs (scenario NPC)

export const SCENARIOS = {
  A: 'Normalny start',
  B: 'Plotka usłyszana + aktywna misja',
  C: 'Wyprawa: Scyther',
  D: 'Dwóch graczy w Poké Stopie — wymiana',
  E: 'Dwóch graczy w jednym miejscu — pojedynek',
  F: 'Krok od pierwszego osiągnięcia',
  G: 'Stara wędka i łowienie',
  H: 'Eevee, ruch specjalny i cecha postaci',
  I: 'Wyprawa Scyther od początku',
  J: '⚡ Szybkie wejście (Elektrownia)',
  K: 'KO — kto walczy dalej?',
  L: 'Przewaga typów: sala, pojedynek, Team Rocket',
  M: 'Plotka — ważny komunikat (ROZUMIEM)',
  N: 'Dziennik Trenera',
  O: 'Kafelki obok profilu: trzy rodzaje zadań',
  P: 'Ataki i statusy (Combat MVP)',
  Q: 'PT009: kafelki zadań i Team Rocket',
  R: 'PT009: wydarzenie (obrazek po lewej)',
  S: 'PT009: sklep — oglądanie bez akcji',
  T: 'Combat 2.1: trucizna po walce',
  U: 'Combat 2.1: KO od trucizny w walce',
  V: 'PT016: Safari — Team Rocket blokuje łapanie (Scyther)',
  W: 'PT016: Team Rocket w Mt. Moon — wejście',
  // 12.11 (iPad QA of the DEV pilots — open with ?dev=fam311,fly,surf,bag,tm,evomove&scenario=X … Z)
  X: 'TM: Celadon — sklep z płytami i sala Eriki',
  Y: 'TM: Dojo w Saffron i nowy ruch po ewolucji',
  Z: 'Surf + Lot + Plecak w jednej grze',
  // PLAYTEST_019 PT019-06: the legends' QA — open with ?dev=fam311,mewtwo6,articuno1,moltres1&scenario=L1 … L4 (the lines'
  // own pilots, OFF in every set; their thresholds unchanged). Without the pilots: the plain place and badges
  L1: 'Legendy: Mewtwo — Cinnabar, 5 odznak (linia od 5, spotkanie od 6)',
  L2: 'Legendy: Mewtwo — Cinnabar, 6 odznak (cała linia)',
  L3: 'Legendy: Articuno — Fuchsia, 6 odznak (cała linia)',
  L4: 'Legendy: Moltres — Cinnabar, 8 odznak (cała linia)',
  // PLAYTEST_021: Zapdos as every fam311 game has it (legendStory v3: the line from 3 badges or week 8, Cerulean → Power
  // Plant, Ultra Ball only) — no extra pilot; and the end of a game with points (rules.victory, set by the scenario)
  L5: 'Legendy: Zapdos — Cerulean, 3 odznaki (cała linia, Ultra Ball)',
  K1: 'Punkty: Mistrz Kanto — ostatni tydzień (Ash jest Mistrzem, Misty kończy tydzień)',
  K2: 'Punkty: Wielka Przygoda — ostatni tydzień (Ash jest Mistrzem, Misty ma więcej punktów)',
  // SNORLAX-1 (18.11): the Sleeping Snorlax — the pilot `snorlax` is turned on for these two when the address lacks it
  SN1: 'Snorlax: Ash z Poké Flute na trasie 13 — krok na trasę 12 budzi Snorlaxa',
  SN2: 'Snorlax: obudzony — Ash na trasie 12 może go spotkać i złapać',
  // BIKE-1 (18.11 owner GO): the bicycle — the pilot `bike` is turned on for these when the address lacks it
  BK1: 'Rower: Ash z rowerem w Saffron — 4 szlaki rowerowe (Cerulean, Vermilion, Celadon, Lavender)',
  BK2: 'Rower: Ash z rowerem na Route 16 — zjazd Cycling Road do Route 18; Misty w Vermilion bierze kupon',
  // BIKE V2 (22.11 ChatGPT GO): 3 pola za 2 akcje — the pilot `bike2` is turned on for these when the address lacks it
  BV1: 'Rower V2: Ash z rowerem w Celadon — 4 przejazdy (Fuchsia zjazdem Cycling Road); Misty w Vermilion z 1 odznaką bierze „Pojedynek w Fan Clubie”',
  BV2: 'Rower V2: Ash z rowerem w Vermilion — Team Rocket na Route 6 zatrzyma przejazd (podgląd pokazuje 🎈)',
  // CUT-1 (18.11 owner GO): HM Cut — the pilot `cut` is turned on for these when the address lacks it
  CT1: 'Cut: Ash z HM Cut, Cascade Badge i Oddishem w Cerulean — krzaczek do ścięcia',
  CT2: 'Cut: Ash w Vermilion bez HM i bez odznaki — misja „Kapitan statku” i powód, czemu jeszcze nie zetnie',
  // CUT2 (23.11, ChatGPT B1): teaching Cut — the pilot `cut2` is turned on when the address lacks it
  CU1: 'Cut2: Ash z HM Cut i Cascade Badge w Cerulean — nikt nie umie ciąć; naucz Scythera w Plecaku, potem zetnij krzaczek',
  // ROCKET-2 R1.1 (18.11 owner GO): Celadon under Team Rocket — the pilot `rocketcampaign` (RC2: the shop variant `rocketcampaigns`) is turned on when the address lacks it
  RC1: 'Rocket: Celadon pod kontrolą Team Rocket — Ash w Celadon bierze misję i walczy w Game Corner (sklep działa)',
  RC2: 'Rocket (wariant): Celadon pod kontrolą — sklep zamknięty, leczenie działa',
  // ROCKET-2 R1.2 (21.11): Mt. Moon (`rocketcampaign2`); the gift R-4 (`rocketgift`)
  RC3: 'Rocket R1.2: Mt. Moon pod kontrolą — Ash w Mt. Moon z misją „Kamień Księżycowy”, walka ze złodziejami uwalnia jaskinię',
  RC4: 'Rocket (prezent R-4): Celadon uwolnione — Misty o krok od miasta dostanie Poké Ball przy pierwszej wizycie',
  // PLAYTEST_022 set B (21.11): every new mechanic together — the pilots of set B are turned on when the address lacks them
  P22: 'PT022 pełny: Ash w Saffron z rowerem, HM Cut i Oddishem — szlak do Celadon (pod kontrolą Rocket), krzaczek, misja Rocket; Snorlax śpi',
  // UX-2311 (23.11, the Journal and the preview-first quest taking): open with the family set + `ux` (?dev=…,ux&scenario=UJ)
  // FERRY-1 (01.12): the S.S. Anne — the pilot `ferry` is turned on for these when the address lacks it
  FE1: 'Prom: Ash z biletem S.S. Ticket w Vermilion (3 odznaki, bez Soul Badge) — rejs do Fuchsii; na Cinnabar jeszcze nie; Misty w Bill’s Cottage bierze misję „Bilet na S.S. Anne”',
  FE2: 'Prom: Ash z biletem i Soul Badge w Vermilion — rejs do Fuchsii albo na Cinnabar (sala Blaine’a)',
  // JOHTO-02 (27.12): the Johto DEV campaign, batch 1 — the pilot `johto` is turned on when the address lacks it; the
  // reference is the family set: open with ?dev=fam311,johto&scenario=JO1 / JO2 (docs/johto/POKEDEX_BATCH1.md)
  JO1: 'Johto: New Bark — Ash (Cyndaquil) i Misty (Totodile) zaczynają; Route 29 obok, Falkner w Violet',
  JO2: 'Johto: Violet — Stal i Mrok (Magnemite, Murkrow), Golbat gotowy na Crobata, Togepi z jajka gotowy na Togetic; sala Falknera',
  JO3: 'Johto: jajo od Elma — Ash z odznaką Falknera w Violet bierze jajo; jajo Misty wykluje się na początku jej następnej tury (Togepi)',
  // JOHTO batch 2 (docs/johto/POKEDEX_BATCH2.md): a new Johto game plays 'b2' (Violet → Azalea → Goldenrod) — the same pilot
  JO4: 'Johto: Azalea — Ash i Misty z odznaką Falknera przed salą Bugsy’ego (Robak); Geodude z Union Cave, Natu z Ruin Alph, Las Ilex obok',
  JO5: 'Johto: Goldenrod — Ash i Misty z dwiema odznakami przed salą Whitney (Normalny: Clefairy, Miltank); Route 34 i Las Ilex za nimi, z HM Cut (drzewo już ścięte)',
  UJ: 'Dziennik UX-2311: Ash w Vermilion (tydzień 4) — 2 przygody i 2 karty misji, plotki (kurier tutaj, Scyther w Fuchsii), tablica zleceń, zlecenie w terenie na Route 11, HM Cut u kapitana',
  P26: 'PT026 na iPada: Ash i Misty w Fuchsii — bilet na Safari, 🛡️ Tarcza w plecaku Asha, wymiana, walka, zapis i wznowienie',
  // PT026 FINAL (Piotr 27.12 „osobne podglądy późnych mechanik, których możemy nie spotkać podczas jednej partii”): each turns
  // its own pilot on by itself (like SN / BK), so the link works with or without the final set
  PH: 'Podgląd: Polowanie — tydzień Arcanine’a: ogłoszenie i 🎯 na Route 7 · Route 8 · Lavender; Ash w Saffron (Eksploracja w tym rejonie daje trop)',
  PT: 'Podgląd: lżejsza próba sali — Ash z Psyduckiem na Route 4: wejście do Cerulean zalicza próbę („pokaż Pokémona wodnego”)',
  PM1: 'Podgląd: Mew — Ash z 8 odznakami na Cinnabar: w księdze „Mit o Mew”, Eksploracja znajduje stary dziennik',
  PM2: 'Podgląd: Mew w Vermilion — Profesor Oak przeczytał dziennik: spotkanie z Mew (tylko Ultra Ball)',
  PC: 'Podgląd: cechy Pokémonów — Ash na Route 2: dwa Pokémony z cechą (✨), każdy złapany może dostać kolejną (kostka cechy)',
  // R27 EGGS (27.12): the pilot `eggs` is turned on when the address lacks it
  EGG: 'Jaja: Ash z 2 odznakami w Przedszkolu na trasie 6 bierze jajo; jajo Misty wykluje się na początku jej następnej tury',
  // R27 INDIGO C (27.12): the remaining anime adventures — the pilot `indigoc` is turned on when the address lacks it
  INDC: 'Przygody z Ligi Indygo C: Ash w Vermilion (2 odznaki) — „Lot Butterfree” do odebrania, „Bal na S.S. Anne” i „Wygrać bez kamienia” do wzięcia; Misty na Route 1 przed walką ze „Stadem Spearow”',
  // LIVING NPCs (27.12): the pilot `npcs` is turned on for it when the address lacks it
  NPC: 'Żyjący NPC: kto zaczyna — krok od Wędkarza Neda (ze Squirtle’em: dostanie Poké Balla), drugi gracz u Łapacza robaków Ricka (jego tura: szybka walka); żetony wędrowców na mapie',
};
// the first gyms, in the order of the eight (Kanto's)
const BADGES = ['pewter', 'cerulean', 'vermilion', 'celadon', 'fuchsia', 'saffron', 'cinnabar', 'viridian'];

const team = (s, ids) => ids.map((id) => createPokemonInstance(s, id));
const must = (s, action) => {
  const r = dispatch(s, action);
  if (!r.ok) throw new Error(`scenario: ${action.type} — ${r.error}`);
};
// a rumour open from week 1 and heard by the player (the fixture moves only that opportunity's weeks)
function hearNow(s, player, id) {
  const e = s.rumours.schedule.find((x) => x.id === id);
  if (!e) throw new Error(`scenario: rumour ${id} is not in this game`);
  const span = e.closes - e.appears;
  Object.assign(e, { appears: 1, closes: 1 + span });
  player.rumours.heard[id] = { week: s.turn.round, from: 'pokeStop' };
}

// LIVING NPCs (scenario NPC): a place one step from `place` the player can walk back from, where no travelling trainer stands
// (null: none — a place reached only by water)
function nextTo(s, player, place, taken) {
  const was = player.location;
  player.location = place;
  const near = legalMoves(s, player).filter((id) => !taken.has(id));
  player.location = was;
  return near.find((id) => canStep(s, player, id, place)) ?? null;
}

// The scenario tab's storage: the table's save keys (kanto.table.v1 / v2 and their backups) become the scenario's
// own keys; anything else (this device's picture crops) passes through unchanged.
export function scenarioStorage(storage, id) {
  const own = (key) => (/^kanto\.table\.v/.test(key) ? `kanto.table.scenario.${id}.${key.slice('kanto.table.'.length)}` : key);
  return {
    getItem: (key) => storage.getItem(own(key)),
    setItem: (key, value) => storage.setItem(own(key), value),
    removeItem: (key) => storage.removeItem(own(key)),
  };
}

export function buildScenario(id, seed = `SCENARIO-${id}`, options = [], pilots = []) {
  if (!SCENARIOS[id]) throw new Error(`Unknown scenario ${id}`);
  const snorlax = /^SN\d$/.test(id) && !pilots.some((x) => x === 'snorlax' || x === 'snorlaxa') ? ['snorlax'] : []; // SNORLAX-1 QA
  const bike = /^BK\d$/.test(id) && !pilots.includes('bike') ? ['bike'] : /^BV\d$/.test(id) && !pilots.includes('bike2') ? ['bike2'] : []; // BIKE-1 QA; BIKE V2 QA
  const cut = /^CT\d$/.test(id) && !pilots.includes('cut') ? ['cut'] : /^CU\d$/.test(id) && !pilots.includes('cut2') ? ['cut2'] : []; // CUT-1 QA; CUT2 QA
  const ferry = /^FE\d$/.test(id) && !pilots.includes('ferry') ? ['ferry'] : []; // FERRY-1 QA
  const johto = /^JO\d$/.test(id) && !pilots.includes('johto') ? ['johto'] : []; // JOHTO-02 QA
  const preview = ({ PH: ['hunts2'], PT: ['trialsl'], PM1: ['mew'], PM2: ['mew'], PC: ['montraits'] }[id] ?? []).filter((x) => !pilots.includes(x)); // PT026 FINAL previews
  const eggs = id === 'EGG' && !pilots.includes('eggs') ? ['eggs'] : []; // R27 EGGS QA
  const indigoC = id === 'INDC' && !pilots.includes('indigoc') ? ['indigoc'] : []; // R27 INDIGO C QA
  const npcs = id === 'NPC' && !pilots.includes('npcs') ? ['npcs'] : []; // LIVING NPCs QA
  const p22 = id === 'P22' ? ['snorlax', 'obtain151', 'bike', 'cut', 'rocketcampaign'].filter((x) => !pilots.includes(x)) : []; // PLAYTEST_022 set B QA
  const campaign = /^RC\d$/.test(id) && !pilots.some((x) => /^rocketcampaign/.test(x)) ? ({ RC2: ['rocketcampaigns'], RC3: ['rocketcampaign2', 'kantoa', 'worldquests'], RC4: ['rocketcampaign', 'rocketgift'] }[id] ?? ['rocketcampaign']) : []; // ROCKET-2 QA (R1.1, R1.2, R-4)
  const config = applyDevPilots(applyAdventure(structuredClone(CONFIG), options), [...pilots, ...snorlax, ...bike, ...cut, ...campaign, ...p22, ...ferry, ...preview, ...eggs, ...indigoC, ...npcs, ...johto]); // the package's set (the Combat MVP package: 'combat'); PT016: the URL's DEV pilots too
  config.dice.mode = 'playerDice';
  const s = createGame({ seed, players: [{ character: 'ash', controller: 'human' }, { character: 'misty', controller: 'human' }], config });
  const [ash, misty] = s.players;
  if (id === 'B') {
    hearNow(s, ash, 'opp-parcel');
    ash.location = 'viridian-city';
    must(s, { type: 'takeQuest', quest: 'viridian-parcel' });
  } else if (id === 'C' || id === 'V') {
    hearNow(s, ash, 'opp-scyther');
    ash.location = 'fuchsia-city';
    ash.team = team(s, ['pikachu', 'pidgeotto', 'ivysaur']);
    ash.pokeballs = 5;
    must(s, { type: 'takeQuest', quest: 'safari-scyther' });
    const a = ash.questBook.active.find((x) => x.questId === 'safari-scyther');
    a.stage = 2; // the warden beaten and the trail found: the encounter step
    a.progress = {};
    ash.location = 'safari-zone';
    if (id === 'V') debugSetPlot(s, 'safari-poachers'); // PT016-01: Team Rocket's net over the Safari's grass
  } else if (id === 'D') {
    ash.team = team(s, ['pikachu', 'pidgey', 'rattata']);
    misty.team = team(s, ['staryu', 'psyduck', 'goldeen']);
    misty.reserve = team(s, ['horsea']);
    for (const p of s.players) p.location = 'pewter-city';
  } else if (id === 'E') {
    ash.team = team(s, ['pikachu', 'pidgey']);
    misty.team = team(s, ['staryu', 'psyduck']);
    for (const p of s.players) p.location = 'route-2';
  } else if (id === 'F') {
    ash.location = 'cerulean-city';
    ash.visited = ['pallet-town', 'route-1', 'viridian-city', 'route-2', 'pewter-city', 'route-3', 'mt-moon', 'route-4', 'cerulean-city'];
  } else if (id === 'G') {
    ash.location = 'cerulean-city';
    must(s, { type: 'takeQuest', quest: 'sailor-water-show' });
    ash.team = team(s, ['pikachu', 'staryu', 'psyduck']);
    ash.pokeballs = 5;
    ash.location = 'route-6';
  } else if (id === 'H') {
    const eevee = createPokemonInstance(s, 'eevee');
    eevee.growth = 99; // READY (capped to its threshold on the card)
    ash.team = [team(s, ['pikachu'])[0], eevee, team(s, ['pidgey'])[0]];
    Object.assign(ash.items, { waterstone: 1, thunderstone: 1, firestone: 1 });
    ash.location = 'route-2';
  } else if (id === 'I') {
    hearNow(s, ash, 'opp-scyther');
    ash.team = team(s, ['pikachu', 'pidgeotto', 'ivysaur']);
    ash.pokeballs = 5;
    ash.location = 'fuchsia-city';
  } else if (id === 'J') {
    hearNow(s, ash, 'opp-power-plant');
    ash.badges = ['boulder', 'cascade']; // a quest trainer's team grows with the badges: two → his strongest
    ash.team = team(s, ['pikachu', 'pidgeotto', 'ivysaur']);
    ash.location = 'power-plant';
    must(s, { type: 'takeQuest', quest: 'power-plant-fault' });
    s.turn.actionsRemaining = Math.max(s.turn.actionsRemaining, 1);
  } else if (id === 'K') {
    ash.team = team(s, ['magikarp', 'pidgey', 'rattata']);
    ash.team[0].hp = 1;
    ash.location = 'route-1';
    appearWild(s, getSpecies('raticate'), 'grass'); // the engine's own „a wild … appears”
  } else if (id === 'L') {
    ash.team = team(s, ['squirtle', 'sandshrew', 'pikachu']);
    misty.team = team(s, ['charmander', 'goldeen']);
    ash.pokeballs = 5;
    for (const p of s.players) p.location = 'pewter-city';
    debugSetPlot(s, 'fossil-thieves');
  } else if (id === 'M') {
    const e = s.rumours.schedule.find((x) => x.id === 'opp-parcel');
    const span = e.closes - e.appears;
    Object.assign(e, { appears: 1, closes: 1 + span });
    ash.rumours.lastHeardRound = 0;
    ash.location = 'viridian-city';
    misty.location = 'route-11'; // no Poké Stop, far from Viridian (its rumour reaches 4 steps): Ash hears it, not Misty
    s.turn.actionsRemaining = 0; // „Koniec” ends Ash's turn at once
  } else if (id === 'N') {
    hearNow(s, ash, 'opp-scyther');
    hearNow(s, ash, 'opp-bill');
    ash.team = team(s, ['pikachu', 'pidgeotto', 'ivysaur']);
    ash.location = 'fuchsia-city';
    must(s, { type: 'takeQuest', quest: 'safari-scyther' });
    must(s, { type: 'takeQuest', quest: 'oak-water' });
    ash.location = 'bills-cottage';
    s.turn.actionsRemaining = Math.max(s.turn.actionsRemaining, 1);
  } else if (id === 'P') {
    const [pika, bulba, charm] = team(s, ['pikachu', 'bulbasaur', 'charmander']);
    pika.moves = { special: 'thunderWave', powerful: 'thunderbolt' };
    bulba.moves = { special: 'poisonPowder', powerful: 'razorLeaf' };
    charm.moves = { special: 'ember', powerful: null };
    ash.team = [pika, bulba, charm];
    ash.location = 'route-1';
    const wild = appearWild(s, getSpecies('pidgeotto'), 'grass');
    wild.moves = { special: 'quickAttack', powerful: 'wingAttack' };
  } else if (id === 'S') {
    ash.location = 'pewter-city';
    ash.money = 10;
    s.turn.actionsRemaining = 2;
  } else if (id === 'T') {
    const [pika, rat] = team(s, ['pikachu', 'rattata']);
    pika.hp = 2;
    pika.status = { id: 'poison', ticks: 0 }; // a Combat 2.1 poison that outlived its battle (in an S1 set it simply never ticks)
    ash.team = [pika, rat];
    ash.items.antidote = 1;
    ash.location = 'route-1';
    misty.location = 'route-11';
    s.turn.actionsRemaining = 0;
  } else if (id === 'X') {
    // TM-2: Celadon's shop sells three TMs (💰6) and Erika gives hers with the badge — a team strong enough for her
    ash.team = team(s, ['pikachu', 'charizard', 'pidgeot']);
    ash.location = 'celadon-city';
    ash.money = 20;
    ash.badges = ['pewter', 'cerulean', 'vermilion'];
  } else if (id === 'Y') {
    // TM-2: the Dojo's quest „Trening w Dojo” is taken here; TM-4: Charmander is ready to evolve with no move — the new form
    // offers one (Ewoluuj → „💿 Naucz ruchu”)
    ash.team = team(s, ['charmander', 'golem', 'gyarados']);
    const c = ash.team[0];
    c.moves = { special: null, powerful: null };
    c.growth = growthEdge(c, s.config.rules)?.growth ?? 0;
    ash.location = 'saffron-city';
    ash.badges = ['pewter', 'cerulean', 'vermilion'];
  } else if (id === 'Z') {
    // FLY + SURF + KEY-1 + TM: both HMs, both badges, a bird and a swimmer; two TMs — Vermilion: the sea route S1 to Pallet,
    // a flight to a visited city, the „Plecak” with both HMs (✓) and the discs
    ash.team = team(s, ['pidgeotto', 'lapras', 'pikachu']);
    ash.location = 'vermilion-city';
    ash.badges = ['pewter', 'cerulean', 'vermilion', 'fuchsia'];
    ash.capabilities.canTravelWater = true; // the Soul Badge's grant
    ash.visited = [...new Set([...(ash.visited ?? []), 'pallet-town', 'viridian-city', 'pewter-city', 'cerulean-city', 'celadon-city', 'vermilion-city'])];
    ash.questBook.keyItems.push('hmFly', 'hmSurf');
    if (ash.tms) Object.assign(ash.tms, { tm03: 1, tm09: 1 });
  } else if (['L1', 'L2', 'L3', 'L4', 'L5'].includes(id)) {
    // PT019-06: a strong team, the badges the line asks for, the sea open (Seafoam, Cinnabar), the line's start place
    const n = { L1: 5, L2: 6, L3: 6, L4: 8, L5: 3 }[id];
    ash.team = team(s, ['alakazam', 'gyarados', 'golem', 'arcanine']);
    ash.badges = BADGES.slice(0, n);
    if (id !== 'L5') ash.capabilities.canTravelWater = true; // the Soul Badge's grant (Fuchsia is among the first five)
    ash.location = { L3: 'fuchsia-city', L5: 'cerulean-city' }[id] ?? 'cinnabar-island';
    ash.pokeballs = 5;
    ash.items = { ...(ash.items ?? {}), ultraball: 3 }; // a legend: Ultra Ball only (DEC-01)
    ash.visited = [...new Set([...(ash.visited ?? []), 'fuchsia-city', 'cinnabar-island', 'pallet-town'])];
  } else if (id === 'SN1' || id === 'SN2') {
    // SNORLAX-1: a strong team and balls; SN1 the flute line at its last step (the flute in the bag, one step from Route 12);
    // SN2 Snorlax already awake (the road open), Ash on Route 12
    ash.team = team(s, ['pikachu', 'pidgeotto', 'ivysaur', 'gyarados']);
    ash.pokeballs = 6;
    ash.items = { ...(ash.items ?? {}), superball: 2 };
    ash.badges = BADGES.slice(0, 4);
    misty.location = 'vermilion-city';
    if (id === 'SN1') {
      ash.location = 'lavender-town';
      takeQuest(s, 'epic-snorlax');
      ash.questBook.active.find((a) => a.questId === 'epic-snorlax').stage = 2;
      ash.questBook.keyItems.push('pokeFlute');
      ash.location = 'route-13';
    } else {
      setWorldFlag(s, 'snorlaxAwake');
      ash.location = 'route-12';
    }
  } else if (id === 'BK1' || id === 'BK2') {
    // BIKE-1: the bicycle in the bag (BK1 in Saffron — four trails; BK2 on Route 16 — the downhill); BK2: Misty in Vermilion
    // with three different Pokémon, the Fan Club's quest to take
    ash.team = team(s, ['pikachu', 'pidgeotto', 'ivysaur']);
    ash.badges = BADGES.slice(0, 3);
    ash.questBook.keyItems.push('bicycle');
    ash.location = id === 'BK1' ? 'saffron-city' : 'route-16';
    ash.visited = [...new Set([...(ash.visited ?? []), ash.location])];
    misty.team = team(s, ['staryu', 'goldeen', 'psyduck']);
    misty.location = 'vermilion-city';
  } else if (id === 'BV1' || id === 'BV2') {
    // BIKE V2: the bicycle in the bag — BV1 in Celadon (the downhill to Fuchsia among four rides), Misty in Vermilion with one
    // badge and three different Pokémon (the Fan Club's duel to take); BV2 in Vermilion with Team Rocket's roadblock on Route 6
    ash.team = team(s, ['pikachu', 'pidgeotto', 'ivysaur']);
    ash.badges = BADGES.slice(0, 3);
    ash.questBook.keyItems.push('bicycle');
    ash.location = id === 'BV1' ? 'celadon-city' : 'vermilion-city';
    ash.visited = [...new Set([...(ash.visited ?? []), ash.location])];
    misty.team = team(s, ['staryu', 'goldeen', 'psyduck']);
    misty.badges = BADGES.slice(0, 1);
    misty.location = 'vermilion-city';
    if (id === 'BV2') debugSetPlot(s, 'route6-roadblock');
  } else if (id === 'CT1' || id === 'CT2') {
    // CUT-1: CT1 everything for Cut in Cerulean (the HM, the Cascade Badge, Oddish awake) — its bush waits; CT2 nothing yet,
    // in Vermilion: the captain's quest to take, and the bush there says what is missing
    ash.team = team(s, ['pikachu', 'oddish', 'pidgeotto']);
    if (id === 'CT1') {
      ash.badges = ['pewter', 'cerulean'];
      ash.questBook.keyItems.push('hmCut');
      ash.location = 'cerulean-city';
    } else {
      ash.badges = ['pewter'];
      ash.location = 'vermilion-city';
    }
    misty.location = 'celadon-city';
  } else if (id === 'FE1' || id === 'FE2') {
    // FERRY-1: the S.S. Ticket in the bag, in Vermilion with both actions and money — FE1 with three badges (no Soul Badge:
    // Cinnabar shut, the same as the sea), Misty at Bill's Cottage with the ticket's quest to take; FE2 with five badges, the
    // Soul Badge among them (its water travel), both voyages open
    ash.team = team(s, ['pikachu', 'pidgeotto', 'ivysaur']);
    ash.badges = id === 'FE1' ? BADGES.slice(0, 3) : BADGES.slice(0, 5);
    if (id === 'FE2') ash.capabilities.canTravelWater = true; // the Soul Badge's grant
    ash.questBook.keyItems.push('ssTicket');
    ash.location = 'vermilion-city';
    ash.visited = [...new Set([...(ash.visited ?? []), ash.location])];
    ash.money = Math.max(ash.money, 6);
    misty.team = team(s, ['staryu', 'goldeen', 'psyduck']);
    misty.location = 'bills-cottage';
    s.turn.actionsRemaining = Math.max(s.turn.actionsRemaining, 2);
  } else if (id === 'CU1') {
    // CUT2: everything for Cut but a Pokémon that KNOWS it — Scyther can learn it (Plecak → HM Cut), Pikachu / Pidgeotto cannot
    ash.team = team(s, ['pikachu', 'scyther', 'pidgeotto']);
    ash.badges = ['pewter', 'cerulean'];
    ash.questBook.keyItems.push('hmCut');
    ash.location = 'cerulean-city';
    misty.location = 'celadon-city';
  } else if (id === 'RC3') {
    // ROCKET-2 R1.2: Mt. Moon has fallen; Ash in the cave with the astronomer's line at its battle (the Moon Stone thieves)
    openChapter(s, 'mtmoon');
    ash.team = team(s, ['pikachu', 'ivysaur', 'pidgeotto', 'onix']);
    ash.badges = BADGES.slice(0, 2);
    ash.location = 'route-3';
    takeQuest(s, 'w-moon-night-v2');
    ash.location = 'mt-moon';
    misty.location = 'cerulean-city';
  } else if (id === 'RC4') {
    // ROCKET-2 R-4: Celadon was freed by Ash (standing there — his ball already given); Misty one step away, on Route 7
    openChapter(s, 'celadon');
    s.rocketCampaign.chapters.celadon.freed = { by: ash.id, week: s.turn.round };
    ash.campaignGifts = ['celadon'];
    ash.location = 'celadon-city';
    misty.team = team(s, ['staryu', 'goldeen', 'psyduck']);
    misty.location = 'route-7';
    s.turn.playerIndex = 1;
  } else if (id === 'P22') {
    // PLAYTEST_022 set B: Celadon under Team Rocket (week 2's notice), Ash in Saffron with the bike, the HM Cut, the Cascade
    // Badge and Oddish (who cuts); Snorlax asleep on Route 11 ↔ 12; Misty in Pewter by the fossil quest
    openChapter(s, 'celadon');
    ash.team = team(s, ['pikachu', 'oddish', 'pidgeotto', 'onix']);
    ash.badges = BADGES.slice(0, 3);
    ash.questBook.keyItems.push('bicycle', 'hmCut');
    ash.location = 'saffron-city';
    ash.visited = [...new Set([...(ash.visited ?? []), 'saffron-city'])];
    misty.location = 'pewter-city';
    misty.badges = BADGES.slice(0, 1);
  } else if (id === 'UJ') {
    // UX-2311: Ash in Vermilion in week 4 — two adventures taken in week 2 (one started: a new species seen), so two of the four
    // places are free; three rumours heard (the courier's starts HERE, the Scyther's in Fuchsia, the parcel's taken); the city's
    // board, its field cards on Route 11 / 13; the captain's HM Cut and the Fan Club's duel to take here
    ash.team = team(s, ['pikachu', 'oddish', 'pidgeotto']);
    ash.badges = BADGES.slice(0, 2);
    s.turn.round = 2;
    for (const r of ['opp-parcel', 'opp-courier', 'opp-scyther']) hearNow(s, ash, r);
    ash.location = 'pewter-city';
    takeQuest(s, 'oak-field-research');
    ash.location = 'viridian-city';
    takeQuest(s, 'viridian-parcel');
    ash.pokedex.seen = [...new Set([...ash.pokedex.seen, 'drowzee'])];
    s.turn.round = 4;
    ash.location = 'vermilion-city';
    ash.visited = [...new Set([...(ash.visited ?? []), 'pewter-city', 'viridian-city', 'vermilion-city'])];
    misty.location = 'cerulean-city';
  } else if (id === 'RC1' || id === 'RC2') {
    // ROCKET-2 R1.1: Celadon has fallen (its notice in the log); Ash in Celadon with a team ready for the Game Corner Rockets
    openChapter(s, 'celadon');
    ash.team = team(s, ['pikachu', 'ivysaur', 'pidgeotto', 'onix']);
    ash.badges = BADGES.slice(0, 3);
    ash.money = 12;
    ash.location = 'celadon-city';
    misty.location = 'saffron-city';
  } else if (id === 'K1' || id === 'K2') {
    // PLAYTEST_021: the final week of a game with points — Ash beat Lance (frozen), Misty plays the week's last turn;
    // „Koniec tury” ends the game. K2: Misty's collection outweighs the Champion's bonus.
    s.config.rules.victory = id === 'K1' ? 'a' : 'b';
    const dex = POKEMON.filter((x) => !x.legendary).map((x) => x.id);
    ash.team = team(s, ['pikachu', 'charizard', 'blastoise', 'venusaur']);
    ash.badges = BADGES.slice();
    ash.pokedex.caught = dex.slice(0, 12);
    ash.location = 'indigo-plateau';
    misty.team = team(s, ['starmie', 'gyarados', 'lapras']);
    misty.badges = BADGES.slice(0, 6);
    misty.pokedex.caught = dex.slice(0, id === 'K1' ? 20 : 80);
    misty.location = 'cerulean-city';
    for (const p of [ash, misty]) p.pokedex.seen = [...new Set([...p.pokedex.seen, ...p.pokedex.caught])];
    s.turn.round = 40;
    ash.league.ribbon = true;
    ash.league.champion = true;
    onChampion(s, ash); // the final week starts; Ash's turn ends at once
    must(s, { type: 'endTurn' });
  } else if (id === 'W') {
    ash.team = team(s, ['pikachu', 'pidgeotto', 'ivysaur']);
    ash.location = 'route-3';
    misty.team = team(s, ['staryu', 'psyduck']);
    misty.location = 'mt-moon'; // with rocketentry: Rocket lands where Misty stands — she meets them at her turn start
    debugSetPlot(s, 'fossil-thieves'); // PT016-11: Team Rocket at Mt. Moon, one step ahead
  } else if (id === 'U') {
    ash.team = team(s, ['pikachu', 'bulbasaur']);
    ash.location = 'route-1';
    const wild = appearWild(s, getSpecies('pidgeotto'), 'grass');
    wild.hp = 1;
    if (['c21', 'c21b'].includes(s.config.rules.statusRules)) wild.status = { id: 'poison', ticks: 0 };
    else (s.encounter.status ??= {})[wild.uid] = { id: 'poison', ticks: 0 };
  } else if (id === 'R') {
    ash.location = 'route-1';
    s.phase = 'event'; // as drawEvent leaves it after an Explore found this card
    s.pendingEvent = { id: s.config.rules.eventPack === 'b4h2' ? 'rustling-backpack' : 'lost-backpack', biome: 'grass' }; // K-05 W1: the set's own backpack
  } else if (id === 'O' || id === 'Q') {
    ash.team = team(s, ['pikachu', 'pidgeotto', 'ivysaur']);
    ash.location = 'vermilion-city';
    must(s, { type: 'takeQuest', quest: 'vermilion-spark' });
    recordQuestEvent(s, ash, { kind: 'catch', species: 'pikachu', location: 'route-11', biome: 'grass' }); // done: collect in Vermilion
    ash.location = 'fuchsia-city';
    must(s, { type: 'takeQuest', quest: 'oak-water' });
    hearNow(s, ash, 'opp-scyther');
    must(s, { type: 'takeQuest', quest: 'safari-scyther' });
    // the mission cards after the catch (it would count for „Złap 2 Pokémony”): one started, one only taken
    ash.quests = [{ questId: 'oak-two', progress: 1, acquiredRound: s.turn.round }, { questId: 'jenny-trainer', progress: 0, acquiredRound: s.turn.round }];
    s.turn.actionsRemaining = Math.max(s.turn.actionsRemaining, 2);
    if (id === 'Q') debugSetPlot(s, 'fossil-thieves'); // the Team Rocket card on the map with the HUD's three cards
  }
  if (id === 'P26') {
    // PT026 (26.12, the physical-iPad scenario docs/design/PT026_IPAD_SCENARIO.md): both players in Fuchsia City — the Safari
    // gate one step away, a Poké Stop for a trade; Ash with money for a ticket and one 🛡️ in the bag (only when `gear` is on)
    ash.team = team(s, ['pikachu', 'pidgeotto', 'ivysaur']);
    misty.team = team(s, ['staryu', 'psyduck', 'goldeen']);
    misty.reserve = team(s, ['horsea']);
    for (const p of s.players) { p.location = 'fuchsia-city'; p.money = Math.max(p.money, 30); p.pokeballs = Math.max(p.pokeballs ?? 0, 5); }
    ash.visited = [...new Set([...(ash.visited ?? []), 'fuchsia-city'])];
    misty.visited = [...new Set([...(misty.visited ?? []), 'fuchsia-city'])];
    if (s.config.rules.gear) ash.gear = { bag: { shield: 1 }, on: {}, rewards: 0 };
  }
  if (id === 'PH') {
    // the week before Arcanine's hunt (data/hunts.js h2: week 8, 1 badge): Misty — the last player — ends the week, so the
    // table opens on Ash's turn of week 8 with the announcement
    for (const p of s.players) {
      p.badges = ['pewter'];
      p.location = 'saffron-city';
      p.visited = [...new Set([...(p.visited ?? []), 'saffron-city', 'celadon-city', 'lavender-town', 'route-7', 'route-8'])];
      p.pokeballs = Math.max(p.pokeballs ?? 0, 5);
    }
    ash.team = team(s, ['pikachu', 'pidgeotto', 'ivysaur']);
    s.turn.round = 7;
    s.turn.playerIndex = s.players.length - 1;
    s.turn.actionsRemaining = 0;
    must(s, { type: 'endTurn' });
  }
  if (id === 'PT') {
    // Cerulean's lighter trial (a Water Pokémon): Psyduck in the team, one step from the city
    ash.badges = ['pewter'];
    ash.team = team(s, ['pikachu', 'psyduck', 'pidgey']);
    ash.location = 'route-4';
    ash.visited = [...new Set([...(ash.visited ?? []), 'route-1', 'viridian-city', 'route-2', 'pewter-city', 'route-3', 'mt-moon', 'route-4'])];
  }
  if (id === 'PM1' || id === 'PM2') {
    // the Mew line (docs/design/MEW.md): 8 badges, a Pokédex of 30, on Cinnabar; PM2: taken, the journal read — Vermilion
    ash.team = team(s, ['golem', 'gyarados', 'alakazam']);
    ash.badges = [...BADGES];
    ash.capabilities = { ...(ash.capabilities ?? {}), canTravelWater: true };
    ash.items = { ...(ash.items ?? {}), ultraball: 4 };
    const kinds = POKEMON.filter((x) => !x.legendary).map((x) => x.id);
    ash.pokedex.caught = [...new Set([...ash.pokedex.caught, ...kinds.slice(0, 30)])];
    ash.pokedex.seen = [...new Set([...ash.pokedex.seen, ...ash.pokedex.caught])];
    ash.location = 'cinnabar-island';
    ash.visited = [...new Set([...(ash.visited ?? []), 'cinnabar-island', 'pallet-town', 'vermilion-city'])];
    misty.location = 'pallet-town';
    s.turn.round = 36;
    if (id === 'PM2') {
      must(s, { type: 'takeQuest', quest: 'legend-mew' });
      const a = ash.questBook.active.find((x) => x.questId === 'legend-mew');
      a.stage = 2; // the journal found and read by Professor Oak: the encounter step
      a.progress = {};
      mewMoment(s, ash, 'sighting', a.occ);
      ash.location = 'vermilion-city';
    }
  }
  if (id === 'PC') {
    // individual traits (docs/design/MON_TRAITS.md): two of Ash's Pokémon already have one; a catch may give another
    ash.team = team(s, ['pikachu', 'pidgeotto', 'ivysaur']);
    ash.team[1].trait = 'tracker';
    ash.team[2].trait = 'sleeper';
    ash.pokeballs = 6;
    ash.location = 'route-2';
  }
  if (id === 'EGG') {
    // R27 EGGS (docs/design/EGGS.md): Ash on Route 6 (the Day Care) with 2 badges and his actions — „🥚 Przedszkole” → „Weź jajo”;
    // Misty carries an egg one own turn from hatching (it wobbles) — when Ash ends his turn, her turn starts with 🐣 Vulpix
    ash.team = team(s, ['pikachu', 'pidgeotto']);
    ash.badges = ['pewter', 'cerulean'];
    ash.location = 'route-6';
    ash.visited = [...new Set([...(ash.visited ?? []), 'saffron-city', 'route-6'])];
    misty.team = team(s, ['staryu', 'psyduck', 'goldeen']);
    misty.badges = ['cerulean', 'pewter'];
    misty.location = 'vermilion-city';
    misty.visited = [...new Set([...(misty.visited ?? []), 'route-6', 'vermilion-city'])];
    misty.eggs = { taken: 1, egg: { species: 'vulpix', turns: eggSpec(s.config).hatchTurns - 1, week: 1 }, hatched: [] };
  }
  if (id === 'INDC') {
    // R27 INDIGO C (docs/design/INDIGO_C.md): the week all four are open (their seeds' weeks), Ash in Vermilion with 2 badges — the
    // Butterfree found on Route 6 and walked to its flock (done: collect here), two new adventures to take here; Misty on Route 1, the
    // grass explored, the Spearow flock's fight next (her turn after Ash's)
    const ids = ['butterfree-farewell', 'st-anne-party', 'thunder-stone-no', 'spearow-flock'];
    s.turn.round = Math.max(10, ...ids.map((q) => worldFromWeek(s, bookQuest(q)) ?? 0));
    ash.team = team(s, ['pikachu', 'pidgeotto', 'ivysaur', 'krabby']);
    ash.badges = BADGES.slice(0, 2);
    misty.team = team(s, ['staryu', 'psyduck', 'goldeen']);
    misty.badges = BADGES.slice(0, 1);
    ash.location = 'route-6';
    must(s, { type: 'takeQuest', quest: 'butterfree-farewell' });
    recordQuestEvent(s, ash, { kind: 'explore', location: 'route-6' }); // the lost Butterfree
    ash.location = 'vermilion-city';
    recordQuestEvent(s, ash, { kind: 'arrive', location: 'vermilion-city' }); // its flock by the sea
    s.turn.playerIndex = 1; // Misty takes hers (a scenario's set-up — then Ash's turn again)
    misty.location = 'route-1';
    takeQuest(s, 'spearow-flock');
    recordQuestEvent(s, misty, { kind: 'explore', location: 'route-1' });
    s.turn.playerIndex = 0;
    s.turn.actionsRemaining = Math.max(s.turn.actionsRemaining, 2);
    for (const p of [ash, misty]) p.visited = [...new Set([...(p.visited ?? []), p.location])];
  }
  if (id === 'NPC') {
    // LIVING NPCs (27.12, docs/design/LIVING_NPCS.md): the player who starts (Ash, or Misty when `first` drew her) one step from
    // the Fisherman — a Water Pokémon in the team, so the walk there brings „Jaki piękny Squirtle! Masz Poké Balla.”; the other
    // player standing at the Bug Catcher's place — on their turn „🐛 Rick” offers his quick battle. Where they stand follows the
    // NPCs (this game's seed and week), never the other way; the Fisherman on a sea route this week → the Picnicker or the Hiker.
    const [first, second] = s.players;
    first.team = team(s, ['pikachu', 'squirtle']);
    second.team = team(s, ['staryu', 'psyduck', 'pidgey']);
    const taken = new Set(npcPlaces(s).map((x) => x.place));
    second.location = npcPlace(s, 'rick');
    first.location = ['ned', 'diana', 'marcos'].map((n) => nextTo(s, first, npcPlace(s, n), taken)).find(Boolean) ?? first.location;
    for (const p of s.players) { p.visited = [...new Set([...(p.visited ?? []), p.location])]; p.pokeballs = Math.max(p.pokeballs ?? 0, 3); }
  }
  if (id === 'JO2') {
    // JOHTO-02: Violet before Falkner. Ash: Quilava, a Golbat READY for Crobat (the Kanto → Johto evolution) and the Togepi
    // from Elm's egg READY for Togetic (the egg itself waits for Kanto's egg mechanic — the DEV scenario gives the Togepi);
    // Misty: Croconaw, Magnemite (Electric / Steel in Johto) and the Murkrow fixture (Dark / Flying) — Steel and Dark on the
    // cards and in the gym's type hint.
    const ready = (m) => Object.assign(m, { growth: growthEdge(m, s.config.rules)?.growth ?? 0 });
    const [quilava, golbat, togepi] = team(s, ['quilava', 'golbat', 'togepi']);
    ash.team = [quilava, ready(golbat), ready(togepi)];
    misty.team = team(s, ['croconaw', 'magnemite', 'murkrow']);
    ash.pokeballs = 5;
    for (const p of s.players) p.location = 'johto-violet-city';
    s.turn.actionsRemaining = Math.max(s.turn.actionsRemaining, 2);
  }
  if (id === 'JO4' || id === 'JO5') {
    // JOHTO batch 2 ('b2', data/johto/gyms.js): JO4 — Azalea Town before Bugsy (1 badge: Bugsy's tier-2 row, Metapod / Kakuna /
    // Scyther), the Slowpoke Well to explore and Ilex Forest next door; JO5 — Goldenrod City before Whitney (2 badges: her
    // tier-3 row, Clefairy / Granbull / Miltank), the Poké Stop here. The teams are what the road gives (Union Cave's Geodude,
    // the Ruins' Natu, Route 32's Mareep, Route 34's Snubbull), at the stage a family usually has there.
    const azalea = id === 'JO4';
    ash.team = team(s, azalea ? ['quilava', 'geodude', 'hoothoot'] : ['quilava', 'graveler', 'noctowl']);
    misty.team = team(s, azalea ? ['croconaw', 'mareep', 'natu'] : ['croconaw', 'flaaffy', 'snubbull']);
    const road = ['johto-route-29', 'johto-cherrygrove-city', 'johto-route-30', 'johto-route-31', 'johto-violet-city', 'johto-route-32', 'johto-ruins-of-alph', 'johto-union-cave', 'johto-route-33', 'johto-azalea-town', ...(azalea ? [] : ['johto-ilex-forest', 'johto-route-34', 'johto-goldenrod-city'])];
    for (const p of s.players) {
      p.badges = azalea ? ['violet'] : ['violet', 'azalea'];
      p.location = road.at(-1);
      p.visited = [...new Set([...(p.visited ?? []), ...road])];
      p.pokeballs = Math.max(p.pokeballs ?? 0, 3);
      // JOHTO sprint 02 (rules.cut 'j1'): in Goldenrod the family came through the Ilex tree — the HM Cut (Farfetch'd) and the
      // starter that cut it (the scenario's way back to Ilex stays open, as on the road)
      if (!azalea && s.config.rules.cut === 'j1') {
        if (!p.questBook.keyItems.includes('hmCut')) p.questBook.keyItems.push('hmCut');
        p.team[0].hms = [...new Set([...(p.team[0].hms ?? []), 'cut'])];
      }
    }
    s.turn.round = azalea ? 12 : 22;
    s.turn.actionsRemaining = Math.max(s.turn.actionsRemaining, 2);
  }
  if (id === 'JO3') {
    // JOHTO FIRST PLAYABLE (rules.eggs 'j1', set by the Johto campaign): Ash in Violet with the Zephyr Badge and his actions —
    // „🥚 Jajo od Elma” → „Weź jajo”; Misty carries Elm's egg one own turn from hatching — when Ash ends his turn, her turn
    // starts with 🐣 Togepi
    ash.team = team(s, ['quilava', 'pidgey']);
    ash.badges = ['violet'];
    misty.team = team(s, ['croconaw', 'hoothoot']);
    misty.badges = ['violet'];
    for (const p of s.players) { p.location = 'johto-violet-city'; p.visited = [...new Set([...(p.visited ?? []), 'johto-route-31', 'johto-violet-city'])]; }
    misty.eggs = { taken: 1, egg: { species: 'togepi', turns: eggSpec(s.config).hatchTurns - 1, week: 1 }, hatched: [] };
    s.turn.actionsRemaining = Math.max(s.turn.actionsRemaining, 2);
  }
  s.scenario = id; // a marker for the table (the settings say it is a test scenario)
  return s;
}
