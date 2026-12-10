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
  if(id==='enemy'){
    assert.equal(game.phase,'prefight');
    assert.equal(game.confirmDuel(),true);
  }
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
  assert.equal(game.ending,null);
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
      game.update(scene.outcomeDuration+.30);
      assert.equal(game.banked.size,Math.min(room*2+2,9));
    }
    assert.equal(game.phase,'ending');
    assert.equal(game.ended,false);
    assert.ok(!events.some(e=>e.type==='end'));
    game.update(game.ending.duration-game.ending.age+.02);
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
    assert.equal(game.ending,null);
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
  assert.equal(game.phase,'prefight');
  assert.ok(game.confirmDuel());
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

test('jump punches and kicks connect once while rising or descending at close range',()=>{
  for(const id of ['punch','kick'])for(const startTime of [.12,.51,.62]){
    const {game,scene,events}=fightAt(0);
    Object.assign(scene,{heroX:150,enemyX:206,brainLeft:5});
    game.queueMove({y:-1});
    game.update(startTime);
    assert.ok(scene.heroHeight>0);
    assert.equal(scene.heroVelocity>0,startTime===.12);
    assert.ok(game.perform(id));
    const move=WUXIA_MOVES[id];
    game.update(move.startup*.5);
    assert.equal(scene.enemyHp,scene.enemyMaxHp);
    game.update(move.startup*.5+move.active+.005);
    assert.equal(scene.enemyMaxHp-scene.enemyHp,move.damage,id+' at '+startTime+' s');
    assert.equal(scene.enemyFeedback.label,'공중 '+move.name,'damage came from airborne contact');
    game.update(.9);
    assert.equal(scene.heroHeight,0);
    assert.deepEqual(events.filter(e=>e.type==='wuxiaHit'&&e.target==='enemy').map(e=>e.amount),[move.damage]);
    assert.equal(game.banked.size,0);
  }
});

test('an airborne fighter still needs horizontal reach, the committed facing and vertical overlap',()=>{
  for(const id of ['punch','kick'])for(const miss of ['far','behind','above']){
    const {game,scene,events}=fightAt(0);
    Object.assign(scene,{heroX:150,enemyX:206,brainLeft:5});
    game.update(.17,{y:-1});
    assert.ok(game.perform(id));
    if(miss==='far')scene.enemyX=356;
    if(miss==='behind')scene.enemyX=94;
    if(miss==='above')Object.assign(scene,{enemyHeight:170,enemyVelocity:160});
    const move=WUXIA_MOVES[id];
    game.update(move.startup+move.active+.01);
    assert.equal(scene.enemyHp,scene.enemyMaxHp,id+' '+miss);
    assert.ok(!events.some(e=>e.type==='wuxiaHit'&&e.target==='enemy'));
  }
});

test('wave rejects airborne inputs and releases from the ground in both training and a duel',()=>{
  for(const phase of ['training','duel']){
    const game=phase==='duel'?fightAt(1).game:newGame().game;
    if(phase==='training'){
      game.room=1;
      interact(game,'teacher');
    }
    const scene=game.duel;
    Object.assign(scene,{heroX:70,enemyX:322,brainLeft:5});
    game.queueMove({y:-1});
    game.update(.16);
    for(const dt of [.28,.29]){
      assert.ok(scene.heroHeight>0);
      assert.equal(game.canPerform('wave'),false);
      assert.equal(game.perform('wave'),false);
      game.update(dt);
      assert.ok(!scene.projectiles.some(p=>p.owner==='hero'));
    }
    game.update(.60);
    assert.equal(scene.heroHeight,0);
    assert.equal(scene.heroAction,null,'rejected input must not fire after landing');
    assert.ok(!scene.projectiles.some(p=>p.owner==='hero'));
    if(phase==='duel')scene.enemyX=340; // Leave room to inspect the shot before impact.
    assert.ok(game.perform('wave'));
    game.update(WUXIA_MOVES.wave.startup+.03,{y:-1});
    assert.equal(scene.heroHeight,0,'casting a grounded wave locks jumping during its release');
    assert.equal(scene.projectiles.find(p=>p.move==='wave')?.height,WUXIA_MOVES.wave.projectile.height,phase);
  }
});

