import { beginScene } from './layout.js';
import { drawExplorer } from './heroes.js?v=155';
import { drawClueCard } from './clue-card-art.js';
import { clamp } from './field-base.js';
import { TILE_W, TILE_H } from './palace-core.js';
import { terrainAt, objectsAt, palaceHint } from './palace-maps.js';
import { drawPalaceFloor, drawPalaceTile, drawPalaceProp, drawPalaceGate } from './palace-art.js';

const W = 390, H = 500, TAU = Math.PI * 2;
export async function loadPalaceAssets(character) {
  const images = {};
  await Promise.all(['idle', 'walk'].map(async pose => {
    const file = character.id + '-' + pose + '.webp';
    const image = new Image();
    image.src = new URL('../assets/hero-v153/' + file, import.meta.url).href;
    await image.decode();
    images[file] = image;
  }));
  return images;
}

function disk(c, x, y, size, color) {
  c.beginPath();
  c.arc(x, y, size, 0, TAU);
  c.fillStyle = color;
  c.fill();
}

function panel(c, x, y, w, h, r, color) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fillStyle = color;
  c.fill();
}

function sparkle(c, x, y, size) {
  c.beginPath();
  c.moveTo(x, y - size);
  for (const dx of [1, -1]) {
    c.quadraticCurveTo(x, y, x + dx * size * 0.75, y);
    c.quadraticCurveTo(x, y, x, y + dx * size);
  }
  c.fillStyle = '#fff7ac';
  c.fill();
}

// The expanding circle reveals the new world at the same coordinates.
function iris(c, cx, cy, r, rewind, reveal) {
  c.save();
  c.beginPath();
  c.arc(cx, cy, r, 0, TAU);
  c.clip();
  reveal();
  c.restore();
  c.save();
  c.beginPath();
  c.arc(cx, cy, r, 0, TAU);
  c.strokeStyle = rewind ? '#b8e6ff' : '#fff6b6';
  c.lineWidth = 3;
  c.stroke();
  c.beginPath();
  c.arc(cx, cy, r + 6, 0, TAU);
  c.lineWidth = 1;
  c.stroke();
  for (let i = 0; i < 16; i++) {
    const angle = i * TAU / 16 + r * 0.004;
    sparkle(c, cx + r * Math.cos(angle), cy + r * Math.sin(angle), i % 2 ? 4 : 7);
  }
  c.restore();
}

function bronzeMirror(c, x, y, radius) {
  disk(c, x, y, radius, '#734a37');
  disk(c, x, y, radius * 0.92, '#e3b462');
  disk(c, x, y, radius * 0.78, '#487e7a');
  disk(c, x, y, radius * 0.62, '#b6f1e7');
  disk(c, x - radius * 0.13, y - radius * 0.13, radius * 0.41, '#e4fff4');
  for (let n = 0; n < 8; n++) {
    const angle = TAU * n / 8;
    disk(c, x + Math.cos(angle) * radius * 0.77, y + Math.sin(angle) * radius * 0.77, radius * 0.08, '#fff3bc');
  }
}

function animateBriefing(c, images, character, t) {
  const beat = t % 5.6;
  const gate = past => {
    c.save();
    c.translate(93, 63);
    drawPalaceGate(c, null, { past });
    c.restore();
  };
  if (beat > 4.7) {
    gate(false);
    c.save();
    c.globalAlpha = (5.6 - beat) / 0.9;
    gate(true);
    c.restore();
  } else if (beat > 2.1) {
    gate(true);
  } else if (beat > 1.38) {
    const radius = (beat - 1.38) * 185;
    c.save();
    c.beginPath();
    c.rect(0, 0, 180, 115);
    c.arc(64, 74, radius, 0, TAU);
    c.clip('evenodd');
    gate(false);
    c.restore();
    iris(c, 64, 74, radius, false, () => gate(true));
  } else gate(false);
  const walk = Math.min(1, beat / 1.2);
  const player = { x: 16 + walk * 31, y: 105, dir: 'right', moving: walk < 1, walk: beat };
  drawExplorer(c, images, character, player, 0.92);
  bronzeMirror(c, player.x + 16, 80 - walk * 6, 9);
  sparkle(c, player.x + 20, 66, 3 + 2 * Math.sin(t * 5));
}

