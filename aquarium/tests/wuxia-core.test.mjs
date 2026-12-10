import test from 'node:test';
import assert from 'node:assert/strict';
import {WUXIA, WUXIA_CHAPTERS, WuxiaGame} from '../js/wuxia-core.js';
import {WUXIA_MOVES, WUXIA_HERO_SKILLS} from '../js/wuxia-moves.js';
import {CLUE_PUZZLES} from '../js/clue-puzzles.js';

function newGame() {
  const events = [];
  const game = new WuxiaGame({onEvent:event=>events.push(event)});
  return {game, events};
}

function interact(game, id) {
  const spot = game.spots.find(spot=>spot.id===id);
  assert.ok(spot?.active, id+' is the active objective');
  Object.assign(game.player,{x:spot.x,y:spot.y});
  assert.equal(game.beginAction(),true);
}

function fightAt(room) {
  const {game, events} = newGame();
  game.room = room;
  game.step = 1;
  for (const chapter of WUXIA_CHAPTERS.slice(0, Math.min(room+1,4))) {
    game.learnedSkills.add(chapter.skill);
  }
  interact(game,'enemy');
  assert.equal(game.phase,'duel');
  return {game, scene:game.duel, events};
}

test('five encounters, four distinct teachings and named rival moves have coherent timings and damage',()=>{
  assert.deepEqual(WUXIA_CHAPTERS.map(c=>c.name),['홍등객잔','청죽나루','풍뢰협곡','설월정','흑룡전']);
  assert.deepEqual(WUXIA_CHAPTERS.map(c=>c.enemyId),['fan','blue','iron','snow','boss']);
  assert.deepEqual(WUXIA_CHAPTERS.map(c=>c.skill),['kick','wave','rise','break',null]);
  assert.equal(WUXIA_CHAPTERS.at(-1).teacher,null);
  assert.deepEqual(WUXIA_HERO_SKILLS,['punch','kick','wave','rise','break']);
  assert.deepEqual(WUXIA_HERO_SKILLS.map(id=>WUXIA_MOVES[id].damage),[8,12,15,20,26]);
  const seen = new Set();
  for (const [i, chapter] of WUXIA_CHAPTERS.entries()) {
    assert.equal(chapter.enemyMoves.length,i===4?3:2);
    assert.ok(i===0 || chapter.enemyHp>WUXIA_CHAPTERS[i-1].enemyHp);
    for (const id of chapter.enemyMoves) {
      assert.equal(seen.has(id),false);
      seen.add(id);
      const move = WUXIA_MOVES[id];
      assert.ok(move.name);
      assert.ok(move.damage>0 && move.startup>0 && move.active>0 && move.recovery>0);
    }
  }
  assert.equal(WUXIA.answer,CLUE_PUZZLES.wuxia.answer);
});

test('new explorers reach the teacher on foot and cannot skip the lesson or unlock a future move',()=>{
  const {game,events} = newGame();
  assert.equal(game.room,0);
  assert.equal(game.phase,'explore');
  assert.equal(game.remaining,Infinity);
  assert.equal(game.flashes,0);
  assert.equal(game.perform('break'),false);
  const enemy = game.spots.find(spot=>spot.id==='enemy');
  if (enemy) {
    Object.assign(game.player,{x:enemy.x,y:enemy.y});
    assert.equal(game.act(),false);
  }
  const before = game.player.x;
  game.update(.08,{x:-1});
  assert.ok(game.player.x<before);
  assert.equal(game.goRoom(4),false);
  assert.equal(game.room,0);
  interact(game,'teacher');
  assert.equal(game.phase,'training');
  assert.equal(game.training.skill,'kick');
  assert.ok(game.availableSkills.includes('kick'));
  assert.ok(!game.learnedSkills.has('kick'));
  assert.equal(game.canPerform('wave'),false);
  assert.equal(game.banked.size,0);
  assert.ok(!events.some(e=>e.type==='card'));
});

test('every duel starts at full health and earlier lessons remain available in order',()=>{
  for (let room=0;room<5;room++) {
    const {game, scene} = fightAt(room);
    assert.deepEqual([scene.hp,scene.maxHp,scene.enemyHp,scene.enemyMaxHp],
      [100,100,WUXIA_CHAPTERS[room].enemyHp,WUXIA_CHAPTERS[room].enemyHp]);
    assert.deepEqual(game.availableSkills,WUXIA_HERO_SKILLS.slice(0,Math.min(room+2,5)));
  }
});

