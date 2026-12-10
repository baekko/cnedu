import test from 'node:test';
import assert from 'node:assert/strict';
import {WuxiaGame} from '../js/wuxia-core.js';
import {WUXIA_MOVES} from '../js/wuxia-moves.js';

const frameRates = [30, 60, 120, 240];

function duel({facing = 1, distance = 56, lethal = false} = {}) {
  const hits = [];
  const game = new WuxiaGame({onEvent(event) {
    if (event.type === 'wuxiaHit') hits.push([event.target, event.label, event.amount]);
  }});
  game.room = 1;
  game.step = 1;
  game.startDuel();
  const scene = game.duel;
  scene.heroX = facing === 1 ? 149 : 241;
  scene.enemyX = scene.heroX + facing * distance;
  scene.heroFacing = facing;
  scene.enemyFacing = -facing;
  scene.brainLeft = 4;
  if (lethal) scene.hp = scene.enemyHp = 8;
  return {game, scene, hits};
}

function prepareMove(game, side, id, startsIn) {
  const move = game.beginMove(side, id);
  move.age = move.startup - startsIn;
}

function advance(game, fps, seconds = .06, input = {}) {
  for (let frame = 0; frame < Math.ceil(seconds * fps); frame++) game.update(1 / fps, input);
}

// Place an already released shot the stated flight time from the near side of
// its target. Its owner may have moved or begun a different action since casting.
function flyingShot(game, side, id, arrivesIn, targetApproachSpeed = 0) {
  const target = game.body(side === 'hero' ? 'enemy' : 'hero');
  const {speed, radius, height, originX} = WUXIA_MOVES[id].projectile;
  const facing = game.duel[side + 'Facing'];
  const age = .45;
  const x = target.x - facing * (target.half + radius + (speed + targetApproachSpeed) * arrivesIn);
  const castX = x - facing * (originX + speed * age);
  game.duel.projectiles.push({owner:side, move:id, castX, x, height, facing, radius, speed, age});
}

function assertKnockout(scene, hits, outcome, message) {
  const expected = {won:[8, 0, ['enemy']], lost:[0, 8, ['hero']], draw:[0, 0, ['enemy', 'hero']]};
  assert.deepEqual(
    [scene.hp, scene.enemyHp, hits.map(([target]) => target).sort()],
    expected[outcome], message
  );
  assert.equal(scene.outcome, outcome, message);
}

test('the first lethal melee contact wins on either side; an exact tie trades', () => {
  for (const fps of frameRates) for (const facing of [-1, 1]) {
    for (const [punchAt, fanAt, outcome] of [[.004, .012, 'won'], [.012, .004, 'lost'], [.008, .008, 'draw']]) {
      const {game, scene, hits} = duel({facing, lethal:true});
      prepareMove(game, 'hero', 'punch', punchAt);
      prepareMove(game, 'enemy', 'fanPalm', fanAt);
      advance(game, fps);
      assertKnockout(scene, hits, outcome, `${fps} fps, facing ${facing}, punch at ${punchAt}, fan at ${fanAt}`);
    }
  }
});

test('damage interrupts a later player windup while an unguarded enemy keeps its authored poise', () => {
  for (const fps of frameRates) for (const enemyFirst of [true, false]) {
    const {game, scene, hits} = duel();
    prepareMove(game, 'hero', 'punch', enemyFirst ? .012 : .004);
    prepareMove(game, 'enemy', 'fanPalm', enemyFirst ? .004 : .012);
    advance(game, fps);
    const fan = ['hero', WUXIA_MOVES.fanPalm.name, 12];
    const punch = ['enemy', WUXIA_MOVES.punch.name, 8];
    assert.deepEqual(hits, enemyFirst ? [fan] : [punch, fan], `${fps} fps, enemy first = ${enemyFirst}`);
    assert.equal(scene.hp, 88);
    assert.equal(scene.enemyHp, scene.enemyMaxHp - (enemyFirst ? 0 : 8));
  }
});

test('opposing projectiles resolve by arrival, regardless of array order', () => {
  for (const fps of frameRates) for (const reversed of [true, false]) {
    for (const [waveAt, blueAt, outcome] of [[.004, .012, 'won'], [.012, .004, 'lost'], [.008, .008, 'draw']]) {
      const {game, scene, hits} = duel({lethal:true});
      flyingShot(game, 'hero', 'wave', waveAt);
      flyingShot(game, 'enemy', 'blueWave', blueAt);
      if (reversed) scene.projectiles.reverse();
      advance(game, fps);
      assertKnockout(scene, hits, outcome, `${fps} fps, reverse = ${reversed}, waves at ${waveAt} and ${blueAt}`);
    }
  }
});

test('when a punch and a previously fired wave threaten the same target, only the earlier one deals damage', () => {
  for (const fps of frameRates) for (const waveFirst of [true, false]) {
    const {game, scene, hits} = duel();
    flyingShot(game, 'hero', 'wave', waveFirst ? .004 : .012);
    prepareMove(game, 'hero', 'punch', waveFirst ? .012 : .004);
    advance(game, fps);
    const {name, damage} = WUXIA_MOVES[waveFirst ? 'wave' : 'punch'];
    assert.deepEqual(hits, [['enemy', name, damage]], `${fps} fps, wave first = ${waveFirst}`);
    assert.equal(scene.enemyHp, scene.enemyMaxHp - damage);
  }
});

