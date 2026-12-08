import {AIRPORT_GUESTS, guestArt} from './airport-guests.js';
import {itemArt} from './airport-items.js';

export const AIRPORT_TUTORIAL = [
  {title:'손님의 단어 고르기', caption:'문장에서 단어 두 개를 눌러 뜻을 확인해요. 어떤 단어가 물건을 찾는 데 도움이 될까요?', duration:6},
  {title:'세 번째 단어 보기', caption:'후보가 여럿이면 아이템을 누르고 단어 하나를 더 골라요. 한 판에 3회 사용할 수 있어요.', duration:6},
  {title:'분실물 건네기', caption:'여덟 물건 중 하나를 눌러 자세히 살펴보고 건네세요. 손님 아홉 명에게 분실물을 돌려주세요.', duration:6},
];

const images = new Map();
const guest = AIRPORT_GUESTS.find(entry => entry.lang === 'en');
const shelf = [6, 0, 5, 3, 1, 7, 4, 2];
const paper = '#fff9e8', ink = '#253f45', jade = '#276e69', aqua = '#cee6d5';
const url = name => new URL('../assets/' + name, import.meta.url).href;
function image(key, source) {
  if (!images.has(key)) {
    const img = new Image();
    img.src = typeof source === 'function' ? 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(source()) : source;
    images.set(key, img);
  }
  const img = images.get(key);
  return img.complete && img.naturalWidth ? img : null;
}
function panel(c,x,y,w,h,color,radius=4) {
  c.fillStyle=color; c.beginPath(); c.roundRect(x,y,w,h,radius); c.fill();
}
function label(c,s,x,y,size,color,align='left',weight=650) {
  c.fillStyle=color; c.font=`${weight} ${size}px system-ui, sans-serif`;
  c.textAlign=align; c.textBaseline='middle'; c.fillText(s,x,y);
}
function item(c,index,x,y,size) {
  const img=image('case'+index,()=>itemArt('suitcase',index).replace('<svg ', '<svg width="64" height="64" '));
  if(img)c.drawImage(img,x,y,size,size);
}
export function drawAirportRoom(c,w,h) {
  if(!w||!h)return;
  const bg=image('room',url('airport/room.webp'));
  if(bg){
    const scale=Math.max(w/bg.naturalWidth,h/bg.naturalHeight);
    const sw=w/scale, sh=h/scale;
    c.drawImage(bg,(bg.naturalWidth-sw)/2,(bg.naturalHeight-sh)*.53,sw,sh,0,0,w,h);
  } else {
    c.fillStyle='#b8d7d6';c.fillRect(0,0,w,h*.64);
    c.fillStyle='#e8ddc4';c.fillRect(0,h*.64,w,h*.36);
  }
}
function pointer(c,start,end,t) {
  if(t<0||t>1.55)return;
  const p=Math.min(1,t/.7), s=p*p*(3-2*p);
  const x=start[0]+(end[0]-start[0])*s,y=start[1]+(end[1]-start[1])*s;
  c.save();c.translate(x,y);
  if(t>.65){c.strokeStyle=`rgba(34,111,99,${Math.max(0,1-(t-.65))})`;c.lineWidth=2;c.beginPath();c.arc(0,0,5+(t-.65)*20,0,Math.PI*2);c.stroke();}
  c.fillStyle='white';c.strokeStyle='#315151';c.lineWidth=1.8;c.lineJoin='round';
  c.beginPath(); c.moveTo(0,0);c.lineTo(4,18);c.lineTo(8,13);c.lineTo(14,19);c.lineTo(17,16);c.lineTo(11,10);c.lineTo(18,8);c.closePath();c.fill();c.stroke();c.restore();
}
const words=[['I','left','my','suitcase','at','the','gate.'], ['It’s','blue','with','wheels','and','a','star.']];
export function drawAirportTutorial(c,w,h,time,page,character) {
  c.save(); c.setTransform(w/390,0,0,h/500,0,0); c.clearRect(0,0,390,500);
  c.fillStyle='#dfd5bc';c.fillRect(0,0,390,500);drawAirportRoom(c,390,128);
  const t=time, exit=page===2 ? Math.max(0,t-4.1) : 0;
  const hero=image('hero:'+character.id,url(`hero-v153/${character.id}-idle.webp`));
  panel(c,163,91,65,7,'#ad846c',2);panel(c,167,98,58,20,'#bcaa96',1);
  if(hero){c.save();c.translate(255,0);c.scale(-1,1);c.drawImage(hero,512,0,256,256,-32,50,66,66);c.restore();}
  const visitor=image('visitor',()=>guestArt(guest));
  if(visitor)c.drawImage(visitor,109-Math.min(145,exit*80),56,44,60);
  if(page===2&&t>3.9)item(c,0,130-Math.min(145,exit*80),80,26);
  panel(c,10,127,370,143,paper,9);
  label(c,guest.name,22,145,14,ink);label(c,guest.country,75,145,12,'#667061');
  label(c,'영어',365,145,13,jade,'right');
  const first=page>0||t>=1.45,second=page>0||t>=3.65,third=page>1||(page===1&&t>=3.55);
  const pos={};
  words.forEach((row,i)=>{let x=24;for(const word of row){
    c.font='650 19px system-ui, sans-serif';const width=c.measureText(word).width;
    const y=173+28*i;pos[word]=[x+width/2,y];
    if((word==='suitcase'&&first)||(word==='blue'&&second)||(word==='star.'&&third))panel(c,x-2,y-13,width+5,26,aqua);
    label(c,word,x,y,19,ink);x+=width+8;
  }});
  const meanings=[first?'suitcase · 여행 가방':'',second?'blue · 파란색':'',third?'star · 별':''];
  meanings.forEach((s,i)=>{if(s){panel(c,20+i*120,222,112,19,'#e3eada');label(c,s,76+i*120,232,11,ink,'center');}});
  label(c,'무료 단어 '+(Number(first)+Number(second))+' / 2',24,255,12,ink);
  panel(c,289,245,79,19,page===1?'#d6c3dc':'#e9e5db',5);
  label(c,'단어권 × '+(third?2:3),328,255,12,ink,'center');
  panel(c,10,276,370,211,'#e5ece0',9);
  label(c,'분실물 보관대',22,292,14,ink);label(c,'물건을 눌러 살펴봐요',364,292,11,'#536a5f','right');
  for(const [i,index] of shelf.entries()){
    const x=16+(i%4)*90,y=306+Math.floor(i/4)*87;
    panel(c,x,y,85,81,'#b4b09c');panel(c,x+2,y+2,81,76,'#fbf5e6');
    item(c,index,x+10,y+6,66);
    label(c,String(i+1).padStart(2,'0'),x+76,y+71,10,'#6b796c','right');
  }
  if(page===2&&t>=1.25&&t<3.9){
    c.fillStyle='#344c464d';c.fillRect(0,0,390,500);
    panel(c,85,128,220,229,'#fffaf0',12);label(c,'02번 분실물',195,150,15,ink,'center');
    item(c,0,132,166,126);
    panel(c,96,307,90,34,'#e2ebe0',6);label(c,'돌려놓기',141,324,14,ink,'center');
    panel(c,194,307,97,34,jade,6);label(c,'건네기',242,324,15,'white','center');
  }
  if(page===0){pointer(c,[160,226],pos.suitcase,t-.7);pointer(c,pos.suitcase,pos.blue,t-2.9);}
  else if(page===1){pointer(c,[270,229],[330,254],t-.25);pointer(c,[330,254],pos['star.'],t-2.8);}
  else{pointer(c,[180,385],[148,343],t-.5);pointer(c,[186,278],[242,324],t-2.8);}
  c.restore();
}
