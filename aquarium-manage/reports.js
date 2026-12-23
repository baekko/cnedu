import {MAPS} from './maps.js?v369';
export const sections={home:'종합 현황',visits:'방문 분석',region:'접속 지역',heroes:'캐릭터 이용',games:'미니게임',escape:'방탈출',devices:'접속 환경과 오류',qr:'홍보 경로',records:'기존 기록실',settings:'관리자 설정'};
const heroes={haru:'하루',doyun:'도윤',narin:'나린',soi:'소이'};
const modes={escape:'방탈출',challenge:'챌린지',practice:'연습하기',trial:'바로 체험'};
const firstDay=Date.parse('2026-12-16')/86400000;
export const initial=()=>({tab:'home',scope:'0',range:'7',custom:null,group:'day',graph:'view',map:'kr',mode:'',order:'count',game:'',search:'',recordsTab:'records'});
export const dayText=d=>new Date(d*86400000).toISOString().slice(0,10);
const fmt=n=>typeof n==='number'?n.toLocaleString('ko-KR'):n;
const pct=(v,n)=>n?(v*100/n).toFixed(1).replace(/\.0$/,'')+'%':'—';
const avg=(v,n)=>n?+(v/n).toFixed(1):'—';
const time=v=>v==null?'—':(v=Math.round(v),v>=3600?Math.floor(v/3600)+'시간 '+Math.floor(v%3600/60)+'분':v>=60?Math.floor(v/60)+'분 '+v%60+'초':v+'초');
const nseq=n=>Array.from({length:n},(_,i)=>i);
const sum=arr=>arr.reduce((a,x)=>a+x,0);
const esc=v=>String(v??'').replace(/[&<>"']/g,s=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]));
const attrs=(k,v)=>`data-key="${k}" data-val="${esc(v)}"`;
const tools=(key,entries,val)=>`<div class="switch">${Object.entries(entries).map(([k,v])=>`<button ${attrs(key,k)} class="${k===val?'active':''}" aria-pressed="${k===val}">${esc(v)}</button>`).join('')}</div>`;
const select=(key,title,entries,val)=>`<select data-key="${key}" aria-label="${title}">${Object.entries(entries).map(([k,v])=>`<option value="${esc(k)}" ${k===val?'selected':''}>${esc(v)}</option>`).join('')}</select>`;
const box=(title,body,action='')=>`<section class="box"><div class="line"><h2>${title}</h2>${action}</div>${body}</section>`;
const tag=t=>'<span class="badge">'+t+'</span>';
const note=t=>'<div class="notice">'+t+'</div>';
const hint=t=>'<footer>'+t+'</footer>';
const empty=(v='선택한 기간에 집계된 기록이 없습니다.')=>'<div class="empty">'+v+'</div>';
const grid=(body,cl='')=>'<div class="grid '+cl+'">'+body+'</div>';
const cards=(items,ico)=>grid(items.map(([title,v,sub='',id=''])=>`<div class="card ${id==='live'?'live':''}"><h3>${id&&id!=='live'?ico(id):''}${title}</h3><strong ${id==='live'?'id="live"':''}>${fmt(v)}</strong><small>${sub}</small></div>`).join(''),'cards');
const table=(head,rows,raw=false)=>rows.length?`<div class="flow"><table><thead><tr>${head.map(t=>'<th>'+esc(t)+'</th>').join('')}</tr></thead><tbody>${rows.map(row=>'<tr>'+row.map((c,j)=>'<td>'+(raw&&j===0?c:esc(fmt(c)))+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`:empty();
const details=(title,html)=>'<details><summary>'+title+'</summary>'+html+'</details>';
const desc=(a,b)=>b[1]-a[1];
function bars(rows,all=false){
 const arr=rows.filter(r=>all||r[1]),max=Math.max(1,...arr.map(r=>r[1]));
 return arr.length?'<div class="bars">'+arr.map(([name,v])=>`<div class="bar"><span>${esc(name)}</span><span class="track"><i style="width:${100*v/max}%"></i></span><b>${fmt(v)}</b></div>`).join('')+'</div>':empty();
}
function chart(data){
 const max=Math.max(1,...data.map(a=>a[1]||0)),step=Math.ceil(data.length/(innerWidth>740?12:6));
 return '<div class="flow"><div class="chart" style="min-width:'+Math.max(240,data.length*13)+'px">'+data.map(([label,v],i)=>{
  const full=label+' · '+(v==null?'수집 전':fmt(v)+'회');
  return `<div class="col ${v==null?'before':''}" title="${esc(full)}" aria-label="${esc(full)}"><div style="height:${v?Math.max(1,82*v/max):1}%">${data.length<=12&&v!=null?'<b>'+fmt(v)+'</b>':''}</div><span>${i%step===0?(label.length===10?label.slice(5).replace('-','/'):label):''}</span></div>`;
 }).join('')+'</div></div>';
}
function model(f,d,all){
 const min=d.day-d.keep+1;
 const [from,to]=f.range==='custom'&&f.custom?f.custom:[f.range==='all'?Math.max(firstDay,min):d.day-(+f.range||7)+1,d.day];
 const start=Math.max(min,from),end=Math.min(d.day,to);
 const scope=test=>f.scope==='all'||+f.scope===test;
 const rows=all.filter(([day,test])=>day>=start&&day<=end&&scope(test));
 const acc=new Map(),daily=new Map();
 for(const [day,,key,label,n] of rows){
  if(!acc.has(key))acc.set(key,new Map());
  const a=acc.get(key);a.set(label,key==='peak'?Math.max(a.get(label)||0,n):(a.get(label)||0)+n);
  if(!daily.has(day))daily.set(day,{});
  const z=daily.get(day);z[key]=(z[key]||0)+n;z[key+'|'+label]=(z[key+'|'+label]||0)+n;
 }
 const entries=k=>Array.from(acc.get(k)||[]);
 const get=(k,v)=>v===undefined?sum(entries(k).map(x=>x[1])):acc.get(k)?.get(String(v))||0;
 const byDay=nseq(Math.max(0,end-start+1)).map(i=>({date:start+i,...daily.get(start+i)}));
 // Keep past events in storage while listing only current games.
 const retired=new Set(['illusion','bumper','crane','fishing','ice','mine']);
 const names=Object.fromEntries(Object.entries(d.defs.games).filter(([id])=>!retired.has(id))),ids=Object.keys(names);
 const ms=f.mode?[f.mode]:Object.keys(modes);
 const games=ids.map(id=>{
  const read=k=>sum(ms.map(m=>get(k,m+'.'+id)));
  const prizes=nseq(10).map(j=>sum(ms.map(m=>get('score',m+'.'+id+'.'+j))));
  const got=sum(prizes.map((c,i)=>c*i)),end=read('end'),out=read('quit');
  return {id,title:names[id],start:read('start'),end,out,got,prizes,read,rate:pct(prizes[9],end),mean:avg(got,end),duration:time(end+out?read('seconds')/(end+out):null)};
 });
 const puzzles=ids.map(id=>[names[id],...['puzzle','solved','answer','miss','hint1','hint2','hint3','exitPuzzle'].map(k=>get(k,id)),time(get('solved',id)?get('solveSeconds',id)/get('solved',id):null)]);
 const hrows=Object.entries(heroes).flatMap(([id,title])=>Object.entries(modes).map(([k,v])=>[title,v,...['heroVisit','heroPlay','heroDone','heroSec','heroEarn','heroPuzzle','heroSolved'].map(t=>get(t,id+'.'+k))]));
 const distribution=(k,labels={})=>entries(k).map(([name,v])=>[Object.hasOwn(labels,name)?labels[name]:name,v]).sort(desc);
 return {get,entries,distribution,scope,start,end,min,games,puzzles,hrows,byDay,names};
}
const phead=['장소','문제 열기','해결','답 제출','오답','힌트 1','힌트 2','힌트 3','중도 이탈','평균 풀이'];
const hhead=['캐릭터','모드','모드 진입','게임 시작','결과','게임 시간(초)','획득 수','문제 열기','문제 해결'];
const ghead=['미니게임','시작','결과','중도 종료','평균 획득','9개 획득률','평균 시간','재도전','아이템 사용','방법 열기','시연 완료'];
const gameLine=g=>[g.title,g.start,g.end,g.out,g.mean,g.rate,g.duration,g.read('repeat'),g.read('item'),g.read('how'),g.read('full')];
const envLabels={desktop:'컴퓨터',phone:'휴대폰',tablet:'태블릿',other:'기타',Kakao:'카카오톡',Samsung:'삼성 인터넷',portrait:'세로',landscape:'가로',xs:'360px 미만',sm:'360~389px',md:'390~479px',lg:'480~767px',xl:'768~1,023px',xxl:'1,024px 이상',square:'1.15 미만',classic:'1.15~1.49',wide:'1.5~1.84',tall:'1.85~2.09',long:'2.1 이상',image:'이미지',audio:'오디오',video:'동영상',script:'스크립트',promise:'비동기 처리',startup:'시작 오류',home:'첫 화면',direct:'직접 접속·기타',search:'검색',qr:'홍보 링크·QR',social:'소셜·메신저',web:'외부 웹사이트'};
const scopeLabels={'0':'테스트 제외','1':'테스트만',all:'테스트 포함'};
function filters(f,d,m){
 if(['settings','records'].includes(f.tab))return '';
 const period=tools('range',{'1':'오늘','7':'7일','30':'30일',all:'전체',custom:'직접 선택'},f.range);
 const date=(key,v)=>`<input type="date" aria-label="${key==='from'?'시작일':'종료일'}" required name="${key}" min="${dayText(m.min)}" max="${dayText(d.day)}" value="${dayText(v)}">`;
 return `<div class="line"><div class="tools">${period}<span class="hint">${dayText(m.start)} ~ ${dayText(m.end)}</span></div>${select('scope','테스트 포함 여부',scopeLabels,f.scope)}</div>`+
 (f.range==='custom'?`<form id="dates" class="tools">${date('from',m.start)} ~ ${date('to',m.end)}<button class="primary">적용</button></form>`:'');
}
function trend(f,m){
 const group=new Map();
 for(const r of m.byDay){
  const date=dayText(r.date),label=f.group==='day'?date:f.group==='week'?dayText(r.date-(r.date+3)%7):date.slice(0,f.group==='year'?4:7);
  if(!group.has(label))group.set(label,null);
  if(r.date>=firstDay)group.set(label,(group.get(label)||0)+(r[f.graph]||0));
 }
 const data=[...group];
 return box('이용 추이',tools('group',{day:'일별',week:'주별',month:'월별',year:'연도별'},f.group)+chart(data)+
  (m.start<firstDay?hint('회색으로 표시된 날짜는 수집 전입니다.'):'')+(f.group==='week'?hint('주별 표시는 월요일 시작 기준입니다.'):'')+
  details('수치 보기',table(['기간','횟수'],data.map(([k,v])=>[k,v??'수집 전']))),
  select('graph','그래프 항목',{view:'접속',start:'게임 시작',solved:'방탈출 문제 해결',quit:'중도 종료',errors:'오류'},f.graph));
}
const modeStats=(get,names)=>Object.entries(modes).map(([k,label])=>{
 const count=metric=>sum(Object.keys(names).map(id=>get(metric,k+'.'+id)));
 return [label,get('mode',k),count('start'),count('end'),count('quit'),time(count('seconds'))];
});
function home(f,d,m,ico){
 const {get,scope,names,games}=m;
 const live=sum(d.live.filter(l=>scope(l.test)).map(l=>l.n));
 const ranked=games.map(g=>[g.title,g.start]).sort(desc).slice(0,7);
 const views=get('view'),seconds=get('status','playSeconds');
 return cards([['최근 5분 활동',live,'화면 신호 수 · 30초마다 갱신','live'],['접속 수',views,'첫 접속 '+fmt(get('view','new'))+'회','visits'],['게임 시작',get('start'),'결과 확인 '+fmt(get('end'))+'회','games'],['문제 해결',get('solved'),'방탈출 완주 '+fmt(get('status','escapeEnd'))+'회','escape']],ico)
 +grid(trend(f,m)+box('많이 플레이한 장소',bars(ranked)+hint('게임을 시작한 횟수 기준입니다.'),'<button class="link" data-nav="games">전체 보기 ›</button>'),'split')
 +box('모드별 이용',table(['모드','진입','게임 시작','결과','중도 종료','종료한 게임 시간'],modeStats(get,names))+hint('같은 페이지에서 한 모드로 여러 번 들어가도 진입은 한 번만 셉니다. 누적 플레이 시간은 '+time(seconds)+'입니다.'))
 +grid(box('접속 지역',bars(geo(m,'kr').slice(0,5)),'<button class="link" data-nav="region">지도 보기 ›</button>')+box('접속 기기',bars(m.distribution('device',envLabels)),'<button class="link" data-nav="devices">자세히 ›</button>'))
 +hint('한국 시간 기준입니다. 최근 5분 활동에는 조회 기간과 관계없이 현재 집계된 신호가 표시됩니다. 한 사람이 여러 탭을 열거나 새로고침하면 신호가 늘어납니다.');
}
function visits(f,d,m,ico){
 const {get}=m,views=get('view'),exits=get('exit');
 return cards([['첫 접속',get('view','new'),'브라우저 저장 기준'],['다른 날 재방문',get('view','return'),'그날의 첫 방문'],['당일 재접속',get('view','repeat'),'새로고침 포함'],['평균 화면 체류',time(views?get('status','visitSeconds')/views:null),'화면이 보인 시간 기준']],ico)+
 trend(f,m)+box('시간대별 접속',chart(nseq(24).map(i=>[i+'시',get('hour',i)]))+details('시간별 수치',table(['시간대','접속 수'],nseq(24).map(i=>[i+'시',get('hour',i)]))),tag('한국 시간'))+
 grid(box('이용 시간',table(['구분','시간'],[['화면 체류',time(get('status','visitSeconds'))],['게임 플레이',time(get('status','playSeconds'))],...['escape','challenge'].map(k=>[modes[k]+' 완주 시 평균 플레이',time(get('status',k+'End')?get('status',k+'Seconds')/get('status',k+'End'):null)])]))+
 box('접속 및 이탈',table(['구분','집계'],[['접속 합계',views],['하루 최대 5분 활동 신호',get('peak')],['게임 시작 전 종료',get('exit','only')],['시작 전 종료 비율',pct(get('exit','only'),exits)]]))+ '')+
 box('모드별 완주',table(['모드','새로 시작','완주'],['escape','challenge'].map(k=>[modes[k],get('status',k+'Start'),get('status',k+'End')]))+
 hint('이어하기로 집계 기간 전에 시작한 게임도 완주 수에 포함됩니다.'))+
 note('접속은 페이지를 연 횟수입니다. 브라우저에 마지막 접속 날짜만 저장하므로 다른 기기나 저장소 초기화 후에는 첫 접속으로 집계됩니다. 종료 신호가 도착하지 않으면 체류 시간과 이탈 수가 일부 누락될 수 있습니다.');
}
const aliases={
 서울:'seoul seoultukpyolsi',부산:'busan pusan',인천:'incheon inchon',대전:'daejeon taejŏn',대구:'daegu taegu',광주:'gwangju kwangju',울산:'ulsan',세종:'sejong sejongspecialselfgoverningcity',경기:'gyeonggi gyeonggido kyonggido 경기도',강원:'gangwon gangwondo gangwonspecialselfgoverningprovince 강원도 강원특별자치도',충남:'chungnam chungcheongnamdo southchungcheong 충청남도',충북:'chungbuk chungcheongbukdo northchungcheong 충청북도',전북:'jeonbuk jeollabukdo northjeolla jeonbukspecialselfgoverningprovince 전라북도 전북특별자치도',전남:'jeonnam jeollanamdo southjeolla 전라남도',경북:'gyeongbuk gyeongsangbukdo northgyeongsang 경상북도',경남:'gyeongnam gyeongsangnamdo southgyeongsang 경상남도',제주:'jeju jejudo jejuspecialselfgoverningprovince 제주도 제주특별자치도',
 천안시:'cheonan',아산시:'asan',서산시:'seosan',보령시:'boryeong',공주시:'gongju',논산시:'nonsan',계룡시:'gyeryong',당진시:'dangjin',홍성군:'hongseong',서천군:'seocheon',청양군:'cheongyang',예산군:'yesan',금산군:'geumsan',부여군:'buyeo',태안군:'taean'
};
const place=v=>{
 const s=v.toLowerCase().replace(/[^a-z가-힣]/g,'').replace(/(광역시|특별자치시|특별시|metropolitancity|specialcity|si|gun)$/,'');
 return Object.keys(aliases).find(k=>k===s||k.replace(/[시군]$/,'')===s||aliases[k].split(' ').includes(s))||v;
};
const countries=new Intl.DisplayNames(['ko'],{type:'region'});
function geo(m,map){
 const values=new Map();
 for(const [l,n] of m.entries(map==='world'?'country':map==='kr'?'province':'city')){
  const [r,c]=l.split('|');if(map==='cn'&&place(r)!=='충남')continue;
  const k=map==='world'?(l==='XX'?'미확인':countries.of(l)||l):place(c||r);
  values.set(k,(values.get(k)||0)+n);
 }
 return [...values].sort(desc);
}
function region(f,d,m,ico){
 const {get}=m,world=geo(m,'world'),kr=geo(m,'kr'),cn=geo(m,'cn'),rows=f.map==='kr'?kr:cn;
 const total=sum(rows.map(r=>r[1])),max=Math.max(1,...rows.map(r=>r[1])),cnt=Object.fromEntries(rows);
 const map=MAPS[f.map],view=f.map==='kr'?'0 0 420 575':'0 0 480 410';
 const colors=['#deebf0','#b1e6df','#75d3c8','#37b5b0','#118d90','#076270'];
 const color=name=>cnt[name]?Math.ceil(5*Math.sqrt(cnt[name]/max)):0;
 const svg=`<svg viewBox="${view}" class="map" role="img" aria-label="${f.map==='kr'?'전국':'충청남도'} 접속 분포">`+
 map.map(([name,,,path])=>`<path fill="${colors[color(name)]}" d="${path}"><title>${name} · ${fmt(cnt[name]||0)}회</title></path>`).join('')+
 map.map(([name,x,y])=>{
  const [dx,dy]=({인천:[-22,3],경기:[4,18],충북:[19,-14],전남:[15,9],충남:[-5,-5],세종:[-1,-4],대전:[7,5],부산:[14,10],울산:[10,0],계룡시:[13,0],공주시:[3,-8],경남:[-10,14]})[name]||[0,0];
  return `<text font-size="${f.map==='kr'?13:14}" fill="${color(name)>3?'#fff':'#183f56'}" stroke="${color(name)>3?'#075867':'#f6fcff'}" stroke-width="2.4" paint-order="stroke" x="${x+dx}" y="${y+dy+4}" text-anchor="middle">${name}</text>`;
 }).join('')+'</svg>';
 return cards([['국내 접속',get('country','KR'),'지역 확인 여부 포함'],['충청남도',sum(cn.map(r=>r[1])),'도내 시·군 합계'],['해외 접속',get('country')-get('country','KR')-get('country','XX'),'국가 확인 기준'],['국가 미확인',get('country','XX'),'위치 정보 미제공']],ico)+
 grid(box('지역별 분포',svg+hint('색이 진할수록 접속이 많습니다. 회색은 해당 이름으로 집계된 접속이 없는 곳입니다.'),tools('map',{kr:'전국',cn:'충남'},f.map))+
 box(f.map==='kr'?'시·도별 접속':'충남 시·군별 접속',table(['지역','접속 수','비율'],rows.map(([r,v])=>[r,v,pct(v,total)])),tag(fmt(total)+'회')))+
 box('국가별 접속',bars(world))+
 note('접속 네트워크가 제공한 대략적인 지역입니다. 통신사나 학교망에 따라 실제 위치와 다를 수 있습니다. 지역을 알 수 없는 접속은 미확인으로 집계합니다.')+
 hint('행정경계는 통계청 2018년 자료를 단순화했습니다. <a href="https://github.com/southkorea/southkorea-maps" target="_blank" rel="noreferrer">POPONG · southkorea-maps</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>');
}
function character(f,d,m){
 return note('네 캐릭터를 선택한 모든 플레이의 합계입니다. 닉네임이나 개별 플레이 기록과 연결하지 않습니다.')+
 grid(Object.entries(heroes).map(([id,name])=>{
  const rows=m.hrows.filter(r=>r[0]===name),total=i=>sum(rows.map(r=>r[i]));
  const areas=m.entries('heroProvince').filter(([l,n])=>l.startsWith(id+'|')&&n>=5).map(([l,n])=>[place(l.split('|')[1]),n]).sort(desc);
  return `<section class="box"><div class="profile"><span class="avatar" style="background-image:url('../aquarium/assets/hero-v153/${id}-idle.webp')"></span><div><h3>${name}</h3><p>게임 시작 ${fmt(total(3))}회 · ${time(total(5))}</p></div></div>`+
  table(['모드','진입','시작','결과','평균 획득'],rows.map(r=>[r[1],r[2],r[3],r[4],avg(r[6],r[4])]))+
  hint('방탈출 문제 열기 '+fmt(total(7))+'회 · 해결 '+fmt(total(8))+'회')+
  details('시·도별 모드 진입',areas.length?bars(areas):empty('5회 이상 집계된 지역이 없습니다.'))+'</section>';
 }).join(''))+hint('한 페이지에서 캐릭터와 모드 조합별로 진입을 한 번 셉니다. 캐릭터별 지역은 5회 이상인 시·도만 표시합니다.');
}
const lang={zh:'중국어',ja:'일본어',th:'태국어',vi:'베트남어',ar:'아랍어',hi:'힌디어',en:'영어',es:'스페인어',fr:'프랑스어',de:'독일어',sw:'스와힐리어',id:'인도네시아어'};
const itemNames={suitcase:'여행 가방',umbrella:'우산',backpack:'배낭',bottle:'물병',wallet:'지갑',scarf:'목도리',camera:'카메라',cap:'모자',notebook:'공책',pouch:'파우치'};
const moves={punch:'주먹',kick:'발차기',wave:'장풍',rise:'비천각',break:'파쇄장',jumpPunch:'점프 주먹',jumpKick:'점프 발차기'};
const relay={log:'통나무',branch:'나뭇가지',boulder:'바위',gap:'틈',flock:'새 떼',cart:'수레',awning:'차양',swap:'교대 성공',miss:'교대 놓침'};
function special(g,d,m){
 const {get,distribution}=m;
 const group=(kind,list)=>table(['문제','정답','오답','정답률'],list.map(([k,title])=>{
  const ok=get(kind+'OK',k),miss=get(kind+'Miss',k);return [title,ok,miss,pct(ok,ok+miss)];
 }).sort((a,b)=>b[2]-a[2]));
 if(g.id==='airport')return grid(box('크레딧과 응대',table(['항목','누적'],[['사용한 크레딧',get('air','credit')],['단어 확인',get('air','lookup')],['오답',get('air','wrong')],['물건 전달',get('air','handed')]]))+
 box('언어별 오답',bars(Object.entries(lang).map(([k,v])=>[v,sum(d.defs.airport.filter(x=>x.startsWith(k+'-')).map(x=>get('airMiss',x)))]).sort(desc))))+
 box('분실물 문장별 결과',group('air',d.defs.airport.map(k=>{const [a,b]=k.split('-');return [k,lang[a]+' · '+itemNames[b]]})));
 if(g.id==='cinema')return box('영화별 결과',group('film',Object.entries(d.defs.films)));
 if(g.id==='math')return box('문제별 결과',group('math',Object.entries(d.defs.math).map(([k,v])=>[k,k+' · '+v+'개'])));
 if(g.id==='relay')return box('장애물 충돌과 말 교대',bars(distribution('relay',relay)));
 if(g.id==='aquarium')return box('상어 충돌과 내구도',table(['항목','횟수'],[['상어 충돌',get('aquarium','shark')],['내구도 소진',get('aquarium','broken')]]));
 if(g.id==='wuxia')return grid(box('대련별 결과',table(['상대','승','패','무승부'],['홍연','비류','철산','설하','흑룡문주 묵천'].map((n,i)=>[n,...['win','loss','draw'].map(t=>get(t,i+1))])))+box('기술 사용',bars(distribution('technique',moves))));
 return '';
}
function games(f,d,m,ico){
 const g=m.games.find(g=>g.id===f.game);
 const pick=select('mode','게임 모드',{'':'모든 모드',...modes},f.mode);
 if(!g){
  const order=select('order','정렬 순서',{count:'시작 많은 순',id:'장소 순',quit:'중도 종료 많은 순',reward:'평균 획득 낮은 순'},f.order);
  const list=m.games.slice();if(f.order!=='id')list.sort((a,b)=>f.order==='quit'?b.out-a.out:f.order==='reward'?(a.mean==='—'?10:a.mean)-(b.mean==='—'?10:b.mean):b.start-a.start);
  return box('장소별 결과',hint('장소 이름을 누르면 획득 수 분포와 세부 지표를 볼 수 있습니다.')+table(ghead,list.map(t=>[`<button class="link" ${attrs('game',t.id)}>${esc(t.title)} ›</button>`,...gameLine(t).slice(1)]),true),'<div class="tools">'+pick+order+'</div>')+
   hint('결과는 종료 화면까지 진행한 횟수입니다. 재도전은 같은 페이지에서 같은 모드와 장소를 다시 시작한 횟수입니다.');
 }
 return `<div class="line"><button ${attrs('game','')}>‹ 전체 장소</button><div class="tools">${select('game','장소 선택',m.names,g.id)}${pick}</div></div>`+
 cards([['게임 시작',g.start,'재도전 '+fmt(g.read('repeat'))+'회'],['결과 확인',g.end,'중도 종료 '+fmt(g.out)+'회'],['평균 획득',g.mean,'9개 획득률 '+g.rate],['평균 시간',g.duration,'종료한 게임 기준']],ico)+
 grid(box('단서·금화 획득 분포',bars(g.prizes.map((v,i)=>[i+'개',v]),true))+
 box('아이템과 게임 방법',table(['항목','횟수'],[['아이템 사용',g.read('item')],['아이템을 쓴 게임',g.read('used')],['방법창 열기',g.read('help')],['시연 시작',g.read('how')],['시연 모두 보기',g.read('full')],['시연 중단',g.read('skip')]])))+
 (f.mode&&['airport','cinema','math','relay','aquarium','wuxia'].includes(g.id)?note('아래 세부 지표는 모든 모드를 합산합니다.'):'')+special(g,d,m);
}
function escapeReport(f,d,m,ico){
 const {get}=m;
 return cards([['방탈출 시작',get('status','escapeStart'),'새 게임 기준'],['문제 해결',get('solved'),'답 제출 '+get('answer')+'회'],['정답률',pct(get('solved'),get('answer')),'오답 '+get('miss')+'회'],['방탈출 완주',get('status','escapeEnd'),'마지막 문제 해결']],ico)+
 grid(box('단계별 힌트 사용',bars([1,2,3].map(i=>['힌트 '+i,get('hint'+i)]),true))+box('오답이 많은 장소',bars(m.puzzles.map(r=>[r[0],r[4]]).sort(desc).slice(0,6))))+
 box('장소별 방탈출 문제',table(phead,m.puzzles)+hint('평균 풀이 시간은 정답을 제출할 때까지 문제 화면이 보인 시간입니다. 이어하기는 문제를 다시 열 때부터 계산합니다.'))+
 box('해결한 장소 수별 도달 횟수',bars(nseq(m.games.length).map(i=>[(i+1)+'곳',get('round','escape.'+(i+1))])));
}
function devices(f,d,m){
 const metrics={device:'접속 기기',os:'운영체제',browser:'브라우저',orientation:'첫 화면 방향',screen:'화면의 짧은 변',ratio:'긴 변 ÷ 짧은 변'};
 return grid(Object.entries(metrics).map(([k,title])=>box(title,bars(m.distribution(k,envLabels)))).join(''),'thirds')+
 box('오류 발생',bars(m.distribution('errors',envLabels)),tag(fmt(m.get('errors'))+'건'))+
 grid(box('장소별 오류',bars(m.distribution('errPlace',{...m.names,home:'첫 화면'})))+box('기기·브라우저별 오류',bars([...m.distribution('errDevice',envLabels),...m.distribution('errBrowser',envLabels)])))+
 hint('브라우저가 제공한 값으로 분류합니다. 한 페이지에서 발생한 오류는 최대 5건까지 종류별로 셉니다. 입력한 내용이나 오류 원문은 저장하지 않습니다.');
}
function promo(f,d,m){
 return grid(box('접속 경로',bars(m.distribution('entry',envLabels)))+
 box('홍보 링크 만들기','<p>안내물마다 다른 이름을 붙여 방문 횟수를 비교할 수 있습니다. 이름에는 사람 이름을 넣지 마세요.</p><form id="qrForm"><input aria-label="홍보 경로 이름" name="titleInput" required maxlength="36" placeholder="예시 · 도서관 입구"><button class="primary">만들기</button></form>'))+
 (d.campaigns.length?grid(d.campaigns.map(({code,title,enabled})=>`<section class="box qr"><canvas aria-label="홍보 QR 코드" data-qr="${code}"></canvas><div><h3>${esc(title)}</h3>${tag(fmt(m.get('via',code))+'회')} ${enabled?'':'<span class="badge muted">집계 중지</span>'}<code>https://playthebook.kr/aquarium/?src=${code}</code><div class="tools"><button data-copy="${code}">주소 복사</button><button data-save="${code}">QR 저장</button><button data-toggle="${code}" data-to="${enabled?0:1}">${enabled?'집계 중지':'집계 재개'}</button></div></div></section>`).join('')):box('등록한 경로',empty('아직 만든 홍보 링크가 없습니다.')))+hint('집계를 중지해도 게임은 열립니다. 중지한 링크의 새 접속은 해당 경로 건수에 포함되지 않습니다.');
}
function records(f,r){
 const isPlayers=f.recordsTab==='players',all=isPlayers?r.players:r.results;
 const list=all.filter(v=>v.name.toLowerCase().includes(f.search.toLowerCase()));
 if(!isPlayers)list.sort((a,b)=>b.at.localeCompare(a.at));
 return note('챌린지에 등록한 이름과 공유한 완주 기록입니다. 기기에만 저장된 기록은 포함하지 않습니다. 접속 지역과 이용 통계는 여기에 연결되지 않습니다.')+
 box(isPlayers?'등록 캐릭터':'공유 완주 기록',
 `<form id="search" class="tools" style="margin:0 0 16px"><input name="query" placeholder="이름 검색" aria-label="등록 이름 검색" value="${esc(f.search)}"><button class="primary">검색</button><button type="button" ${attrs('search','')}>초기화</button></form>`+
 (list.length?table(isPlayers?['등록 이름','캐릭터']:['등록 이름','캐릭터','점수','완주 기록 등록 시각'],list.map(v=>[v.name,heroes[v.character]||v.character,...(isPlayers?[]:[fmt(v.score*10)+' / '+fmt(v.maximum*10)+'점',new Date(v.at).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'})])])):empty(f.search?'검색 결과가 없습니다.':isPlayers?'등록한 캐릭터가 없습니다.':'아직 공유된 완주 기록이 없습니다.')),
 tools('recordsTab',{records:'완주 '+r.results.length+'건',players:'등록 '+r.players.length+'개'},f.recordsTab));
}
function settings(f,d,field){
 return grid(`<div class="grid settings"><section class="box"><h2>내 테스트 접속 분리</h2><label class="row"><input type="checkbox" id="test">이 브라우저를 테스트용으로 지정</label>
 <p>게임을 새로 열면 이후 접속부터 테스트로 분리됩니다. 다른 기기나 브라우저에서는 각각 지정해 주세요. 기존 챌린지 등록과 점수 공유에는 영향을 주지 않습니다.</p></section>
 <section class="box"><h2>통계 보관 기간</h2><form id="retention"><select name="keep" aria-label="보관 일수">${[90,365,730].map(n=>'<option '+(d.keep===n?'selected':'')+' value="'+n+'">'+n+'일</option>').join('')}</select><button class="primary">보관 기간 저장</button></form>${hint('보관 기간을 줄이면 기간을 벗어난 통계가 삭제됩니다. 등록 이름과 완주 기록은 유지됩니다.')}</section></div>
 <section class="box settings"><h2>비밀번호 변경</h2><p>변경하면 다른 화면의 관리자 로그인도 해제됩니다.</p>
 <form id="password">${field('old','현재 비밀번호')}${field('pass','새 비밀번호',true)}${field('again','새 비밀번호 확인',true)}<button class="primary">비밀번호 변경</button></form></section>`)+
 box('집계 기준','<p>수집은 2026년 12월 16일에 시작했습니다. 모든 날짜는 한국 시간 기준이며, 새 통계에는 닉네임, 원본 IP 주소, 기기 식별자, 정밀 좌표를 남기지 않습니다. 최근 활동은 5분 단위로 확인합니다. 엑셀에는 선택한 기간과 테스트 필터를 적용한 집계 통계만 담깁니다.</p>');
}
export function render(f,d,rows,r,{field,icon}){
 const m=model(f,d,rows);
 const body=({home,visits,region,heroes:character,games,escape:escapeReport,devices,qr:promo,records:()=>records(f,r),settings:()=>settings(f,d,field)})[f.tab](f,d,m,icon);
 const before=m.end<firstDay&&!['settings','records'].includes(f.tab);
 return {filters:filters(f,d,m),body:before?note('수집 전 기간입니다. 2026년 12월 16일 이후의 날짜를 선택해 주세요.'):body};
}
export function workbook(f,d,rows){
 const m=model({...f,mode:''},d,rows);
 const {get,byDay}=m;
 const exportGeo=map=>[['지역','접속 수'],...geo(m,map)];
 const book={
 '개요':[['지표','값'],['조회 시작',dayText(m.start)],['조회 종료',dayText(m.end)],['통계 시작',dayText(firstDay)],['테스트',scopeLabels[f.scope]],['시간대','한국 표준시'],['접속 수',get('view')],['방탈출 시작',get('status','escapeStart')],['방탈출 완주',get('status','escapeEnd')],['챌린지 완주',get('status','challengeEnd')],['오류',get('errors')]],
 '일별 이용':[['날짜','접속','첫 접속','재방문','당일 재접속','게임 시작','문제 해결','체류(초)','플레이(초)'],...byDay.map(r=>[dayText(r.date),...['view','view|new','view|return','view|repeat','start','solved','status|visitSeconds','status|playSeconds'].map(k=>r.date<firstDay?'수집 전':r[k]||0)])],
 '지역':exportGeo('kr'),'충남 시군':exportGeo('cn'),'국가':exportGeo('world'),
 '시간별':[['시간대','접속 수'],...nseq(24).map(i=>[i+'시',get('hour',i)])],
 '모드별':[['모드','진입','시작','결과','중도 종료','시간'],...modeStats(get,m.names)],
 '캐릭터별':[hhead,...m.hrows],'미니게임':[ghead,...m.games.map(gameLine)],'방탈출':[phead,...m.puzzles],
 '접속 환경':[['항목','분류','횟수'],...Object.entries({device:'기기',os:'운영체제',browser:'브라우저',entry:'접속 경로',screen:'화면 크기',errors:'오류'}).flatMap(([k,v])=>m.distribution(k,envLabels).map(a=>[v,...a]))],
 '홍보 경로':[['이름','접속 수'],...d.campaigns.map(c=>[c.title,get('via',c.code)])]
 };
 return book;
}
