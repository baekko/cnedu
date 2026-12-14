import {beginScene} from './layout.js';
import {clamp} from './field-base.js';
import {drawClueCard} from './clue-card-art.js';
import {RELAY,HORSE_X,FINISH,HANDOFF,HORSE_SPACING,DEPARTURE,separation} from './relay-core.js';
import {drawRelayHorse,STRIDE} from './relay-horse.js';
import {drawHandoff} from './relay-dismount.js';
import {drawHazard} from './relay-hazards.js';
import {drawStation} from './relay-stop.js';
import {drawRelayScene} from './relay-scene.js';
import {box,oval,label,star,warrant,clerk} from './relay-props.js';

const ground=386;
const smooth=u=>u*u*(3-2*u);
const badges=['들판','산길','강변','한양'];
const roadX=distance=>26+338*distance/FINISH;

export async function loadRelayAssets(character){
  const key=character.id+'-idle.webp';
  const entries=[
    [key,'hero-v153/'+key],['morning','relay/morning.webp'],
    ['evening','relay/evening.webp'],['gate','relay/hanyang-gate.webp']
  ];
  const {gate,evening,...images}=Object.fromEntries(await Promise.all(entries.map(async ([id,path])=>{
    const image=new Image();
    image.src=new URL('../assets/'+path,import.meta.url).href;
    await image.decode();
    return [id,image];
  })));
  // The river and Hanyang share an atlas. Composite the gate once at native resolution.
  const atlas=document.createElement('canvas');
  atlas.width=evening.naturalWidth;
  atlas.height=evening.naturalHeight;
  const ctx=atlas.getContext('2d');
  ctx.drawImage(evening,0,0);
  ctx.drawImage(gate,724,893);
  images.evening=atlas;
  return images;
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

function trail(c,g,x,pace){
  if(g.height>12||pace<.15)return;
  c.save();
  for(let i=0;i<7;i++){
    const u=(g.distance/77+i*.143)%1;
    c.globalAlpha=.51*pace*(1-u);
    oval(c,x-18-u*73,ground-3-12*u+Math.cos(i*3)*3,2+u*7,1+u*5,'#fff0c4');
  }
  if(g.landingLeft>0){
    const u=1-g.landingLeft/.16;
    c.globalAlpha=.7*(1-u);
    for(let i=0;i<5;i++)oval(c,x+28-(i*4+19)*u,ground-(3+2*i)*u,3+5*u,1+3*u,'#ffe5ae');
  }
  c.restore();
}
// Keep both saddles in frame as the courier walks between them. Recenter
// progressively while the fresh horse accelerates away from the station.
function lead(g){
  const s=g.stations.find(s=>s.used&&g.distance>=s.x&&g.distance<s.x+HORSE_SPACING+200);
  if(!s)return 0;
  const dx=g.distance-s.x;
  return .7*Math.min(dx,HORSE_SPACING)*(1-smooth(clamp((dx-HORSE_SPACING)/200,0,1)));
}
function paintHorses(c,g,character,images,px){
  const t=g.elapsed,f=g.transfer;
  const phaseAt=d=>g.landedAt==null?d/STRIDE:.335+(d-g.landedAt)/STRIDE;
  const base={images,character,phase:phaseAt(g.distance),coat:g.coat,x:px,y:ground};
  const rest=(x,coat,phase,y=ground)=>{
    if(x<-65||x>455)return;
    oval(c,x,y,42,5,'#4c273744');
    drawRelayHorse(c,{...base,x,y,coat,rider:false,phase,idle:true});
  };
  let pace=g.phase==='arriving'||g.ended||g.elapsed===0?0:1;
  for(const s of g.stations){
    if(s===g.station&&f)continue;
    const dx=s.x-g.distance;
    if(s.used){
      rest(px+dx,s.oldCoat,phaseAt(s.x));
    }else{
      const x=px+dx+HORSE_SPACING;
      const clearance=s.missed?14*smooth(clamp((35-dx)/80,0,1)):0;
      rest(x,s.room+1,phaseAt(s.x+HORSE_SPACING),ground-clearance);
      if(g.inStation&&s===g.station){
        const fy=ground-84+Math.sin(t*9)*3;
        c.fillStyle='#126baa';c.beginPath();c.moveTo(x-9,fy);c.lineTo(x+9,fy);c.lineTo(x,fy+10);c.closePath();
        c.strokeStyle='#f6fcff';c.lineWidth=3;c.stroke();c.fill();
        star(c,x+25,fy+6,6,'white');
      }
    }
  }
  if(f){
    const at=t=>phaseAt(f.stop+t);
    const leftX=px+f.stop-g.distance,age=f.age-f.brake;
    if(age<HANDOFF)rest(leftX+HORSE_SPACING,f.to,at(HORSE_SPACING));
    if(age>=0)rest(leftX,f.from,at(0));
    if(age>=0&&age<HANDOFF){
      drawHandoff(c,{leftX,y:ground,t:age,images,character,phase:at(0),nextPhase:at(HORSE_SPACING)});
      return;
    }
    pace=age<0?smooth(1-f.age/f.brake):smooth(clamp((age-HANDOFF)/DEPARTURE,0,1));
  }
  const gap=g.obstacles.some(o=>o.type==='gap'&&Math.abs(o.x-g.distance)<o.half);
  if(!gap)oval(c,px,ground,44-11*g.heightRatio,6-2*g.heightRatio,'#57351c47');
  trail(c,g,px,pace);
  c.save();
  if(g.hitLeft>0)c.translate(Math.sin(55*g.hitLeft)*3*g.hitLeft,0);
  drawRelayHorse(c,{...base,y:ground-g.height,pace,duck:g.riderDuck,jump:g.heightRatio,
    flight:g.flight,landing:g.landingLeft/.16});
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
      box(c,x-20,y-12,40,24,10,'#b93c33');label(c,'−18',x,y+1,14,'white');
      for(let i=0;i<6;i++)star(c,HORSE_X+42+45*a*Math.cos(i*2.4),ground-41-65*a*Math.sin(i*.6),5-a*4,'#fff1ab');
    }else if(e.type==='carrot'){
      c.globalAlpha=clamp(2-2*a,0,1);
      label(c,'+'+e.amount,HORSE_X,ground-101-40*a,17,'#115a49');
    }
    c.restore();
  }
}

