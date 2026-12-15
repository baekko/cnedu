import {render,sections,initial,workbook,dayText} from './reports.js?v369';
import {saveBook} from './xlsx.js?v369';
const $=s=>document.querySelector(s), api='https://aquarium-challenge-records.navycarp20.chatgpt.site/api/manager';
const paths={
 lock:'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4M12 15v2',
 eye:'M2 12q10-16 20 0-10 16-20 0zM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 exit:'M10 3H4v18h6M9 12h12m-5-5 5 5-5 5',
 menu:'M3 5h18M3 12h18M3 19h18',refresh:'M20 10a8 8 0 1 0-1 7M20 4v6h-6',
 download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
 home:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 visits:'M3 20V4M3 20h18M7 15V9m6 6V5m6 10v-4',
 region:'M12 22S4 15 4 10a8 8 0 1 1 16 0c0 5-8 12-8 12zM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 heroes:'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 21a8 7 0 1 1 16 0z',
 games:'M8 6h8q4 0 5 6l1 5q-1 5-6-1H8q-5 6-6 1l1-5q1-6 5-6zM6 11h4M8 9v4M16 12h.1M18 10h.1',
 escape:'M3 21h18M6 21V3h12v18M14 12h.5',
 devices:'M13 15H3V4h18v3M9 15v4M6 19h6M15 10h6v11h-6z',
 qr:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h4v4M14 20h2M21 14h.1',
 records:'M5 3h14v18H5zM9 8h6M9 12h6M9 16h3',
 settings:'M3 6h4m4 0h10M3 12h11m4 0h3M3 18h4m4 0h10M7 4h4v4H7zM14 10h4v4h-4zM7 16h4v4H7z'
};
const icon=k=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[k]}"/></svg>`;
const hex=a=>Array.from(new Uint8Array(a),b=>b.toString(16).padStart(2,'0')).join('');
const salt=()=>hex(crypto.getRandomValues(new Uint8Array(32)));
async function proof(value,s){
 const enc=new TextEncoder(),key=await crypto.subtle.importKey('raw',enc.encode(value),'PBKDF2',false,['deriveBits']);
 return hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',iterations:600000,salt:enc.encode('ptb-v1:'+s)},key,256));
}
let session=null,secretSalt='',state,stats,playing=[],recordData=null,timer,expiry,toastTimer,version=0,loading=false;
const field=(key,label,again=false)=>`<label>${label}<span class="field"><input name="${key}" autocomplete="${again?'new':'current'}-password" placeholder="${again?'12자 이상 입력하세요':'비밀번호를 입력하세요'}" type="password" maxlength="128" minlength="12" required><button type="button" data-eye aria-label="비밀번호 표시" aria-pressed="false">${icon('eye')}</button></span></label>`;
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-eye]');if(!b)return;
 const i=b.previousElementSibling,show=i.type==='password';i.type=show?'text':'password';
 b.setAttribute('aria-pressed',show);b.setAttribute('aria-label',show?'비밀번호 숨기기':'비밀번호 표시');
});
function toast(msg){
 clearTimeout(toastTimer);$('#toast').textContent=msg;$('#toast').hidden=false;
 toastTimer=setTimeout(()=>$('#toast').hidden=true,3800);
}
async function call(op,args={}){
 const current=session;
 const resp=await fetch(api,{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,...args,token:current?.token})});
 if(current!==session)throw Error('expired');
 if(!resp.ok){
  if(resp.status===401&&session&&op!=='change'){lock();throw Error('expired')}
  throw Error(String(resp.status));
 }
 return resp.json();
}
function message(error){
 return ({'401':'코드 또는 비밀번호를 확인해 주세요.','429':'시도 횟수가 많습니다. 1분 뒤에 다시 시도해 주세요.','400':'입력한 내용을 확인해 주세요.',expired:'다시 로그인해 주세요.'})[error.message]||'연결을 확인한 뒤 다시 시도해 주세요.';
}
function setSession(v,s){
 secretSalt=s;session=v;clearTimeout(expiry);expiry=setTimeout(lock,Math.min(7200000,Math.max(1,v.until-Date.now())));
}
function lock(){
 session=null;secretSalt='';stats=null;playing=[];recordData=null;state=null;version++;loading=false;
 clearInterval(timer);clearTimeout(expiry);document.body.classList.remove('open');
 $('#app').hidden=true;$('#entry').hidden=false;$('#stamp').textContent='';$('#page').replaceChildren();$('#controls').replaceChildren();
 $('#auth').textContent='관리자 설정을 확인하고 있습니다.';auth();
}
async function auth(){
 try{
  const {setup,salt:s}=await call('ready');
  $('#auth').innerHTML=`<div class="emblem">${icon('lock')}</div>
   <h2>${setup?'관리자 계정 설정':'관리자 로그인'}</h2>
   <p>${setup?'전달받은 일회용 코드를 입력하고<br>관리자 비밀번호를 설정해 주세요.':'비밀번호를 입력해 수족관 운영 통계를 확인하세요.'}</p>
   <form id="login">
   ${setup?'<label>일회용 코드<input name="code" placeholder="초기 설정 파일의 코드" required spellcheck="false" autocorrect="off" autocapitalize="off" autocomplete="off" maxlength="100"></label>':''}
   ${field('pass',setup?'새 비밀번호':'비밀번호',setup)}
   ${setup?field('again','비밀번호 확인',true):''}
   <button class="primary">${setup?'설정하고 시작하기':'로그인'}</button></form><div class="msg" role="alert"></div>`;
  $('#login').onsubmit=async e=>{
   e.preventDefault();const form=e.currentTarget,b=form.querySelector('.primary'),note=$('#auth .msg');if(b.disabled)return;
   b.disabled=true;note.textContent='';
   try{
    if(setup&&form.pass.value!==form.again.value)throw Error('mismatch');
    const ss=setup?salt():s,p=await proof(form.pass.value,ss);
    const v=await call(setup?'init':'login',setup?{code:form.code.value.trim(),proof:p,salt:ss}:{proof:p});
    form.reset();$('#auth').replaceChildren();setSession(v,ss);state=initial();
    $('#entry').hidden=true;$('#app').hidden=false;window.scrollTo(0,0);
    await update();if(session)timer=setInterval(live,30000);
   }catch(err){note.textContent=err.message==='mismatch'?'두 비밀번호가 일치하지 않습니다.':message(err)}
   finally{b.disabled=false}
  };
 }catch{$('#auth').innerHTML='<h2>연결을 확인해 주세요</h2><p>관리자 서버에 연결할 수 없습니다.</p><br><button id="again">다시 시도</button>';$('#again').onclick=auth}
}
async function all(op,data={}){
 const out=[];let cursor=0;
 do{const v=await call(op,{...data,cursor});out.push(...v.rows);cursor=v.next}while(cursor);
 return out;
}
function nav(){
 $('nav').innerHTML=Object.entries(sections).map(([k,title])=>(k==='heroes'?'<small>플레이 분석</small>':k==='qr'?'<small>운영 관리</small>':'')+`<button data-nav="${k}" ${state.tab===k?'class="active" aria-current="page"':''}>${icon(k)}${title}</button>`).join('');
 $('#title').textContent=sections[state.tab];
}
async function records(){
 const stamp=version;
 try{
  const [players,results]=await Promise.all([all('players'),all('records')]);
  if(stamp!==version||!session||state.tab!=='records')return;
  recordData={players,results};paint();
 }catch(err){if(stamp===version)$('#page').textContent=message(err)}
}
async function update(){
 if(loading||!session)return;
 const stamp=++version;loading=true;nav();
 $('#reload').disabled=true;$('#excel').disabled=true;
 if(!stats)$('#page').innerHTML='<p role="status">통계를 불러오는 중입니다.</p>';
 try{
  const info=await call('info');
  const rows=await all('counts',{start:info.day-info.keep+1,end:info.day});
  if(!session||version!==stamp)return;
  stats=info;playing=rows;recordData=null;
  $('#stamp').textContent=new Date(info.now).toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Seoul'})+' 기준';
  paint();
 }catch(e){if(session){if(!stats)$('#page').textContent=message(e);toast(message(e))}}
 finally{if(stamp===version){loading=false;$('#reload').disabled=false;$('#excel').disabled=!stats}}
}
async function live(){
 if(!session||!stats||document.hidden||loading||state.tab!=='home')return;
 try{
  const v=await call('live');stats.live=v.live;
  if(Math.floor((v.now+32400000)/86400000)!==stats.day)return update();
  if($('#live'))$('#live').textContent=v.live.reduce((s,r)=>s+((state.scope==='all'||r.test===+state.scope)?r.n:0),0).toLocaleString('ko-KR');
 }catch{if($('#live'))$('#live').textContent='—'}
}
function go(tab){
 if(!state)return;
 if(tab!==state.tab){recordData=null;state.tab=tab;state.search='';state.game='';state.mode='';window.scrollTo(0,0)}
 document.body.classList.remove('open');nav();paint();
}
function paint(){
 if(!stats||!session)return;
 nav();
 $('#excel').hidden=['settings','records'].includes(state.tab);
 if(state.tab==='records'&&!recordData){
  $('#controls').innerHTML='';$('#page').innerHTML='<p>기존 기록을 불러오는 중입니다.</p>';records();return;
 }
 const html=render(state,stats,playing,recordData,{field,icon});
 $('#controls').innerHTML=html.filters;$('#controls').hidden=!html.filters;$('#page').innerHTML=html.body;
 for(const canvas of document.querySelectorAll('canvas[data-qr]')){
  const q=qrcode(0,'M');q.addData(link(canvas.dataset.qr));q.make();
  const ctx=canvas.getContext('2d'),n=q.getModuleCount(),w=16;
  canvas.width=canvas.height=(n+8)*w;ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#091d30';
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))ctx.fillRect((x+4)*w,(y+4)*w,w,w);
 }
 if($('#test')){
  try{$('#test').checked=localStorage.getItem('ptb_stats_test')==='1'}catch{$('#test').disabled=true}
 }
}
const link=code=>'https://playthebook.kr/aquarium/?src='+code;
$('#app').addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b||!session)return;
 const a=b.dataset;
 if(a.nav)return go(a.nav);
 if(a.key){state[a.key]=a.val;paint();if(a.key==='game')window.scrollTo(0,0);return}
 if(a.copy){
  try{await navigator.clipboard.writeText(link(a.copy));toast('링크를 복사했습니다.')}catch{toast('표시된 주소를 선택해 복사해 주세요.')}
 }
 if(a.save){
  const c=document.querySelector('canvas[data-qr="'+a.save+'"]'),t=document.createElement('a');
  t.href=c.toDataURL('image/png');t.download='수족관_QR_'+a.save+'.png';t.click();
 }
 if(a.toggle){
  b.disabled=true;
  try{await call('campaign',{code:a.toggle,enable:a.to==='1'});await update()}catch(err){toast(message(err))}finally{b.disabled=false}
 }
});
$('#app').onchange=e=>{
 const i=e.target;
 if(i.id==='test'){
  try{localStorage.setItem('ptb_stats_test',i.checked?'1':'0');toast('이 브라우저에서 게임을 새로 열면 적용됩니다.')}catch{i.checked=!i.checked;toast('브라우저 저장 권한을 확인해 주세요.')}
 }
 if(i.dataset.key){state[i.dataset.key]=i.value;paint()}
};
$('#app').onsubmit=async e=>{
 e.preventDefault();const f=e.target,b=f.querySelector('.primary');if(!session||!b||b.disabled)return;
 b.disabled=true;
 try{
  if(f.id==='dates'){
   const day=v=>Date.parse(v)/86400000,from=day(f.from.value),to=day(f.to.value);if(from>to)return toast('시작일과 종료일을 확인해 주세요.');
   state.custom=[from,to];paint();
  }
  if(f.id==='search'){state.search=f.query.value.trim();paint()}
  if(f.id==='qrForm'){await call('campaign',{name:f.titleInput.value});await update()}
  if(f.id==='retention'){
   const days=+f.keep.value;
   if(days<stats.keep&&!confirm('선택한 보관 기간보다 오래된 통계가 삭제됩니다. 변경할까요?'))return;
   await call('keep',{days});await update();toast('보관 기간을 변경했습니다.');
  }
  if(f.id==='password'){
   if(f.again.value!==f.pass.value)return toast('두 비밀번호가 일치하지 않습니다.');
   const s=salt(),[old,p]=await Promise.all([proof(f.old.value,secretSalt),proof(f.pass.value,s)]);
   const v=await call('change',{old,proof:p,salt:s});setSession(v,s);f.reset();toast('비밀번호를 변경했습니다.');
  }
 }catch(err){toast(message(err))}finally{b.disabled=false}
};
$('#menu').innerHTML=icon('menu');$('#reload').innerHTML=icon('refresh');$('#excel').innerHTML=icon('download')+'엑셀 저장';$('#logout').innerHTML=icon('exit')+'로그아웃';
$('#menu').onclick=()=>document.body.classList.add('open');$('#veil').onclick=()=>document.body.classList.remove('open');
addEventListener('keydown',e=>{if(e.key==='Escape')document.body.classList.remove('open')});
$('#reload').onclick=update;
$('#excel').onclick=()=>{if(session&&stats)try{saveBook('수족관_운영통계_'+dayText(stats.day)+'.xlsx',workbook(state,stats,playing))}catch{toast('엑셀 저장에 실패했습니다. 기간을 줄여 다시 시도해 주세요.')}};
$('#logout').onclick=()=>{const signout=call('logout').catch(()=>{});lock();void signout};
addEventListener('pagehide',()=>{if(session){session=null;$('#app').hidden=true;$('#page').replaceChildren()}});
addEventListener('pageshow',e=>{if(e.persisted)lock()});
if(window.top===window.self)auth();
else $('#auth').textContent='관리자 페이지를 새 탭에서 열어 주세요.';
