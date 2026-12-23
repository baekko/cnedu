import assert from 'node:assert/strict';
import test from 'node:test';
import {ArcadeRuns,coinPoints} from '../js/arcade-run.js';
import {drawArcadeResult,fillArcadeRecords} from '../js/arcade-view.js';
import {loadSharedArcadeRecords,shareArcadeRecord} from '../js/arcade-share.js';

const storageKey='ptb_aquarium_arcade_v1';
const oldFinals=[['illusion'],['bumper','crane','fishing','ice','mine']];
const player={name:'공항',character:'haru'};
function session(){
 const saved=new Map();
 const storage={getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)};
 const runs=new ArcadeRuns(storage);runs.start(player);
 return {runs,storage};
}
function finish(runs,place,count){
 assert.equal(runs.begin(place),true);runs.progress(place,count);assert.equal(runs.finish(place),true);
}

test('airport awards at most nine coins through save, finish and challenge completion',()=>{
 const {runs,storage}=session();
 assert.equal(runs.maximum,288);
 assert.equal(runs.begin('airport'),true);
 runs.progress('airport',8);
 assert.equal(runs.run.active.coins,8);
 for(const n of [9,10,15000,100])runs.progress('airport',n);
 const resumed=new ArcadeRuns(storage);
 assert.equal(resumed.run.active.coins,9);
 resumed.finish('airport');
 for(const place of resumed.run.places.filter(p=>p!=='airport'))finish(resumed,place,100);
 const record=new ArcadeRuns(storage).records[0];
 assert.equal(record.games.length,32);
 assert.equal(record.games.find(g=>g.place==='airport').coins,9);
 assert.equal(record.games.find(g=>g.place==='wuxia').coins,9);
 assert.equal(record.games.some(g=>g.place==='palace'),false);
 assert.equal(record.games.find(g=>g.place==='relay').coins,9);
 assert.deepEqual(record.games.at(-1),{place:'police',coins:9});
 assert.ok(!record.games.some(g=>oldFinals.flat().includes(g.place)));
 assert.equal(record.score,288);
 assert.equal(record.maximum,288);
 assert.equal(record.openEnded,undefined);
 assert.equal(coinPoints(record.score),2880);
});

test('unfinished relay runs retain progress and gain a playable police stop',()=>{
 const {runs,storage}=session();
 const previous=JSON.parse(storage.getItem(storageKey));
 previous.run.places=previous.run.places.slice(0,31);
 previous.run.active={place:'relay',coins:9};
 storage.setItem(storageKey,JSON.stringify(previous));
 runs.refresh();
 assert.ok(runs.finish('relay'));
 assert.ok(runs.canPlay('police'));
 assert.equal(runs.canPlay('bumper'),false);
 for(const place of runs.run.places.filter(p=>p!=='relay'))finish(runs,place,9);
 assert.equal(runs.records[0].games.length,32);
 assert.equal(runs.records[0].maximum,288);
 assert.equal(runs.records[0].score,288);
 runs.start(player);
 assert.equal(runs.maximum,288);
 for(const id of oldFinals.flat())assert.equal(runs.canPlay(id),false);
 finish(runs,'relay',6);
 const resumed=new ArcadeRuns(storage);
 assert.equal(resumed.canPlay('relay'),false);
 assert.equal(resumed.total,6);
 assert.equal(resumed.records[0].maximum,288);
});

test('migrates active and completed airport scores without changing other recorded games',()=>{
 const {runs,storage}=session();
 const legacy=JSON.parse(storage.getItem(storageKey));
 const finishedAt='2026-12-01T00:00:00Z';
 const fixedRecord={id:'fixed',score:256,maximum:261,shared:true};
 legacy.run.openEnded=true;
 legacy.run.places=legacy.run.places.slice(0,30);
 legacy.run.active={place:'airport',coins:16};
 legacy.run.games.art={coins:8,abandoned:false};
 legacy.records=[{id:'open',player,finishedAt,openEnded:true,shared:true,maximum:null,score:28,
  games:[{place:'airport',coins:20},{place:'art',coins:8}]},fixedRecord];
 storage.setItem(storageKey,JSON.stringify(legacy));runs.refresh();
 assert.deepEqual(runs.run.active,{place:'airport',coins:9});
 assert.equal(runs.run.openEnded,undefined);
 assert.equal(runs.maximum,270);
 assert.equal(runs.run.places.includes('relay'),false);
 assert.equal(runs.total,8);
 assert.deepEqual(runs.records,[{id:'open',player,finishedAt,shared:true,maximum:18,score:17,
  games:[{place:'airport',coins:9},{place:'art',coins:8}]},fixedRecord]);
 assert.deepEqual(new ArcadeRuns(storage).records,runs.records);
 runs.finish('airport');
 assert.equal(runs.total,17);
 assert.equal(runs.run.games.airport.coins,9);
 assert.equal(runs.run.games.art.coins,8);
});

