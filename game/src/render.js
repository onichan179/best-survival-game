// The painter: a 2D canvas view of the wilds, the HUD, and the title, pause
// and end screens. The playfield is a fixed 1280x720 logical area, scaled to
// the window, so the game looks the same at any window size.

import { ALPHA, BUILD, DAWNS_TO_WIN, DAY_LENGTH, FIELD, FONT, NIGHT_START, PALETTE, PLAYER } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

function hexRgb(hex) {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mix(a, b, t) {
  const ca = hexRgb(a);
  const cb = hexRgb(b);
  const r = Math.round(ca[0] + (cb[0] - ca[0]) * t);
  const g = Math.round(ca[1] + (cb[1] - ca[1]) * t);
  const bl = Math.round(ca[2] + (cb[2] - ca[2]) * t);
  return `rgb(${r}, ${g}, ${bl})`;
}

/** 1 in full daylight, ~0.15 in the deep night, blending at dusk and dawn. */
function daylight(timeOfDay) {
  if (timeOfDay < 46) return 1;
  if (timeOfDay < NIGHT_START) return 1 - ((timeOfDay - 46) / 4) * 0.85;
  if (timeOfDay < 73) return 0.15;
  return 0.15 + ((timeOfDay - 73) / 2) * 0.85;
}

const NODE_LABEL = { tree: 'Chop pine', rock: 'Mine rock', bush: 'Pick berries' };

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    scale = Math.min(w / FIELD.width, h / FIELD.height) * dpr;
    offsetX = (canvas.width - FIELD.width * scale) / 2;
    offsetY = (canvas.height - FIELD.height * scale) / 2;
  }
  window.addEventListener('resize', resize);
  resize();

  function bar(x, y, w, h, frac, color) {
    ctx.fillStyle = PALETTE.barBack;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = color;
    ctx.fillRect(x + 2, y + 2, Math.max(0, (w - 4) * Math.min(1, Math.max(0, frac))), h - 4);
  }

  function drawGround(state, light) {
    ctx.fillStyle = mix(PALETTE.grassNight, PALETTE.grassDay, light);
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const d of state.decor) {
      if (d.kind === 'patch') {
        ctx.fillStyle = mix('#4a3826', PALETTE.dirt, light);
        ctx.beginPath();
        ctx.ellipse(d.x, d.y, d.r, d.r * 0.6, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (d.kind === 'grasspatch') {
        ctx.fillStyle = mix('#26331f', '#6fa055', light);
        ctx.beginPath();
        ctx.ellipse(d.x, d.y, d.r, d.r * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (d.kind === 'pond') {
        ctx.fillStyle = mix('#16303a', PALETTE.pondDeep, light);
        ctx.beginPath();
        ctx.ellipse(d.x, d.y, d.rx, d.ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = mix('#2a5560', PALETTE.pondWater, light);
        ctx.beginPath();
        ctx.ellipse(d.x, d.y, d.rx - 6, d.ry - 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(d.x - d.rx * 0.25, d.y - d.ry * 0.2, d.rx * 0.3, 3, -0.2, 0, Math.PI * 2);
        ctx.stroke();
      } else if (d.kind === 'reed') {
        ctx.strokeStyle = mix('#1e2c1c', '#4d8a4a', light);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x - 3, d.y - 16);
        ctx.moveTo(d.x + 3, d.y);
        ctx.lineTo(d.x + 4, d.y - 13);
        ctx.stroke();
      } else if (d.kind === 'fern') {
        ctx.strokeStyle = mix('#22301f', '#4c8a44', light);
        ctx.lineWidth = 2;
        for (const s of [-1, 0, 1]) {
          ctx.beginPath();
          ctx.moveTo(d.x, d.y);
          ctx.quadraticCurveTo(d.x + s * 7, d.y - 9, d.x + s * 11, d.y - 15);
          ctx.stroke();
        }
      } else if (d.kind === 'sapling') {
        ctx.fillStyle = mix('#3a2c1c', PALETTE.trunk, light);
        ctx.fillRect(d.x - 2, d.y - 2, 4, 10);
        ctx.fillStyle = mix(PALETTE.pineDark, PALETTE.pine, light);
        ctx.beginPath();
        ctx.moveTo(d.x, d.y - 24);
        ctx.lineTo(d.x + 11, d.y - 2);
        ctx.lineTo(d.x - 11, d.y - 2);
        ctx.closePath();
        ctx.fill();
      } else if (d.kind === 'shrub') {
        ctx.fillStyle = mix('#2c3d24', '#4c8a44', light);
        ctx.beginPath();
        ctx.arc(d.x - 9, d.y, 10, 0, Math.PI * 2);
        ctx.arc(d.x + 9, d.y - 2, 11, 0, Math.PI * 2);
        ctx.arc(d.x, d.y - 8, 10, 0, Math.PI * 2);
        ctx.fill();
      } else if (d.kind === 'log') {
        ctx.fillStyle = mix('#3a2a18', '#7a5230', light);
        ctx.beginPath();
        ctx.ellipse(d.x, d.y, 26, 8, 0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = mix('#5c4630', '#a9835a', light);
        ctx.beginPath();
        ctx.ellipse(d.x + 24, d.y + 4, 6, 6, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (d.kind === 'stump') {
        ctx.fillStyle = mix('#3a2a18', '#7a5230', light);
        ctx.beginPath();
        ctx.ellipse(d.x, d.y, 12, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = mix('#5c4630', '#c9a878', light);
        ctx.beginPath();
        ctx.ellipse(d.x, d.y - 2, 9, 6, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (d.kind === 'glowstone') {
        ctx.fillStyle = mix('#3a4a44', '#8d9299', light);
        ctx.beginPath();
        ctx.moveTo(d.x - 9, d.y + 4);
        ctx.lineTo(d.x - 5, d.y - 7);
        ctx.lineTo(d.x + 5, d.y - 8);
        ctx.lineTo(d.x + 9, d.y + 4);
        ctx.closePath();
        ctx.fill();
        if (light < 0.6) {
          ctx.fillStyle = `rgba(127, 224, 192, ${0.25 + 0.2 * Math.sin(d.x)})`;
          ctx.beginPath();
          ctx.arc(d.x, d.y - 2, 12, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = PALETTE.glowstone;
          ctx.beginPath();
          ctx.arc(d.x, d.y - 2, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (d.kind === 'tuft') {
        ctx.strokeStyle = mix('#22301f', '#4c7a3d', light);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(d.x - 4, d.y);
        ctx.lineTo(d.x - 2, d.y - 7);
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x, d.y - 9);
        ctx.moveTo(d.x + 4, d.y);
        ctx.lineTo(d.x + 2, d.y - 7);
        ctx.stroke();
      } else if (d.kind === 'flower') {
        ctx.fillStyle = mix('#5c4a6b', '#e8c85a', light);
        ctx.beginPath();
        ctx.arc(d.x, d.y, 3, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = mix('#3a3f45', '#9aa0a8', light);
        ctx.beginPath();
        ctx.arc(d.x, d.y, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawNode(node, light) {
    const { x, y } = node;
    ctx.save();
    ctx.translate(x, y);
    if (node.kind === 'tree') {
      ctx.fillStyle = mix('#3a2c1c', PALETTE.trunk, light);
      ctx.fillRect(-4, -6, 8, 22);
      const green = node.hits > 0 ? mix(PALETTE.pineDark, PALETTE.pine, light) : mix('#1c241c', '#4a5a44', light);
      ctx.fillStyle = green;
      ctx.beginPath();
      ctx.moveTo(0, -52);
      ctx.lineTo(24, -8);
      ctx.lineTo(-24, -8);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, -38);
      ctx.lineTo(18, 2);
      ctx.lineTo(-18, 2);
      ctx.closePath();
      ctx.fill();
      if (node.hits <= 0) {
        ctx.fillStyle = mix('#2c241c', '#8a7a5a', light);
        ctx.fillRect(-7, -4, 14, 8);
      }
    } else if (node.kind === 'rock') {
      ctx.fillStyle = node.hits > 0 ? mix(PALETTE.rockDark, PALETTE.rock, light) : mix('#4a4d52', '#7a7e85', light);
      ctx.beginPath();
      ctx.moveTo(-20, 8);
      ctx.lineTo(-12, -14);
      ctx.lineTo(8, -18);
      ctx.lineTo(20, 0);
      ctx.lineTo(12, 10);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.beginPath();
      ctx.moveTo(-12, -14);
      ctx.lineTo(8, -18);
      ctx.lineTo(2, -4);
      ctx.closePath();
      ctx.fill();
    } else if (node.kind === 'herb') {
      ctx.strokeStyle = mix(PALETTE.herbLeaf, '#5a9e4b', light);
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, 4);
      ctx.lineTo(-6, -12);
      ctx.moveTo(0, 4);
      ctx.lineTo(0, -16);
      ctx.moveTo(0, 4);
      ctx.lineTo(6, -12);
      ctx.stroke();
      if (node.hits > 0) {
        ctx.fillStyle = mix('#6b4a8a', PALETTE.herbBloom, light);
        for (const [bx, by] of [[-6, -13], [0, -17], [6, -13]]) {
          ctx.beginPath();
          ctx.arc(bx, by, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (node.kind === 'mushroom') {
      if (light < 0.6 && node.hits > 0) {
        ctx.fillStyle = 'rgba(217, 95, 75, 0.22)';
        ctx.beginPath();
        ctx.arc(0, -6, 16, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = mix('#8a7a5a', PALETTE.mushroomStem, light);
      ctx.fillRect(-2, -8, 4, 12);
      ctx.fillRect(9, -5, 4, 9);
      if (node.hits > 0) {
        ctx.fillStyle = mix('#7a2a20', PALETTE.mushroomCap, light);
        ctx.beginPath();
        ctx.arc(0, -9, 8, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.arc(11, -6, 6, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
        ctx.beginPath();
        ctx.arc(-3, -12, 1.6, 0, Math.PI * 2);
        ctx.arc(3, -10, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.fillStyle = mix(PALETTE.berryLeaf, '#4c8a44', light);
      ctx.beginPath();
      ctx.arc(-10, 2, 13, 0, Math.PI * 2);
      ctx.arc(10, 0, 14, 0, Math.PI * 2);
      ctx.arc(0, -10, 13, 0, Math.PI * 2);
      ctx.fill();
      if (node.hits > 0) {
        ctx.fillStyle = mix('#7a2a32', PALETTE.berryFruit, light);
        for (const [bx, by] of [[-8, -6], [8, -8], [0, 4], [12, 4], [-12, 6]]) {
          ctx.beginPath();
          ctx.arc(bx, by, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }

  function drawShelter(s, light) {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.fillStyle = mix(PALETTE.shelterDark, PALETTE.shelter, light);
    ctx.beginPath();
    ctx.moveTo(-34, 14);
    ctx.lineTo(0, -26);
    ctx.lineTo(34, 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = mix('#241a10', '#2e2114', light);
    ctx.beginPath();
    ctx.moveTo(-12, 14);
    ctx.lineTo(0, -8);
    ctx.lineTo(12, 14);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = mix(PALETTE.shelterDark, '#5d3d22', light);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-34, 14);
    ctx.lineTo(0, -26);
    ctx.lineTo(34, 14);
    ctx.stroke();
    ctx.restore();
  }

  function drawFire(fire, time, light) {
    const flick = Math.sin(time * 9 + fire.x) * 0.5 + Math.sin(time * 13.7 + fire.y) * 0.5;
    const glowR = BUILD.fireLightRadius + flick * 6;
    const grad = ctx.createRadialGradient(fire.x, fire.y, 8, fire.x, fire.y, glowR);
    grad.addColorStop(0, 'rgba(255, 190, 60, 0.5)');
    grad.addColorStop(0.5, 'rgba(255, 140, 46, 0.18)');
    grad.addColorStop(1, 'rgba(255, 140, 46, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(fire.x, fire.y, glowR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = mix('#5c616a', '#9aa0a8', light);
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(fire.x + Math.cos(a) * 16, fire.y + Math.sin(a) * 12, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = mix('#4a3220', '#7a5230', light);
    ctx.fillRect(fire.x - 12, fire.y - 2, 24, 5);
    ctx.fillRect(fire.x - 12, fire.y + 2, 24, 5);
    const h = 22 + flick * 4;
    ctx.fillStyle = PALETTE.fireEdge;
    ctx.beginPath();
    ctx.moveTo(fire.x - 9, fire.y);
    ctx.quadraticCurveTo(fire.x - 4, fire.y - h, fire.x, fire.y - h - 6);
    ctx.quadraticCurveTo(fire.x + 4, fire.y - h, fire.x + 9, fire.y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.fireMid;
    ctx.beginPath();
    ctx.moveTo(fire.x - 6, fire.y);
    ctx.quadraticCurveTo(fire.x - 2, fire.y - h * 0.7, fire.x, fire.y - h * 0.75);
    ctx.quadraticCurveTo(fire.x + 2, fire.y - h * 0.7, fire.x + 6, fire.y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.fireCore;
    ctx.beginPath();
    ctx.arc(fire.x, fire.y - 4, 4 + flick, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawWolf(wolf, light, time) {
    const bob = Math.sin(time * 8 + wolf.x * 0.05) * 1.5;
    const s = wolf.isAlpha ? 1.45 : 1;
    const fur = wolf.isAlpha ? PALETTE.alphaFur : PALETTE.wolf;
    const furDark = wolf.isAlpha ? PALETTE.alphaDark : PALETTE.wolfDark;
    ctx.save();
    ctx.translate(wolf.x, wolf.y + bob * 0.4);
    ctx.scale(s, s);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 12, 18, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = mix(furDark, fur, light);
    ctx.beginPath();
    ctx.ellipse(0, 0, 20, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(16, -6, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(10, -13);
    ctx.lineTo(13, -21);
    ctx.lineTo(17, -13);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(16, -13);
    ctx.lineTo(19, -21);
    ctx.lineTo(23, -13);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-18, 2);
    ctx.quadraticCurveTo(-30, -2 + bob, -26, -10);
    ctx.quadraticCurveTo(-20, -4, -16, -2);
    ctx.closePath();
    ctx.fill();
    if (wolf.isAlpha) {
      // A dark mane along the Alpha's back.
      ctx.fillStyle = mix('#1c1c22', '#2e2e38', light);
      ctx.beginPath();
      ctx.moveTo(-14, -8);
      ctx.lineTo(-8, -18);
      ctx.lineTo(-2, -10);
      ctx.lineTo(4, -18);
      ctx.lineTo(10, -9);
      ctx.closePath();
      ctx.fill();
    }
    if (light < 0.6 || wolf.isAlpha) {
      ctx.fillStyle = wolf.isAlpha ? PALETTE.alphaEye : PALETTE.wolfEye;
      ctx.beginPath();
      ctx.arc(18, -8, wolf.isAlpha ? 3 : 2.2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#1c1c1c';
      ctx.beginPath();
      ctx.arc(18, -8, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    const maxHp = wolf.isAlpha ? ALPHA.hp : 3;
    for (let i = 0; i < wolf.hp; i += 1) {
      ctx.fillStyle = wolf.isAlpha ? '#ff2e2e' : '#e5534b';
      ctx.fillRect(-12 + i * 9, -30, 7, 3);
    }
    void maxHp;
    ctx.restore();
  }

  function drawAnimals(state, light, time) {
    for (const a of state.animals) {
      ctx.save();
      ctx.translate(a.x, a.y);
      if (a.kind === 'bird') {
        const flap = Math.sin(time * 10 + a.ph) * 5;
        ctx.strokeStyle = mix('#1c241c', '#2e2e38', light);
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-8, 0);
        ctx.quadraticCurveTo(-3, -6 - flap, 0, 0);
        ctx.quadraticCurveTo(3, -6 - flap, 8, 0);
        ctx.stroke();
      } else if (a.kind === 'deer') {
        ctx.scale(a.face, 1);
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.beginPath();
        ctx.ellipse(0, 12, 16, 4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = mix(PALETTE.deerDark, PALETTE.deerFur, light);
        ctx.beginPath();
        ctx.ellipse(0, 0, 17, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(14, -8, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = mix(PALETTE.deerDark, '#4a3520', light);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(12, -13);
        ctx.lineTo(10, -20);
        ctx.moveTo(15, -13);
        ctx.lineTo(16, -21);
        ctx.stroke();
        ctx.fillStyle = mix(PALETTE.deerDark, PALETTE.deerFur, light);
        ctx.fillRect(-12, 4, 3, 9);
        ctx.fillRect(-5, 4, 3, 9);
        ctx.fillRect(5, 4, 3, 9);
        ctx.fillRect(11, 4, 3, 9);
      } else {
        // Rabbit: a small grey puff that hops.
        const hop = Math.max(0, Math.sin(time * 3.1 + a.ph)) * -4;
        ctx.translate(0, hop);
        ctx.scale(a.face, 1);
        ctx.fillStyle = 'rgba(0,0,0,0.2)';
        ctx.beginPath();
        ctx.ellipse(0, 6, 9, 3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = mix('#6e6a60', PALETTE.rabbitFur, light);
        ctx.beginPath();
        ctx.ellipse(0, 0, 10, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(8, -5, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(5, -14, 2.5, 9);
        ctx.fillRect(9, -14, 2.5, 9);
        ctx.fillStyle = '#1c1c1c';
        ctx.beginPath();
        ctx.arc(10, -6, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawPlayer(p, time) {
    if (p.invuln > 0 && Math.floor(time * 12) % 2 === 0) return;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(0, 14, 16, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.playerDark;
    ctx.beginPath();
    ctx.arc(0, 2, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.player;
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2c9a0';
    ctx.beginPath();
    ctx.arc(p.faceX * 4, p.faceY * 4 - 4, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.playerDark;
    ctx.beginPath();
    ctx.arc(p.faceX * 4, p.faceY * 4 - 6, 8.5, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1c1c1c';
    ctx.beginPath();
    ctx.arc(p.faceX * 6 + 3, p.faceY * 4 - 4, 1.6, 0, Math.PI * 2);
    ctx.arc(p.faceX * 6 - 3, p.faceY * 4 - 4, 1.6, 0, Math.PI * 2);
    ctx.fill();
    if (p.swingT > 0) {
      const ang = Math.atan2(p.faceY, p.faceX) + (0.25 - p.swingT) * 10;
      ctx.strokeStyle = '#c9c4ae';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(ang) * 30, Math.sin(ang) * 30);
      ctx.stroke();
      ctx.fillStyle = '#8d9299';
      ctx.beginPath();
      ctx.arc(Math.cos(ang) * 32, Math.sin(ang) * 32, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /** Drifting clouds by day, rising embers by the fires, fireflies at night. */
  function drawAmbience(state, light, time) {
    if (light > 0.85) {
      // Soft clouds sliding across the sky.
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      for (let i = 0; i < 6; i += 1) {
        const cx = ((i * 240 + time * 9 + 200) % 1500) - 110;
        const cy = 48 + i * 26;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 64, 16, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + 34, cy + 6, 44, 12, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Embers rising from every lit campfire.
    for (const fire of state.fires) {
      for (let i = 0; i < 7; i += 1) {
        const cycle = ((time * 0.5 + i / 7 + fire.x * 0.01) % 1);
        const ex = fire.x + Math.sin((i * 2.3 + time) * 1.7) * 14 * (1 - cycle);
        const ey = fire.y - 8 - cycle * 64;
        ctx.fillStyle = `rgba(255, ${Math.round(150 - cycle * 60)}, 40, ${0.85 * (1 - cycle)})`;
        ctx.beginPath();
        ctx.arc(ex, ey, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (light < 0.6) {
      // Fireflies wandering the dark wilds.
      for (let i = 0; i < 24; i += 1) {
        const fx = (i * 97 + Math.sin(time * 0.6 + i * 1.9) * 46 + 140) % FIELD.width;
        const fy = 140 + ((i * 61) % 420) + Math.cos(time * 0.8 + i * 2.7) * 22;
        const glow = 0.35 + 0.4 * Math.abs(Math.sin(time * 1.4 + i));
        ctx.fillStyle = `rgba(220, 255, 120, ${glow})`;
        ctx.beginPath();
        ctx.arc(fx, fy, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawHud(state, best, light) {
    const p = state.player;
    ctx.textBaseline = 'alphabetic';
    // Top bar.
    ctx.fillStyle = PALETTE.hudPanel;
    ctx.fillRect(16, 14, 330, 88);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 22px ${FONT}`;
    ctx.fillText(`Day ${state.day}`, 30, 42);
    ctx.font = `15px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    const clock = state.timeOfDay < NIGHT_START ? 'Day' : 'Night';
    ctx.fillText(`${clock} ${Math.floor(state.timeOfDay)}s / ${DAY_LENGTH}s`, 30, 64);
    // Today's quest, with its progress.
    if (state.quest) {
      ctx.font = `600 13px ${FONT}`;
      ctx.fillStyle = state.quest.done ? '#ffd23e' : '#e8e4c8';
      const qtext = state.quest.done
        ? `✓ ${state.quest.text.replace('Quest: ', '')} (+${state.quest.bonus})`
        : `${state.quest.text} (${state.quest.progress}/${state.quest.target})`;
      ctx.fillText(qtext, 30, 90);
    }
    for (let i = 0; i < DAWNS_TO_WIN; i += 1) {
      ctx.fillStyle = i < state.dawns ? '#ffd23e' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(300 + i * 22, 34, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.barBack;
    ctx.fillRect(252, 52, 80, 8);
    ctx.fillStyle = state.timeOfDay < NIGHT_START ? '#ffd23e' : '#8fa8d8';
    ctx.fillRect(254, 54, 76 * (state.timeOfDay / DAY_LENGTH), 4);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `13px ${FONT}`;
    ctx.fillText('Dawns', 252, 46);

    // Health and hunger, top right.
    ctx.fillStyle = PALETTE.hudPanel;
    ctx.fillRect(FIELD.width - 286, 14, 270, 84);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 15px ${FONT}`;
    ctx.fillText('Health', FIELD.width - 272, 38);
    bar(FIELD.width - 272, 44, 120, 12, p.health / PLAYER.maxHealth, PALETTE.barHealth);
    ctx.fillText(`${Math.ceil(p.health)}`, FIELD.width - 146, 56);
    ctx.fillText('Hunger', FIELD.width - 272, 74);
    bar(FIELD.width - 272, 80, 120, 12, p.hunger / PLAYER.maxHunger, PALETTE.barHunger);
    ctx.fillText(`${Math.ceil(p.hunger)}`, FIELD.width - 146, 92);
    void best;

    // Inventory, bottom left.
    ctx.fillStyle = PALETTE.hudPanel;
    ctx.fillRect(16, FIELD.height - 58, 480, 42);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 16px ${FONT}`;
    const inv = state.inv;
    ctx.fillText(`Wood ${inv.wood}   Stone ${inv.stone}   Berry ${inv.berry}   Herb ${inv.herb}   Shroom ${inv.mushroom}   Meat ${inv.meat}`, 30, FIELD.height - 31);

    // Score, bottom right.
    ctx.fillStyle = PALETTE.hudPanel;
    ctx.fillRect(FIELD.width - 176, FIELD.height - 58, 160, 42);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 16px ${FONT}`;
    ctx.fillText(`Score ${state.score}`, FIELD.width - 162, FIELD.height - 31);

    // Message line.
    if (state.messageT > 0 && state.message) {
      ctx.font = `600 17px ${FONT}`;
      const w = ctx.measureText(state.message).width;
      ctx.fillStyle = 'rgba(12, 18, 14, 0.72)';
      ctx.fillRect((FIELD.width - w) / 2 - 14, 92, w + 28, 32);
      ctx.fillStyle = PALETTE.text;
      ctx.fillText(state.message, (FIELD.width - w) / 2, 114);
    }
  }

  function hintText(state) {
    const p = state.player;
    if (state.wolves.some((w) => w.isAlpha && w.fleeT <= 0)) return 'The ALPHA is here! 6 axe hits — it drops 2 meat. Stay in the firelight!';
    if (state.wolves.length > 0) return 'Wolves! Space / click to swing your axe — or stay in the firelight.';
    if (p.health < 60 && state.inv.herb > 0) return 'Q — Use a healing herb to mend your wounds.';
    if (p.hunger < 35 && (state.inv.berry > 0 || state.inv.meat > 0)) return 'Q — Eat something before you starve.';
    if (state.fires.length === 0 && state.inv.wood >= BUILD.campfire.wood && state.inv.stone >= BUILD.campfire.stone) {
      return '1 — Build a campfire (5 wood, 3 stone) before night falls.';
    }
    if (state.shelters.length < BUILD.maxShelters && state.inv.wood >= BUILD.shelter.wood && state.inv.stone >= BUILD.shelter.stone) {
      return '2 — Build a shelter (8 wood, 4 stone) to rest at dawn.';
    }
    return 'WASD — Move · E — Gather wood, stone, berries, herbs, mushrooms · Q — Eat / Heal · 1 — Campfire · 2 — Shelter';
  }

  function drawHint(state) {
    const text = hintText(state);
    ctx.font = `15px ${FONT}`;
    const w = ctx.measureText(text).width;
    ctx.fillStyle = 'rgba(12, 18, 14, 0.6)';
    ctx.fillRect((FIELD.width - w) / 2 - 12, FIELD.height - 96, w + 24, 28);
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(text, (FIELD.width - w) / 2, FIELD.height - 77);
  }

  function panel(title, lines, accent) {
    ctx.fillStyle = 'rgba(8, 12, 10, 0.78)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = 'rgba(12, 18, 14, 0.92)';
    ctx.fillRect(290, 150, 700, 420);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.strokeRect(290, 150, 700, 420);
    ctx.textAlign = 'center';
    ctx.fillStyle = accent;
    ctx.font = `800 54px ${FONT}`;
    ctx.fillText(title, FIELD.width / 2, 232);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `19px ${FONT}`;
    let y = 282;
    for (const line of lines) {
      ctx.fillText(line, FIELD.width / 2, y);
      y += 32;
    }
    ctx.textAlign = 'left';
  }

  return {
    draw(state, screen, best) {
      const light = daylight(state.timeOfDay);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#0c120e';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
      if (state.shake > 0) {
        ctx.translate((Math.random() - 0.5) * 8 * state.shake, (Math.random() - 0.5) * 8 * state.shake);
      }
      drawGround(state, light);
      for (const node of state.nodes) drawNode(node, light);
      drawAnimals(state, light, state.time);
      for (const s of state.shelters) drawShelter(s, light);
      for (const fire of state.fires) drawFire(fire, state.time, light);
      for (const wolf of state.wolves) drawWolf(wolf, light, state.time);
      drawPlayer(state.player, state.time);
      drawAmbience(state, light, state.time);
      if (light < 0.6) {
        const veil = (0.6 - light) * 0.55;
        ctx.fillStyle = `rgba(8, 14, 40, ${veil})`;
        ctx.fillRect(0, 0, FIELD.width, FIELD.height);
        ctx.fillStyle = '#e8e4c8';
        for (const star of state.stars) {
          ctx.beginPath();
          ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(1130, 148, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(8, 14, 40, ${veil})`;
        ctx.beginPath();
        ctx.arc(1122, 142, 22, 0, Math.PI * 2);
        ctx.fill();
      } else if (light < 1) {
        ctx.fillStyle = PALETTE.duskVeil;
        ctx.globalAlpha = (1 - light) / 0.85;
        ctx.fillRect(0, 0, FIELD.width, FIELD.height);
        ctx.globalAlpha = 1;
      }
      drawHud(state, best, light);
      if (screen === SCREEN_PLAY) drawHint(state);

      if (screen === SCREEN_TITLE) {
        panel('EMBERFALL', [
          'Survive the Wilds',
          '',
          'Gather by day. Build by dusk. Outlast the wolves by night.',
          `Survive ${DAWNS_TO_WIN} dawns to win — and beware the Alpha from night two.`,
          'Daily quests pay bonus score. Healing herbs mend your wounds.',
          '',
          'WASD / Arrows — Move      E — Gather      Q — Eat / Heal',
          'Space / Click — Swing axe      1 — Campfire      2 — Shelter',
          '',
          'Press Space or click to begin',
          best > 0 ? `Best score: ${best}` : '',
        ], '#ff8c2e');
      } else if (screen === SCREEN_PAUSED) {
        panel('PAUSED', ['The wilds wait for no one — but they will wait for you.', '', 'Press P to carry on'], '#8fa8d8');
      } else if (screen === SCREEN_OVER) {
        panel('THE WILDS TOOK YOU', [
          `You fell on day ${state.day}, after ${state.dawns} ${state.dawns === 1 ? 'dawn' : 'dawns'}.`,
          `Score ${state.score}   ·   Best ${Math.max(best, state.score)}`,
          '',
          'Gathered ' + state.gathers + ' · Wolves slain ' + state.kills + ' · Alphas slain ' + state.alphaKills + ' · Quests ' + state.questsDone + ' · Built ' + state.built,
          '',
          'Press Space to try again',
        ], '#e5534b');
      } else if (screen === SCREEN_WIN) {
        panel('THREE DAWNS', [
          'You survived the wilds!',
          `Score ${state.score}   ·   Best ${Math.max(best, state.score)}`,
          '',
          'Gathered ' + state.gathers + ' · Wolves slain ' + state.kills + ' · Alphas slain ' + state.alphaKills + ' · Quests ' + state.questsDone + ' · Built ' + state.built,
          '',
          'Press Space to play again',
        ], '#ffd23e');
      }
    },
  };
}
