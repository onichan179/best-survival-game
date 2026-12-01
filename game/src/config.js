// EMBERFALL — Survive the Wilds: every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** One full day: 50 seconds of daylight, then 25 seconds of night. */
export const DAY_LENGTH = 75;
export const NIGHT_START = 50;

/** Survive this many dawns to win. */
export const DAWNS_TO_WIN = 3;

export const PLAYER = {
  radius: 16,
  speed: 235,
  maxHealth: 100,
  maxHunger: 100,
  /** Hunger lost per second, day and night alike. */
  hungerDrain: 0.5,
  /** Health lost per second while starving (hunger at zero). */
  starveDamage: 2,
  /** Health regained per second while standing near a lit campfire. */
  firesideHeal: 1.5,
  gatherRange: 62,
  gatherCooldown: 0.6,
  attackRange: 66,
  attackCooldown: 0.45,
  invulnerable: 0.6,
};

export const FOOD = {
  berryHunger: 18,
  meatHunger: 35,
  meatHealth: 8,
  /** A healing herb: mends wounds first, then fills a little hunger. */
  herbHealth: 30,
  herbHunger: 6,
};

export const BUILD = {
  campfire: { wood: 5, stone: 3 },
  shelter: { wood: 8, stone: 4 },
  maxFires: 2,
  maxShelters: 1,
  /** Wolves never step inside a campfire's light. */
  fireLightRadius: 150,
  /** Standing this close to a fire heals. */
  fireWarmRadius: 115,
  /** Standing this close to a shelter at dawn rests you. */
  shelterRestRadius: 80,
  restHealth: 25,
  restHunger: 15,
};

export const WOLF = {
  radius: 15,
  speed: 152,
  biteRange: 30,
  biteDamage: 12,
  biteCooldown: 1.2,
  hp: 3,
  /** How many wolves the night brings: one plus the day number, capped. */
  baseCount: 1,
  maxCount: 5,
};

/** The Alpha: one great grey wolf from the second night on, tougher, faster,
 *  harder-hitting — and worth two meats when it falls. */
export const ALPHA = {
  radius: 21,
  speed: 172,
  biteRange: 34,
  biteDamage: 16,
  biteCooldown: 1.1,
  hp: 6,
  firstNight: 2,
  meatDrop: 2,
};

/** One quest per day: finish it for a score bonus and a word of praise. */
export const QUESTS = [
  { id: 'fire', text: 'Quest: build a campfire before nightfall', target: 1, bonus: 50 },
  { id: 'slay', text: 'Quest: slay 2 wolves', target: 2, bonus: 75 },
  { id: 'alpha', text: 'Quest: slay the Alpha wolf', target: 1, bonus: 100 },
];

export const NODES = {
  trees: 9,
  rocks: 6,
  bushes: 5,
  herbs: 4,
  treeHits: 3,
  rockHits: 3,
  bushHits: 2,
  herbHits: 2,
  /** Berries picked from one bush in a single gather. */
  bushYield: 2,
  /** Herbs picked from one plant in a single gather. */
  herbYield: 1,
};

export const SCORE = {
  gather: 5,
  wolfKill: 20,
  alphaKill: 50,
  dawn: 100,
};

export const PALETTE = {
  grassDay: '#5d8a48',
  grassDusk: '#7a6a44',
  grassNight: '#2c3a2e',
  dirt: '#8a6f4d',
  pine: '#2f6b34',
  pineDark: '#245628',
  trunk: '#6b4a2f',
  rock: '#8d9299',
  rockDark: '#6e737a',
  berryLeaf: '#3e7d3a',
  berryFruit: '#d94f5c',
  herbLeaf: '#4c8a44',
  herbBloom: '#c9a0e8',
  alphaFur: '#4a4a55',
  alphaDark: '#33333d',
  alphaEye: '#ff2e2e',
  player: '#e88030',
  playerDark: '#b25f1e',
  wolf: '#7d838d',
  wolfDark: '#5c616a',
  wolfEye: '#ff5a4e',
  fireCore: '#ffd23e',
  fireMid: '#ff8c2e',
  fireEdge: '#e5532e',
  shelter: '#a9743f',
  shelterDark: '#7d5230',
  hudPanel: 'rgba(12, 18, 14, 0.72)',
  text: '#f2f0e4',
  muted: '#c9c4ae',
  barHealth: '#e5534b',
  barHunger: '#f2a93b',
  barBack: 'rgba(0, 0, 0, 0.45)',
  nightVeil: 'rgba(8, 14, 40, 0.55)',
  duskVeil: 'rgba(214, 110, 40, 0.22)',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'emberfall.best';
