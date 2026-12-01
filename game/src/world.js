// EMBERFALL's world: one survivor, a seeded wild, and the rules that connect
// them. Time runs in fixed steps; every random choice comes from the world's
// own seeded generator, so the same seed always grows the same wilds.

import { ALPHA, BUILD, DAWNS_TO_WIN, DAY_LENGTH, FIELD, FOOD, NIGHT_START, NODES, PLAYER, QUESTS, SCORE, WOLF } from './config.js';
import { createRandom } from './random.js';

export const EVENT_GATHER = 1;
export const EVENT_HIT = 2;
export const EVENT_KILL = 4;
export const EVENT_BUILD = 8;
export const EVENT_EAT = 16;
export const EVENT_DAWN = 32;
export const EVENT_WIN = 64;
export const EVENT_OVER = 128;

export const KIND_TREE = 'tree';
export const KIND_ROCK = 'rock';
export const KIND_BUSH = 'bush';
export const KIND_HERB = 'herb';
export const KIND_MUSHROOM = 'mushroom';

const SPAWN = { x: FIELD.width / 2, y: FIELD.height / 2 + 40 };

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

export function createWorld(seed) {
  let random = createRandom(seed);
  let state = null;

  function scatter(kind, count, hits) {
    const placed = [];
    let guard = 0;
    while (placed.length < count && guard < 400) {
      guard += 1;
      const x = random.range(60, FIELD.width - 60);
      const y = random.range(90, FIELD.height - 60);
      if (dist(x, y, SPAWN.x, SPAWN.y) < 110) continue;
      if (placed.some((n) => dist(x, y, n.x, n.y) < 72)) continue;
      placed.push({ kind, x, y, hits, maxHits: hits });
    }
    return placed;
  }

  function freshState() {
    random = createRandom(seed);
    const decor = [];
    // Two ponds first, so the ground draws under everything else.
    const ponds = [];
    for (let i = 0; i < 2; i += 1) {
      const px = random.range(160, FIELD.width - 160);
      const py = random.range(180, FIELD.height - 170);
      if (dist(px, py, SPAWN.x, SPAWN.y) < 220) continue;
      ponds.push({ x: px, y: py, rx: random.range(52, 78), ry: random.range(30, 44) });
    }
    for (const pond of ponds) {
      decor.push({ kind: 'pond', x: pond.x, y: pond.y, rx: pond.rx, ry: pond.ry });
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2 + random.range(-0.3, 0.3);
        decor.push({ kind: 'reed', x: pond.x + Math.cos(a) * (pond.rx + random.range(2, 10)), y: pond.y + Math.sin(a) * (pond.ry + random.range(2, 8)) });
      }
    }
    // A worn dirt trail winds out from the camp in three directions, so the
    // middle of the map reads as walked-on ground, not blank grass.
    for (let d = 0; d < 3; d += 1) {
      const ang = (d / 3) * Math.PI * 2 + random.range(-0.4, 0.4);
      let tx = SPAWN.x;
      let ty = SPAWN.y;
      for (let s = 0; s < 7; s += 1) {
        tx += Math.cos(ang) * 72 + random.range(-16, 16);
        ty += Math.sin(ang) * 52 + random.range(-16, 16);
        if (tx < 50 || tx > FIELD.width - 50 || ty < 90 || ty > FIELD.height - 50) break;
        decor.push({ kind: 'patch', x: tx, y: ty, r: random.range(16, 26) });
      }
    }
    // Ground cover, thick: grass tufts everywhere, ferns and saplings between
    // the pines, flowers, pebbles and soft patches of lighter grass.
    for (let i = 0; i < 320; i += 1) {
      decor.push({ x: random.range(0, FIELD.width), y: random.range(0, FIELD.height), kind: random.pick(['tuft', 'tuft', 'tuft', 'flower', 'pebble']) });
    }
    for (let i = 0; i < 30; i += 1) {
      decor.push({ x: random.range(0, FIELD.width), y: random.range(0, FIELD.height), kind: 'fern' });
    }
    for (let i = 0; i < 26; i += 1) {
      decor.push({ x: random.range(40, FIELD.width - 40), y: random.range(80, FIELD.height - 40), kind: 'sapling' });
    }
    for (let i = 0; i < 14; i += 1) {
      decor.push({ x: random.range(40, FIELD.width - 40), y: random.range(80, FIELD.height - 40), kind: 'shrub' });
    }
    for (let i = 0; i < 6; i += 1) {
      decor.push({ x: random.range(50, FIELD.width - 50), y: random.range(100, FIELD.height - 50), kind: 'log' });
    }
    for (let i = 0; i < 6; i += 1) {
      decor.push({ x: random.range(50, FIELD.width - 50), y: random.range(100, FIELD.height - 50), kind: 'stump' });
    }
    for (let i = 0; i < 8; i += 1) {
      decor.push({ x: random.range(50, FIELD.width - 50), y: random.range(100, FIELD.height - 50), kind: 'glowstone' });
    }
    for (let i = 0; i < 14; i += 1) {
      decor.push({ x: random.range(40, FIELD.width - 40), y: random.range(80, FIELD.height - 40), kind: 'patch', r: random.range(18, 42) });
    }
    for (let i = 0; i < 20; i += 1) {
      decor.push({ x: random.range(40, FIELD.width - 40), y: random.range(80, FIELD.height - 40), kind: 'grasspatch', r: random.range(26, 54) });
    }
    const stars = [];
    for (let i = 0; i < 60; i += 1) {
      stars.push({ x: random.range(0, FIELD.width), y: random.range(0, 300), r: random.range(0.6, 1.8) });
    }
    // Ambient wildlife: deer and rabbits grazing, birds crossing the sky.
    // They wander on fixed sine paths, so the same seed always moves them
    // the same way and they never consume the world's random stream.
    const animals = [];
    for (let i = 0; i < 2; i += 1) {
      animals.push({ kind: 'deer', bx: random.range(150, FIELD.width - 150), by: random.range(140, FIELD.height - 120), ph: random.range(0, 6.28), x: 0, y: 0, face: 1 });
    }
    for (let i = 0; i < 3; i += 1) {
      animals.push({ kind: 'rabbit', bx: random.range(120, FIELD.width - 120), by: random.range(140, FIELD.height - 100), ph: random.range(0, 6.28), x: 0, y: 0, face: 1 });
    }
    for (let i = 0; i < 3; i += 1) {
      animals.push({ kind: 'bird', bx: random.range(0, FIELD.width), by: random.range(60, 220), ph: random.range(0, 6.28), x: 0, y: 0, face: 1 });
    }
    for (const a of animals) {
      a.x = a.bx;
      a.y = a.by;
    }
    return {
      time: 0,
      day: 1,
      dawns: 0,
      timeOfDay: 8,
      player: {
        x: SPAWN.x, y: SPAWN.y, faceX: 0, faceY: -1,
        health: PLAYER.maxHealth, hunger: PLAYER.maxHunger,
        invuln: 0, swingT: 0, gatherCd: 0, attackCd: 0,
      },
      inv: { wood: 0, stone: 0, berry: 0, meat: 0, herb: 0, mushroom: 0 },
      nodes: [
        ...scatter(KIND_TREE, NODES.trees, NODES.treeHits),
        ...scatter(KIND_ROCK, NODES.rocks, NODES.rockHits),
        ...scatter(KIND_BUSH, NODES.bushes, NODES.bushHits),
        ...scatter(KIND_HERB, NODES.herbs, NODES.herbHits),
        ...scatter(KIND_MUSHROOM, NODES.mushrooms, NODES.mushroomHits),
      ],
      decor,
      stars,
      animals,
      fires: [],
      shelters: [],
      wolves: [],
      score: 0,
      gathers: 0,
      kills: 0,
      alphaKills: 0,
      built: 0,
      quest: { ...QUESTS[0], progress: 0 },
      questsDone: 0,
      over: false,
      won: false,
      message: 'Gather wood and stone before dark. Wolves hunt at night.',
      messageT: 5,
      shake: 0,
      nightSpawned: false,
    };
  }

  function say(text, seconds = 3) {
    state.message = text;
    state.messageT = seconds;
  }

  /** Count one step toward today's quest; on completion, pay the bonus. */
  function questProgress(id, amount = 1) {
    const q = state.quest;
    if (!q || q.done || q.id !== id) return;
    q.progress += amount;
    if (q.progress >= q.target) {
      q.done = true;
      state.questsDone += 1;
      state.score += q.bonus;
      say(`Quest complete! +${q.bonus} score — ${q.text.replace('Quest: ', '')}.`, 4);
    }
  }

  function isNight() {
    return state.timeOfDay >= NIGHT_START;
  }

  function nearestFire(x, y) {
    let best = null;
    let bestD = Infinity;
    for (const fire of state.fires) {
      const d = dist(x, y, fire.x, fire.y);
      if (d < bestD) {
        bestD = d;
        best = fire;
      }
    }
    return { fire: best, d: bestD };
  }

  function spawnWolves() {
    const count = Math.min(WOLF.baseCount + state.day, WOLF.maxCount);
    for (let i = 0; i < count; i += 1) {
      const edge = random.int(0, 4);
      let x = 0;
      let y = 0;
      if (edge === 0) { x = random.range(30, FIELD.width - 30); y = 24; }
      else if (edge === 1) { x = random.range(30, FIELD.width - 30); y = FIELD.height - 24; }
      else if (edge === 2) { x = 24; y = random.range(30, FIELD.height - 30); }
      else { x = FIELD.width - 24; y = random.range(30, FIELD.height - 30); }
      state.wolves.push({ x, y, hp: WOLF.hp, biteCd: random.range(0, 0.5), fleeT: 0, pacing: random.pick([-1, 1]), isAlpha: false });
    }
    // From the second night on, the Alpha hunts with the pack.
    if (state.day >= ALPHA.firstNight) {
      const edge = random.int(0, 4);
      let x = 0;
      let y = 0;
      if (edge === 0) { x = random.range(30, FIELD.width - 30); y = 24; }
      else if (edge === 1) { x = random.range(30, FIELD.width - 30); y = FIELD.height - 24; }
      else if (edge === 2) { x = 24; y = random.range(30, FIELD.height - 30); }
      else { x = FIELD.width - 24; y = random.range(30, FIELD.height - 30); }
      state.wolves.push({ x, y, hp: ALPHA.hp, biteCd: 0.5, fleeT: 0, pacing: random.pick([-1, 1]), isAlpha: true });
      say(`Night ${state.day} — ${count} ${count === 1 ? 'wolf' : 'wolves'} on the hunt, and the ALPHA leads them!`, 4);
      return;
    }
    say(`Night ${state.day} — ${count} ${count === 1 ? 'wolf' : 'wolves'} on the hunt!`, 4);
  }

  function onDawn() {
    state.dawns += 1;
    state.day += 1;
    state.score += SCORE.dawn;
    for (const node of state.nodes) node.hits = node.maxHits;
    for (const wolf of state.wolves) wolf.fleeT = 0.01;
    // A new day brings a new quest.
    const next = QUESTS[Math.min(state.day - 1, QUESTS.length - 1)];
    state.quest = { ...next, progress: 0 };
    const nearShelter = state.shelters.some((s) => dist(state.player.x, state.player.y, s.x, s.y) < BUILD.shelterRestRadius);
    if (nearShelter) {
      state.player.health = Math.min(PLAYER.maxHealth, state.player.health + BUILD.restHealth);
      state.player.hunger = Math.min(PLAYER.maxHunger, state.player.hunger + BUILD.restHunger);
      say(`Dawn ${state.dawns} — you survived the night, rested at your shelter.`, 4);
    } else {
      say(`Dawn ${state.dawns} — you survived the night!`, 4);
    }
    if (state.dawns >= DAWNS_TO_WIN) {
      state.won = true;
      return EVENT_DAWN | EVENT_WIN;
    }
    return EVENT_DAWN;
  }

  /** Wildlife wanders on fixed sine paths around its home spot and bolts
   *  when the survivor comes close. Purely ambient: nothing here changes
   *  score, hunger or the wolves. */
  function stepAnimals(dt) {
    const p = state.player;
    for (const a of state.animals) {
      if (a.kind === 'bird') {
        a.x += 46 * dt * a.face;
        if (a.x > FIELD.width + 30) { a.x = -30; a.by = 60 + ((a.by * 7 + 130) % 160); }
        if (a.x < -30) { a.x = FIELD.width + 30; a.by = 60 + ((a.by * 7 + 130) % 160); }
        a.y = a.by + Math.sin(state.time * 1.7 + a.ph) * 14;
        continue;
      }
      const d = dist(a.x, a.y, p.x, p.y);
      if (d < 110 && !state.over) {
        // Bolt away from the survivor.
        const kx = (a.x - p.x) / (d || 1);
        const ky = (a.y - p.y) / (d || 1);
        const sp = a.kind === 'deer' ? 150 : 190;
        a.x += kx * sp * dt;
        a.y += ky * sp * dt;
        a.face = kx >= 0 ? 1 : -1;
      } else {
        // Graze in a slow loop around home; rabbits hop in bursts.
        const wob = a.kind === 'deer' ? 0.11 : 0.35;
        const rad = a.kind === 'deer' ? 46 : 26;
        const nx = a.bx + Math.sin(state.time * wob + a.ph) * rad;
        const ny = a.by + Math.cos(state.time * wob * 0.8 + a.ph) * rad * 0.6;
        const hop = a.kind === 'rabbit' ? Math.max(0, Math.sin(state.time * 3.1 + a.ph)) : 1;
        const prevX = a.x;
        a.x += (nx - a.x) * Math.min(1, dt * 2 * hop);
        a.y += (ny - a.y) * Math.min(1, dt * 2 * hop);
        if (Math.abs(a.x - prevX) > 0.05) a.face = a.x > prevX ? 1 : -1;
      }
      a.x = Math.max(24, Math.min(FIELD.width - 24, a.x));
      a.y = Math.max(90, Math.min(FIELD.height - 24, a.y));
    }
  }

  function stepWolves(dt, events) {
    const p = state.player;
    for (let i = state.wolves.length - 1; i >= 0; i -= 1) {
      const wolf = state.wolves[i];
      const stats = wolf.isAlpha ? ALPHA : WOLF;
      if (wolf.biteCd > 0) wolf.biteCd -= dt;
      if (wolf.fleeT > 0) {
        wolf.fleeT += dt;
        const dx = wolf.x - FIELD.width / 2;
        const dy = wolf.y - FIELD.height / 2;
        const len = Math.hypot(dx, dy) || 1;
        wolf.x += (dx / len) * stats.speed * 1.2 * dt;
        wolf.y += (dy / len) * stats.speed * 1.2 * dt;
        if (wolf.fleeT > 6 || wolf.x < -30 || wolf.x > FIELD.width + 30 || wolf.y < -30 || wolf.y > FIELD.height + 30) {
          state.wolves.splice(i, 1);
        }
        continue;
      }
      const d = dist(wolf.x, wolf.y, p.x, p.y);
      const near = nearestFire(wolf.x, wolf.y);
      let vx = 0;
      let vy = 0;
      if (near.fire && near.d < BUILD.fireLightRadius) {
        // Driven back by the light: pace around its edge, never stepping in.
        const fx = wolf.x - near.fire.x;
        const fy = wolf.y - near.fire.y;
        const fl = Math.hypot(fx, fy) || 1;
        const push = BUILD.fireLightRadius + 8 - fl;
        wolf.x += (fx / fl) * push;
        wolf.y += (fy / fl) * push;
        vx = (-fy / fl) * wolf.pacing * stats.speed * 0.5;
        vy = (fx / fl) * wolf.pacing * stats.speed * 0.5;
      } else {
        vx = ((p.x - wolf.x) / (d || 1)) * stats.speed;
        vy = ((p.y - wolf.y) / (d || 1)) * stats.speed;
      }
      wolf.x += vx * dt;
      wolf.y += vy * dt;
      wolf.x = Math.max(16, Math.min(FIELD.width - 16, wolf.x));
      wolf.y = Math.max(16, Math.min(FIELD.height - 16, wolf.y));
      if (d < stats.biteRange && wolf.biteCd <= 0 && p.invuln <= 0 && !state.over) {
        p.health -= stats.biteDamage;
        wolf.biteCd = stats.biteCooldown;
        p.invuln = PLAYER.invulnerable;
        state.shake = 0.35;
        const kx = (p.x - wolf.x) / (d || 1);
        const ky = (p.y - wolf.y) / (d || 1);
        p.x = Math.max(20, Math.min(FIELD.width - 20, p.x + kx * 26));
        p.y = Math.max(20, Math.min(FIELD.height - 20, p.y + ky * 26));
        say(wolf.isAlpha ? 'The ALPHA bit you! Fight it off or run to the firelight!' : "A wolf bit you! Get to your campfire!", 2.5);
        events |= EVENT_HIT;
      }
    }
    return events;
  }

  const world = {
    get state() {
      return state;
    },

    reset() {
      state = freshState();
    },

    isNight,

    /** The nearest living node to the player, or null when none is in reach. */
    nearestNode() {
      const p = state.player;
      let best = null;
      let bestD = Infinity;
      for (const node of state.nodes) {
        if (node.hits <= 0) continue;
        const d = dist(p.x, p.y, node.x, node.y);
        if (d < bestD) {
          bestD = d;
          best = node;
        }
      }
      return best && bestD <= PLAYER.gatherRange ? { node: best, d: bestD } : null;
    },

    /** Advance the world one fixed step. `mx`/`my` are -1, 0 or 1. */
    step(dt, mx, my) {
      if (state.over || state.won) return 0;
      let events = 0;
      const p = state.player;
      const prevTime = state.timeOfDay;

      // Move.
      const len = Math.hypot(mx, my);
      if (len > 0) {
        p.x += (mx / len) * PLAYER.speed * dt;
        p.y += (my / len) * PLAYER.speed * dt;
        p.faceX = mx / len;
        p.faceY = my / len;
      }
      p.x = Math.max(20, Math.min(FIELD.width - 20, p.x));
      p.y = Math.max(20, Math.min(FIELD.height - 20, p.y));

      // Hunger, starvation and fireside rest.
      p.hunger = Math.max(0, p.hunger - PLAYER.hungerDrain * dt);
      if (p.hunger <= 0) p.health -= PLAYER.starveDamage * dt;
      const near = nearestFire(p.x, p.y);
      if (near.fire && near.d < BUILD.fireWarmRadius && p.health < PLAYER.maxHealth) {
        p.health = Math.min(PLAYER.maxHealth, p.health + PLAYER.firesideHeal * dt);
      }

      // Clocks.
      if (p.invuln > 0) p.invuln -= dt;
      if (p.swingT > 0) p.swingT -= dt;
      if (p.gatherCd > 0) p.gatherCd -= dt;
      if (p.attackCd > 0) p.attackCd -= dt;
      if (state.messageT > 0) state.messageT -= dt;
      if (state.shake > 0) state.shake -= dt;
      state.time += dt;
      state.timeOfDay += dt;

      // Night falls: the wolves come.
      if (!state.nightSpawned && prevTime < NIGHT_START && state.timeOfDay >= NIGHT_START) {
        state.nightSpawned = true;
        spawnWolves();
      }
      // Dawn breaks: a new day, a survived night.
      if (state.timeOfDay >= DAY_LENGTH) {
        state.timeOfDay -= DAY_LENGTH;
        state.nightSpawned = false;
        events |= onDawn();
        if (state.won) return events;
      }

      events = stepWolves(dt, events);
      stepAnimals(dt);

      if (p.health <= 0) {
        p.health = 0;
        state.over = true;
        events |= EVENT_OVER;
      }
      return events;
    },

    /** Gather the nearest node in reach. Returns what was picked, or null. */
    tryGather() {
      const p = state.player;
      if (state.over || state.won || p.gatherCd > 0) return null;
      const found = world.nearestNode();
      if (!found) {
        say('Nothing to gather here — find a pine, a rock, a berry bush or a mushroom patch.', 2);
        return null;
      }
      const node = found.node;
      p.gatherCd = PLAYER.gatherCooldown;
      node.hits -= 1;
      state.gathers += 1;
      state.score += SCORE.gather;
      if (node.kind === KIND_TREE) {
        state.inv.wood += 1;
        say(node.hits > 0 ? 'Chopped wood. The pine has more.' : 'Chopped wood. The pine is down.', 1.5);
        return 'wood';
      }
      if (node.kind === KIND_ROCK) {
        state.inv.stone += 1;
        say(node.hits > 0 ? 'Mined stone.' : 'Mined stone. The rock is spent.', 1.5);
        return 'stone';
      }
      if (node.kind === KIND_HERB) {
        state.inv.herb += NODES.herbYield;
        say(node.hits > 0 ? 'Picked a healing herb. Press Q to use it when hurt.' : 'Picked the last herb from this plant.', 1.5);
        return 'herb';
      }
      if (node.kind === KIND_MUSHROOM) {
        state.inv.mushroom += NODES.mushroomYield;
        say(node.hits > 0 ? 'Picked a wild mushroom. Press Q to eat it when hungry.' : 'Picked the last mushroom from this patch.', 1.5);
        return 'mushroom';
      }
      state.inv.berry += NODES.bushYield;
      say(node.hits > 0 ? `Picked ${NODES.bushYield} berries.` : 'Picked the last berries from this bush.', 1.5);
      return 'berry';
    },

    /** Swing the axe at wolves in reach. Returns how many were killed. */
    tryAttack() {
      const p = state.player;
      if (state.over || state.won || p.attackCd > 0) return 0;
      p.attackCd = PLAYER.attackCooldown;
      p.swingT = 0.25;
      let kills = 0;
      for (let i = state.wolves.length - 1; i >= 0; i -= 1) {
        const wolf = state.wolves[i];
        if (wolf.fleeT > 0) continue;
        if (dist(p.x, p.y, wolf.x, wolf.y) > PLAYER.attackRange) continue;
        wolf.hp -= 1;
        if (wolf.hp <= 0) {
          state.wolves.splice(i, 1);
          if (wolf.isAlpha) {
            state.inv.meat += ALPHA.meatDrop;
            state.alphaKills += 1;
            state.score += SCORE.alphaKill;
            kills += 1;
            questProgress('alpha');
            say(`ALPHA DOWN! +${ALPHA.meatDrop} meat, +${SCORE.alphaKill} score. The pack fears you now.`, 3);
          } else {
            state.inv.meat += 1;
            state.kills += 1;
            state.score += SCORE.wolfKill;
            kills += 1;
            questProgress('slay');
            say('Wolf down! +1 meat. Cook it by eating (Q).', 2.5);
          }
        }
      }
      return kills;
    },

    /** Eat a healing herb first when hurt, else a berry, else meat. Returns what was eaten, or null. */
    tryEat() {
      const p = state.player;
      if (state.over || state.won) return null;
      if (state.inv.herb > 0 && p.health < PLAYER.maxHealth) {
        state.inv.herb -= 1;
        p.health = Math.min(PLAYER.maxHealth, p.health + FOOD.herbHealth);
        p.hunger = Math.min(PLAYER.maxHunger, p.hunger + FOOD.herbHunger);
        say('Used a healing herb. Health up!', 1.5);
        return 'herb';
      }
      if (state.inv.berry > 0 && p.hunger < PLAYER.maxHunger) {
        state.inv.berry -= 1;
        p.hunger = Math.min(PLAYER.maxHunger, p.hunger + FOOD.berryHunger);
        say('Ate a berry. Hunger up.', 1.5);
        return 'berry';
      }
      if (state.inv.mushroom > 0 && (p.hunger < PLAYER.maxHunger || p.health < PLAYER.maxHealth)) {
        state.inv.mushroom -= 1;
        p.hunger = Math.min(PLAYER.maxHunger, p.hunger + FOOD.mushroomHunger);
        p.health = Math.min(PLAYER.maxHealth, p.health + FOOD.mushroomHealth);
        say('Ate a wild mushroom. Hunger and a little health up.', 1.5);
        return 'mushroom';
      }
      if (state.inv.meat > 0 && (p.hunger < PLAYER.maxHunger || p.health < PLAYER.maxHealth)) {
        state.inv.meat -= 1;
        p.hunger = Math.min(PLAYER.maxHunger, p.hunger + FOOD.meatHunger);
        p.health = Math.min(PLAYER.maxHealth, p.health + FOOD.meatHealth);
        say('Ate wolf meat. Hunger and health up.', 1.5);
        return 'meat';
      }
      if (p.hunger >= PLAYER.maxHunger && p.health >= PLAYER.maxHealth) {
        say('Already full and healthy.', 1.5);
        return null;
      }
      say('Nothing to eat — gather berries, mushrooms, herbs or hunt a wolf.', 2);
      return null;
    },

    /** Raise a campfire at the survivor's feet. Returns true when it is built. */
    tryBuildFire() {
      const p = state.player;
      if (state.over || state.won) return false;
      if (state.fires.length >= BUILD.maxFires) {
        say('Two campfires are enough — tend the ones you have.', 2);
        return false;
      }
      if (state.inv.wood < BUILD.campfire.wood || state.inv.stone < BUILD.campfire.stone) {
        say(`A campfire needs ${BUILD.campfire.wood} wood and ${BUILD.campfire.stone} stone.`, 2.5);
        return false;
      }
      state.inv.wood -= BUILD.campfire.wood;
      state.inv.stone -= BUILD.campfire.stone;
      state.fires.push({
        x: Math.max(40, Math.min(FIELD.width - 40, p.x + p.faceX * 42)),
        y: Math.max(40, Math.min(FIELD.height - 40, p.y + p.faceY * 42)),
      });
      state.built += 1;
      questProgress('fire');
      say('Campfire lit! Its light keeps wolves back. Stand close to heal.', 3);
      return true;
    },

    /** Raise a shelter at the survivor's feet. Returns true when it is built. */
    tryBuildShelter() {
      const p = state.player;
      if (state.over || state.won) return false;
      if (state.shelters.length >= BUILD.maxShelters) {
        say('Your shelter already stands.', 2);
        return false;
      }
      if (state.inv.wood < BUILD.shelter.wood || state.inv.stone < BUILD.shelter.stone) {
        say(`A shelter needs ${BUILD.shelter.wood} wood and ${BUILD.shelter.stone} stone.`, 2.5);
        return false;
      }
      state.inv.wood -= BUILD.shelter.wood;
      state.inv.stone -= BUILD.shelter.stone;
      state.shelters.push({
        x: Math.max(50, Math.min(FIELD.width - 50, p.x + p.faceX * 48)),
        y: Math.max(50, Math.min(FIELD.height - 50, p.y + p.faceY * 48)),
      });
      state.built += 1;
      say('Shelter raised! Rest beside it at dawn to recover.', 3);
      return true;
    },
  };

  state = freshState();
  return world;
}