test('a close punch connects after startup, deals its damage only once, and recovers before another input',()=>{
  const {game,scene,events} = fightAt(0);
  Object.assign(scene,{heroX:150,enemyX:204,heroFacing:1,enemyFacing:-1});
  const move = WUXIA_MOVES.punch;
  assert.ok(game.perform('punch'));
  assert.equal(game.perform('punch'),false);
  game.update(move.startup*.5);
  assert.equal(scene.enemyHp,scene.enemyMaxHp);
  game.update(move.startup*.5+move.active+.04);
  assert.equal(scene.enemyMaxHp-scene.enemyHp,8);
  const hits=events.filter(e=>e.type==='wuxiaHit' && e.target==='enemy');
  assert.deepEqual(hits.map(e=>e.amount),[8]);
});

test('a distant punch misses and a committed strike cannot hit a target which has passed behind it',()=>{
  for (const behind of [false,true]) {
    const {game,scene,events} = fightAt(0);
    Object.assign(scene,{heroX:180,enemyX:behind?237:355,heroFacing:1,enemyFacing:-1});
    assert.ok(game.perform('punch'));
    if (behind) scene.enemyX=116;
    game.update(WUXIA_MOVES.punch.startup+WUXIA_MOVES.punch.active+.03);
    assert.equal(scene.enemyHp,scene.enemyMaxHp);
    assert.ok(!events.some(e=>e.type==='wuxiaHit'&&e.target==='enemy'&&e.amount>0));
  }
});

test('movement never implicitly guards, and releasing the dedicated guard restores attack input',()=>{
  const {game,scene}=fightAt(1);
  game.update(.07,{x:-1});
  assert.equal(scene.guarding,false);
  game.setGuard(true);
  game.update(.04);
  assert.equal(scene.guarding,true);
  assert.equal(game.perform('punch'),false);
  game.cancelAction();
  game.update(.05);
  assert.equal(scene.guarding,false);
  assert.ok(game.perform('punch'));
});

test('a ranged palm has a visible flight time, inflicts damage once, and its projectile disappears on contact',()=>{
  const {game,scene,events}=fightAt(1);
  Object.assign(scene,{heroX:85,enemyX:310,heroFacing:1,enemyFacing:-1});
  assert.ok(game.perform('wave'));
  const dt=1/120;
  const positions=[];
  let madeContact=false;
  for (let frame=0;frame<180 && !madeContact;frame++) {
    game.update(dt);
    const projectile=scene.projectiles.find(p=>p.owner==='hero'&&p.move==='wave');
    if (projectile) positions.push(projectile.x);
    madeContact=events.some(e=>e.type==='wuxiaHit' && e.target==='enemy' && e.amount>0);
  }
  assert.ok(positions.length>3);
  assert.ok(positions.at(-1)>positions[0]+20);
  assert.ok(madeContact);
  assert.ok(!scene.projectiles.some(p=>p.owner==='hero'&&p.move==='wave'));
  game.update(.4);
  assert.deepEqual(events.filter(e=>e.type==='wuxiaHit'&&e.target==='enemy').map(e=>e.amount),[15]);
});

test('projectiles leave the extended hand, fan or foot on both sides of the stage',()=>{
  for(const [id,move] of Object.entries(WUXIA_MOVES)){
    if(!move.projectile)continue;
    const {game,scene}=fightAt(4);
    const side=id==='wave'?'hero':'enemy';
    for(const facing of [-1,1]){
      scene[side+'Facing']=facing;
      const a=game.beginMove(side,id);
      game.advanceMove(side,a.startup,[]);
      const shot=scene.projectiles.pop();
      assert.equal(shot.x,scene[side+'X']+facing*move.projectile.originX,id);
      assert.equal(shot.height,scene[side+'Height']+move.projectile.height,id);
      assert.ok(move.projectile.originX>=30,id);
    }
  }
});

