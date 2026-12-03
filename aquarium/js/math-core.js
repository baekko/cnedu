import {FieldGame, clamp} from './field-base.js';
import {awardClue} from './clue-order.js';
import {mathProblems, makeMathPlan, normalizeMathPlan} from './math-plans.js';

export {makeMathPlan, normalizeMathPlan};
const rotationSeconds = 22;
export const mathRotationAngle = seconds => seconds * 2 * Math.PI / rotationSeconds;
const ease = fraction => fraction * fraction * (3 - 2 * fraction);

export const MATH = Object.freeze({
  duration: 140, flashes: 1, lockSeconds: 5, feedbackSeconds: .85,
  answer: '수달',
  hints: ['강이나 냇가에서 살며 헤엄을 잘 쳐요.', '갈색 털에 긴 꼬리가 있고, 물속에서 물고기를 잡아먹어요.'],
});

export class MathGame extends FieldGame {
  constructor({onEvent, random = Math.random, runPlan, plan} = {}) {
    super(MATH.duration, onEvent);
    this.runPlan = normalizeMathPlan(runPlan ?? plan) || makeMathPlan(random);
    this.round = 0;
    this.problemStartedAt = 0;
    this.rotation = {vertical: false, at: 0, yaw: 0, pitch: 0, framing: 0};
    this.answers = [];
    this.value = 0;
    this.phase = 'count';
    this.lockLeft = 0;
    this.feedbackLeft = 0;
    this.hintShown = false;
    this.flashes = MATH.flashes;
    Object.assign(this.player, {x: 48, y: 450, dir: 'right'});
  }

  get problem() { return mathProblems.get(this.runPlan[this.round]); }
  get problemAge() { return Math.max(0,this.elapsed - this.problemStartedAt); }
  get verticalRotation() { return this.rotation.vertical; }
  get modelAngles() {
    const {vertical, at, yaw, pitch, framing} = this.rotation;
    const age = this.problemAge - at;
    const turn = mathRotationAngle(age);
    if (vertical) {
      const progress = ease(Math.min(1, age / .3));
      return {yaw, pitch: pitch - turn, framing: framing + (1 - framing) * progress};
    }
    const settleTime = .25 + Math.abs(pitch) / Math.PI * 1.25;
    const left = 1 - ease(Math.min(1, age / settleTime));
    return {yaw: yaw + turn, pitch: pitch * left, framing: framing * left};
  }
  get canMove() { return false; }
  get canEdit() { return !this.ended && (this.phase === 'count' || this.phase === 'locked'); }
  get canAct() { return !this.ended && this.phase === 'count'; }
  get canHint() { return this.canEdit && !this.hintShown && this.flashes > 0; }
  get itemKind() { return 'mathLayers'; }
  get itemLabel() { return '층별 보기'; }
  get itemTip() { return '현재 모형을 층별로 펼쳐 봐요 · 1회 사용 가능'; }
  get actionLabel() { return '제출'; }
  get prompt() { return ''; }
  get statusDescription() { return `${this.round + 1} / 9`; }

  goRoom() { return false; }
  move() {}
  cancelAction() {}
  releaseAction() { return false; }
  beginAction() { return this.act(); }

  toggleRotation() {
    if (this.ended) return false;
    const {yaw, pitch, framing} = this.modelAngles;
    const nearestUpright = Math.atan2(Math.sin(pitch), Math.cos(pitch));
    this.rotation = {
      vertical: !this.verticalRotation, at: this.problemAge,
      yaw, pitch: nearestUpright, framing,
    };
    return true;
  }

  setAnswer(value) {
    if (!this.canEdit || !Number.isInteger(value)) return false;
    this.value = clamp(value, 0, 99);
    return true;
  }

  adjustAnswer(delta) {
    if (!Number.isInteger(delta)) return false;
    return this.setAnswer(this.value + delta);
  }

  movePlayer(_dt, input) {
    if (input.y) return this.adjustAnswer(input.y < 0 ? 1 : -1);
    if (input.x) return this.adjustAnswer(input.x > 0 ? 10 : -10);
    return false;
  }

  typeDigit(digit) {
    if (!Number.isInteger(digit) || digit < 0 || digit > 9) return false;
    return this.setAnswer(this.value >= 10 ? digit : this.value * 10 + digit);
  }

  eraseDigit() { return this.setAnswer(Math.floor(this.value / 10)); }

  act() {
    if (!this.canAct) return false;
    if (this.value !== this.problem.answer) {
      this.phase = 'locked';
      this.lockLeft = MATH.lockSeconds;
      this.onEvent({type: 'mathMiss'});
      return false;
    }
    this.phase = 'feedback';
    this.feedbackLeft = MATH.feedbackSeconds;
    this.answers.push({id: this.problem.id, chosen: this.value, correct: true});
    const id = awardClue(this, this.round + 1);
    if (id) {
      this.effects.push({type: 'card', id, x: 195, y: 290, age: 0});
      this.onEvent({type: 'card', id, x: 195, y: 460});
    }
    return true;
  }

  tick(dt) {
    if (this.phase === 'locked') {
      this.lockLeft = Math.max(0, this.lockLeft - dt);
      if (this.lockLeft <= 1e-8) {
        this.lockLeft = 0;
        this.phase = 'count';
      }
    } else if (this.phase === 'feedback') {
      this.feedbackLeft -= dt;
      if (this.feedbackLeft > 1e-8) return;
      if (this.round === this.runPlan.length - 1) {
        this.finish(true);
        return;
      }
      this.round++;
      this.problemStartedAt = this.elapsed;
      this.rotation = {
        vertical: this.verticalRotation, at: 0, yaw: 0, pitch: 0,
        framing: Number(this.verticalRotation),
      };
      this.phase = 'count';
      this.hintShown = false;
      this.value = 0;
    }
  }

  flash() {
    if (!this.canHint) return false;
    this.flashes--;
    this.hintShown = true;
    this.onEvent({type: 'mathHint'});
    return true;
  }

  restoreResult(record) {
    super.restoreResult(record);
    const solved = this.banked.size;
    this.round = Math.min(8, solved);
    this.answers = this.runPlan.slice(0, solved).map(id => ({id, chosen: mathProblems.get(id).answer, correct: true}));
  }
}
