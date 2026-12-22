import assert from 'node:assert/strict';
import test from 'node:test';
import {readJourney, saveJourney, resetJourney, visitPlace, JOURNEY_KEY, recoverJourneyUnlocks} from '../js/journey.js';
import {PLACES, nextPlace, placeIcon, replayPlaces} from '../js/places.js';
import {CLUE_PUZZLES} from '../js/clue-puzzles.js';
import {previousScene} from '../js/navigation.js';

function memoryStorage(){
  const items=new Map();
  return {getItem:key=>items.get(key), setItem:(key,value)=>items.set(key,value)};
}

test('existing airport journeys unlock the bookshop as their next place',()=>{
  const storage=memoryStorage();
  const journey=visitPlace(null,'airport','haru','백호');
  saveJourney(storage,journey);
  const old=readJourney(storage);
  assert.equal(old.stage,'airport');
  assert.equal(old.unlockedThrough,'airport');
  assert.ok(!replayPlaces(old).some(p=>p.id==='wuxia'));
  assert.equal(nextPlace(old.stage),'wuxia');
  assert.deepEqual(PLACES.slice(28,31).map(p=>p.name),['공항 분실물 센터','무협책방','조선역참']);
  assert.equal(PLACES[29].kdc,800);
  assert.match(placeIcon('wuxia'),/<circle/);
  assert.notEqual(placeIcon('airport'),placeIcon('wuxia'));
  assert.deepEqual(previousScene('stage','wuxia'),{screen:'result',place:'airport'});
  assert.equal(nextPlace('wuxia'),'relay');
  assert.equal(PLACES.length,36);
  assert.equal(PLACES[30].kdc,900);
  assert.deepEqual(previousScene('stage','relay'),{screen:'result',place:'wuxia'});
  assert.match(placeIcon('relay'),/<circle/);
  assert.notEqual(placeIcon('relay'),placeIcon('wuxia'));
});

test('retired palace journeys open the new relay without granting the old puzzle or rewards',()=>{
  const storage=memoryStorage();
  const journey={character:'narin',playerName:'백호',stage:'palace',unlockedThrough:'palace',
    palace:{phase:'result',clues:[1,3,7],clueSources:[1,3,4],elapsed:150,survived:true}};
  storage.setItem(JOURNEY_KEY,JSON.stringify(journey));
  const restored=readJourney(storage);
  assert.equal(restored.stage,'relay');
  assert.equal(restored.unlockedThrough,'relay');
  assert.equal(restored.palace,undefined);
  assert.deepEqual(restored.relay.clues,[]);
  assert.equal(restored.relay.phase,'title');
  storage.setItem('palace_trial_'+JOURNEY_KEY,JSON.stringify(journey));
  resetJourney(storage);
  assert.equal(storage.getItem('palace_trial_'+JOURNEY_KEY),'null');
});

test('the relay ride keeps its fourth area, delivery and reward records',()=>{
  assert.equal(CLUE_PUZZLES.relay.answer,'마패');
  const storage=memoryStorage();
  const journey=visitPlace(null,'relay','doyun','백호');
  Object.assign(journey.relay,{phase:'result',room:3,flashes:1,hintsSeen:1,delivered:true,
    stamina:52.7,distance:8640,clues:[1,3,7],clueSources:[1,4,9],runPlan:[2,1,4,0],elapsed:58,survived:true});
  saveJourney(storage,journey);
  const restored=readJourney(storage);
  assert.equal(restored.stage,'relay');
  assert.equal(restored.unlockedThrough,'relay');
  assert.deepEqual(restored.relay,{...journey.relay,clueRule:'count-v1'});
  storage.setItem('relay_trial_'+JOURNEY_KEY,JSON.stringify(restored));
  resetJourney(storage);
  assert.equal(storage.getItem('relay_trial_'+JOURNEY_KEY),'null');
});