test('an extended palm covers point-blank and moving projectiles sweep between frames',()=>{
  for(const fps of [30,60])for(const facing of [-1,1]){
    const dt=1/fps;
    for(const [distance,height,guarded,expected] of [[20,0,false,15],[20,0,true,0],[-1,0,false,null],[20,80,false,null],[101,0,false,15]]){
      const {game,scene}=fightAt(1);
      Object.assign(scene,{heroX:190,heroFacing:facing,enemyFacing:-facing,enemyX:190+distance*facing,enemyHeight:height,enemyGuarding:guarded});
      assert.ok(game.perform('wave'));
      game.advanceMove('hero',WUXIA_MOVES.wave.startup,[]);
      const contacts=[];
      game.stepShots(dt,contacts);
      if(distance===101){
        // Neither endpoint touches the target when the shot crosses it in one frame.
        assert.equal(contacts.length,0);
        scene.projectiles[0].speed=120*fps;
        game.stepShots(dt,contacts);
      }
      assert.equal(contacts.length,expected===null?0:1);
      if(contacts.length){
        game.resolveHit(contacts[0]);
        assert.equal(scene.enemyFeedback.amount,expected);
        assert.equal(scene.projectiles.length,0);
      }
    }
  }
});

test('result restore preserves room five and the earlier earned rewards after a loss',()=>{
  const {game,events} = newGame();
  const clues=[1,3,7,9,2,4,6,8];
  game.restoreResult({room:4,phase:'result',health:0,healthMax:100,elapsed:77,
    clues,clueSources:[1,2,3,4,5,6,7,8],clueRule:'count-v1',flashes:0,survived:false});
  assert.equal(game.ended,true);
  assert.equal(game.room,4);
  assert.deepEqual([...game.banked],clues);
  assert.equal(game.health,0);
  game.update(20);
  assert.equal(game.perform('punch'),false);
  assert.equal(events.filter(e=>e.type==='end'||e.type==='card').length,0);
});

function completeDrill(game, fps) {
  const drill=game.training, scene=game.duel, dt=1/fps;
  assert.equal(game.phase,'training');
  // Each exercise is played through the same direction and technique inputs
  // the on-screen buttons send. A missed attempt must remain retryable.
  for (let frame=0;game.phase==='training' && frame<fps*35;frame++) {
    const targetX=drill.skill==='wave'?110:drill.skill==='rise'?166:drill.targetX-49;
    const delta=targetX-scene.heroX;
    const x=Math.abs(delta)>3?Math.sign(delta):0;
    let ready=drill.skill==='wave'||Math.abs(delta)<9;
    if (drill.skill==='rise') {
      const ring=scene.projectiles.find(p=>p.move==='trainingRing'&&p.x>scene.heroX);
      ready=ready&&ring&&ring.x-scene.heroX<102;
    }
    if (drill.skill==='break') ready=ready&&drill.guarded;
    if (ready) game.perform(drill.skill);
    game.update(dt,{x});
  }
  assert.equal(game.phase,'explore',drill.skill+' exercise should be finishable with its taught move');
  assert.ok(game.learnedSkills.has(drill.skill));
}

test('each exercise rejects the wrong move and can be completed with its own spatial target',()=>{
  for (let room=0;room<4;room++) {
    const {game}=newGame();
    game.room=room;
    for (const c of WUXIA_CHAPTERS.slice(0,room)) game.learnedSkills.add(c.skill);
    interact(game,'teacher');
    const exercise=game.training;
    game.perform('punch');
    game.update(.85);
    assert.equal(exercise.progress,0);
    assert.equal(game.health,100);
    assert.equal(game.banked.size,0);
    completeDrill(game,60);
    assert.equal(game.banked.size,1);
    assert.deepEqual([...game.clueSources],[room*2+1]);
    assert.equal(game.target.id,'enemy');
    const teacher=game.spots.find(s=>s.id==='teacher');
    if (teacher) {
      Object.assign(game.player,{x:teacher.x,y:teacher.y});
      assert.equal(game.act(),false);
      assert.equal(game.banked.size,1);
    }
  }
});

test('a grounded punch passes beneath an opponent above its strike height',()=>{
  const {game,scene,events}=fightAt(0);
  Object.assign(scene,{heroX:140,enemyX:196,enemyHeight:145});
  assert.ok(game.perform('punch'));
  const move=WUXIA_MOVES.punch;
  game.update(move.startup+move.active+.02);
  assert.equal(scene.enemyHp,scene.enemyMaxHp);
  assert.ok(!events.some(e=>e.target==='enemy'&&e.amount>0));
});

