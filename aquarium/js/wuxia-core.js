import {FieldGame, clamp} from './field-base.js';
import {CLUE_PUZZLES} from './clue-puzzles.js';

export const WUXIA = Object.freeze({
  duration: Infinity, flashes: 1, health: 5,
  answer: CLUE_PUZZLES.wuxia.answer, hints: CLUE_PUZZLES.wuxia.hints,
});

const spot = (id, label, kind, x, y, step, route) => ({id, label, kind, x, y, step, route});
export const WUXIA_CHAPTERS = [
  {
    name: '비 내리는 객잔', spawn: {x: 48, y: 431},
    objects: [
      {kind:'table', x:111, y:325, w:54, h:16}, {kind:'table', x:245, y:355, w:56, h:17},
    ],
    spots: [
      spot('inn-sign','객잔의 쪽지','evidence',85,369,0),
      spot('innkeeper','객잔 주인','npc',216,290,1),
      spot('fan','붉은 부채 소녀','duelist',308,225,2),
    ],
  }, {
    name: '갈림길', spawn: {x:195, y:439},
    objects: [
      {kind:'rock', x:119, y:360, w:30, h:15}, {kind:'rock', x:235, y:292, w:32, h:18},
    ],
    spots: [
      spot('fork','갈림길 이정표','sign',193,386,0),
      spot('porter','짐꾼','rescue',72,317,1,'rescue'),
      spot('blue','푸른 옷의 인물','chase',318,317,1,'chase'),
      spot('pack','나루의 밧줄','evidence',106,221,2,'rescue'),
      spot('save','물에 고립된 짐꾼','rescue',72,317,2,'rescue'),
      spot('blue-rival','푸른 옷의 경공객','duelist',277,218,2,'chase'),
    ],
  }, {
    name: '지붕 위의 결투', spawn: {x:50, y:436},
    objects: [{kind:'gap', x:0, y:302, w:390, h:26}],
    spots: [
      spot('eaves','처마의 흔적','evidence',82,399,0),
      spot('gap','끊어진 지붕','sign',205,350,1),
      spot('roof','회색 깃의 객','duelist',306,222,2),
    ],
  },
];

const attacks = {
  sweep: {warning:'낮게 번지는 바람 · 뛰어요!', windup:.86, range:105, recovery:.83},
  rush: {warning:'돌진 준비 · 물러서서 방어!', windup:.92, range:82, recovery:.76},
  overhead: {warning:'위에서 오는 일격 · 물러서서 방어!', windup:.98, range:81, recovery:.87},
};
const patterns = {fan:['sweep','rush'], 'blue-rival':['sweep'], roof:['rush','sweep','overhead']};
const story = {
  'inn-sign':'빗물에 번진 쪽지예요. “무공서를 맡은 짐꾼이 객잔에 돌아오지 않았다.”',
  innkeeper:'객잔 주인 “저 붉은 부채 소녀가 마지막으로 짐꾼을 봤다오.”',
  fan:'부채 소녀 “제법이네! 짐꾼과 푸른 옷의 경공객이 갈림길로 갔어.”',
  fork:'서쪽 냇가에서 외침이, 동쪽 숲에서 빠른 발소리가 들려요.',
  porter:'짐꾼 “물이 불어 못 건너겠어요. 위쪽 나루에서 밧줄을 가져다주세요!”',
  pack:'밧줄을 찾았어요! 냇가의 짐꾼에게 돌아가요.',
  save:'짐꾼 “살려 줘서 고마워요! 지붕에서는 제 밧줄을 잡아요.”',
  blue:'경공객 “북쪽 고개까지 쫓아와! 겨루어 이기면 이단 도약을 가르쳐 주지.”',
  'blue-rival':'경공객 “공중에서 한 번 더 발을 굴러 봐! 저 지붕도 건널 수 있어.”',
  eaves:'붉은 부채 자국이 끊어진 지붕을 지나 건너편 마루로 이어져요.',
  gap:'건너편 지붕에 도착했어요. 회색 깃의 객이 무공서를 지키고 있어요.',
};
const nearby = (p, target) => Math.hypot(p.x - target.x, p.y - target.y);
const reach = 34;