test('holding up jumps once; release and press again to jump after landing',()=>{
  const {game,scene}=fightAt(0);
  scene.brainLeft=8;
  game.update(.16,{y:-1});
  assert.ok(scene.heroHeight>0);
  game.update(1.1,{y:-1});
  assert.equal(scene.heroHeight,0);
  game.update(.04,{});
  game.update(.08,{y:-1});
  assert.ok(scene.heroHeight>0);
});

test('an up tap before the next animation frame can start an air strike but never an air wave',()=>{
  for(const id of ['punch','kick','wave']){
    const {game,scene}=fightAt(1);
    game.queueMove({x:0,y:-1});
    assert.ok(scene.heroHeight>0);
    assert.equal(game.perform(id),id!=='wave');
    if(id!=='wave')assert.equal(scene.heroAction.airborne,true);
    else assert.equal(scene.heroAction,null);
  }
});

test('moving over a rival on a jump allows a left-facing kick and leaves the fighters separate on landing',()=>{
  const {game,scene}=fightAt(0);
  Object.assign(scene,{heroX:140,enemyX:194,brainLeft:5});
  game.update(.52,{x:1,y:-1});
  assert.ok(scene.heroX>scene.enemyX);
  assert.equal(scene.heroFacing,-1);
  assert.ok(scene.heroHeight>0);
  assert.ok(game.perform('kick'));
  game.update(.24);
  assert.equal(scene.enemyMaxHp-scene.enemyHp,WUXIA_MOVES.kick.damage);
  game.update(.45);
  assert.equal(scene.heroHeight,0);
  assert.ok(scene.heroX-scene.enemyX>=53.99);
});

test('a late jump tap is remembered through punch recovery but not through a grounded wave',()=>{
  for(const id of ['punch','wave']){
    const {game,scene}=fightAt(1);
    scene.brainLeft=5;
    const move=WUXIA_MOVES[id];
    assert.ok(game.perform(id));
    game.update(move.startup+move.active+move.recovery-.08);
    assert.equal(scene.heroPose,'recover');
    game.queueMove({y:-1});
    game.update(.04);
    assert.equal(scene.heroHeight,0);
    game.update(.1);
    assert.equal(scene.heroHeight>0,id==='punch');
    game.update(1);
    assert.equal(scene.heroHeight,0);
  }
});

test('each rival waits for an explicit start and speaks before the fight clock runs',()=>{
  const lines=new Set();
  for(let room=0;room<5;room++){
    const {game,events}=newGame();
    game.room=room;game.step=1;
    const rival=game.target;
    game.health=61;
    Object.assign(game.player,{x:rival.x,y:rival.y});
    game.update(.02);
    assert.equal(game.phase,'prefight');
    assert.equal(game.health,100);
    assert.ok(game.opponentLine?.length>10);
    lines.add(game.opponentLine);
    game.update(15,{x:1,y:-1});
    assert.equal(game.canMove,false);
    assert.deepEqual([game.player.x,game.player.y],[rival.x,rival.y]);
    assert.equal(game.act(),false);
    assert.equal(game.perform('punch'),false);
    assert.equal(game.duel,null);
    assert.equal(events.length,0);
    assert.ok(game.confirmDuel());
    assert.equal(game.confirmDuel(),false);
    assert.equal(game.duel.time,0);
    assert.equal(game.duel.hp,100);
    assert.equal(game.duel.enemyHp,game.currentChapter.enemyHp);
  }
  assert.equal(lines.size,5);
});