test('caps completed airport games in a saved run while keeping its original place count',()=>{
 const {runs,storage}=session();
 const legacy=JSON.parse(storage.getItem(storageKey));
 legacy.run.openEnded=true;
 legacy.run.places=legacy.run.places.slice(0,29);
 legacy.run.games.airport={coins:12,abandoned:false};
 legacy.run.games.art={coins:5,abandoned:false};
 storage.setItem(storageKey,JSON.stringify(legacy));runs.refresh();
 assert.equal(runs.run.games.airport.coins,9);
 assert.equal(runs.total,14);
 assert.equal(runs.maximum,261);
 assert.equal(runs.canPlay('wuxia'),false);
 for(const place of runs.run.places.filter(p=>!runs.run.games[p]))finish(runs,place,9);
 assert.equal(runs.records[0].games.length,29);
 assert.equal(runs.records[0].score,257);
 assert.equal(runs.records[0].maximum,261);
});

test('uses the capped shared record listing without the legacy unrestricted scoring flag',async t=>{
 const calls=[];
 t.mock.method(globalThis,'fetch',async(url,options)=>{
  calls.push({url,body:options.body?JSON.parse(options.body):null});
  return Response.json(options.body?{saved:true}:{records:[]});
 });
 await loadSharedArcadeRecords();
 const record={id:'from-local-storage',ticket:'test',player,games:[{place:'airport',coins:9}],openEnded:true};
 await shareArcadeRecord(record);
 assert.match(calls[0].url,/\/api\/records$/);
 assert.equal(calls[1].body.openEnded,undefined);
 assert.equal(calls[1].body.games[0].coins,9);
});

test('renders shared and historical scores out of their capped totals',t=>{
 const articles=[];
 const list={replaceChildren(...nodes){articles.push(...nodes);}};
 const root={querySelector:q=>q==='.arcade-record-scroll'?list:{}};
 const saved=Object.getOwnPropertyDescriptor(globalThis,'document');
 globalThis.document={getElementById:()=>root,createElement:()=>{
  const parts=new Map();
  return {querySelector(q){if(!parts.has(q))parts.set(q,{});return parts.get(q);}};
 }};
 t.after(()=>{if(saved)Object.defineProperty(globalThis,'document',saved);else delete globalThis.document;});
 const date='2026-12-01T00:00:00Z';
 fillArcadeRecords([{player,finishedAt:date,score:252,maximum:261,gameCount:29},
  {player,finishedAt:date,score:126,maximum:252}]);
 assert.equal(articles[0].querySelector('strong').textContent,'2520 / 2610점');
 assert.equal(articles[0].querySelector('.arcade-record-count').textContent,'29개 게임');
 assert.equal(articles[1].querySelector('strong').textContent,'1260 / 2520점');
 assert.equal(articles[1].querySelector('.arcade-record-count').textContent,'28개 게임');
 drawArcadeResult({place:'airport',mode:'practice',coins:9,detail:'',finished:false},null);
 assert.match(root.innerHTML,/90 \/ 90점/);assert.match(root.innerHTML,/atlas-coin-track/);
 drawArcadeResult({place:'art',mode:'practice',coins:6,detail:'',finished:false},null);
 assert.match(root.innerHTML,/60 \/ 90점/);assert.match(root.innerHTML,/atlas-coin-track/);
});