export class WuxiaGame extends FieldGame {
  constructor({onEvent, characterId} = {}) {
    super(WUXIA.duration, onEvent);
    this.characterId = characterId;
    this.health = WUXIA.health;
    this.flashes = WUXIA.flashes;
    this.speed = 145;
    this.step = 0;
    this.route = '';
    this.duel = null;
    this.crossing = null;
    this.carryingRope = false;
    this.rescueProgress = 0;
    this.upHeld = false;
    Object.assign(this.player, this.currentChapter.spawn, {dir:'up'});
  }

  get currentChapter() { return WUXIA_CHAPTERS[this.room]; }
  get spots() {
    return this.currentChapter.spots.filter(s => {
      if (s.route && this.route && s.route !== this.route) return false;
      if (s.id === 'save') return this.carryingRope;
      if (s.id === 'porter' && this.carryingRope) return false;
      return true;
    }).map(s => {
      const done = s.step < this.step || (s.id === 'pack' && this.carryingRope);
      return {...s, active:!done && s.step === this.step, done};
    });
  }
  get target() {
    const active = this.spots.filter(s => s.active);
    return active.sort((a,b) => nearby(this.player,a) - nearby(this.player,b))[0];
  }
  get nearTarget() { return !!this.target && nearby(this.player, this.target) <= reach; }
  get choice() { return this.target?.route === 'chase' ? 1 : 0; }
  get canMove() {
    return super.canMove && (this.phase === 'explore' || this.phase === 'choice' ||
      (this.phase === 'duel' && !this.duel?.outcome));
  }
  get canAct() {
    if (!this.canMove) return false;
    if (this.phase === 'duel') return !this.duel.attackLeft && !this.duel.hurtLeft;
    return this.nearTarget;
  }
  get actionLabel() {
    if (this.phase === 'duel') return this.duel.heroHeight > 0 ? '공중 공격' : '공격';
    if (this.target?.kind === 'duelist') return '대련';
    if (this.target?.id === 'gap') return '건너기';
    if (this.target?.id === 'save') return '구조';
    return ['npc','rescue','chase'].includes(this.target?.kind) ? '대화' : '조사';
  }
  get canUseItem() {
    return this.phase === 'duel' && this.room === 2 && !!this.route && this.flashes > 0 &&
      !this.ended && !this.duel.outcome && this.duel.hurtLeft === 0;
  }
  get itemKind() { return this.route === 'chase' ? 'wuxiaLeap' : this.route === 'rescue' ? 'wuxiaRope' : 'wuxiaBook'; }
  get itemLabel() { return this.route === 'rescue' ? '밧줄' : this.route === 'chase' ? '이단 도약' : '강호의 인연'; }
  get itemTip() {
    if (!this.route) return '갈림길에서 만난 인물이 마지막 대련을 도와줘요.';
    return this.route === 'rescue' ? '마지막 대련에서 상대의 움직임을 잠시 묶어요 · 1회' :
      '마지막 대련에서 공중 도약 후 더 강하게 공격해요 · 1회';
  }
  get prompt() {
    if (this.messageLeft > 0) return this.message;
    if (this.phase === 'duel') return this.duel.telegraph;
    if (this.phase === 'rescuing') return '밧줄을 잡은 짐꾼이 물 밖으로 올라와요!';
    if (this.phase === 'crossing') return this.route === 'rescue' ? '짐꾼이 건넨 밧줄을 잡았어요!' : '허공을 다시 딛고 건너요!';
    if (this.phase === 'choice') return '서쪽 짐꾼을 돕거나 동쪽의 푸른 옷 인물을 따라가요.';
    return this.target ? this.target.label + (this.nearTarget ? ' · '+this.actionLabel : ' 쪽으로 가요.') : '';
  }
  get statusDescription() { return (this.room + 1) + '장 · ' + this.currentChapter.name; }

  goRoom() { return false; }
  cancelAction() { this.upHeld = false; }
  beginAction() { return this.act(); }
  releaseAction() { return false; }

  blocked(x,y) {
    return this.currentChapter.objects.some(o => x > o.x && x < o.x + o.w && y > o.y && y < o.y + o.h);
  }

