import { FieldGame, clamp } from './field-base.js';
import { awardClue } from './clue-order.js';
import { CLUE_PUZZLES } from './clue-puzzles.js';
import { movedDuringStep } from './walk-cycle.js';
import {
  makePalaceMap, initialPalaceState, canStand, interactionAt, interact, canReachRelic,
} from './palace-maps.js';

export const PALACE = Object.freeze({
  rooms: ['궁궐 정문', '후원', '왕실 서고'],
  duration: Infinity, flashes: 2, budgets: [8, 10, 12],
  answer: CLUE_PUZZLES.palace.answer, hints: CLUE_PUZZLES.palace.hints,
});
export const TILE_W = 44, TILE_H = 40;
const SPEED = 148;
const WAVE_SECONDS = 0.6;

export function normalizePalacePlan(plan) {
  if (!Array.isArray(plan) || plan.length !== PALACE.budgets.length) return null;
  const copy = [...plan];
  return copy.every(index => Number.isInteger(index) && index >= 0 && index < 5) ? copy : null;
}

export class PalaceGame extends FieldGame {
  constructor({ onEvent, characterId, runPlan, random = Math.random } = {}) {
    super(PALACE.duration, onEvent);
    this.characterId = characterId;
    this.runPlan = normalizePalacePlan(runPlan) ??
      PALACE.budgets.map(() => clamp(Math.floor(random() * 5), 0, 4));
    this.flashes = PALACE.flashes;
    this.enterRoom(0);
  }

  enterRoom(room) {
    this.room = room;
    this.map = makePalaceMap(room, this.runPlan[room]);
    this.state = initialPalaceState();
    this.switchesLeft = PALACE.budgets[room];
    this.previous = [];
    this.checkedState = null;
    this.phase = 'explore';
    this.wave = null;
    this.message = '';
    this.messageLeft = 0;
    this.transitionLeft = 0;
    this.effects = [];
    this.player.dir = 'up';
    this.placeAt(this.map.start.x, this.map.start.y);
  }

  placeAt(x, y) {
    this.player.x = (x + 0.5) * TILE_W;
    this.player.y = (y + 0.5) * TILE_H;
    this.stopWalking();
  }

  stopWalking() {
    this.queuedMove = null;
    this.player.moving = false;
  }

  get cell() {
    return { x: Math.floor(this.player.x / TILE_W), y: Math.floor(this.player.y / TILE_H) };
  }

  get camera() {
    return {
      x: clamp(this.player.x - 195, 0, this.map.width * TILE_W - 390),
      y: clamp(this.player.y - 283, 0, this.map.height * TILE_H - 500),
    };
  }

  get eraLabel() { return this.state.past ? '과거' : '현재'; }
  get canMove() { return super.canMove && this.phase === 'explore'; }
  get canSwitch() { return this.canMove && this.switchesLeft > 0; }
  get canRewind() {
    return !this.ended && this.transitionLeft <= 0 && this.flashes > 0 &&
      this.previous.length > 0 && (this.phase === 'explore' || this.phase === 'exhausted');
  }
  // The source stays collected even if the world is rewound or the game is restored.
  get collected() {
    return [1, 2, 3].map(n => this.clueSources.has(this.room * 3 + n));
  }

  get nearby() {
    const { x, y } = this.cell;
    return interactionAt(this.map, this.state, x, y, this.collected);
  }
  get canAct() {
    if (this.phase === 'exhausted') return this.transitionLeft <= 0;
    return this.canMove && !!this.nearby;
  }

  fits(state, x, y) {
    // Only the feet touch the ground. The head can overlap a wall or a tree.
    const left = Math.floor((x - 7) / TILE_W), right = Math.floor((x + 7) / TILE_W);
    const top = Math.floor((y - 4) / TILE_H), bottom = Math.floor((y + 4) / TILE_H);
    for (let row = top; row <= bottom; row++) {
      for (let col = left; col <= right; col++) {
        if (!canStand(this.map, state, col, row)) return false;
      }
    }
    return true;
  }

