import {CHARACTERS} from './config.js';
import {icon} from './icons.js?v245';
import {placeIcon,placeInfo} from './places.js?v295';
import {arcadePlaces,arcadePlayer,COINS_PER_GAME,POINTS_PER_COIN,coinPoints} from './arcade-run.js?v295';
import {arcadeMenuButton} from './expedition-shell.js?v295';

export const ARCADE_SCREENS=new Set(['arcade-choice','arcade-map','arcade-records','arcade-result']);
const root=()=>document.getElementById('arcade-screen');
const coin='<span class="arcade-coin" aria-hidden="true"></span>';
const scrollPositions={practice:0,challenge:0};
const pointTotal=(coins,maximum)=>maximum==null?`${coinPoints(coins)}점`:`${coinPoints(coins)} / ${coinPoints(maximum)}점`;

function button(action,label,{symbol='',primary=false}={}){
 return `<button type="button" class="atlas-button${primary?' atlas-button-primary':''}" data-arcade-action="${action}">${symbol?icon(symbol):''}<span>${label}</span></button>`;
}
function heading(title,note='',emblem=''){
 return `<header class="atlas-heading"><div><h1 id="arcade-title" tabindex="-1">${title}</h1>${note?'<p>'+note+'</p>':''}</div><div class="arcade-toolbar">${emblem?'<span class="atlas-emblem" aria-hidden="true">'+emblem+'</span>':''}${arcadeMenuButton()}</div></header>`;
}
function tally(runs,total){
 return `<div class="atlas-tally">
 <span>완료 <b>${runs.completed} / ${total}</b></span>
 <span>${coin} <b>${pointTotal(runs.total,runs.maximum)}</b></span>
 <progress aria-label="도전 완료 수" value="${runs.completed}" max="${total}"></progress>
 </div>`;
}
function mapButton(action,label){
 return `<button type="button" class="secondary-button" data-arcade-action="${action}">${label}</button>`;
}

export function drawArcadeMap(mode,runs,{reset=false,notice=''}={}){
 const challenge=mode==='challenge';
 const places=arcadePlaces().filter(place=>!challenge||runs.run.places.includes(place.id));
 const title=challenge?'미니게임 챌린지':'미니게임 연습하기';
 const finished=challenge&&runs.canRecord;
 const instructions=finished?'모든 게임을 완주했어요.':challenge?'원하는 장소를 골라 한 번씩 도전하세요.':'어느 장소든 골라 연습할 수 있어요.';
 const stats=challenge?`<div class="arcade-tally"><span>완료 <b>${runs.completed} / ${runs.run.places.length}</b></span><span>${coin} <b>${pointTotal(runs.total,runs.maximum)}</b></span></div>`:'';
 root().innerHTML=`<header class="arcade-map-header"><div><h1 id="arcade-title" tabindex="-1">${title}</h1><p>${instructions}</p></div>
 <div class="arcade-toolbar">${arcadeMenuButton()}<button type="button" class="arcade-map-switch" data-arcade-action="${challenge?'practice':'challenge'}">${challenge?'연습하기':'챌린지'}</button></div></header>
 ${stats}<p class="arcade-status" role="status" hidden></p>${finished?shareStatus():''}
 <div class="arcade-map-scroll" aria-label="미니게임 지도"><ol class="arcade-map">
 ${places.map((place,index)=>{
  const game=challenge?runs.run.games[place.id]:null;
  const maximum=place.id==='airport'&&runs.openEnded?null:COINS_PER_GAME;
  const status=game?(game.abandoned?'중단':pointTotal(game.coins,maximum)):String(index+1).padStart(2,'0');
  return `<li><button type="button" data-arcade-place="${place.id}"${game?' disabled':''}>
  <span class="arcade-map-icon">${placeIcon(place.id)}</span><span class="arcade-map-name">${place.name}</span><small>${status}</small>
  </button></li>`;
 }).join('')}
 </ol></div>
 <footer class="arcade-map-actions">
 ${challenge?(!finished?mapButton('reset','다시 도전하기'):mapButton('challenge','새 챌린지 시작하기'))+mapButton('records','기록보기'):''}
 ${mapButton('title','처음으로 돌아가기')}${mapButton('quit','게임 마치기')}
 </footer>`;
 const scroll=root().querySelector('.arcade-map-scroll');
 if(reset)scrollPositions[mode]=0;
 const savedScroll=scrollPositions[mode];
 if(savedScroll)requestAnimationFrame(()=>{if(scroll.isConnected)scroll.scrollTop=savedScroll;});
 scroll.addEventListener('scroll',()=>{scrollPositions[mode]=scroll.scrollTop;},{passive:true});
 if(!notice&&challenge&&!runs.canRecord&&Object.keys(runs.run.games).length===runs.run.places.length)notice='중단한 게임이 있어 이번 기록은 저장되지 않았어요. 다시 도전할 수 있어요.';
 if(notice)showArcadeStatus(notice);
}
export function showArcadeStatus(text){
 const status=root().querySelector('.arcade-status');
 if(status){status.textContent=text;status.hidden=!text;}
}

