import assert from 'node:assert/strict';
import test from 'node:test';
import {ArcadeRuns,coinPoints} from '../js/arcade-run.js';
import {drawArcadeResult,fillArcadeRecords} from '../js/arcade-view.js';
import {loadSharedArcadeRecords,shareArcadeRecord} from '../js/arcade-share.js';

const storageKey='ptb_aquarium_arcade_v1';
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
 assert.equal(runs.maximum,324);
 assert.equal(runs.begin('airport'),true);
 runs.progress('airport',8);
 assert.equal(runs.run.active.coins,8);
 for(const n of [9,10,15000,100])runs.progress('airport',n);
 const resumed=new ArcadeRuns(storage);
 assert.equal(resumed.run.active.coins,9);
 resumed.finish('airport');
 for(const place of resumed.run.places.filter(p=>p!=='airport'))finish(resumed,place,100);
 const record=new ArcadeRuns(storage).records[0];
 assert.equal(record.games.length,36);
 assert.equal(record.games.find(g=>g.place==='airport').coins,9);
 assert.equal(record.games.find(g=>g.place==='wuxia').coins,9);
 assert.equal(record.games.some(g=>g.place==='palace'),false);
 assert.equal(record.games.find(g=>g.place==='relay').coins,9);
 assert.deepEqual(record.games.slice(31),['bumper','crane','fishing','ice','mine'].map(place=>({place,coins:9})));
 assert.ok(!record.games.some(g=>g.place==='illusion'));
 assert.equal(record.score,324);
 assert.equal(record.maximum,324);
 assert.equal(record.openEnded,undefined);
 assert.equal(coinPoints(record.score),3240);
});

test('a challenge already underway ends at 31 games and the next one includes all five replacements',()=>{
 const {runs,storage}=session();
 const previous=JSON.parse(storage.getItem(storageKey));
 previous.run.places=previous.run.places.slice(0,31);
 previous.run.active={place:'relay',coins:9};
 storage.setItem(storageKey,JSON.stringify(previous));
 runs.refresh();
 assert.ok(runs.finish('relay'));
 assert.equal(runs.canPlay('bumper'),false);
 for(const place of runs.run.places.filter(p=>p!=='relay'))finish(runs,place,9);
 assert.equal(runs.records[0].games.length,31);
 assert.equal(runs.records[0].maximum,279);
 assert.equal(runs.records[0].score,279);
 runs.start(player);
 assert.equal(runs.maximum,324);
 assert.ok(runs.canPlay('bumper'));
 finish(runs,'bumper',6);
 const resumed=new ArcadeRuns(storage);
 assert.equal(resumed.canPlay('bumper'),false);
 assert.equal(resumed.total,6);
 assert.equal(resumed.records[0].maximum,279);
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


test('unfinished 32-place challenges retain the first 31 results without importing illusion coins',()=>{
 for(const active of [true,false]){
  const {runs,storage}=session();
  const legacy=JSON.parse(storage.getItem(storageKey));
  legacy.run.places=[...legacy.run.places.slice(0,31),'illusion'];
  legacy.run.games.relay={coins:6,abandoned:false};
  if(active)legacy.run.active={place:'illusion',coins:8};
  else legacy.run.games.illusion={coins:8,abandoned:false};
  storage.setItem(storageKey,JSON.stringify(legacy));
  runs.refresh();
  const resumed=new ArcadeRuns(storage);
  assert.equal(resumed.total,6);
  assert.equal(resumed.run.active,null);
  assert.equal(resumed.maximum,324);
  assert.equal(resumed.run.games.illusion,undefined);
  if(!active)assert.equal(resumed.run.retiredIllusion.coins,8);
  assert.deepEqual(resumed.run.places.slice(31),['bumper','crane','fishing','ice','mine']);
  for(const id of resumed.run.places.slice(31))assert.ok(resumed.canPlay(id));
 }
});

test('completed 32-place challenges keep their original shared totals when a new challenge starts',()=>{
 const {runs,storage}=session();
 const legacy=JSON.parse(storage.getItem(storageKey));
 legacy.run.places=[...legacy.run.places.slice(0,31),'illusion'];
 for(const place of legacy.run.places)legacy.run.games[place]={coins:9,abandoned:false};
 legacy.records=[{id:legacy.run.id,player,score:288,maximum:288,shared:true,games:legacy.run.places.map(place=>({place,coins:9}))}];
 storage.setItem(storageKey,JSON.stringify(legacy));runs.refresh();
 assert.equal(runs.maximum,288);
 assert.equal(runs.canRecord,true);
 assert.ok(!runs.canPlay('illusion'));
 runs.start(player);
 assert.equal(runs.maximum,324);
 assert.deepEqual(new ArcadeRuns(storage).records,legacy.records);
});
