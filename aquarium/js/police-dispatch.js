import {CITY,DISTRICTS,zoneAt} from './police-city.js';
import {box,dot,path,carSprite,ink} from './police-art.js';
import {clamp} from './field-base.js';

const targets=['빨간 스포츠카','노란 경차','검은 SUV','흰색 승합차','보라색 슈퍼카'];
const night='#12293fee',paper='#fffdf3',mint='#70ebd6',red='#ff504e',blue='#176bee';
const font='"Pretendard","Noto Sans KR","Apple SD Gothic Neo",sans-serif';
function text(c,s,x,y,size,fill=paper,align='center',weight=700){
 c.font=weight+' '+size+'px '+font;c.fillStyle=fill;
 c.textAlign=align;c.textBaseline='middle';c.fillText(s,x,y);
}
function shield(c,x,y,angle,k=1){
 c.save();c.translate(x,y);c.rotate(angle);c.scale(k,k);
 path(c,'M0 -12 8 9 0 6 -8 9Z',blue,ink,4);
 path(c,'M0 -12 8 9 0 6 -8 9Z',blue,paper,2);c.restore();
}
function fugitive(c,x,y,r,time){
 const pulse=time*1.25%1;
 dot(c,x,y,r+2+pulse*8,r+2+pulse*8,null,'#ff4836'+Math.round(255*(1-pulse)).toString(16).padStart(2,'0'),2.3);
 dot(c,x,y,r+2,r+2,ink);dot(c,x,y,r+.8,r+.8,paper);
 dot(c,x,y,r-1,r-1,red);dot(c,x,y,r*.28,r*.28,paper);
}
const land={A:'#b7cce9',B:'#adddbf',C:'#ffd2a3',D:'#d5c1e7',E:'#a6d7d5'};
let atlas;
function chart(){
 if(atlas)return atlas;
 const el=document.createElement('canvas');el.width=1200;el.height=1500;
 const c=el.getContext('2d');c.scale(.25,.25);
 c.lineJoin='round';c.lineCap='round';
 for(const [key,d] of Object.entries(DISTRICTS)){
  c.fillStyle=land[key];c.fillRect(d.x,d.y,d.w,d.h);
 }
 for(const b of CITY.blocks){
  if(b.kind==='edge')continue;
  const color=b.kind==='river'?'#499dca':b.kind==='park'?'#5cb586':b.kind==='market'?'#ec9b4f':b.kind==='station'?'#457ad1':b.kind==='yard'?'#9b82b5':b.kind==='school'?'#7dc69c':'#354f6324';
  box(c,b.x,b.y,b.w,b.h,b.radius??14,color);
  if(b.kind==='river'){
   for(let y=b.y+66;y<b.y+b.h;y+=95){
    c.fillStyle='#85cce1';
    for(let x=b.x+40+(y%3)*26;x<b.x+b.w-85;x+=208)c.fillRect(x,y,68,10);
   }
  }
 }
 for(const border of [true,false]){
  for(const e of CITY.edges){
   const w=e.lanes===1?30:e.lanes===2?54:e.lanes===4?89:127;
   c.strokeStyle=border?'#667d99':e.kind==='tunnel'?'#425675':e.lanes===1?'#eef5f4':e.lanes>=4?'#ffe7a3':'#fffef6';
   c.lineWidth=w+(border?15:0);
   c.beginPath();c.moveTo(e.x1,e.y1);c.lineTo(e.x2,e.y2);c.stroke();
  }
 }
 for(const e of CITY.edges)if(e.kind==='tunnel'){
  c.save();c.setLineDash([36,32]);c.strokeStyle=paper;c.lineWidth=17;
  c.beginPath();c.moveTo(e.x1,e.y1);c.lineTo(e.x2,e.y2);c.stroke();c.restore();
 }
 dot(c,CITY.roundabout.x,CITY.roundabout.y,112,112,'#ffe7a3','#667d99',12);
 dot(c,CITY.roundabout.x,CITY.roundabout.y,52,52,'#479961');
 c.save();c.lineWidth=9;c.setLineDash([28,34]);c.strokeStyle='#18375fa0';
 c.beginPath();c.moveTo(2400,0);c.lineTo(2400,3900);
 for(const y of [2070,3900]){c.moveTo(0,y);c.lineTo(4800,y);}
 c.stroke();c.restore();
 atlas=el;return atlas;
}
function localMap(c,g){
 const p=g.player,t=g.target;
 const x=339,y=51,r=40,k=clamp(42/Math.max(1,Math.hypot(t.x-p.x,t.y-p.y)),.034,.087);
 c.save();c.translate(x,y);
 dot(c,0,1,r+4,r+4,night);dot(c,0,0,r+1,r+1,'#70afc6',paper,2);
 c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.clip();
 c.drawImage(chart(),-p.x*k,-p.y*k,CITY.w*k,CITY.h*k);
 const dx=(t.x-p.x)*k,dy=(t.y-p.y)*k,f=Math.min(1,27/Math.max(1,Math.hypot(dx,dy)));
 if(g.hp>0)fugitive(c,dx*f,dy*f,5.1,g.elapsed);
 shield(c,0,0,p.angle,.73);
 c.restore();
 dot(c,x,y-r,7,7,night);text(c,'N',x,y-r+.5,9);
}
const signage={
 station:'경찰서',bank:'은행',school:'학교',market:'시장',factory:'공장',yard:'부두',mall:'쇼핑몰',park:'공원'
};
function fullMap(c,g){
 const k=.069,ox=(390-CITY.w*k)/2,oy=42;
 const t=g.target,p=g.player;
 c.save();c.fillStyle='#0b223bd9';c.fillRect(-4,-4,398,508);
 box(c,ox-5,oy-5,CITY.w*k+10,CITY.h*k+10,10,paper);
 c.save();c.translate(ox,oy);
 box(c,0,0,CITY.w*k,CITY.h*k,6,paper);c.clip();
 c.drawImage(chart(),0,0,CITY.w*k,CITY.h*k);
 for(const [key,d] of Object.entries(DISTRICTS)){
  const x=d.x*k+5,y=d.y*k+5;
  box(c,x,y,69,19,6,night);text(c,key+' '+d.name,x+34.5,y+10,12);
 }
 const shown=new Set();
 for(const m of CITY.landmarks){
  if(!signage[m.kind]||shown.has(m.kind)||m.kind==='park'&&m.name!=='호수공원'||m.kind==='market'&&m.name!=='야시장'||m.kind==='yard'&&m.name!=='부두')continue;
  shown.add(m.kind);
  const w=signage[m.kind].length*11+7;
  const x=clamp(m.x*k,w/2+1,CITY.w*k-w/2-1),y=m.y*k;
  box(c,x-w/2,y-7,w,15,4,'#fffef0f0','#304c6275',.75);
  text(c,signage[m.kind],x,y+.5,10.8,ink);
 }
 text(c,'강 변 대 교',201,316,10,'#eefbff');
 if(g.hp>0)fugitive(c,t.x*k,t.y*k,8,g.elapsed);
 shield(c,p.x*k,p.y*k,p.angle);
 c.restore();
 text(c,'도시 지도',ox,20,17,paper,'left');
 text(c,'▲ 북',ox+CITY.w*k,20,12,paper,'right');
 shield(c,ox+6,480,0,.65);text(c,'경찰차',ox+21,480,13,paper,'left');
 fugitive(c,ox+83,480,5,g.elapsed);text(c,'도주 차량',ox+96,480,13,paper,'left');
 text(c,'지도 버튼으로 닫기',ox+CITY.w*k,480,12,mint,'right');
 c.restore();
}
function dispatch(c,g){
 const i=clamp(g.wave,0,4),p=g.target;
 const zone=g.radioZone??zoneAt(p.x,p.y);
 const d=DISTRICTS[zone]??DISTRICTS.A;
 const fade=Math.min(1,g.radioLeft*4);
 c.save();c.globalAlpha=fade;c.translate(120,427+(1-fade)*32);
 box(c,0,0,258,62,12,night,'#b9dee8',1.35);
 box(c,9,8,51,18,5,'#d74750');text(c,'긴급 무전',34.5,17.5,10.5);
 for(let j=0;j<6;j++){
  const h=2+Math.abs(Math.sin(g.elapsed*11+j*5))*10;
  box(c,68+4*j,17-h/2,2,h,1,mint);
 }
 text(c,(i+1)+'/5',101,17,12,mint,'left');
 text(c,zone+'구역 '+d.name,204,17,12,paper,'right');
 text(c,targets[i]+' 도주 중',10,42,15,paper,'left');
 c.translate(228,31);c.rotate(.28);c.drawImage(carSprite(p),-15,-25,30,50);c.restore();
}
function speedometer(c,g){
 const turbo=g.boost>0,reverse=g.player.speed< -1;
 const speed=Math.round(Math.abs(g.player.speed||0)/4.4);
 c.save();c.translate(11,450);
 box(c,0,0,94,39,10,night,turbo?mint:'#ffffff82',1.3);
 text(c,(reverse?'R ':'')+speed,49,15,reverse?17:21,turbo?mint:paper,'right',800);
 text(c,'km/h',54,17,11,'#c9e3e9','left');
 for(let j=0;j<12;j++)box(c,9+j*6.45,29,4.9,4,1.3,speed>j*10?turbo?mint:j>=9?'#ffb03b':'#6acfff':'#405970');
 if(turbo){
  box(c,0,-23,94,20,6,'#0c4358ed');
  text(c,'터보 '+g.boost.toFixed(1)+'초',47,-13,12,mint);
 }
 c.restore();
}
// The same north-up projection is used for clues, coins and the pursuit HUD.
export function viewport(v,cam){
 return {x:195+(v.x-cam.x)*cam.zoom,y:250+(v.y-cam.y)*cam.zoom};
}
function targetHud(c,g,cam){
 const t=g.target,s=viewport(t,cam),origin=viewport(g.player,cam);
 const low=s.x>276?106:s.x<143&&g.radioLeft<=0?54:18;
 const high=s.x<122?(g.boost||g.radioLeft>0&&s.x>90?412:436):g.radioLeft>0?412:483;
 const hidden=s.x<10||s.x>380||s.y<low-12||s.y>high+8;
 if(hidden){
  const dx=s.x-origin.x,dy=s.y-origin.y,len=Math.max(1,Math.hypot(dx,dy));
  const top=26;
  const ratio=Math.min((dx>0?365-origin.x:origin.x-25)/Math.max(Math.abs(dx),.0001),(dy>0?466-origin.y:origin.y-top)/Math.max(Math.abs(dy),.0001),1);
  let x=clamp(origin.x+dx*ratio,25,365),y=clamp(origin.y+dy*ratio,top,466);
  if(x>274&&y<115)y=115;
  if(x<154&&y<60&&!g.radioLeft)y=60;
  if(g.radioLeft>0&&y>403&&x>104)y=403;
  if(x<123)y=Math.min(y,g.boost?403:427);
  c.save();c.translate(x,y);c.rotate(Math.atan2(dx,-dy));
  const size=clamp(len/500,.87,1);
  c.scale(size,size);path(c,'M0 -17 14 10 0 5 -14 10Z',red,ink,5);path(c,'M0 -17 14 10 0 5 -14 10Z',red,paper,2.3);
  c.restore();
  return;
 }
 const w=13*g.maxHp+6,x=clamp(s.x,w/2+3,387-w/2);
 const space=(Math.abs(Math.cos(t.angle))*t.h+Math.abs(Math.sin(t.angle))*t.w)*cam.zoom*.5+14;
 const blocked=g.blockTime||g.pin?.time||0;
 const extra=blocked>.08?23:0;
 const below=s.y-space-extra<low||
  (s.y-origin.y>Math.max(15,Math.abs(s.x-origin.x)*.65)&&s.y+space+extra<=high);
 const y=clamp(s.y+(below?space:-space),low,high);
 c.save();c.translate(x,y);
 box(c,-w/2,-8,w,16,5,ink,paper,1.25);
 for(let i=0;i<g.maxHp;i++){
  const x=-w/2+4+i*13;
  box(c,x,-4.5,11,9,2,i>=g.hp?'#4d647c':g.invincible>0?'#c9def4':'#ff504c');
  if(i<g.hp)box(c,x+1,-3.5,9,1.6,1,'#ffffff7c');
 }
 path(c,below?'M-6 -8 0 -15 6 -8Z':'M-6 8 0 15 6 8Z',red,ink,1.4);
 if(blocked>.08){
  const label=below?21:-21;
  box(c,-34,label-9,68,18,4,night);
  text(c,'차단 '+Math.min(2,blocked).toFixed(1)+'초',0,label,11);
  box(c,-31,label+6,62*Math.min(1,blocked/2),2,1,mint);
 }
 c.restore();
}
export function drawDispatch(c,g,cam){
 c.save();c.lineJoin='round';c.lineCap='round';
 if(g.mapOpen){fullMap(c,g);c.restore();return;}
 if(g.phase==='arrest'||g.captured===5){
  const n=g.captured;
  box(c,82,35,226,47,13,night,'#bad8ea',1.6);
  text(c,n===5?'도주 차량 5대 검거 완료':n+'번째 차량 검거 성공',195,59,17,paper);
 }else{
  localMap(c,g);
  speedometer(c,g);
  if(g.radioLeft>0)dispatch(c,g);
  else{
   const zone=zoneAt(g.target.x,g.target.y);
   box(c,10,10,126,28,8,night);
   dot(c,23,24,4,4,red,paper,1);
   text(c,zone+'  '+targets[clamp(g.wave,0,4)],33,24.5,12,paper,'left');
  }
  if(g.hp)targetHud(c,g,cam);
 }
 c.restore();
}