test('after the relay, each candidate unlocks in order with a separate puzzle, result and trial slot',()=>{
  const storage=memoryStorage();
  saveJourney(storage,visitPlace(null,'relay','doyun','백호'));
  let before=readJourney(storage);
  const entries=[
    ['bumper','놀이공원',600,'회전목마'],
    ['crane','공사장',500,'굴착기'],
    ['fishing','낚시터',600,'물총새'],
    ['ice','아이스링크',600,'눈사람'],
    ['mine','광산',500,'박쥐'],
  ];
  for(const [i,[id,name,kdc,answer]] of entries.entries()){
    const prev=before.stage;
    assert.equal(replayPlaces(before).at(-1).id,prev);
    assert.equal(nextPlace(prev),id);
    assert.equal(PLACES[31+i].name,name);
    assert.equal(PLACES[31+i].kdc,kdc);
    assert.match(placeIcon(id),/<circle/);
    assert.notEqual(placeIcon(id),placeIcon(prev));
    assert.deepEqual(previousScene('stage',id),{screen:'result',place:prev});
    assert.equal(CLUE_PUZZLES[id].answer,answer);
    const journey=visitPlace(before,id);
    Object.assign(journey[id],{phase:'result',room:id==='mine'?2:0,...(['crane','fishing'].includes(id)?{spent:4}:{}),flashes:1,hintsSeen:1,
      clues:[1,3,7],clueSources:[1,2,3],elapsed:45,survived:true});
    saveJourney(storage,journey);
    const restored=readJourney(storage);
    assert.equal(restored.stage,id);
    assert.equal(restored.unlockedThrough,id);
    assert.deepEqual(restored[id],{...journey[id],clueRule:'count-v1'});
    assert.equal(replayPlaces(visitPlace(restored,'relay')).at(-1).id,id);
    storage.setItem(id+'_trial_'+JOURNEY_KEY,JSON.stringify(restored));
    before=restored;
  }
  assert.equal(nextPlace('mine'),null);
  resetJourney(storage);
  for(const [id] of entries)assert.equal(storage.getItem(id+'_trial_'+JOURNEY_KEY),'null');
});

test('an old final illusion puzzle opens the park from scratch and preserves relay clues',()=>{
 const storage=memoryStorage();
 const data={character:'haru',stage:'illusion',unlockedThrough:'illusion',phase:'result',
   relay:{phase:'result',clues:[1,3],survived:true},illusion:{phase:'result',clues:[1,3,7]}};
 storage.setItem(JOURNEY_KEY,JSON.stringify(data));
 const journey=readJourney(storage);
 assert.equal(journey.stage,'bumper');
 assert.equal(journey.unlockedThrough,'bumper');
 assert.deepEqual(journey.relay.clues,[1,3]);
 assert.deepEqual(journey.bumper.clues,[]);
 assert.equal(journey.bumper.phase,'title');
 assert.equal(journey.illusion,undefined);
 storage.setItem('illusion_trial_'+JOURNEY_KEY,JSON.stringify(data));
 resetJourney(storage);
 assert.equal(storage.getItem('illusion_trial_'+JOURNEY_KEY),'null');
});

for(const route of ['rescue','chase']){
  test(`bookshop result restores its ${route} route, earned pieces, hints and item count`,()=>{
    const storage=memoryStorage();
    const journey=visitPlace(null,'wuxia','haru','백호');
    Object.assign(journey.wuxia,{phase:'result',room:2,route,health:0,flashes:0,hintsSeen:1,clues:[1,3,7],clueSources:[1,2,3],clueRule:'count-v1',elapsed:91,survived:false});
    saveJourney(storage,journey);
    const restored=readJourney(storage);
    assert.equal(restored.stage,'wuxia');
    assert.equal(restored.unlockedThrough,'wuxia');
    assert.deepEqual(restored.wuxia,{phase:'result',room:2,route,health:0,healthMax:100,flashes:0,hintsSeen:1,clues:[1,3,7],clueSources:[1,2,3],clueRule:'count-v1',elapsed:91,survived:false});
    assert.equal(CLUE_PUZZLES.wuxia.answer,'부채');
    storage.setItem('wuxia_trial_'+JOURNEY_KEY,JSON.stringify(restored));
    resetJourney(storage);
    assert.equal(storage.getItem('wuxia_trial_'+JOURNEY_KEY),'null');
  });
}

test('bookshop health migrates from five steps once and retains low values from new duels',()=>{
  const storage=memoryStorage();
  for(const [saved,expected] of [[{health:2},40],[{health:5},100],[{health:0},0],
      [{health:2,healthMax:100},2],[{health:84,healthMax:100},84]]){
    const journey=visitPlace(null,'wuxia','haru','백호');
    Object.assign(journey.wuxia,saved,{phase:'result',survived:true});
    saveJourney(storage,journey);
    const restored=readJourney(storage);
    assert.equal(restored.wuxia.health,expected);
    assert.equal(restored.wuxia.healthMax,100);
    saveJourney(storage,restored);
    assert.equal(readJourney(storage).wuxia.health,expected);
  }
});

