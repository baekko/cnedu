import {beginScene} from './layout.js';
import {clamp} from './field-base.js';
import {drawClueCard} from './clue-card-art.js';
import {RELAY,HORSE_X,FINISH,SWAP_TIME} from './relay-core.js';
import {drawRelayHorse,drawRelayRider} from './relay-horse.js';
import {drawRelayScene} from './relay-scene.js';
import {box,oval,label,star,log,branch,warrant,depot,clerk} from './relay-props.js';

const ground=386;
const smooth=u=>u*u*(3-2*u);
const badges=['들판','산길','강변','한양'];
const roadX=distance=>26+338*distance/FINISH;

export async function loadRelayAssets(character){
  const key=character.id+'-idle.webp',image=new Image();
  image.src=new URL('../assets/hero-v153/'+key,import.meta.url).href;
  await image.decode();
  return {[key]:image};
}

function showRoad(c,g){
  const y=458;
  box(c,10,y-16,370,46,16,'#fff9e6dc');
  box(c,25,y-2,340,4,2,'#d4b691');
  box(c,25,y-2,Math.max(1,roadX(g.distance)-25),4,2,'#148584');
  for(let i=0;i<=4;i++){
    const x=roadX(RELAY.boundaries[i]);
    const passed=g.distance>=RELAY.boundaries[i];
    oval(c,x,y,5.8,5.8,passed?'#166662':'#996447');
    oval(c,x,y,3.5,3.5,passed?'#b9f7e7':'#ffefc9');
    if(i===4)break;
    label(c,badges[i],(x+roadX(RELAY.boundaries[i+1]))*.5,y+16,12,i===g.room?'#086366':'#88603e');
  }
  const x=roadX(g.distance);
  oval(c,x,y,7.8,7.8,'#fffde7');oval(c,x,y,6,6,'#cf452e');oval(c,x-1,y-1,2,2,'#ffcea4');
}
function caption(c,text,y,fill='#273750ee',fg='#fff8e9',size=15){
  c.save();
  c.font='800 '+size+'px "Noto Sans KR", "Malgun Gothic", sans-serif';
  const w=c.measureText(text).width+32;
  box(c,195-w/2,y-17,w,34,14,fill);label(c,text,195,y+1,size,fg);
  c.restore();
}

