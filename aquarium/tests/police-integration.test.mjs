import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CHARACTERS} from '../js/config.js';
import {PLACES,nextPlace,placeIcon,replayPlaces} from '../js/places.js';
import {JOURNEY_KEY,visitPlace,readJourney,recoverJourneyUnlocks,saveJourney,resetJourney} from '../js/journey.js';
import {ExpeditionScores} from '../js/expedition-score.js';
import {CLUE_PUZZLES} from '../js/clue-puzzles.js';
import {placeEntryArt} from '../js/place-entry-art.js';
import {createTutorial} from '../js/play-tutorials.js';
import {TutorialPlayback} from '../js/tutorial-playback.js';
import {arcadeCopy} from '../js/arcade-copy.js';
import {briefingCopy} from '../js/briefing-copy.js';
import {POLICE} from '../js/police-core.js';

const storage=()=>{
 const data=new Map();
 return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
};

test('station follows the relay with its own badge, art, collectible, and saved result',()=>{
 const db=storage(),before=visitPlace(null,'relay','narin','백호');
 assert.equal(nextPlace(before.stage),'police');
 assert.equal(nextPlace('police'),null);
 assert.equal(PLACES[31].name,'경찰서');
 assert.equal(PLACES[31].kdc,300);
 assert.ok(!PLACES.slice(0,31).some(p=>placeIcon(p.id)===placeIcon('police')));
 assert.equal(replayPlaces(before).length,31);
 const after=visitPlace(before,'police');
 Object.assign(after.police,{phase:'result',clues:[1,3,7,9],survived:true,elapsed:180,flashes:1});
 assert.ok(saveJourney(db,after));
 const resumed=readJourney(db);
 assert.equal(replayPlaces(resumed).length,32);
 assert.equal(resumed.character,'narin');
 assert.deepEqual(resumed.police.clues,after.police.clues);
 assert.equal(resumed.police.flashes,1);
 assert.equal(resumed.police.elapsed,POLICE.duration);
 const points=new ExpeditionScores(db);
 points.importJourneys(db);
 assert.equal(points.get('police').game,4);
 const puzzle=CLUE_PUZZLES.police;
 assert.ok(puzzle.aliases.includes('호각')&&puzzle.hints.length>=2);
 for(const path of [placeEntryArt('police').object,'assets/'+puzzle.asset]){
  assert.match(readFileSync(new URL('../'+path,import.meta.url),'utf8'),/^<svg /);
 }
});

test('a separate preview cannot unlock or award the station in the main adventure',()=>{
 const db=storage(),regular=visitPlace(null,'wuxia','soi','백호');
 saveJourney(db,regular);
 const preview=visitPlace(null,'police','soi','백호');
 Object.assign(preview.police,{phase:'result',clues:[1,3,7,9]});
 const key='police_trial_'+JOURNEY_KEY;
 db.setItem(key,JSON.stringify(preview));
 assert.equal(recoverJourneyUnlocks(db,readJourney(db)).unlockedThrough,'wuxia');
 const points=new ExpeditionScores(db);
 points.importJourneys(db);
 assert.equal(points.total,0);
 resetJourney(db);
 assert.equal(JSON.parse(db.getItem(key)),null);
});

test('each character demonstrates map, pursuit, capture, and turbo inputs on the right page',()=>{
 const {lead}=briefingCopy('police','백호',POLICE.duration);
 assert.match(lead,/180초.*단서 두 장.*단서 한 장/);
 assert.match(arcadeCopy(lead,'police'),/180초.*금화 두 개.*금화 한 개/);
 for(const {id} of CHARACTERS){
  for(let n=0;n<3;n++){
   const lesson=createTutorial('police',id),demo=new TutorialPlayback(lesson,n);
   for(let i=0;i<300&&!demo.done;i++)demo.update(.05);
   assert.ok(demo.done);
   assert.equal(lesson.game.characterId,id);
   assert.equal(lesson.game.banked.size,[0,2,0][n]);
   assert.equal(lesson.game.hp,[3,0,3][n]);
   assert.equal(lesson.game.flashes,n===2?2:3);
   assert.equal(lesson.game.boost>0,n===2);
   assert.equal(lesson.game.brake,false);
  }
 }
});