function playDuel(game,fps,spam=false,seenMoves=new Set()) {
  const scene=game.duel;
  for (let frame=0;!scene.outcome && frame<fps*65;frame++) {
    if (scene.enemyAction) {
      seenMoves.add(scene.enemyAction.id);
      if (scene.enemyAction.id==='dragonBreak') assert.equal(scene.bossPhase,2);
    }
    const close=Math.abs(scene.enemyX-scene.heroX);
    const toward=Math.sign(scene.enemyX-scene.heroX)||scene.heroFacing;
    let guard=false, jump=false, attack=null;
    const enemy=WUXIA_MOVES[scene.enemyMove];
    const incoming=scene.projectiles.find(p=>p.owner==='enemy' &&
      (p.x-scene.heroX)*p.facing<=0 && Math.abs(p.x-scene.heroX)<70);
    if (spam) {
      attack='punch';
    } else if (incoming) {
      if (incoming.height+incoming.radius<24) jump=true;
      else guard=true;
    } else if (enemy && (scene.enemyPose==='windup'||scene.enemyPose==='strike')) {
      if (enemy.guardBreak) jump=scene.enemyPose==='strike'||scene.poseLeft<.19;
      else if (!enemy.projectile && (scene.enemyPose==='strike'||scene.poseLeft<.37)) guard=true;
    } else if (close>82 && game.learnedSkills.has('wave')) {
      attack='wave';
    } else if (close<=81) {
      attack=game.learnedSkills.has('break')?'break':'kick';
    }
    game.setGuard(guard);
    if (attack) game.perform(attack);
    game.update(1/fps,{x:close>54?toward:0,y:jump?-1:0});
  }
  return scene;
}

test('all five places can be completed using the same movement and action controls at 30 and 60 frames per second',()=>{
  for (const fps of [30,60]) {
    const {game,events}=newGame();
    for (let room=0;room<5;room++) {
      assert.equal(game.room,room);
      if (room<4) {
        interact(game,'teacher');
        completeDrill(game,fps);
        assert.equal(game.banked.size,room*2+1);
      } else {
        assert.equal(game.spots.some(s=>s.id==='teacher'),false);
      }
      interact(game,'enemy');
      const seenMoves=new Set();
      const scene=playDuel(game,fps,false,seenMoves);
      assert.deepEqual(seenMoves,new Set(game.currentChapter.enemyMoves));
      assert.equal(scene.outcome,'won',game.currentChapter.name+' at '+fps+' fps');
      assert.equal(scene.enemyHp,0);
      game.update(2);
      assert.equal(game.banked.size,Math.min(room*2+2,9));
    }
    assert.ok(game.ended);
    game.update(30); game.act();
    assert.deepEqual([...game.clueSources],[1,2,3,4,5,6,7,8,9]);
    assert.equal(new Set(events.filter(e=>e.type==='card').map(e=>e.id)).size,9);
    assert.deepEqual(events.filter(e=>e.type==='end').map(e=>e.survived),[true]);
  }
});

test('advancing while repeatedly pressing punch loses the final duel and preserves earlier rewards',()=>{
  for (const fps of [30,60]) {
    const {game,events}=fightAt(4);
    for (let i=1;i<=8;i++) game.award(i,160,330);
    const scene=playDuel(game,fps,true);
    assert.equal(scene.outcome,'lost');
    assert.ok(scene.enemyHp>0);
    game.update(2);
    assert.equal(game.ended,true);
    assert.equal(game.banked.size,8);
    assert.deepEqual(events.filter(e=>e.type==='end').map(e=>e.survived),[false]);
  }
});

