import {drawExplorer} from './heroes.js?v=155';
import {shadow} from './wuxia-art.js';

const castRows={haru:0,doyun:1,narin:2,soi:3};
// Two wings and the former master of the hall leave a clear path to the summit.
const masters=[
  {id:'mukcheon',row:8,x:195,y:306,size:81,face:1,beat:1.38},
  {id:'biryu',row:5,x:113,y:324,size:78,face:1,beat:1.62},
  {id:'seolha',row:7,x:276,y:324,size:78,face:-1,beat:1.62},
  {id:'hongyeon',row:4,x:50,y:355,size:89,face:1,beat:1.84},
  {id:'cheolsan',row:6,x:340,y:355,size:89,face:-1,beat:1.84},
];
const lights=[
  [63,230,6,'#cf615b'],[111,199,4,'#699e9f'],[171,209,5,'#d18d58'],
  [252,211,5,'#998bb5'],[319,229,7,'#9b6b9b'],
];
const limit=n=>Math.max(0,Math.min(1,n));
function travel(n){const u=limit(n);return u*u*(3-2*u);}

function lanterns(c,time){
  for(let i=0;i<lights.length;i++){
    const [startX,startY,size,color]=lights[i],age=time-1.9-i*.2;
    if(age<=0)continue;
    c.save();
    c.translate(startX+Math.sin(age*.68+i)*3+age*1.4,startY-age*(5+i*.35));
    c.rotate(Math.sin(age*.7+i)*.13);
    c.globalAlpha=Math.min(.92,age*1.3);
    c.fillStyle=color;c.strokeStyle='#7a5257';c.lineWidth=.65;
    c.beginPath();c.moveTo(-size,-size*.8);c.quadraticCurveTo(0,-size*1.35,size,-size*.8);
    c.lineTo(size*.64,size*.43);c.lineTo(-size*.64,size*.43);c.closePath();c.fill();c.stroke();
    c.fillStyle='#fff0b9';c.beginPath();c.ellipse(0,size*.4,size*.55,size*.13,0,0,Math.PI*2);c.fill();
    c.restore();
  }
}

function blossoms(c,time,near){
  const count=near?5:7;
  for(let i=0;i<count;i++){
    const n=near?i+7:i;
    const x=((n*101+time*(near?12:6))%445)-24;
    const y=((n*71+time*(near?16:8))%515)-8;
    c.save();c.translate(x+6*Math.sin(n+time*.8),y);
    c.rotate(time*.8+n);
    c.fillStyle=near?'#f6d7dc':'rgba(255,224,224,.68)';
    const size=(near?3.1:1.8)*(.7+.3*Math.abs(Math.sin(time+n)));
    c.beginPath();c.moveTo(-size,0);c.quadraticCurveTo(0,-size,size*.85,-size*.2);
    c.quadraticCurveTo(size*.3,size*.95,-size,0);c.fill();c.restore();
  }
}

function salute(c,atlas,row,x,y,size,face,age,beat){
  const pose=age<beat?0:age<beat+.42?1:age<beat+1.45?2:1;
  const breathe=age>beat+1.45?Math.sin((age-beat)*2.7)*.35:0;
  const k=size/192;
  c.save();c.translate(x,y+breathe);c.scale(face,1);
  c.drawImage(atlas,pose*192,row*192,192,192,-96*k,-180*k,size,size);
  c.restore();
}

// The already-loaded idle sheets also carry the ceremony through a slow connection.
function waitingMaster(c,images,m,time){
  const k=m.size/192;
  c.save();c.translate(m.x,m.y);c.scale(m.face,1);
  const bow=travel((time-m.beat)/.4)*(1-travel((time-m.beat-1.1)/.5));
  c.rotate(bow*.105);
  c.drawImage(images['rival-'+m.id],0,0,192,192,-96*k,-180*k,m.size,m.size);c.restore();
}

function ceremony(c,images,character,age){
  const art=images['summit-salute'];
  for(const m of masters){
    shadow(c,m.x,m.y,m.size*.16);
    if(art)salute(c,art,m.row,m.x,m.y,m.size,m.face,age,m.beat);
    else waitingMaster(c,images,m,age);
  }
  const walkEnd=1.36,arrival=travel(age/walkEnd);
  const y=457-44*arrival,x=195;
  // A back-facing walk enters the ring. The hero then turns to return the salute.
  const size=106+11*(1-arrival);
  shadow(c,x,y,size*.18);
  if(age<walkEnd||!art){
    const p={x,y,dir:age<walkEnd?'up':'down',moving:age<walkEnd,walk:age*1.7,hammerAge:99};
    drawExplorer(c,images,character,p,size/54);
  }else{
    salute(c,art,castRows[character.id]??0,x,y,size,1,age,2.35);
  }
}

function mountainSeal(c,x,y){
  c.save();c.translate(x,y);c.rotate(-.085);
  c.fillStyle='#a7494e';c.beginPath();c.roundRect(-10,-11,20,22,2);c.fill();
  c.strokeStyle='#ffdfb7';c.lineWidth=1.25;
  c.strokeRect(-7.5,-8.5,15,17);
  c.beginPath();c.moveTo(-5,4);c.lineTo(-1,-2);c.lineTo(1,1);
  c.lineTo(3,-3);c.lineTo(5,4);c.stroke();
  c.fillStyle='#ffdfb7';c.beginPath();c.arc(-3,-4,1.3,0,Math.PI*2);c.fill();
  c.restore();
}

function dedication(c,character,time){
  const title=travel((time-.45)/.85),line=travel((time-1.35)/.65);
  if(!title)return;
  c.save();c.globalAlpha=title;c.translate(0,4*(1-title));
  // A translucent wash lets the painting show through the lettering.
  const ink=c.createLinearGradient(0,0,0,143);
  ink.addColorStop(0,'rgba(255,234,218,.12)');ink.addColorStop(.48,'rgba(255,235,219,.67)');
  ink.addColorStop(.77,'rgba(255,235,219,.59)');ink.addColorStop(1,'rgba(255,236,220,0)');
  c.fillStyle=ink;c.fillRect(0,0,390,143);
  const titleText='무림을 평정하다';
  c.font='900 33px "Noto Serif CJK KR","AppleMyungjo",Batang,serif';
  c.textBaseline='middle';c.textAlign='left';
  const width=c.measureText(titleText).width,left=(390-width-28)/2;
  c.fillStyle='#342c40';c.shadowColor='rgba(255,241,223,.92)';c.shadowBlur=2;
  c.fillText(titleText,left,68);c.shadowBlur=0;mountainSeal(c,left+width+18,68);
  if(line){
    c.globalAlpha=line;c.fillStyle='#443b4a';c.textAlign='center';c.font='600 15px system-ui,sans-serif';
    c.fillText('다섯 고수가 '+(character.name||'탐험가')+'에게 예를 올렸다.',195,106,355);
  }
  c.restore();
}

export function paintWuxiaEnding(c,images,character,time){
  const age=Math.max(0,time);
  const painting=images['summit-dawn']||images.veranda;
  c.drawImage(painting,0,0,390,500);
  lanterns(c,age);blossoms(c,age,false);
  ceremony(c,images,character,age);
  blossoms(c,age,true);dedication(c,character,age);
  const fade=1-travel(age/.45);
  if(fade>0){c.fillStyle='rgba(41,35,54,'+(fade*.86)+')';c.fillRect(0,0,390,500);}
}