function obstacle(c,o,x,t,g){
  if(o.type!=='gap'){
    const art=o.type==='boulder'?{...o,roll:-g.distance*(o.relative-1)/o.half}:o;
    drawHazard(c,art,x,ground,t);
  }
  if(o.reward&&!o.hit&&!o.passed)warrant(c,x,ground-(o.low?36:o.high?116:102),t);
}
function instructions(c,g){
  if(g.phase==='arriving'||g.ended){
    caption(c,g.delivered?'한양에 도착했어요!':'말의 체력이 다했어요.',82);
    return;
  }
  if(g.transfer)return;
  if(g.inStation){
    caption(c,'지금 교대하세요!',82,'#12659e','#fff',16);
    return;
  }
  if(g.approaching){
    caption(c,'곧 역참에 도착해요',82);
    return;
  }
  if(g.messageLeft>0)caption(c,g.message,82,'#285a51ed');
  else if(g.stamina<25&&g.flashes>0&&g.elapsed>0)caption(c,'당근으로 말의 체력을 회복하세요.',82,'#863d29e8');
  const o=g.nextObstacle;
  if(!o||o.hit)return;
  const d=separation(o,g.distance);
  if(d>263||d<38)return;
  const hint=o.high?'길게':o.pair?'짧게':o.x<900?(o.low?'숙이기':'점프'):'';
  if(hint){
    const x=clamp(HORSE_X+d,48,346),y=ground-207;
    const w=hint.length===3?64:51;
    box(c,x-w/2,y-13,w,26,10,'#273750ed');
    label(c,hint,x,y+1,14,'#fff9df');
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
      c.save();c.globalAlpha=clamp(Math.min(elapsed,2.9-elapsed)*3,0,1);c.translate(x,101);c.scale(.74,.74);drawHazard(c,{type:'log'},0,0,t);c.restore();
    }
    c.translate(88,102-38*v);c.scale(.74,.74);
    drawRelayHorse(c,{images:this.images,character,phase:t*1.8,coat:0,jump:v,flight:v>0?u:undefined});
    c.restore();
  }
  drawWaiting(game,character){this.draw(game,character);}
  draw(g,character){
    const c=this.ctx;
    c.save();beginScene(c);c.translate(0,170);
    c.beginPath();c.rect(0,0,390,500);c.clip();
    c.lineJoin=c.lineCap='round';

    const px=HORSE_X+lead(g);
    const xAt=x=>px+x-g.distance;
    const gaps=[];
    for(const o of g.obstacles)if(o.type==='gap'&&Math.abs(xAt(o.x)-195)<410){
      gaps.push({left:xAt(o.x)-o.half,right:xAt(o.x)+o.half});
    }
    const camera=g.distance-(px-HORSE_X);
    const room=g.room>0&&camera<RELAY.boundaries[g.room]?g.room-1:g.room;
    drawRelayScene(c,{images:this.images,distance:camera,room,time:g.elapsed,gaps});
    for(const s of g.stations){
      const x=xAt(s.x)+HORSE_SPACING/2;
      if(x>=-171&&x<561)drawStation(c,x,ground,g.elapsed);
    }
    if(g.distance>FINISH-325){
      const x=xAt(FINISH)+126;
      drawStation(c,x+19,ground,g.elapsed,true);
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
      const x=px+separation(o,g.distance);
      if(x>-142&&x<493)obstacle(c,o,x,g.elapsed,g);
    }
    paintHorses(c,g,character,this.images,px);
    effects(c,g);
    showRoad(c,g);
    instructions(c,g);
    c.restore();
  }
}