function trail(c,g){
  if(g.height>12||g.phase==='arriving'||g.ended)return;
  for(let i=0;i<7;i++){
    const u=(g.distance/88+i*.143)%1;
    c.globalAlpha=.65*(1-u);
    oval(c,HORSE_X-19-u*79,ground-5-12*u+Math.cos(i*3)*4,3+u*8,2+u*5,'#fff3bc');
  }
  c.globalAlpha=1;
}
function paintHorses(c,g,character,images){
  const t=g.elapsed,px=HORSE_X;
  const base={images,character,phase:g.stride,coat:g.coat,x:px,y:ground};
  const station=g.station;
  if(g.transfer){
    const {age,offset,from,to,startHeight}=g.transfer;
    const u=clamp(age/SWAP_TIME,0,1);
    const oldX=px-162*u,newX=px+offset*(1-u),newY=ground-14*(1-u);
    oval(c,newX,newY,45,5,'#5f371942');
    drawRelayHorse(c,{...base,coat:to,x:newX,y:newY,rider:false,phase:g.stride+.38*(1-u)});
    oval(c,oldX,ground,41,5,'#5f371940');
    drawRelayHorse(c,{...base,coat:from,rider:false,x:oldX});
    const lift=4*u*(1-u);
    drawRelayRider(c,{...base,x:px+offset*.74*lift,y:ground-82*lift-startHeight*(1-u),jump:lift});
    return;
  }
  if(station && !station.used) {
    const dx=station.x-g.distance;
    if(dx<365){
      const x=px+112+.56*dx-Math.max(0,-106-dx),y=ground-14;
      oval(c,x,y,42,5,'#50363142');
      drawRelayHorse(c,{...base,x,y,coat:station.room+1,rider:false,phase:g.stride*.45,idle:dx>156});
      if(g.inStation){
        const fy=y-86+Math.sin(t*9)*3;
        c.fillStyle='#1367a5';c.beginPath();c.moveTo(x-9,fy);c.lineTo(x+9,fy);c.lineTo(x,fy+10);c.closePath();
        c.strokeStyle='#f6fcff';c.lineWidth=3;c.stroke();c.fill();
        star(c,x+30,fy+9,6,'white');
      }
    }
  }
  const atRest=g.phase==='arriving'||g.ended||g.elapsed===0;
  const gap=g.obstacles.some(o=>o.type==='gap' && Math.abs(o.x-g.distance)<o.half);
  if(!gap)oval(c,px,ground,44-11*g.heightRatio,6-2*g.heightRatio,'#57351c47');
  trail(c,g);
  c.save();
  if(g.hitLeft>0) c.translate(Math.sin(55*g.hitLeft)*3*g.hitLeft,0);
  drawRelayHorse(c,{...base,y:ground-g.height,jump:g.heightRatio,duck:g.duck,idle:atRest,phase:atRest?t*.45:g.stride});
  c.restore();
}
function effects(c,g){
  for(const e of g.effects){
    const a=e.age;
    c.save();
    if(e.type==='card'){
      c.globalAlpha=clamp((1-a)*2,0,1);
      drawClueCard(c,e.x,e.y-12-a*56,26,34);
      for(let i=0;i<8;i++){
        const angle=i*Math.PI/4;
        star(c,e.x+Math.cos(angle)*(18+38*a),e.y-20+Math.sin(angle)*(18+38*a)-26*a,5*(1-a),'#fff5a2');
      }
    }else if(e.type==='hit'){
      c.globalAlpha=clamp((.7-a)*2,0,1);
      const x=HORSE_X+9,y=ground-100-g.height-36*a;
      box(c,x-20,y-12,40,24,10,'#b93c33');label(c,'−16',x,y+1,14,'white');
      for(let i=0;i<6;i++)star(c,HORSE_X+42+45*a*Math.cos(i*2.4),ground-41-65*a*Math.sin(i*.6),5-a*4,'#fff1ab');
    }else if(e.type==='carrot'){
      c.globalAlpha=clamp(2-2*a,0,1);
      label(c,'+'+e.amount,HORSE_X,ground-101-40*a,17,'#115a49');
    }
    c.restore();
  }
}
function obstacle(c,o,x,t,g){
  if(o.type==='log')log(c,x,ground);
  if(o.type==='branch')branch(c,x,ground,t,o.room);
  if(o.reward&&!o.hit&&!o.passed)warrant(c,x,ground-(o.type==='branch'?38:103),t);
}
function instructions(c,g){
  if(g.phase==='arriving'||g.ended){
    caption(c,g.delivered?'한양에 도착했어요!':'말의 체력이 다했어요.',85);
    return;
  }
  if(g.transfer){
    caption(c,'말을 갈아타고 있어요',82,'#1d688e');
    return;
  }
  if(g.inStation) {
    caption(c,'점프  ·  말 갈아타기',82,'#12659e','#fff',17);
    return;
  }
  if(g.station&&!g.station.used&&g.station.x-g.distance>106&&g.station.x-g.distance<310){
    caption(c,'곧 역참에 도착해요',82);
    return;
  }
  if(g.messageLeft>0)caption(c,g.message,82,'#285a51ed');
  else if(g.stamina<25&&g.flashes>0&&g.elapsed>0)caption(c,'당근으로 말의 체력을 회복하세요.',82,'#863d29e8');
  if(g.room===0){
    const next=g.nextObstacle;
    if(next && next.x-g.distance<(next.type==='log'?152:195) && next.x-g.distance>40 && next.x<900 && !next.hit){
      const x=clamp(HORSE_X+next.x-g.distance,48,343);
      const y=ground-201;
      box(c,x-33,y-13,66,26,10,'#273750ed');
      label(c,next.type==='log'?'점프':'숙이기',x,y+1,14,'#fff9df');
    }
  }
}
export class RelayRenderer{
  constructor(canvas,images){
    this.ctx=canvas.getContext('2d');this.images=images;
  }
  briefing(c,character,t){
    const elapsed=t%3.25,u=clamp((elapsed-.87)/1.38,0,1),v=4*u*(1-u);
    c.save();
    c.lineCap=c.lineJoin='round';
    oval(c,88,102,42,4,'#7d53482b');
    const x=88+Math.min(71,Math.max(-71,(1.56-elapsed)*105));
    if(elapsed<2.9){
      c.save();c.globalAlpha=clamp(Math.min(elapsed,2.9-elapsed)*3,0,1);c.translate(x,101);c.scale(.74,.74);log(c,0,0);c.restore();
    }
    c.translate(88,102-38*v);c.scale(.74,.74);
    drawRelayHorse(c,{images:this.images,character,phase:t*1.8,coat:0,jump:v});
    c.restore();
  }
  drawWaiting(game,character){this.draw(game,character);}
  draw(g,character){
    const c=this.ctx;
    c.save();beginScene(c);c.translate(0,170);
    c.beginPath();c.rect(0,0,390,500);c.clip();
    c.lineJoin=c.lineCap='round';
    const xAt=x=>HORSE_X+x-g.distance;
    const gaps=[];
    for(const o of g.obstacles)if(o.type==='gap' && Math.abs(xAt(o.x)-195)<450){
      gaps.push({left:xAt(o.x)-o.half,right:xAt(o.x)+o.half});
    }
    drawRelayScene(c,{distance:g.distance,room:g.room,time:g.elapsed,ground,gaps});
    const progress=RELAY.boundaries[g.room+1]-g.distance;
    if(g.room<3 && progress<68){
      c.save();c.globalAlpha=smooth(1-progress/68);
      drawRelayScene(c,{distance:g.distance,room:g.room+1,time:g.elapsed,ground,gaps});c.restore();
    }
    for(const s of g.stations){
      const x=xAt(s.x)+75;
      if(x>=-145&&x<535)depot(c,x,ground,false,g.elapsed);
    }
    if(g.distance>FINISH-325){
      const x=xAt(FINISH)+126;
      depot(c,x+19,ground,true,g.elapsed);
      const deliver=g.delivered?clamp(1-g.finishLeft/1.35,0,1):0;
      clerk(c,x,ground,Math.sin(Math.PI*clamp((deliver-.61)*2.56,0,1)));
      if(deliver>0) {
        const u=smooth(clamp(deliver/.6,0,1));
        c.save();c.translate(HORSE_X+24+u*80,ground-52+u*28-226*u*(1-u));
        c.scale(.85-.26*u,.85-.26*u);warrant(c,0,0,g.elapsed);c.restore();
        if(u>=1)star(c,x-32,ground-48,6+2*Math.sin(g.elapsed*9),'#fffec7');
      }
    }
    for(const o of g.obstacles){
      const x=xAt(o.x);
      if(x>460)break;
      if(x>-125)obstacle(c,o,x,g.elapsed,g);
    }
    paintHorses(c,g,character,this.images);
    effects(c,g);
    showRoad(c,g);
    instructions(c,g);
    c.restore();
  }
}