test('each defeated rival falls and stays down before exactly one reward; the airborne winner lands',()=>{
  for(let room=0;room<WUXIA_CHAPTERS.length;room++){
    const {game,scene,events}=fightAt(room);
    const before=Math.min(room*2+1,8);
    for(let n=1;n<=before;n++)game.award(n,130,300);
    Object.assign(scene,{heroX:150,enemyX:206,enemyHp:1,brainLeft:5});
    game.update(.1,{y:-1});
    // Strike during a legitimate opening, including for rivals who guard.
    const move=WUXIA_MOVES[game.currentChapter.enemyMoves[0]];
    const enemy=game.beginMove('enemy',move.id);
    enemy.age=enemy.startup+move.active+.01;
    assert.ok(game.perform('punch'));
    game.update(WUXIA_MOVES.punch.startup+.02);
    const down=scene.knockdown.enemy;
    assert.equal(scene.outcome,'won');
    assert.equal(scene.knockdown.hero,null);
    assert.ok(scene.heroHeight>0,'winner was jumping when the hit connected');
    assert.equal(scene.hitstop,true);
    assert.equal(scene.enemyPose,'hurt');
    assert.equal(down.direction,1);
    assert.equal(down.fromHeight,0);
    assert.equal(scene.outcomeDuration,1.85);
    const hitAge=scene.outcomeAge;
    assert.equal(game.perform('kick'),false);
    assert.equal(game.jump(),false);
    game.update(.20,{x:-1,y:-1});
    assert.ok(scene.outcomeAge>hitAge);
    assert.equal(scene.enemyPose,'fall');
    assert.ok(down.progress>0&&down.progress<1);
    assert.ok(scene.enemyX>down.fromX);
    game.update(.85);
    assert.equal(down.landed,true);
    assert.equal(scene.enemyPose,'down');
    assert.equal(scene.enemyHeight,0);
    assert.equal(scene.heroHeight,0);
    const restingX=scene.enemyX;
    game.update(.48);
    assert.equal(game.phase,'duel');
    assert.equal(scene.enemyX,restingX);
    assert.equal(game.banked.size,before);
    game.update(.5);
    game.update(.5);
    assert.equal(game.banked.size,before+1);
    assert.equal(events.filter(e=>e.type==='card').length,before+1);
    assert.equal(events.filter(e=>e.type==='end').length,0);
    assert.equal(game.phase,room===4?'ending':'explore');
  }
});

test('the ninth reward follows the boss knockdown; the ending can finish naturally or be skipped exactly once',()=>{
  for(const skip of [false,true]){
    const {game,scene,events}=fightAt(4);
    for(let source=1;source<=8;source++)game.award(source,180,320);
    Object.assign(scene,{heroX:150,enemyX:206,enemyHp:8,brainLeft:4});
    const enemy=game.beginMove('enemy','dragonClaw');
    enemy.age=enemy.startup+WUXIA_MOVES.dragonClaw.active+.01;
    assert.ok(game.perform('punch'));
    game.update(.11);
    assert.equal(scene.outcome,'won');
    assert.equal(scene.outcomeDuration,1.85);
    assert.ok(!game.ending);
    assert.equal(game.completeEnding(),false);
    game.update(scene.outcomeDuration-scene.outcomeAge-.015);
    assert.equal(game.phase,'duel');
    assert.equal(scene.enemyPose,'down');
    assert.equal(game.banked.size,8);
    assert.ok(!events.some(e=>e.type==='end'));
    game.update(.025);
    assert.equal(game.phase,'ending');
    assert.equal(game.ended,false);
    assert.equal(game.duel,null);
    assert.ok(game.ending.age>=0&&game.ending.age<game.ending.duration);
    assert.equal(game.banked.size,9);
    assert.deepEqual([...game.clueSources],[1,2,3,4,5,6,7,8,9]);
    assert.equal(events.filter(e=>e.type==='card').length,9);
    assert.deepEqual(events.slice(-2).map(e=>e.type),['card','wuxiaEnding']);
    const position=[game.player.x,game.player.y];
    assert.equal(game.canMove,false);
    assert.equal(game.act(),false);
    assert.equal(game.perform('kick'),false);
    assert.equal(game.setGuard(true),false);
    assert.equal(game.jump(),false);
    assert.equal(game.confirmDuel(),false);
    game.beginDuelIntro();
    game.startDuel();
    assert.equal(game.phase,'ending');
    game.queueMove({x:1,y:-1});
    game.update(game.ending.duration/2,{x:1,y:-1,guard:true});
    assert.deepEqual([game.player.x,game.player.y],position);
    assert.equal(game.duel,null);
    assert.equal(game.phase,'ending');
    assert.ok(!events.some(e=>e.type==='end'));
    if(skip){
      assert.equal(game.completeEnding(),true);
    }else{
      game.update(game.ending.duration-game.ending.age-.012);
      assert.equal(game.phase,'ending');
      assert.ok(!events.some(e=>e.type==='end'));
      game.update(.024);
    }
    assert.equal(game.phase,'complete');
    assert.equal(game.ended,true);
    assert.equal(game.completeEnding(),false);
    game.update(20,{x:1,y:-1});
    assert.deepEqual(events.filter(e=>e.type==='end').map(e=>e.survived),[true]);
    assert.equal(events.filter(e=>e.type==='card').length,9);
    assert.equal(events.filter(e=>e.type==='wuxiaEnding').length,1);

    const restored=newGame();
    restored.game.restoreResult({room:4,phase:'result',health:game.health,healthMax:100,elapsed:game.elapsed,
      clues:[...game.banked],clueSources:[...game.clueSources],clueRule:'count-v1',flashes:0,survived:true});
    restored.game.update(20);
    assert.equal(restored.game.phase,'complete');
    assert.equal(restored.game.ended,true);
    assert.equal(restored.game.ending.age,restored.game.ending.duration);
    assert.equal(restored.game.completeEnding(),false);
    assert.deepEqual([...restored.game.banked],[...game.banked]);
    assert.deepEqual(restored.events,[]);
  }
});

