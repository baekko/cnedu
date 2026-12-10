import assert from 'node:assert/strict';
import test from 'node:test';
import {readJourney, saveJourney, resetJourney, visitPlace, JOURNEY_KEY} from '../js/journey.js';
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
  assert.deepEqual(PLACES.slice(28).map(p=>p.name),['공항 분실물 센터','무협책방']);
  assert.equal(PLACES[29].kdc,800);
  assert.match(placeIcon('wuxia'),/<circle/);
  assert.notEqual(placeIcon('airport'),placeIcon('wuxia'));
  assert.deepEqual(previousScene('stage','wuxia'),{screen:'result',place:'airport'});
  assert.equal(nextPlace('wuxia'),null);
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