function courtyardLife(c, map, camera, t) {
  c.save();
  c.translate(-camera.x, -camera.y);
  if (map.room === 0) {
    const x = (map.gate.x + 3.5) * TILE_W;
    const y = 16.5 * TILE_H;
    c.save();
    c.translate(x - 25, y + 8 - 3 * Math.max(0, Math.sin(t * 5)));
    c.rotate(0.1 * Math.sin(t * 3));
    c.strokeStyle = '#975432';
    c.lineCap = 'round';
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(1, -3);
    c.bezierCurveTo(18, -3, 11, -22, 5, -13);
    c.stroke();
    disk(c, 0, -4, 5, '#ba673e');
    disk(c, -4, -9, 4.6, '#da8953');
    disk(c, -3, -13, 2.2, '#975432');
    disk(c, -5.8, -9, 1, '#302e33');
    disk(c, -3, -4.6, 2.6, '#ffdcaa');
    c.restore();
    const flight = t % 15;
    if (flight < 5) {
      c.translate(x + 130 - 98 * flight, y - 180 + 18 * Math.sin(flight));
      c.strokeStyle = '#394f5b';
      c.lineWidth = 2.4;
      for (const side of [-1, 1]) {
        c.beginPath();
        c.moveTo(0, 0);
        c.quadraticCurveTo(side * 4, -5, side * 10, -4 + Math.sin(t * 13) * 4);
        c.stroke();
      }
    }
  } else {
    for (const [index, bank] of map.banks.entries()) {
      const beat = t + index * 3;
      c.save();
      c.translate((bank + 1.4) * TILE_W + 19 * Math.cos(beat), 13.3 * TILE_H + 14 * Math.sin(beat * 1.7));
      c.scale(0.72 + 0.27 * Math.cos(t * 16), 1);
      for (const side of [-1, 1]) {
        disk(c, side * 3.6, -2, 3.5, '#7b6f9e');
        disk(c, side * 3.6, -2, 2.4, '#f2d7ff');
        disk(c, side * 2.3, 2, 2, '#a79ae9');
      }
      c.restore();
    }
  }
  c.restore();
}

function drift(c, map, state, t, camera) {
  if (map.room === 2) return;
  if (!state.past) courtyardLife(c, map, camera, t);
  c.save();
  for (let i = 0; i < 16; i++) {
    const x = ((i * 137 + t * 9 - camera.x * 0.3 + W) % (W + 32)) - 16;
    const y = ((i * 61 + t * (8 + i % 5) - camera.y * 0.2 + H) % (H + 30)) - 15;
    c.save();
    c.translate(x + 11 * Math.sin(t * 0.8 + i), y);
    c.rotate(i + t * 1.2);
    c.fillStyle = state.past ? '#ffdedaf0' : '#f1b474cf';
    c.beginPath();
    c.ellipse(0, 0, 1.6, 3.2, 0, 0, TAU);
    c.fill();
    c.restore();
  }
  c.restore();
}

function paintWorld(c, map, state, collected, camera, t) {
  const left = Math.max(0, Math.floor(camera.x / TILE_W) - 1);
  const right = Math.min(map.width - 1, Math.floor((camera.x + W) / TILE_W) + 1);
  const top = Math.max(0, Math.floor(camera.y / TILE_H) - 1);
  const bottom = Math.min(map.height - 1, Math.floor((camera.y + H) / TILE_H) + 2);
  const objects = objectsAt(map, state, collected);
  c.save();
  c.translate(-camera.x, -camera.y);
  for (const layer of [drawPalaceFloor, drawPalaceTile]) {
    for (let y = top; y <= bottom; y++) {
      c.save();
      c.translate(left * TILE_W, y * TILE_H);
      for (let x = left; x <= right; x++) {
        const tile = terrainAt(map, state, x, y);
        layer(c, map, state, x, y, tile, t);
        c.translate(TILE_W, 0);
      }
      c.restore();
      if (layer === drawPalaceFloor) continue;
      if (map.gate?.y === y) {
        c.save();
        c.translate(map.gate.x * TILE_W, y * TILE_H);
        drawPalaceGate(c, map, state);
        c.restore();
      }
      for (const o of objects) {
        if (o.y !== y || o.x < left || o.x > right) continue;
        c.save();
        c.translate(o.x * TILE_W, y * TILE_H);
        drawPalaceProp(c, map, state, o, t);
        if (o.type === 'relic') {
          sparkle(c, 9, 3 + Math.sin(t * 4) * 3, 5);
          sparkle(c, 35, 13, 3 + Math.sin(t * 5) * 2);
        }
        c.restore();
      }
    }
  }
  c.restore();
  drift(c, map, state, t, camera);
}

const ink = {
  water: '#67a5b5', wall: '#8b7b68', tree: '#76926d', rubble: '#948980',
  shelves: '#84614f', log: '#d2964e', gate: '#d89160', bridge: '#fff9e9',
};