test('completed 31-game routes and their saved scores remain unchanged',()=>{
 const {storage,runs}=session();
 const saved=JSON.parse(storage.getItem(storageKey));
 const {run}=saved;
 run.places=run.places.slice(0,31);
 for(const id of run.places)run.games[id]={coins:9,abandoned:false};
 saved.records=[{id:run.id,score:279,maximum:279,games:run.places.map(place=>({place,coins:9}))}];
 storage.setItem(storageKey,JSON.stringify(saved));runs.refresh();
 assert.deepEqual(runs.run,run);
 assert.deepEqual(runs.records,saved.records);
 assert.equal(runs.canRecord,true);
 runs.start(player);
 assert.equal(runs.maximum,288);
 assert.equal(runs.records[0].maximum,279);
});

for(const withdrawn of oldFinals){
 const count=31+withdrawn.length;
 test(`unfinished ${count}-game challenges preserve active and finished games from the first 31`,()=>{
  for(const active of ['relay',...withdrawn]){
   const {runs,storage}=session();
   const legacy=JSON.parse(storage.getItem(storageKey));
  legacy.run.places=legacy.run.places.slice(0,31);
   const places=[...legacy.run.places,'police'];
   legacy.run.places.push(...withdrawn);
   legacy.run.active={place:active,coins:8};
   legacy.run.games.wuxia={coins:6,abandoned:false};
   for(const id of withdrawn)if(id!==active)legacy.run.games[id]={coins:7,abandoned:false};
   legacy.run.ticket='original';
   storage.setItem(storageKey,JSON.stringify(legacy));
   runs.refresh();
   const resumed=new ArcadeRuns(storage);
   assert.deepEqual(resumed.run.places,places);
   assert.equal(resumed.total,6);
   assert.equal(resumed.maximum,288);
   assert.equal(resumed.run.ticket,'original');
   assert.equal(resumed.records.length,0);
   assert.deepEqual(resumed.run.games,{wuxia:{coins:6,abandoned:false}});
   if(active==='relay')assert.deepEqual(resumed.run.active,legacy.run.active);
   else{
    assert.equal(resumed.run.active,null);
    assert.deepEqual(resumed.run.withdrawnActive,legacy.run.active);
    assert.ok(resumed.canPlay('relay'));
   }
   for(const id of withdrawn){
    assert.equal(resumed.canPlay(id),false);
    if(id!==active)assert.deepEqual(resumed.run.withdrawnGames[id],legacy.run.games[id]);
   }
  }
 });

 test(`a ${count}-game run awaiting only withdrawn places is recorded once with its earned 31-game score`,()=>{
  const {runs,storage}=session();
  const legacy=JSON.parse(storage.getItem(storageKey));
  legacy.run.places=legacy.run.places.slice(0,31);
  for(const id of legacy.run.places)legacy.run.games[id]={coins:id==='relay'?5:9,abandoned:false};
  legacy.run.places.push(...withdrawn);
  legacy.run.active={place:withdrawn.at(-1),coins:8};
  storage.setItem(storageKey,JSON.stringify(legacy));
  runs.refresh();
  const resumed=new ArcadeRuns(storage);
  assert.ok(resumed.canRecord);
  assert.equal(resumed.records.length,1);
  const [record]=resumed.records;
  assert.equal(record.id,legacy.run.id);
  assert.equal(record.games.length,31);
  assert.equal(record.score,275);
  assert.equal(record.maximum,279);
  assert.equal(record.shared,false);
 });

 test(`completed ${count}-game challenges keep their original totals when a new challenge starts`,()=>{
  const {runs,storage}=session();
  const legacy=JSON.parse(storage.getItem(storageKey));
  legacy.run.places=legacy.run.places.slice(0,31);
  legacy.run.places.push(...withdrawn);
  for(const place of legacy.run.places)legacy.run.games[place]={coins:9,abandoned:false};
  legacy.records=[{id:legacy.run.id,player,score:count*9,maximum:count*9,shared:true,games:legacy.run.places.map(place=>({place,coins:9}))}];
  storage.setItem(storageKey,JSON.stringify(legacy));runs.refresh();
  assert.equal(runs.maximum,count*9);
  assert.equal(runs.canRecord,true);
  assert.deepEqual(runs.run,legacy.run);
  for(const id of withdrawn)assert.ok(!runs.canPlay(id));
  runs.start(player);
  assert.equal(runs.maximum,288);
  assert.deepEqual(new ArcadeRuns(storage).records,legacy.records);
 });
}