  move(dt, input) {
    if (!this.canMove) return;
    let dx = input.x || 0, dy = input.y || 0;
    if (this.queuedMove) {
      if (!dx && !dy) ({ x: dx, y: dy } = this.queuedMove);
      this.queuedMove.left -= dt;
      if (this.queuedMove.left <= 0) this.queuedMove = null;
    }
    const p = this.player;
    if (!dx && !dy) {
      p.moving = false;
      return;
    }
    const step = SPEED * dt / Math.max(1, Math.hypot(dx, dy));
    const oldX = p.x, oldY = p.y;
    if (dx && this.fits(this.state, p.x + dx * step, p.y)) p.x += dx * step;
    if (dy && this.fits(this.state, p.x, p.y + dy * step)) p.y += dy * step;
    p.moving = movedDuringStep(p.x - oldX, p.y - oldY, dt);
    if (p.moving) {
      p.dir = p.x !== oldX ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
      p.walk += dt;
    }
  }

  changeWorld(state, player, rewind) {
    this.wave = {
      from: this.state, camera: this.camera, rewind,
      duration: WAVE_SECONDS, start: this.elapsed,
    };
    this.state = state;
    Object.assign(this.player, player);
    this.stopWalking();
    this.messageLeft = 0;
    this.transitionLeft = WAVE_SECONDS;
    this.phase = 'explore';
    this.onEvent({ type: rewind ? 'palaceRewind' : 'palaceSwitch' });
  }

  switchEra() {
    if (!this.canSwitch) return false;
    const next = { ...this.state, past: !this.state.past };
    if (!this.fits(next, this.player.x, this.player.y)) {
      this.say('다른 시대에는 이 자리가 막혀 있어요. 조금 옮겨 보세요.');
      return false;
    }
    this.previous.push({
      state: { ...this.state }, player: { ...this.player }, remaining: this.switchesLeft,
    });
    this.switchesLeft--;
    this.changeWorld(next, this.player, false);
    return true;
  }

  flash() {
    if (!this.canRewind) return false;
    const last = this.previous.pop();
    this.flashes--;
    this.switchesLeft = last.remaining;
    this.changeWorld(last.state, last.player, true);
    return true;
  }

  act() {
    if (!this.canAct) return false;
    if (this.phase === 'exhausted') {
      this.advance();
      return true;
    }
    const { x, y } = this.cell;
    const action = this.nearby;
    const result = interact(this.map, this.state, x, y, this.collected);
    if (!result) return false;
    this.stopWalking();
    this.state = result.state;
    if (result.x !== x || result.y !== y || !this.fits(this.state, this.player.x, this.player.y)) {
      this.placeAt(result.x, result.y);
    }
    this.say(result.message, action.type === 'gardener' || action.type === 'keeper' ? 3.6 : 2.3);
    this.transitionLeft = action.type === 'lift' ? 0.42 : 0.15;
    if (Number.isInteger(result.relic)) {
      const id = awardClue(this, this.room * 3 + result.relic + 1);
      if (!id) return false;
      const cx = (action.x + 0.5) * TILE_W - this.camera.x;
      const cy = (action.y + 0.5) * TILE_H - this.camera.y;
      this.effects.push({ type: 'card', id, x: cx, y: cy, age: 0 });
      this.onEvent({ type: 'card', id, x: cx, y: cy + 170 });
      if (this.collected.every(Boolean)) {
        this.phase = 'cleared';
        this.transitionLeft = 1.15;
      }
    }
    return true;
  }

  advance() {
    if (this.room === 2) {
      this.finish(true);
      return;
    }
    this.enterRoom(this.room + 1);
    this.transitionLeft = 0.08;
    this.onEvent({ type: 'fieldRoom', room: this.room });
  }

  tick() {
    if (this.transitionLeft > 0) return;
    if (this.phase === 'cleared') {
      this.advance();
      return;
    }
    if (this.wave) {
      if (this.wave.rewind) this.say('전환하기 전으로 돌아왔어요.');
      this.wave = null;
    }
    if (this.phase !== 'explore' || this.switchesLeft > 0) return;
    // While walking through the same connected area, reachability is constant.
    const key = this.state;
    if (this.checkedState === key && this.checkedCount === this.banked.size) return;
    this.checkedState = key;
    this.checkedCount = this.banked.size;
    const { x, y } = this.cell;
    if (canReachRelic(this.map, this.state, x, y, this.collected)) return;
    this.stopWalking();
    if (this.canRewind) this.phase = 'exhausted';
    else {
      this.say('전환 횟수를 모두 썼어요.');
      this.phase = 'cleared';
      this.transitionLeft = 1.6;
    }
  }

  restoreResult(record) {
    this.enterRoom(clamp(record.room || 0, 0, 2));
    super.restoreResult(record);
  }
}