// Keep the small floor plan clear of the player when exploring the north wall.
function floorPlan(c, game, px, py) {
  const { map, state, player } = game;
  const scale = 4;
  const w = map.width * scale, h = map.height * scale;
  const left = px > 259 && py < 161 ? 14 : W - w - 14;
  c.save();
  c.translate(left, 14);
  panel(c, -5, -4, w + 10, h + 10, 8, '#352d2930');
  panel(c, -5, -5, w + 10, h + 10, 8, '#fcf5dff5');
  c.fillStyle = '#e9ddba';
  c.fillRect(0, 0, w, h);
  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      const tile = terrainAt(map, state, x, y);
      if (!ink[tile]) continue;
      c.fillStyle = ink[tile];
      c.fillRect(x * scale, y * scale, scale, scale);
    }
  }
  for (const o of objectsAt(map, state, game.collected)) {
    if (o.type === 'sapling') continue;
    const x = (o.x + 0.5) * scale, y = (o.y + 0.5) * scale;
    if (o.type === 'relic') {
      disk(c, x, y, 3.2, '#94451d');
      disk(c, x, y, 2.2, '#ffcb44');
    } else {
      panel(c, x - 2, y - 2, 4, 4, 1, '#8355a5');
    }
  }
  const x = player.x / TILE_W * scale, y = player.y / TILE_H * scale;
  disk(c, x, y, 4, '#fff');
  disk(c, x, y, 2.8, '#d3373e');
  c.restore();
}

function banner(c, text, centerY, color = '#263e42ee') {
  if (!text) return;
  c.save();
  c.font = '700 14px "Noto Sans KR", sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const lines = [];
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? line + ' ' + word : word;
    if (line && c.measureText(next).width > 318) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  lines.push(line);
  const w = Math.min(366, Math.max(...lines.map(s => c.measureText(s).width)) + 30);
  const h = 14 + 20 * lines.length;
  panel(c, (W - w) / 2, centerY - h / 2, w, h, 12, color);
  c.fillStyle = '#fffbed';
  lines.forEach((s, i) => c.fillText(s, W / 2, centerY + 1 + (i - (lines.length - 1) / 2) * 20));
  c.restore();
}

function showHint(c, game, py) {
  const { map, state, cell } = game;
  if (game.phase === 'exhausted') {
    c.fillStyle = '#18283157';
    c.fillRect(0, 0, W, H);
    banner(c, '전환 횟수를 모두 썼어요.', 202);
    const next = game.room === 2 ? '결과 보기' : '다음 공간으로';
    banner(c, '회귀로 돌아가기  ·  조사로 ' + next, 255);
    return;
  }
  if (game.wave || game.ended) return;
  const hintY = py > 400 ? 130 : 465;
  if (game.messageLeft > 0) {
    banner(c, game.message, hintY);
  } else if (game.nearby) {
    const nearby = game.nearby;
    const ox = (nearby.x + 0.5) * TILE_W - game.camera.x;
    const oy = (nearby.y + 0.5) * TILE_H - game.camera.y;
    const bounce = Math.sin(game.elapsed * 5) * 2;
    c.fillStyle = '#fff9d6';
    c.strokeStyle = '#8d522c';
    c.lineWidth = 1.5;
    const top = Math.max(12, Math.min(oy - 43, py - 65) + bounce);
    c.beginPath();
    c.moveTo(ox - 7, top);
    c.lineTo(ox + 7, top);
    c.lineTo(ox, top + 7);
    c.closePath();
    c.fill();
    c.stroke();
    banner(c, nearby.name + '  ·  조사', hintY, '#77441deb');
  } else {
    banner(c, palaceHint(map, state, game.collected, cell.x, cell.y), hintY);
  }
}

export class PalaceRenderer {
  constructor(canvas, images) {
    this.ctx = canvas.getContext('2d');
    this.images = images;
  }

  briefing(c, character, t) {
    animateBriefing(c, this.images, character, t);
  }

  drawWaiting(game, character) { this.draw(game, character); }

  draw(game, character) {
    const c = this.ctx;
    const { map, player, camera, elapsed: t, wave, state, collected } = game;
    const px = player.x - camera.x, py = player.y - camera.y;
    c.save();
    beginScene(c);
    c.translate(0, 170);
    c.beginPath();
    c.rect(0, 0, W, H);
    c.clip();
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.imageSmoothingEnabled = true;
    if (wave) {
      paintWorld(c, map, wave.from, collected, wave.camera, t);
      const progress = clamp((t - wave.start) / wave.duration, 0, 1);
      const radius = Math.hypot(Math.max(px, W - px), Math.max(py, H - py)) * progress;
      iris(c, px, py - 22, radius + 22 * progress, wave.rewind, () =>
        paintWorld(c, map, state, collected, camera, t));
    } else {
      paintWorld(c, map, state, collected, camera, t);
    }
    c.fillStyle = '#2f352f3d';
    c.beginPath();
    c.ellipse(px, py, 14, 4.7, 0, 0, TAU);
    c.fill();
    drawExplorer(c, this.images, character, { ...player, x: px, y: py }, 1.02);
    if (wave) bronzeMirror(c, px + 11, py - 23, 10);
    for (const e of game.effects) {
      if (e.type !== 'card') continue;
      c.save();
      c.globalAlpha = clamp(1.7 - 1.55 * e.age, 0, 1);
      drawClueCard(c, e.x, e.y - 22 - e.age * 43, 22, 30);
      c.restore();
    }
    floorPlan(c, game, px, py);
    showHint(c, game, py);
    c.restore();
  }
}