test('a simultaneous knockout replays just the duel, restoring both health bars without a duplicate reward',()=>{
  const {game,scene,events}=fightAt(0);
  game.award(1,150,330);
  Object.assign(scene,{heroX:140,enemyX:197,hp:1,enemyHp:1});
  game.health=1;
  for (let frame=0;frame<240 && scene.enemyPose!=='windup';frame++) game.update(1/60);
  const enemy=WUXIA_MOVES[scene.enemyMove], punch=WUXIA_MOVES.punch;
  assert.equal(enemy.id,'fanPalm');
  // Start the player's hit so both active intervals begin on the same step.
  scene.enemyAction.age=enemy.startup-punch.startup;
  assert.ok(game.perform('punch'));
  game.update(punch.startup+.03);
  assert.equal(scene.outcome,'draw');
  assert.deepEqual([scene.hp,scene.enemyHp],[0,0]);
  assert.deepEqual(events.filter(e=>e.type==='wuxiaHit').map(e=>e.amount),[1,1]);
  assert.equal(game.banked.size,1);
  game.update(2);
  assert.equal(game.phase,'duel');
  assert.equal(game.room,0);
  assert.equal(game.duel.outcome,'');
  assert.equal(game.duel.hp,100);
  assert.equal(game.duel.enemyHp,WUXIA_CHAPTERS[0].enemyHp);
  assert.deepEqual([...game.learnedSkills],['kick']);
  assert.equal(events.filter(e=>e.type==='card').length,1);
  assert.ok(!events.some(e=>e.type==='end'));
});

test('punch contact includes the near edge of the hurtbox and rejects a target just beyond reach',()=>{
  for (const [distance,damage] of [[66.99,8],[67.01,0]]) {
    const {game,scene}=fightAt(0);
    Object.assign(scene,{heroX:125,enemyX:125+distance,brainLeft:4});
    game.perform('punch');
    game.update(.2);
    assert.equal(scene.enemyMaxHp-scene.enemyHp,damage);
  }
});

test('projectiles use their own incoming direction for front, timed and rear guard',()=>{
  for (const [caseName,damage] of [['held',3],['timed',0],['behind',14]]) {
    const {game,scene,events}=fightAt(1);
    Object.assign(scene,{heroX:140,enemyX:285,heroFacing:1,enemyFacing:-1});
    game.beginMove('enemy','blueWave');
    game.update(.64);
    assert.ok(scene.projectiles.some(p=>p.move==='blueWave'));
    if (caseName==='behind') scene.enemyX=70; // Turn toward the caster who passed the player.
    if (caseName==='held') game.setGuard(true);
    while (scene.projectiles.length && scene.projectiles[0].x>scene.heroX+47) game.update(1/60);
    game.setGuard(true);
    game.update(.32);
    assert.equal(scene.hp,100-damage,caseName);
    const hit=events.find(e=>e.type==='wuxiaHit'&&e.target==='hero');
    assert.equal(hit.amount,damage);
    assert.equal(hit.parried,caseName==='timed');
    if (caseName==='behind') {
      assert.equal(game.perform('punch'),false,'the fighter cannot attack during hit reaction');
      game.cancelAction();
      game.update(.36);
      assert.ok(game.perform('punch'),'the fighter regains control after hit reaction');
    }
  }
});

test('a guard-breaking palm interrupts the armored master; a basic punch hits the same guard for zero',()=>{
  for (const [move,damage] of [['punch',0],['break',26]]) {
    const {game,scene,events}=fightAt(4);
    Object.assign(scene,{heroX:140,enemyX:196,heroFacing:1,enemyFacing:-1});
    game.beginMove('enemy','dragonClaw');
    assert.ok(game.perform(move));
    game.update(WUXIA_MOVES[move].startup+.04);
    assert.equal(scene.enemyMaxHp-scene.enemyHp,damage);
    const hit=events.find(e=>e.type==='wuxiaHit'&&e.target==='enemy');
    assert.equal(hit.label,damage?'방어 격파':'방어');
    assert.equal(scene.enemyAction?.id,damage?undefined:'dragonClaw');
  }
});

test('one legitimate hit from a rising kick both advances the fighter and clears a low attack',()=>{
  const {game,scene,events}=fightAt(2);
  Object.assign(scene,{heroX:145,enemyX:205,heroFacing:1,enemyFacing:-1});
  const before=scene.heroX;
  const incoming=game.beginMove('enemy','ironQuake');
  incoming.age=incoming.startup-.16;
  assert.ok(game.perform('rise'));
  game.update(.5);
  assert.ok(scene.heroX>before+12);
  assert.ok(scene.heroHeight>16);
  assert.equal(scene.hp,100);
  assert.deepEqual(events.filter(e=>e.type==='wuxiaHit'&&e.target==='enemy').map(e=>e.amount),[20]);
});