test('protection is evaluated when each attack arrives, including expiry between two hits in a frame', () => {
  for (const fps of frameRates) for (const waveFirst of [true, false]) {
    const {game, scene, hits} = duel();
    scene.enemySafe = .009;
    flyingShot(game, 'hero', 'wave', waveFirst ? .004 : .012);
    prepareMove(game, 'hero', 'punch', waveFirst ? .012 : .004);
    advance(game, fps);
    const {name, damage} = WUXIA_MOVES[waveFirst ? 'punch' : 'wave'];
    assert.deepEqual(hits, [['enemy', name, damage]], `${fps} fps, wave first = ${waveFirst}`);
    assert.equal(scene.enemyHp, scene.enemyMaxHp - damage);
    assert.equal(scene.projectiles.length, 0);
  }
});

test('a dash that is already active has to cover the actual distance before it can win', () => {
  const dash = WUXIA_MOVES.blueDash;
  // The standing target extends 12 units either side of its centre.
  for (const fps of frameRates) for (const dashFirst of [true, false]) {
    const dashArrivesAt = dashFirst ? .004 : .012;
    const distance = dash.reach + 12 + dash.stepSpeed * dashArrivesAt;
    const {game, scene, hits} = duel({distance, lethal:true});
    prepareMove(game, 'enemy', 'blueDash', 0);
    prepareMove(game, 'hero', 'kick', dashFirst ? .012 : .004);
    advance(game, fps);
    assertKnockout(scene, hits, dashFirst ? 'lost' : 'won', `${fps} fps, dash arrives at ${dashArrivesAt}`);
  }
});

test('a wave and an oncoming dash use their relative motion to decide first contact', () => {
  const dash = WUXIA_MOVES.blueDash;
  for (const fps of frameRates) {
    for (const [waveAt, dashAt, outcome] of [[.004, .011, 'won'], [.011, .004, 'lost'], [.008, .008, 'draw']]) {
      const distance = dash.reach + 12 + dash.stepSpeed * dashAt;
      const {game, scene, hits} = duel({distance, lethal:true});
      prepareMove(game, 'enemy', 'blueDash', 0);
      flyingShot(game, 'hero', 'wave', waveAt, dash.stepSpeed);
      advance(game, fps);
      assertKnockout(scene, hits, outcome, `${fps} fps, approaching wave at ${waveAt}, dash at ${dashAt}`);
    }
  }
});

test('a walking or descending punch only gains priority once its hitbox actually overlaps', () => {
  for (const fps of frameRates) for (const descending of [true, false]) {
    for (const fanAt of [.004, .020]) {
      const {game, scene, hits} = duel({distance:descending ? 57.54 : 67.54, lethal:true});
      if (descending) {
        // The air punch begins slightly above the rival's head.
        scene.heroHeight = 55;
        scene.heroVelocity = -115;
      }
      // On the ground the punch starts 0.54 units short. Holding forward
      // during its animation takes 12 ms to walk those last 0.54 units.
      prepareMove(game, 'hero', 'punch', .001);
      prepareMove(game, 'enemy', 'fanPalm', fanAt);
      advance(game, fps, .06, {x:descending ? 0 : 1});
      assertKnockout(scene, hits, fanAt === .004 ? 'lost' : 'won',
        `${fps} fps, descending = ${descending}, fan at ${fanAt}`);
    }
  }
});

test('a rising player only takes a low projectile while both its height and horizontal position overlap', () => {
  const shot = WUXIA_MOVES.fanSweep.projectile;
  const velocity = 100, clearAt = .008;
  for (const fps of frameRates) for (const arrival of [.001, .011]) {
    const {game, scene, hits} = duel({distance:80});
    scene.heroHeight = shot.height + shot.radius - velocity * clearAt + 330 * clearAt ** 2;
    scene.heroVelocity = velocity;
    flyingShot(game, 'enemy', 'fanSweep', arrival);
    advance(game, fps);
    const inRange = arrival < clearAt;
    assert.deepEqual(hits, inRange ? [['hero', WUXIA_MOVES.fanSweep.name, 14]] : [],
      `${fps} fps, shot arrives at ${arrival}`);
    assert.equal(scene.hp, inRange ? 86 : 100);
  }
});

test('a nonlethal hit cancels an unreleased wave but a wave already in flight can still hit', () => {
  for (const fps of frameRates) for (const releasedFirst of [true, false]) {
    // Far enough that the wave must fly after release, but still within the fan's reach.
    const {game, scene, hits} = duel({distance:80});
    prepareMove(game, 'hero', 'wave', releasedFirst ? .004 : .012);
    prepareMove(game, 'enemy', 'fanPalm', releasedFirst ? .012 : .004);
    advance(game, fps, .16);
    const fan = ['hero', WUXIA_MOVES.fanPalm.name, 12];
    const wave = ['enemy', WUXIA_MOVES.wave.name, 15];
    assert.deepEqual(hits, releasedFirst ? [fan, wave] : [fan], `${fps} fps, released first = ${releasedFirst}`);
    assert.equal(scene.enemyHp, scene.enemyMaxHp - (releasedFirst ? 15 : 0));
    assert.equal(scene.hp, 88);
    assert.equal(scene.projectiles.length, 0);
  }
});