  move(dt,input) {
    if (this.phase === 'duel') {
      let {x=0,y=0} = input;
      if (this.queuedMove) {
        x ||= this.queuedMove.x; y ||= this.queuedMove.y;
        this.queuedMove.left -= dt;
        if (this.queuedMove.left <= 0) this.queuedMove = null;
      }
      this.moveFighter(dt,x,y);
      return;
    }
    if (this.phase === 'crossing' || this.phase === 'rescuing') return;
    if (this.phase === 'explore' && this.room === 2 && this.step === 1 &&
        (input.y < 0 || this.queuedMove?.y < 0) && this.nearTarget && this.canMove) {
      this.startCrossing();
      return;
    }
    super.move(dt,input);
  }

  act() {
    if (!this.canAct) return false;
    if (this.phase === 'duel') {
      const d = this.duel;
      d.airAttack = d.heroHeight > 0;
      d.attackLeft = d.airAttack ? .44 : .38;
      d.hitPending = true;
      d.heroPose = d.airAttack ? 'airAttack' : 'attack';
      d.guarding = false;
      return true;
    }
    const target = this.target;
    if (target.kind === 'duelist') this.startDuel(target);
    else if (target.id === 'gap') this.startCrossing();
    else if (target.id === 'pack') {
      this.carryingRope = true;
      this.say(story.pack,3.5);
    } else if (target.id === 'save') {
      this.phase = 'rescuing';
      this.rescueProgress = 0;
      this.queuedMove = null;
      this.player.moving = false;
      this.messageLeft = 0;
    } else {
      if (this.phase === 'choice') this.route = target.route;
      this.collect(target);
    }
    return true;
  }

  collect(target) {
    const source = this.room * 3 + this.step + 1;
    this.step++;
    this.award(source,target.x,target.y);
    if (this.ended) return;
    if (this.step === 3) {
      const next = this.room + 1;
      super.goRoom(next);
      this.duel = null;
      this.step = 0;
      this.phase = 'explore';
      Object.assign(this.player, this.currentChapter.spawn);
    } else {
      this.phase = this.room === 1 && this.step === 1 ? 'choice' : 'explore';
    }
    this.say(story[target.id] || target.label,3.5);
  }

  startCrossing() {
    this.phase = 'crossing';
    this.queuedMove = null;
    this.crossing = {route:this.route, progress:0, startX:this.player.x, startY:this.player.y,
      endX:205, endY:278, height:0};
    this.player.dir = 'up';
    this.player.moving = false;
    this.messageLeft = 0;
  }

  startDuel(target) {
    const enemyHealth = {fan:4, 'blue-rival':2, roof:6}[target.id];
    this.phase = 'duel';
    this.health = WUXIA.health;
    this.player.moving = false;
    this.queuedMove = null;
    this.upHeld = false;
    this.messageLeft = 0;
    this.duel = {
      enemyId:target.id, enemyName:target.label, heroX:103, enemyX:277, heroFacing:1, enemyFacing:-1,
      hp:this.health, maxHp:WUXIA.health, enemyHp:enemyHealth, enemyMaxHp:enemyHealth,
      heroHeight:0, velocity:0, heroPose:'idle', enemyPose:'approach', poseLeft:.45, move:'', telegraph:'',
      attackLeft:0, hurtLeft:0, invulnerable:0, hitPending:false, hitPlayer:false, airAttack:false,
      boosted:false, guarding:false, moveIndex:0, outcome:'', outcomeLeft:0,
    };
  }

  jump(boost = false) {
    const d = this.duel;
    if (d.outcome || d.hurtLeft > 0 || (!boost && d.heroHeight > 0)) return false;
    d.velocity = boost ? 231 : 257;
    d.heroHeight = Math.max(1,d.heroHeight);
    d.boosted = boost;
    d.heroPose = 'jump';
    return true;
  }