test('a saved boss ending resumes at its recorded time and awards nothing on reload',()=>{
  const {game,events}=newGame();
  const record={room:4,phase:'ending',endingAge:3.25,health:46,healthMax:100,elapsed:103,
    clues:[1,3,7,9,2,4,6,8,5],clueSources:[1,2,3,4,5,6,7,8,9],clueRule:'count-v1',flashes:0};
  assert.equal(game.restoreEnding(record),true);
  assert.equal(game.phase,'ending');
  assert.equal(game.ended,false);
  assert.equal(game.ending.age,3.25);
  assert.equal(game.room,4);
  assert.equal(game.health,46);
  assert.equal(game.duel,null);
  assert.deepEqual([...game.banked],record.clues);
  assert.deepEqual(events,[]);
  game.update(game.ending.duration-game.ending.age-.01);
  assert.equal(game.phase,'ending');
  assert.deepEqual(events,[]);
  game.update(.02);
  assert.equal(game.phase,'complete');
  assert.equal(game.completeEnding(),false);
  assert.deepEqual(events.map(e=>e.type),['end']);
  assert.ok(events[0].survived);
});

test('trading lethal hits with the final boss returns to the introduction without the ninth reward or ending',()=>{
  const {game,scene,events}=fightAt(4);
  for(let source=1;source<=8;source++)game.award(source,180,320);
  Object.assign(scene,{heroX:150,enemyX:206,hp:1,enemyHp:1,brainLeft:5});
  const breakPalm=WUXIA_MOVES.break;
  const boss=game.beginMove('enemy','dragonClaw');
  boss.age=boss.startup-breakPalm.startup;
  assert.ok(game.perform('break'));
  game.update(breakPalm.startup+.03);
  assert.equal(scene.outcome,'draw');
  game.update(scene.outcomeDuration);
  assert.equal(game.phase,'prefight');
  assert.equal(game.ending,null);
  assert.equal(game.banked.size,8);
  assert.ok(!events.some(e=>e.type==='end'));
  assert.equal(game.confirmDuel(),true);
  assert.equal(game.duel.enemyHp,WUXIA_CHAPTERS[4].enemyHp);
});

test('a lethal blow interrupts a real jump at its current altitude, and an outstanding shot cannot land after KO',()=>{
  const {game,scene,events}=fightAt(1);
  Object.assign(scene,{heroX:24,enemyX:350,brainLeft:5,hp:1});
  assert.ok(game.perform('wave'));
  game.update(.82);
  assert.ok(scene.projectiles.some(p=>p.owner==='hero'&&p.move==='wave'));
  Object.assign(scene,{heroX:250,enemyX:305});
  game.update(.12,{y:-1});
  const height=scene.heroHeight;
  assert.ok(height>20);
  const swing=game.beginMove('enemy','blueDash');
  swing.age=swing.startup-.006;
  game.update(.01);
  assert.equal(scene.outcome,'lost');
  const down=scene.knockdown.hero;
  assert.ok(Math.abs(down.fromHeight-height)<3);
  assert.equal(down.direction,-1);
  assert.equal(scene.knockdown.enemy,null);
  assert.equal(scene.projectiles.length,0,'an unrelated live wave retires when the bout ends');
  assert.equal(game.canPerform('punch'),false);
  assert.equal(game.setGuard(true),false);
  game.update(.25);
  assert.ok(scene.heroX<down.fromX);
  game.update(.98);
  assert.equal(scene.heroHeight,0);
  assert.equal(down.landed,true);
  assert.equal(scene.heroPose,'down');
  assert.equal(scene.enemyHp,scene.enemyMaxHp);
  assert.ok(!events.some(e=>e.type==='wuxiaHit'&&e.target==='enemy'));
  assert.equal(game.ended,false);
  game.update(.8);
  assert.ok(game.ended);
  assert.deepEqual(events.filter(e=>e.type==='end').map(e=>e.survived),[false]);
  assert.equal(game.banked.size,0);
});

