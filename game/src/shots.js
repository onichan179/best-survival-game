// The screenshot scenes behind ?shot=start|play|night|dawn. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered by
// a simple autopilot (gather the nearest node, build a fire when it can, swing
// at wolves that come close, stay in the firelight at night), so the frame is
// what a short game really looks like and the same seed always gives the same
// frame. The night and dawn scenes start from a staged camp — a survivor who
// has already gathered — then play forward from there.

import { DAY_LENGTH, FIELD, NIGHT_START, STEP } from './config.js';
import { SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 20;
const NIGHT_SECONDS = 9;
const DAWN_SECONDS = 5;

/** Steer one step: gather, build or swing when the moment is right, else walk. */
function pilot(world) {
  const state = world.state;
  const p = state.player;
  const wolvesNear = state.wolves.filter((w) => w.fleeT <= 0 && Math.hypot(w.x - p.x, w.y - p.y) < 70);
  if (wolvesNear.length > 0) {
    world.tryAttack();
    const wolf = wolvesNear[0];
    return { mx: Math.sign(wolf.x - p.x), my: Math.sign(wolf.y - p.y) };
  }
  const found = world.nearestNode();
  if (found) {
    world.tryGather();
    if (state.fires.length === 0 && state.inv.wood >= 5 && state.inv.stone >= 3 && !world.isNight()) {
      world.tryBuildFire();
    }
    return { mx: 0, my: 0 };
  }
  let tx = FIELD.width / 2;
  let ty = FIELD.height / 2;
  if (world.isNight() && state.fires.length > 0) {
    tx = state.fires[0].x;
    ty = state.fires[0].y;
  } else {
    let best = null;
    let bestD = Infinity;
    for (const node of state.nodes) {
      if (node.hits <= 0) continue;
      const d = Math.hypot(node.x - p.x, node.y - p.y);
      if (d < bestD) {
        bestD = d;
        best = node;
      }
    }
    if (best) {
      tx = best.x;
      ty = best.y;
    }
  }
  const dx = tx - p.x;
  const dy = ty - p.y;
  const len = Math.hypot(dx, dy) || 1;
  if (len < 12) return { mx: 0, my: 0 };
  return { mx: dx / len, my: dy / len };
}

function runFor(world, seconds) {
  for (let i = 0; i < seconds / STEP; i += 1) {
    const move = pilot(world);
    world.step(STEP, move.mx, move.my);
    if (world.state.over || world.state.won) break;
  }
}

/** Let the world idle: time passes, nothing is gathered, the title can sit over it. */
function runIdle(world, seconds) {
  for (let i = 0; i < seconds / STEP; i += 1) {
    world.step(STEP, 0, 0);
    if (world.state.over || world.state.won) break;
  }
}

/**
 * Set `world` to the named scene (start, play, night or dawn; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  const state = world.state;
  if (name === 'play') {
    runFor(world, PLAY_SECONDS);
    return { screen: SCREEN_PLAY, best: state.score };
  }
  if (name === 'night') {
    // A survivor who gathered through the day: a lit campfire, some food, and
    // the night just fallen — then the wolves come and the pilot holds the light.
    // It is the second night, so the ALPHA hunts with the pack.
    state.day = 2;
    state.quest = { id: 'slay', text: 'Quest: slay 2 wolves', target: 2, bonus: 75, progress: 0 };
    state.inv.wood = 7;
    state.inv.stone = 4;
    state.inv.berry = 3;
    state.inv.herb = 1;
    state.inv.meat = 1;
    state.player.x = FIELD.width / 2;
    state.player.y = FIELD.height / 2 + 40;
    world.tryBuildFire();
    state.timeOfDay = NIGHT_START - 0.5;
    runFor(world, NIGHT_SECONDS);
    return { screen: SCREEN_PLAY, best: state.score };
  }
  if (name === 'dawn') {
    // The third night is ending: a campfire, a shelter, two wolves driven off,
    // and the sun coming up over a survivor who made it.
    state.day = 3;
    state.dawns = 2;
    state.quest = { id: 'alpha', text: 'Quest: slay the Alpha wolf', target: 1, bonus: 100, progress: 0 };
    state.inv.wood = 13;
    state.inv.stone = 7;
    state.inv.berry = 2;
    state.inv.herb = 1;
    state.inv.meat = 1;
    state.player.health = 68;
    state.player.hunger = 55;
    state.player.x = FIELD.width / 2;
    state.player.y = FIELD.height / 2 + 40;
    world.tryBuildFire();
    world.tryBuildShelter();
    state.inv.wood = 4;
    state.inv.stone = 2;
    state.timeOfDay = DAY_LENGTH - 4;
    state.nightSpawned = true;
    state.wolves.push(
      { x: FIELD.width / 2 - 160, y: FIELD.height / 2 - 60, hp: 3, biteCd: 0, fleeT: 0.01, pacing: 1 },
      { x: FIELD.width / 2 + 190, y: FIELD.height / 2 + 30, hp: 2, biteCd: 0, fleeT: 0.01, pacing: -1 },
    );
    state.score = 465;
    state.gathers = 41;
    state.kills = 3;
    runFor(world, DAWN_SECONDS);
    return { screen: state.won ? SCREEN_WIN : SCREEN_PLAY, best: state.score };
  }
  runIdle(world, START_SECONDS);
  return { screen: SCREEN_TITLE, best: 0 };
}