  flash() {
    if (!this.canUseItem) return false;
    const d = this.duel;
    if (this.route === 'chase' && d.heroHeight <= 0) {
      this.jump();
      this.say('공중에서 이단 도약을 한 번 더 눌러요.',1.1);
      return true;
    }
    this.flashes--;
    if (this.route === 'chase') {
      this.jump(true);
      this.say('이단 도약! 공중 공격을 눌러요.',1);
    } else {
      d.enemyPose = 'hurt';
      d.poseLeft = 2.3;
      d.telegraph = '';
      this.say('밧줄에 걸렸어요! 지금 가까이 가서 공격해요.',1.3);
    }
    return true;
  }

  moveFighter(dt,x,y) {
    const d = this.duel;
    if (d.outcome) return;
    const up = y < -.35;
    if (up && !this.upHeld) this.jump();
    this.upHeld = up;
    const facing = Math.sign(d.enemyX - d.heroX) || d.heroFacing;
    d.heroFacing = facing;
    d.enemyFacing = -facing;
    const direction = Math.abs(x) > .2 ? Math.sign(x) : 0;
    d.guarding = direction === -facing && d.heroHeight === 0 && !d.attackLeft && !d.hurtLeft;
    const speed = d.guarding ? 85 : d.attackLeft ? 62 : 152;
    if (!d.hurtLeft) {
      const proposed = clamp(d.heroX + direction * speed * dt,21,369);
      // Hopping over the other fighter is possible, walking through is not.
      if (d.heroHeight >= 23 || direction !== facing || Math.abs(proposed - d.enemyX) >= 23) {
        d.heroX = proposed;
      }
    }
    if (d.heroHeight > 0) {
      d.heroHeight = Math.max(0, d.heroHeight + d.velocity * dt - 330 * dt * dt);
      d.velocity -= 660 * dt;
      if (!d.heroHeight) {
        d.velocity = 0;
        d.boosted = false;
      }
    }
    if (d.hurtLeft) d.heroPose = 'hurt';
    else if (d.attackLeft) d.heroPose = d.airAttack ? 'airAttack' : 'attack';
    else if (d.heroHeight > 0) d.heroPose = 'jump';
    else if (d.guarding) d.heroPose = 'guard';
    else d.heroPose = direction ? 'walk' : 'idle';
  }

  finishDuel(won) {
    const d = this.duel;
    d.outcome = won ? 'won' : 'lost';
    d.outcomeLeft = .78;
    d.telegraph = '';
    if (won) d.enemyPose = 'hurt';
    else d.heroPose = 'hurt';
    this.say(won ? '승리! 상대가 길을 열어 주었어요.' : '대련에서 졌어요. 지금까지 얻은 단서를 챙겨요.',1.1);
  }

  hitEnemy() {
    const d = this.duel;
    d.hitPending = false;
    const distance = Math.abs(d.heroX - d.enemyX);
    const range = d.boosted ? 105 : d.airAttack ? 77 : 65;
    if (distance > range || (!d.boosted && d.heroHeight > 78)) return;
    const damage = d.boosted ? 3 : d.airAttack ? 2 : 1;
    d.enemyHp = Math.max(0,d.enemyHp - damage);
    d.enemyX = clamp(d.enemyX + d.heroFacing * (d.airAttack ? 8 : 4),21,369);
    d.enemyFlash = .15;
    if (!d.enemyHp) this.finishDuel(true);
  }

  hitHero() {
    const d = this.duel, strike = attacks[d.move];
    if (d.hitPlayer || d.invulnerable || Math.abs(d.heroX - d.enemyX) > strike.range) return;
    if (d.heroHeight > (d.move === 'sweep' ? 16 : 29) && d.move !== 'overhead') return;
    d.hitPlayer = true;
    if (d.guarding) {
      this.say('막았어요! 틈이 생기면 공격해요.',.75);
      return;
    }
    d.hp = Math.max(0,d.hp - 1);
    this.health = d.hp;
    d.hurtLeft = .24;
    d.invulnerable = .85;
    d.hitPending = false;
    d.attackLeft = 0;
    d.heroX = clamp(d.heroX - d.heroFacing * 13,21,369);
    d.heroPose = 'hurt';
    if (!d.hp) this.finishDuel(false);
  }