test('a double KO shows both fighters down, then requires one fresh start at the same rival',()=>{
  const {game,scene,events}=fightAt(0);
  Object.assign(scene,{heroX:148,enemyX:204,hp:1,enemyHp:1});
  const swap=game.beginMove('enemy','fanPalm');
  swap.age=swap.startup-WUXIA_MOVES.punch.startup;
  assert.ok(game.perform('punch'));
  game.update(.12);
  assert.equal(scene.outcome,'draw');
  assert.ok(scene.knockdown.hero&&scene.knockdown.enemy);
  assert.equal(scene.hitstop,true);
  assert.deepEqual([scene.heroPose,scene.enemyPose],['strike','strike']);
  assert.deepEqual([scene.heroAction.id,scene.enemyAction.id],['punch','fanPalm']);
  const ages=[scene.heroAction.age,scene.enemyAction.age];
  assert.equal(scene.finishingHits.hero.side,'enemy');
  assert.equal(scene.finishingHits.hero.move,'fanPalm');
  assert.equal(scene.finishingHits.enemy.side,'hero');
  assert.equal(scene.finishingHits.enemy.move,'punch');
  game.update(.074-scene.outcomeAge);
  assert.equal(scene.hitstop,true);
  assert.deepEqual([scene.heroPose,scene.enemyPose],['strike','strike']);
  assert.deepEqual([scene.heroAction.age,scene.enemyAction.age],ages);
  game.update(.14-scene.outcomeAge);
  assert.equal(scene.hitstop,false);
  assert.deepEqual([scene.heroPose,scene.enemyPose],['fall','fall']);
  assert.deepEqual([scene.heroAction,scene.enemyAction],[null,null]);
  game.update(1.2);
  assert.equal(scene.heroPose,'down');
  assert.equal(scene.enemyPose,'down');
  assert.equal(game.confirmDuel(),false);
  game.update(.8);
  assert.equal(game.phase,'prefight');
  game.update(3);
  assert.equal(game.phase,'prefight');
  assert.equal(game.room,0);
  assert.equal(game.confirmDuel(),true);
  assert.equal(game.confirmDuel(),false);
  assert.deepEqual([game.duel.hp,game.duel.enemyHp],[100,72]);
  assert.ok(!events.some(e=>e.type==='card'||e.type==='end'));
});

test('a finishing punch into either wall knocks outward first, then brings the fallen rival fully into view',()=>{
  for(const [wall,direction] of [[20,-1],[370,1]]){
    const {game,scene}=fightAt(0);
    Object.assign(scene,{heroX:wall-direction*56,enemyX:wall,heroFacing:direction,enemyFacing:-direction,
      enemyHp:1,brainLeft:6});
    assert.ok(game.perform('punch'));
    game.update(.10);
    assert.equal(scene.outcome,'won');
    const fall=scene.knockdown.enemy;
    assert.equal(fall.fromX,wall);
    assert.equal(fall.direction,direction);
    let previousX=wall;
    for(let t of [.074,.10,.13,.17]){
      game.update(t-scene.outcomeAge);
      assert.ok((scene.enemyX-previousX)*direction>=-1e-6,'initial recoil follows the punch at wall '+wall+' and t='+t);
      previousX=scene.enemyX;
    }
    game.update(1.1-scene.outcomeAge);
    assert.equal(scene.enemyPose,'down');
    assert.equal(scene.enemyHeight,0);
    assert.equal(fall.landed,true);
    assert.ok((scene.enemyX-previousX)*direction<0,'the body rebounds into the arena');
    assert.ok(scene.enemyX>=74&&scene.enemyX<=390-74,'the whole fallen fighter fits inside the scene');
  }
});

