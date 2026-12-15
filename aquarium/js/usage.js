// The only persistent measurements in a browser are dates, a test switch,
// and elapsed counters for a course. Never transmit storage, URLs or names.
const url='https://aquarium-challenge-records.navycarp20.chatgpt.site/api/metrics';
const clock=()=>performance.now();
const today=()=>Math.floor((Date.now()+32400000)/86400000);
const read=k=>{try{return localStorage.getItem('ptb_stats_'+k)}catch{return null}};
const write=(k,v)=>{try{localStorage.setItem('ptb_stats_'+k,String(v))}catch{}};
const count=(n,min,max)=>Math.min(max,Math.max(min,Math.round(n)||0));
const active=s=>s==='playing'||s==='exchange';
export function startUsage(source){
 const ua=navigator.userAgent;
 const device=/iPad|Tablet/i.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1)||(/Android/.test(ua)&&!/Mobile/.test(ua))?'tablet':/Android|iPhone|Mobile/i.test(ua)?'phone':'desktop';
 const os=/Android/.test(ua)?'Android':/iPhone|iPad/.test(ua)||(/Macintosh/.test(ua)&&device==='tablet')?'iOS':/Windows/.test(ua)?'Windows':/Mac/.test(ua)?'macOS':/Linux/.test(ua)?'Linux':'other';
 const browser=/KAKAOTALK/i.test(ua)?'Kakao':/SamsungBrowser/.test(ua)?'Samsung':/Edg/.test(ua)?'Edge':/Firefox|FxiOS/.test(ua)?'Firefox':/Chrome|CriOS/.test(ua)?'Chrome':/Safari/.test(ua)?'Safari':'other';
 let ref='';try{ref=new URL(document.referrer).hostname}catch{}
 const entry=source?'qr':!ref||ref===location.hostname?'direct':/google|naver|daum|bing/.test(ref)?'search':/kakao|facebook|instagram/.test(ref)?'social':'web';
 const test=read('test')==='1',prefix=test?'test.':'regular.';
 let pending=new Map(),run=null,lastScreen='loading',pair='',role='',mode='',place='',hero='',puzzle='',puzzleTime=0,lesson=null,hasPlayed=false,exited=false;
 let solvedPlace='',last=clock(),startPulse=-Infinity,visible=!document.hidden,visitTime=0,activeTime=0,errCount=0;
 const seen=new Set(),opened=new Set(),visits=new Set(),games=new WeakMap();
 function add(k,l,n=1){
  if(exited||!k||!l||typeof l!=='string'||!Number.isFinite(n)||n<=0)return;
  const id=k+'|'+l,v=pending.get(id);
  if(v&&v[2]+n>1000){flush();pending.set(id,[k,l,n]);}
  else if(v)v[2]+=n;else pending.set(id,[k,l,n]);
  if(pending.size>=30)flush();
 }
 function flush(){
  if(!pending.size)return;
  const rows=[...pending.values()];pending.clear();
  const payload={test,rows};
  if(source&&rows.some(([k])=>k==='view'))payload.source=source;
  try{fetch(url,{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',keepalive:true,
   headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}).catch(()=>{})}catch{}
 }
 function heroVisit(){
  if(!visits.has(role)){add('heroVisit',role);visits.add(role);}
  if(!opened.has(mode)){opened.add(mode);add('mode',mode);}
 }
 function pulse(){
  if(!visible||clock()-startPulse<300000)return;
  startPulse=clock();add('live',active(lastScreen)&&run?run.pair:'home');
 }
 function tick(){
  const now=clock(),dt=Math.min(30,Math.max(0,now-last)/1000);last=now;
  if(!visible)return;
  visitTime+=dt;
  if(run&&active(lastScreen)){run.elapsed+=dt;activeTime+=dt;}
  if(puzzle&&lastScreen==='result')puzzleTime+=dt;
 }
 function sample(){
  tick();pulse();
  const v=Math.floor(visitTime),p=Math.floor(activeTime);
  if(v>0){add('status','visitSeconds',v);visitTime-=v;}
  if(p>0){add('status','playSeconds',p);activeTime-=p;}
  if(run)inspect(run.game);
  flush();
 }
 function inspect(g){
  if(!run||!g||run.game!==g)return;
  if(run.place==='relay'){
   const miss=g.stations?.filter(s=>s.missed).length||0;
   if(miss>run.miss){add('relay','miss',miss-run.miss);run.miss=miss;}
  }
  if(run.place==='illusion'){
   if(run.step!==g.stepIndex){run.step=g.stepIndex;add('reach',String(run.step+1));}
   if(g.fallLeft&&!run.falling)add('fall',String(g.stepIndex+1));
   run.falling=!!g.fallLeft;
  }
  if(run.place==='airport'){
   if(run.credits>g.credits){
    add('air','credit',run.credits-g.credits);
    if(g.misses>run.miss){add('air','wrong');add('airMiss',g.record.id);run.miss=g.misses;}
    else add('air','lookup',run.credits-g.credits);
    run.credits=g.credits;
   }
  }
  if(run.place==='wuxia'&&g.phase==='duel'&&g.duel){
   const d=g.duel;
   if(d.heroAction&&run.action!==d.heroAction){
    run.action=d.heroAction;
    const id=run.action.id;
    add('technique',run.action.airborne&&['kick','punch'].includes(id)?(id==='punch'?'jumpPunch':'jumpKick'):id);
   }
   if(d.outcome&&run.result!==d){run.result=d;add(({lost:'loss',won:'win',draw:'draw'})[d.outcome],String(g.room+1));}
  }
 }
 function begin(g){
  if(!g)return;
  run=games.get(g);
  if(run){if(run.done)run=null;return;}
  solvedPlace='';
  run={game:g,place,pair,mode,role,miss:0,credits:g.credits,elapsed:0,step:-1,used:false,done:false};
  games.set(g,run);hasPlayed=true;heroVisit();add('start',pair);add('heroPlay',role);
  if(seen.has(pair))add('repeat',pair);seen.add(pair);
  inspect(g);
 }
 function finish(kind='quit',game=run?.game){
  tick();
  const r=game&&games.get(game);
  if(!r||r.done)return;
  inspect(game);r.done=true;
  const seconds=count(r.elapsed,0,86400),earned=count(game.banked?.size,0,9);
  add('seconds',r.pair,seconds);add('heroSec',r.role,seconds);
  if(r.mode==='escape'||r.mode==='challenge'){
   const k=prefix+r.mode+'Time';
   write(k,Number(read(k)||0)+seconds);
  }
  if(kind==='quit'){
   add('quit',r.pair);
   if(r.place==='illusion')add('stop',String(game.stepIndex+1));
  }else{
   add('end',r.pair);add('score',r.pair+'.'+earned);add('heroEarn',r.role,earned);add('heroDone',r.role);
   if(kind==='fail')add('fail',r.pair);
  }
  if(r===run)run=null;
  flush();
 }
 function state(next,which,id,who,g){
  tick();
  const prev=lastScreen;
  lastScreen=next;mode=which;hero=who;role=hero+'.'+mode;place=id;pair=mode+'.'+id;
  if(next==='title'||next==='arcade-map'||next==='stage'){
   if(run&&!run.done)finish();
   if(puzzle){add('exitPuzzle',puzzle);puzzle='';}
  }
  if(next==='stage'||next==='arcade-map')heroVisit();
  if(next==='briefing'&&prev!=='briefing'){heroVisit();add('brief',pair);}
  if(next==='help'&&prev!=='help')add('help',pair);
  if(next==='tutorial'&&prev!=='tutorial'){lesson={pair,pages:new Set()};add('how',pair);}
  if(next!=='tutorial'&&prev==='tutorial'&&lesson){if(!lesson.done)add('skip',lesson.pair);lesson=null;}
  if(active(next))begin(g);
  if(next==='result'&&mode==='escape'&&solvedPlace!==place&&puzzle!==place){heroVisit();puzzle=place;puzzleTime=0;add('puzzle',place);add('heroPuzzle',role);}
 }
 function detail(e,g){
  if(!run||g!==run.game)return;
  inspect(g);
  if(e.type==='hit'&&place==='aquarium'){add('aquarium','shark');if(e.health===0)add('aquarium','broken');}
  if(e.type==='relaySwap')add('relay','swap');
  if(e.type==='relayHit')add('relay',e.obstacle);
  if(e.type==='cinemaAnswer')add(e.correct?'filmOK':'filmMiss',g.film.id);
  if(e.type==='mathMiss')add('mathMiss',g.problem.id);
  if(e.type==='card'&&place==='math')add('mathOK',g.problem.id);
  if(e.type==='card'&&place==='illusion')add('pass',String(g.stepIndex+1));
  if((e.type==='card'||e.type==='airport-handback')&&place==='airport'){add('airOK',g.record.id);add('air','handed');}
 }
 function item(){
  if(!run)return;
  add('item',run.pair);if(!run.used)add('used',run.pair);
  run.used=true;
 }
 function course(m,done){
  const k=prefix+m+'Time';
  add('status',m+(done?'End':'Start'));
  if(done)add('status',m+'Seconds',count(Number(read(k)),0,86400));
  write(k,0);flush();
 }
 function solve(ok,n,lastPlace){
  if(mode!=='escape'||solvedPlace===place)return;
  tick();
  add('answer',place);
  if(!ok){add('miss',place);return;}
  solvedPlace=place;add('solved',place);add('heroSolved',role);add('solveSeconds',place,count(puzzleTime,0,86400));
  add('round','escape.'+n);puzzle='';puzzleTime=0;
  if(lastPlace)course('escape',true);
  flush();
 }
 function error(k){
  if(errCount++>=5)return;
  add('errors',k);add('errPlace',place||'home');add('errDevice',device);add('errBrowser',browser);
 }
 function exit(){
  if(exited)return;
  if(run&&!run.done)finish();
  if(puzzle)add('exitPuzzle',puzzle);
  add('exit',hasPlayed?'opened':'only');sample();exited=true;
 }
 function init(){
  const k=prefix+'day',day=String(today()),saved=read(k);
  const w=Math.min(screen.width,screen.height),h=Math.max(screen.width,screen.height);
  add('view',saved===day?'repeat':saved?'return':'new');write(k,day);
  add('entry',entry);add('device',device);add('browser',browser);add('os',os);
  add('screen',w<360?'xs':w<390?'sm':w<480?'md':w<768?'lg':w<1024?'xl':'xxl');
  add('ratio',h/w<1.15?'square':h/w<1.5?'classic':h/w<1.85?'wide':h/w<2.1?'tall':'long');
  add('orientation',innerWidth>innerHeight?'landscape':'portrait');
  pulse();flush();
  setInterval(()=>{if(visible&&!exited)sample()},15000);
  window.addEventListener('storage',e=>{if(e.key==='ptb_stats_test'&&!exited){sample();exited=true;pending.clear()}});
  document.addEventListener('visibilitychange',()=>{tick();visible=!document.hidden;sample();});
  window.addEventListener('pagehide',e=>e.persisted?sample():exit());
  window.addEventListener('pageshow',()=>{visible=!document.hidden;last=clock()});
  window.addEventListener('error',e=>error(({IMG:'image',AUDIO:'audio',VIDEO:'video'})[e.target?.tagName]||'script'),true);
  window.addEventListener('unhandledrejection',()=>error('promise'));
 }
 init();
 const api={state,detail,finish,course,item,solve,inspect,add,
  lesson(page,total){if(!lesson||lesson.done)return;lesson.pages.add(page);if(lesson.pages.size===total){lesson.done=true;add('full',lesson.pair)}},
  hint(level){if(mode==='escape')add('hint'+level,place)},
  challenge(n,done){add('round','challenge.'+n);if(done)course('challenge',true)}
 };
 // No statistics failure may interrupt the game.
 return Object.fromEntries(Object.entries(api).map(([name,fn])=>[name,(...args)=>{try{fn(...args)}catch{}}]));
}