  tickEnemy(dt) {
    const d = this.duel;
    d.poseLeft = Math.max(0,d.poseLeft - dt);
    const direction = Math.sign(d.heroX - d.enemyX) || d.enemyFacing;
    d.enemyFacing = direction;
    const distance = Math.abs(d.heroX - d.enemyX);
    if (d.enemyPose === 'approach') {
      const boss = d.enemyId === 'roof';
      const spacing = boss ? 85 : 62;
      if (distance > spacing) {
        const speed = boss ? 92 : 78;
        d.enemyX = clamp(d.enemyX + direction * Math.min(speed * dt,distance - spacing),21,369);
      }
      if (d.poseLeft <= 0 && distance <= 95) {
        const sequence = patterns[d.enemyId];
        d.move = sequence[d.moveIndex++ % sequence.length];
        d.enemyPose = 'windup';
        d.telegraph = attacks[d.move].warning;
        d.poseLeft = attacks[d.move].windup;
      }
      return;
    }
    if (d.enemyPose === 'windup' && !d.poseLeft) {
      d.enemyPose = 'strike';
      d.poseLeft = .24;
      d.telegraph = '';
      d.hitPlayer = false;
      d.strikeFacing = d.enemyFacing;
    }
    if (d.enemyPose === 'strike') {
      if (d.move === 'rush' && distance > 24 && direction === d.strikeFacing) {
        d.enemyX = clamp(d.enemyX + direction * Math.min(150 * dt,distance - 24),21,369);
      }
      this.hitHero();
      if (!d.poseLeft && !d.outcome) {
        d.enemyPose = 'recover';
        d.poseLeft = attacks[d.move].recovery;
      }
      return;
    }
    if (d.enemyPose === 'recover' && d.enemyId === 'roof' && d.move === 'rush' && distance < 90) {
      d.enemyX = clamp(d.enemyX - direction * Math.min(98 * dt,90 - distance),21,369);
    }
    if ((d.enemyPose === 'recover' || d.enemyPose === 'hurt') && !d.poseLeft) {
      d.enemyPose = 'approach';
      d.poseLeft = .27;
    }
  }

  tick(dt) {
    if (this.phase === 'rescuing') {
      this.rescueProgress = Math.min(1,this.rescueProgress + dt / 1.15);
      if (this.rescueProgress >= 1) this.collect(this.target);
      return;
    }
    if (this.phase === 'crossing') {
      const c = this.crossing;
      c.progress = Math.min(1, c.progress + dt / 1.25);
      const t = c.progress;
      this.player.x = c.startX + (c.endX - c.startX) * t;
      this.player.y = c.startY + (c.endY - c.startY) * t;
      if (c.route === 'rescue') c.height = 8 * Math.sin(Math.PI * t);
      else if (t < .45) c.height = 26 * Math.sin(Math.PI * t / .67);
      else c.height = 22 * (1 - (t - .45) / .55) + 25 * Math.sin(Math.PI * (t - .45) / .55);
      if (t >= 1) {
        this.crossing = null;
        this.collect(this.target);
      }
      return;
    }
    if (this.phase !== 'duel') return;
    const d = this.duel;
    if (d.outcome) {
      d.outcomeLeft -= dt;
      if (d.outcomeLeft <= 0) {
        if (d.outcome === 'won') this.collect(this.target);
        else this.finish(false);
      }
      return;
    }
    d.invulnerable = Math.max(0,d.invulnerable - dt);
    d.hurtLeft = Math.max(0,d.hurtLeft - dt);
    d.enemyFlash = Math.max(0,(d.enemyFlash || 0) - dt);
    if (d.attackLeft > 0) {
      d.attackLeft = Math.max(0,d.attackLeft - dt);
      if (d.hitPending && d.attackLeft < (d.airAttack ? .34 : .29)) this.hitEnemy();
    }
    if (!d.outcome) this.tickEnemy(dt);
  }

  restoreResult(record) {
    super.restoreResult(record);
    this.route = ['rescue','chase'].includes(record.route) ? record.route : '';
    this.health = clamp(record.health ?? WUXIA.health,0,WUXIA.health);
    this.step = clamp(this.banked.size - this.room * 3,0,3);
    this.crossing = null;
    this.duel = null;
  }
}