test('a finishing punch holds the contact frame, eases the fall and ends at the same wall time at 30, 60 and 120 fps',()=>{
  let reference=null;
  for(const fps of [30,60,120]){
    const {game,scene,events}=fightAt(0);
    Object.assign(scene,{heroX:150,enemyX:206,enemyHp:1,brainLeft:6});
    game.jump();game.update(.11);game.perform('punch');
    while(!scene.outcome&&scene.time<1)game.update(1/120);
    assert.equal(scene.outcome,'won');
    const advanceTo=t=>{
      let remaining=t-scene.outcomeAge;
      while(remaining>1e-9){const dt=Math.min(1/fps,remaining);game.update(dt,{x:-1,y:-1});remaining-=dt;}
    };
    const coordinates=()=>[scene.heroX,scene.heroHeight,scene.enemyX,scene.enemyHeight];
    const frozen=coordinates(), holdPose=[scene.heroPose,scene.enemyPose], attackAge=scene.heroAction.age;
    assert.equal(scene.heroAction.id,'punch');
    assert.equal(scene.heroPose,'strike');
    const hit=scene.finishingHits.enemy;
    assert.equal(hit.side,'hero');
    assert.equal(hit.move,'punch');
    assert.equal(hit.projectile,false);
    assert.ok(Number.isFinite(hit.height)&&Number.isFinite(hit.x));
    advanceTo(.074);
    assert.equal(scene.hitstop,true);
    assert.equal(scene.fallAge,0);
    assert.deepEqual(coordinates(),frozen);
    assert.deepEqual([scene.heroPose,scene.enemyPose],holdPose);
    assert.equal(scene.heroAction.age,attackAge);
    assert.equal(game.perform('kick'),false);
    assert.equal(game.jump(),false);
    const checkpoints=[];
    for(const t of [.10,.15,.25,.35,.40,.55,.95]){
      advanceTo(t);
      assert.equal(scene.hitstop,false);
      checkpoints.push([scene.fallAge,...coordinates()]);
    }
    const slopes=checkpoints.slice(0,3).map(([age],i)=>(checkpoints[i+1][0]-age)/[.05,.10,.10][i]);
    assert.ok(slopes[0]>=.39&&slopes[0]<slopes[1]&&slopes[1]<slopes[2]&&slopes[2]<=1.001);
    assert.ok(Math.abs(checkpoints[5][0]-checkpoints[4][0]-.15)<1e-6,'normal speed resumes after easing');
    if(reference){
      for(let i=0;i<reference.length;i++)for(let j=0;j<reference[i].length;j++){
        assert.ok(Math.abs(reference[i][j]-checkpoints[i][j])<1e-5,fps+' fps, checkpoint '+i+', field '+j);
      }
    }else reference=checkpoints;
    advanceTo(1.84);
    assert.equal(game.phase,'duel');
    assert.equal(game.banked.size,0);
    game.update(.025);
    assert.equal(game.banked.size,1);
    assert.equal(events.filter(e=>e.type==='wuxiaHit').length,1);
  }
});

test('a lethal flying wave records where it crossed the rival, in either direction',()=>{
  for(const facing of [1,-1]){
    const {game,scene,events}=fightAt(1);
    const targetX=195;
    Object.assign(scene,{heroX:targetX-122*facing,heroFacing:facing,enemyX:targetX,enemyHp:1,brainLeft:6});
    assert.ok(game.perform('wave'));
    game.advanceMove('hero',WUXIA_MOVES.wave.startup,[]);
    const shot=scene.projectiles[0];
    shot.age=.1;
    shot.x=targetX-65*facing;
    shot.speed=130*60; // The frame crosses the whole target.
    game.update(1/60);
    const hit=scene.finishingHits.enemy;
    assert.equal(scene.outcome,'won');
    assert.equal(hit.side,'hero');
    assert.equal(hit.move,'wave');
    assert.equal(hit.facing,facing);
    assert.equal(hit.projectile,true);
    assert.equal(hit.radius,shot.radius);
    assert.equal(hit.height,WUXIA_MOVES.wave.projectile.height);
    assert.ok(Math.abs(hit.x-targetX)<=12+shot.radius+2,'flash belongs at impact, not beyond the target');
    game.update(.4);
    assert.equal(scene.enemyHp,0);
    assert.equal(events.filter(e=>e.type==='wuxiaHit'&&e.target==='enemy').length,1);
  }
});

test('a nonlethal hit does not freeze the attacker or enter finishing slow motion',()=>{
  const {game,scene,events}=fightAt(0);
  Object.assign(scene,{heroX:155,enemyX:209,brainLeft:6});
  game.perform('punch');game.update(.11);
  assert.equal(scene.enemyHp,scene.enemyMaxHp-WUXIA_MOVES.punch.damage);
  const age=scene.heroAction.age;
  game.update(.04);
  assert.ok(scene.heroAction.age>age+.035);
  assert.equal(scene.outcome,'');
  assert.equal(!!scene.hitstop,false);
  assert.equal(events.filter(e=>e.type==='wuxiaHit').length,1);
});
