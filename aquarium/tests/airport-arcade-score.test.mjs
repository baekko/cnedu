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

test('airport handoffs above nine retain their full value through save, finish and record sharing',()=>{
 const {runs,storage}=session();
 assert.equal(runs.openEnded,true);assert.equal(runs.maximum,null);
 assert.equal(runs.begin('airport'),true);
 for(const n of [3,9,10,15000,100])runs.progress('airport',n);
 const resumed=new ArcadeRuns(storage);
 assert.equal(resumed.run.active.coins,15000);resumed.finish('airport');
 for(const place of resumed.run.places.filter(p=>p!=='airport'))finish(resumed,place,100);
 const record=new ArcadeRuns(storage).records[0];
 assert.equal(record.games.length,30);assert.equal(record.games.find(g=>g.place==='airport').coins,15000);
 assert.equal(record.games.find(g=>g.place==='wuxia').coins,9);
 assert.equal(record.score,15261);assert.equal(record.openEnded,true);assert.equal(record.maximum,null);
 assert.equal(coinPoints(record.score),152610);
});

test('retains fixed historical runs and switches old unfinished runs only upon starting the new airport game',()=>{
 const {runs,storage}=session();
 const legacy=JSON.parse(storage.getItem(storageKey));delete legacy.run.openEnded;
 legacy.run.places=legacy.run.places.filter(place=>place!=='wuxia');
 legacy.records=[{id:'finished',score:256,maximum:261,shared:true}];
 storage.setItem(storageKey,JSON.stringify(legacy));runs.refresh();
 assert.equal(runs.maximum,261);
 assert.equal(runs.canPlay('wuxia'),false);
 finish(runs,'art',24);assert.equal(runs.run.games.art.coins,9);assert.equal(runs.openEnded,false);
 finish(runs,'airport',40);assert.equal(runs.openEnded,true);assert.equal(runs.run.games.airport.coins,40);
 assert.deepEqual(runs.records,legacy.records);
 for(const place of runs.run.places.filter(p=>!runs.run.games[p]))finish(runs,place,9);
 assert.equal(runs.records[0].games.length,29);assert.equal(runs.records[0].score,292);
 assert.equal(runs.records[0].maximum,null);
 legacy.run.games.airport={coins:9,abandoned:false};storage.setItem(storageKey,JSON.stringify(legacy));runs.refresh();
 for(const place of runs.run.places.filter(p=>p!=='airport'))finish(runs,place,9);
 assert.equal(runs.records[0].maximum,261);assert.equal(runs.records[0].openEnded,undefined);
});

test('keeps safe integer coin totals and exact displayed points at numeric boundaries',()=>{
 const {runs}=session();
 finish(runs,'art',9);runs.begin('airport');
 for(const invalid of [1.5,-1,'12',Infinity,Number.MAX_SAFE_INTEGER])runs.progress('airport',invalid);
 assert.equal(runs.run.active.coins,0);
 runs.progress('airport',Number.MAX_SAFE_INTEGER-9);runs.finish('airport');
 assert.equal(runs.total,Number.MAX_SAFE_INTEGER);assert.equal(String(coinPoints(runs.total)),'90071992547409910');
});

test('requests full scores and marks new scoring only on eligible local records',async t=>{
 const calls=[];
 t.mock.method(globalThis,'fetch',async(url,options)=>{
  calls.push({url,body:options.body?JSON.parse(options.body):null});
  return Response.json(options.body?{saved:true}:{records:[]});
 });
 await loadSharedArcadeRecords();
 const record={id:'from-local-storage',ticket:'test',player,games:[{place:'airport',coins:0}]};
 await shareArcadeRecord(record);
 await shareArcadeRecord({...record,openEnded:true,games:[{place:'airport',coins:1200}]});
 assert.match(calls[0].url,/\/api\/records\?scoring=2$/);
 assert.equal(calls[1].body.openEnded,undefined);
 assert.equal(calls[2].body.openEnded,true);
 assert.equal(calls[2].body.games[0].coins,1200);
});

test('renders open scores and recorded game counts alongside fixed scores from older clients',t=>{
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
 fillArcadeRecords([{player,finishedAt:date,score:10252,maximum:null,openEnded:true,gameCount:29},
  {player,finishedAt:date,score:126,maximum:252}]);
 assert.equal(articles[0].querySelector('strong').textContent,'102520점');
 assert.equal(articles[0].querySelector('.arcade-record-count').textContent,'29개 게임');
 assert.equal(articles[1].querySelector('strong').textContent,'1260 / 2520점');
 assert.equal(articles[1].querySelector('.arcade-record-count').textContent,'28개 게임');
 drawArcadeResult({place:'airport',mode:'practice',coins:63,detail:'',finished:false},null);
 assert.match(root.innerHTML,/630점/);assert.doesNotMatch(root.innerHTML,/atlas-coin-track|\/ 9/);
 drawArcadeResult({place:'art',mode:'practice',coins:6,detail:'',finished:false},null);
 assert.match(root.innerHTML,/60 \/ 90점/);assert.match(root.innerHTML,/atlas-coin-track/);
});