test('the final two school results retain their rooms and learned-skill rewards after reload',()=>{
  for(const room of [3,4]){
    const storage=memoryStorage();
    const journey=visitPlace(null,'wuxia','haru','백호');
    Object.assign(journey.wuxia,{edition:'five-schools',phase:'result',room,health:8,healthMax:100,
      survived:true,clueRule:'count-v1',clueSources:[1,2,3,4,5,6,7],clues:[1,2,3,4,5,6,7]});
    saveJourney(storage,journey);
    const restored=readJourney(storage).wuxia;
    assert.equal(restored.room,room);
    assert.equal(restored.edition,'five-schools');
    assert.equal(restored.flashes,0);
    assert.equal(restored.health,8);
    assert.deepEqual(restored.clueSources,journey.wuxia.clueSources);
  }
});

const winningSchoolRecord={
  edition:'five-schools',phase:'ending',room:4,survived:true,health:21,healthMax:100,
  clueSources:[1,2,3,4,5,6,7,8,9],clues:[1,3,7,9,2,4,6,8,5],clueRule:'count-v1',
};

function reloadBookshop(record,storage=memoryStorage()){
  const journey=visitPlace(null,'wuxia','haru','백호');
  Object.assign(journey.wuxia,record);
  assert.ok(saveJourney(storage,journey));
  const first=readJourney(storage);
  assert.ok(saveJourney(storage,first));
  const restored=readJourney(storage).wuxia;
  assert.deepEqual(restored,first.wuxia);
  return restored;
}

test('v353 completed endings open directly on the result with all rewards in both save slots',()=>{
  for(const prefix of ['', 'wuxia_trial_']){
    const storage=memoryStorage();
    const scoped={
      getItem:key=>storage.getItem(prefix+key),
      setItem:(key,value)=>storage.setItem(prefix+key,value),
    };
    const otherKey=(prefix?'':'wuxia_trial_')+JOURNEY_KEY;
    storage.setItem(otherKey,'separate progress');
    for(const age of [undefined,0,3.625,8]){
      const restored=reloadBookshop({...winningSchoolRecord,endingAge:age},scoped);
      assert.equal(restored.phase,'result');
      assert.equal(Object.hasOwn(restored,'endingAge'),false);
      assert.deepEqual(restored.clues,winningSchoolRecord.clues);
      assert.deepEqual(restored.clueSources,winningSchoolRecord.clueSources);
      assert.equal(restored.health,21);
    }
    assert.equal(storage.getItem(otherKey),'separate progress');
  }
  const derived=reloadBookshop({...winningSchoolRecord,clueSources:undefined});
  assert.equal(derived.phase,'result');
  assert.deepEqual(derived.clueSources,winningSchoolRecord.clueSources);
});

test('partial or invalid v353 endings cannot create a winning result; existing results stay results',()=>{
  for(const patch of [{survived:false},{room:3},{room:8},{room:4.5},{clues:[1,2,3,4,5,6,7,8,8]},
    {clueSources:[1,2,3,4,5,6,7,8]},{edition:undefined}]){
    const restored=reloadBookshop({...winningSchoolRecord,...patch,endingAge:3});
    assert.equal(restored.phase,'title');
    assert.equal(Object.hasOwn(restored,'endingAge'),false);
  }
  for(const edition of ['five-schools',undefined]){
    const result=reloadBookshop({...winningSchoolRecord,edition,phase:'result',endingAge:3});
    assert.equal(result.phase,'result');
    assert.equal(Object.hasOwn(result,'endingAge'),false);
  }
});

test('a direct comparison must not unlock places or contribute points to the regular game',async()=>{
 const {ExpeditionScores,SCORE_KEY}=await import('../js/expedition-score.js');
 const db=memoryStorage(),run=visitPlace(null,'relay','doyun','백호');
 saveJourney(db,run);
 const trial=visitPlace(null,'mine','doyun','백호');
 Object.assign(trial.mine,{phase:'result',clues:[1,3,7],hintsSeen:1});
 db.setItem('mine_trial_'+JOURNEY_KEY,JSON.stringify(trial));
 db.setItem(SCORE_KEY,JSON.stringify({version:1,stages:{illusion:{played:true,game:6,hints:2}}}));
 const scores=new ExpeditionScores(db);
 scores.importJourneys(db);
 assert.equal(scores.get('mine').played,false);
 assert.equal(scores.get('mine').hints,0);
 assert.equal(recoverJourneyUnlocks(db,run).unlockedThrough,'relay');
 scores.finish('relay',3);
 assert.equal(JSON.parse(db.getItem(SCORE_KEY)).stages.illusion.game,6);
});