const dateFormat=new Intl.DateTimeFormat('ko-KR',{dateStyle:'medium',timeStyle:'short'});
export function drawArcadeRecords(scope,records,message=''){
 root().innerHTML=`<div class="arcade-atlas atlas-records">${heading('챌린지 기록실','',icon('score'))}
 <div class="arcade-record-tabs atlas-tabs" role="group" aria-label="기록 종류">
 <button type="button" aria-pressed="${scope==='mine'}" data-arcade-action="records">내 기록</button>
 <button type="button" aria-pressed="${scope==='shared'}" data-arcade-action="shared">공유 기록</button>
 </div><div class="arcade-record-scroll atlas-record-scroll" aria-live="polite"></div>
 <footer class="atlas-actions">${button('map','게임맵으로 돌아가기',{primary:true})}</footer></div>`;
 fillArcadeRecords(records,message);
}
export function fillArcadeRecords(records,message){
 const list=root().querySelector('.arcade-record-scroll');
 if(!list)return;
 if(!records.length){
  const empty=document.createElement('div');
  empty.className='atlas-empty';
  empty.innerHTML=`<span class="atlas-emblem" aria-hidden="true">${icon('score')}</span><p></p>`;
  empty.querySelector('p').textContent=message;
  list.replaceChildren(empty);
  return;
 }
 const rows=records.map(row=>{
  const player=arcadePlayer(row.player);
  const character=CHARACTERS.find(c=>c.id===player.character);
  const article=document.createElement('article');article.className='arcade-record atlas-record';
  article.innerHTML=`<div class="arcade-avatar"><img src="./assets/${character.asset}" alt=""></div><div><h2></h2><div class="arcade-record-meta"><time></time><small class="arcade-record-count" hidden></small></div></div><strong></strong>`;
  article.querySelector('h2').textContent=player.name;
  const time=article.querySelector('time'),when=new Date(row.finishedAt);
  if(!Number.isNaN(+when)){time.dateTime=when.toISOString();time.textContent=dateFormat.format(when);}
  const count=row.games?.length??row.gameCount??(row.openEnded?null:row.maximum/COINS_PER_GAME);
  if(Number.isInteger(count)&&count>0){
   const countLabel=article.querySelector('.arcade-record-count');
   countLabel.textContent=`${count}개 게임`;
   countLabel.hidden=false;
  }
  article.querySelector('strong').textContent=pointTotal(row.score,row.openEnded?null:row.maximum);
  return article;
 });
 list.replaceChildren(...rows);
}

function shareStatus(){
 return '<p id="arcade-share-status" class="arcade-status" role="status"></p>';
}
export function showArcadeShareStatus(text){
 const status=document.getElementById('arcade-share-status');
 if(status)status.textContent=text;
}

export function drawArcadeResult({place,mode,coins,detail,finished,locker=false},runs){
 const maximum=place==='airport'?null:COINS_PER_GAME;
 root().innerHTML=`<div class="arcade-result atlas-result">
 ${heading(locker?'나의 금화 보관함':placeInfo(place).name+' 결과')}
 <div class="atlas-result-stamp">
 <div class="atlas-result-score">${coin}<strong>${coins}${maximum==null?'':'<small> / '+maximum+'</small>'}</strong><span>모은 금화</span><span>${pointTotal(coins,maximum)}</span></div>
 ${maximum==null?'':'<div class="atlas-coin-track" aria-hidden="true">'+Array.from({length:maximum},(_,index)=>index<coins?coin:'<span class="atlas-empty-coin"></span>').join('')+'</div>'}
 </div>
 <p class="arcade-status atlas-result-detail" role="status" hidden></p>
 ${mode==='challenge'?tally(runs,runs.run.places.length):''}
 ${finished?shareStatus():''}
 <footer class="atlas-actions">${finished?button('records','기록 보기')+button('title','처음으로 돌아가기',{primary:true}):
  mode==='practice'?button('again','이 게임 다시하기',{symbol:'restart'})+button('practice-map','다른 게임 연습하기',{primary:true}):
  button('map','게임맵으로 돌아가기',{primary:true})}</footer>
 </div>`;
 showArcadeStatus(detail);
}

export function popArcadeCoins(count,position,{pointsOnly=false}={}){
 const target=document.getElementById('arcade-coin-effects');
 const effects=count>COINS_PER_GAME?1:count;
 for(let i=0;i<effects;i++){
  const effect=document.createElement('span');
  effect.className='arcade-coin-pop';effect.innerHTML=(pointsOnly?'':coin)+`<small>+${effects===1?coinPoints(count):POINTS_PER_COIN}point</small>`;
  effect.style.left=position?.x ?? '50%';effect.style.top=position?.y ?? '36%';
  if(position&&parseFloat(position.x)>target.clientWidth-55)effect.classList.add('arcade-coin-pop-inward');
  effect.style.setProperty('--pop-shift',(i-(effects-1)/2)*13+'px');
  effect.style.animationDelay=Math.min(i,8)*65+'ms';
  effect.addEventListener('animationend',()=>effect.remove(),{once:true});
  target.append(effect);
 }
}
