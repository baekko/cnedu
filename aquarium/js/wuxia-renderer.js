import {beginScene} from './layout.js';
import {drawExplorer} from './heroes.js?v=155';
import {loadPlayerActions, drawPlayerAction} from './player-actions.js';
import {drawClueCard} from './clue-card-art.js';
import {drawWuxiaBriefing} from './wuxia-briefing.js';
import {shadow, drawObstacle, drawResident, drawEvidence, questMarker, roofGap, strandedBank, ropeBetween} from './wuxia-art.js';

const paintings=['inn','stream','alley','roof','veranda','ridge','cast','entrance'];
const residents=new Set(['porter','save','innkeeper']);
const castRow={fan:0,blue:1,'blue-rival':1,roof:2};
const ground=397;
const sceneColor='#f1eada';

function loadImage(file){
  return new Promise((resolve,reject)=>{
    const img=new Image();
    img.onload=()=>resolve(img);
    img.onerror=()=>reject(new Error('무협 그림을 불러오지 못했어요. '+file));
    img.src=new URL('../assets/'+file,import.meta.url).href;
  });
}
export async function loadWuxiaAssets(character){
  const images={};
  const entries=paintings.map(key=>[key,'wuxia/'+key+'.webp']);
  for(const pose of ['idle','walk']){
    const file=character.id+'-'+pose+'.webp';
    entries.push([file,'hero-v153/'+file]);
  }
  await Promise.all([loadPlayerActions(images,character),...entries.map(async ([key,path])=>{
    images[key]=await loadImage(path);
  })]);
  return images;
}

function cast(c,atlas,id,pose,x,y,size,facing,lean=0){
  const ratio=size/190;
  c.save();c.translate(x,y);c.scale(facing,1);c.rotate(lean);
  c.drawImage(atlas,pose*218,castRow[id]*190,218,190,-109*ratio,-185*ratio,218*ratio,190*ratio);
  c.restore();
}
function roundedBox(c,x,y,w,h,r,fill){
  c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
}
function duelMeter(c,x,y,w,name,current,total,color,alignRight){
  roundedBox(c,x,y,w,43,8,'rgba(24,35,48,.88)');
  c.fillStyle='#fff3d9';c.textAlign=alignRight?'right':'left';c.textBaseline='middle';
  c.font='600 12px system-ui, sans-serif';c.fillText(name,alignRight?x+w-10:x+10,y+14,w-18);
  const width=(w-20-3*(total-1))/total;
  for(let i=0;i<total;i++){
    const nx=alignRight?x+w-10-(i+1)*width-i*3:x+10+i*(width+3);
    roundedBox(c,nx,y+27,width,6,2,i<current?color:'#5e6671');
  }
}
function duelAccent(c,x,y,facing,move,intensity,color){
  c.save();c.translate(x,y);c.scale(facing,1);c.globalAlpha=Math.max(.15,Math.min(1,intensity));
  c.strokeStyle=color;c.lineWidth=3;c.lineCap='round';c.beginPath();
  if(move==='sweep'){c.moveTo(8,-20);c.bezierCurveTo(35,-5,57,-8,73,-23);}
  else if(move==='overhead'){c.moveTo(6,-100);c.bezierCurveTo(55,-109,72,-65,58,-37);}
  else{c.moveTo(18,-70);c.bezierCurveTo(51,-48,59,-43,76,-50);}
  c.stroke();
  c.lineWidth=1.2;c.translate(3,5);c.globalAlpha*=.8;c.stroke();c.restore();
}
function windup(c,d,t){
  const side=d.enemyFacing||-1,range=d.move==='sweep'?99:78,motion=1-d.poseLeft;
  c.save();c.translate(d.enemyX,ground);c.scale(side,1);
  const g=c.createLinearGradient(0,0,range,0);g.addColorStop(0,'rgba(253,177,103,.03)');
  g.addColorStop(.74,'rgba(253,148,92,.26)');g.addColorStop(1,'rgba(255,207,131,.65)');
  c.fillStyle=g;c.beginPath();c.ellipse(range*.5,0,range*.52,7,0,0,Math.PI*2);c.fill();
  const tick=range*.78+Math.sin(t*6)*4;
  c.strokeStyle='rgba(255,222,157,.94)';c.lineWidth=2.2;c.beginPath();
  c.moveTo(tick-4,-3);c.lineTo(tick,0);c.lineTo(tick-4,3);c.stroke();
  c.restore();
  if(motion>.34)duelAccent(c,d.enemyX,ground,side,d.move,.34,'#ffdb9a');
}
function fighter(c,images,character,d,t){
  const face=d.heroFacing||1,pose=d.heroPose,air=d.heroHeight||0;
  const x=d.heroX,y=ground-air;
  if(d.boosted&&air>3){
    c.save();c.globalAlpha=.33;duelAccent(c,x,y+9,-face,'sweep',.9,'#8fe8f2');c.restore();
  }
  c.save();c.translate(x,y);
  if(pose==='hurt'){
    c.rotate(-face*.16);
    if(d.invulnerable>0&&Math.floor(t*14)%2)c.globalAlpha=.62;
  }else if(pose==='jump'||pose==='airAttack'){c.rotate(face*(pose==='airAttack'?.14:-.06));}
  const scale=2.05;
  if(['attack','airAttack','guard','hurt'].includes(pose)){
    c.scale(scale,scale);
    drawPlayerAction(c,images,character,{x:0,y:0,moving:false},'investigateRight',pose==='guard'||pose==='hurt'?1:0,face<0);
  }else{
    drawExplorer(c,images,character,{x:0,y:0,dir:face<0?'left':'right',moving:pose==='walk'||pose==='jump',walk:pose==='jump'?.12:t,hammerAge:99},scale,'flat');
  }
  c.restore();
  if(pose==='attack'||pose==='airAttack'){
    duelAccent(c,x,y,face,'rush',.75,'#f9e4a9');
    c.save();c.translate(x,y);c.scale(face,1);c.strokeStyle='#fffae4';c.lineWidth=2;c.beginPath();
    c.moveTo(28,-52);c.quadraticCurveTo(46,-47,60,-50);c.stroke();c.restore();
  }else if(pose==='guard'){
    c.save();c.translate(x,y);c.scale(face,1);
    c.strokeStyle='#abebe7';c.lineWidth=3;c.beginPath();c.moveTo(29,-74);c.quadraticCurveTo(49,-51,33,-30);c.stroke();c.restore();
  }
}
function opponent(c,images,d,t,rope){
  const state=d.enemyPose,id=d.enemyId,side=d.enemyFacing||-1;
  const pose=state==='strike'?2:state==='windup'||state==='recover'?1:0;
  const bob=state==='approach'?Math.sin(t*5)*1.6:state==='windup'?Math.sin(t*12)*.8:0;
  const lean=state==='hurt'?-.13:state==='strike'?.05:0;
  const air=id==='blue-rival'&&state==='strike'?8+Math.sin(Math.max(0,d.poseLeft)/.24*Math.PI)*12:0;
  c.save();
  if(state==='hurt'&&Math.floor(t*11)%2)c.globalAlpha=.81;
  cast(c,images.cast,id,pose,d.enemyX,ground+bob-air,110,side,lean);c.restore();
  if(state==='strike')duelAccent(c,d.enemyX,ground-air,side,d.move,1,id==='fan'?'#ffb983':id==='roof'?'#e4d3ef':'#a8e7ed');
  if(rope&&state==='hurt'&&d.poseLeft>.4){
    c.strokeStyle='#e3ba7d';c.lineWidth=2.4;
    for(let i=0;i<3;i++){c.beginPath();c.ellipse(d.enemyX,ground-45+i*6,20-i,5,-.15,0,Math.PI*2);c.stroke();}
  }
}

function fieldSpot(c,images,s,g,t,clean){
  const {x,y,id}=s;
  let head=27;
  if(residents.has(id)){
    if(id==='porter'||id==='save'){
      const p=g.phase==='rescuing'?g.rescueProgress:0;
      if(!clean)strandedBank(c,x,y,t);
      const sx=x-3+26*p,sy=y+2+p*7-Math.sin(p*Math.PI)*8;
      drawResident(c,'porter',sx,sy,t,.93,-.06+p*.08);
      if(g.phase==='rescuing'){
        ropeBetween(c,g.player.x,g.player.y-22,sx+4,sy-22,9*(1-p));
      }
    }else drawResident(c,'innkeeper',x,y,t,1.03);
    head=55;
  }else if(id in castRow){
    const drift=Math.sin(t*2+x)*.7;
    shadow(c,x,y,13);cast(c,images.cast,id,0,x,y+drift,60,-1);
    head=61;
  }else{
    drawEvidence(c,id,x,y,t);
    head=id==='fork'?43:id==='eaves'?32:id==='pack'?31:id==='gap'?19:22;
  }
  return head;
}
function field(c,images,g,character,t,clean){
  const room=g.room,p=g.player,cross=g.phase==='crossing'?g.crossing:null;
  if(room===2&&!clean)roofGap(c,cross,g.route,g.step,t);
  const layers=[];
  if(!clean)for(const a of g.currentChapter.objects){
    if(a.kind!=='gap')layers.push({y:a.y+a.h,paint:()=>drawObstacle(c,a)});
  }
  const spots=g.spots,markers=[];
  for(const s of spots){
    if(g.room===1){
      if(s.id==='blue-rival'&&(g.route!=='chase'||g.step<2))continue;
      if(s.id==='blue'&&g.route==='chase'&&g.step>=2)continue;
      if(s.id==='pack'&&(g.route!=='rescue'||s.done))continue;
    }
    if(clean&&(!s.active||s.id!==g.target?.id))continue;
    if(s.id==='inn-sign'&&s.done)continue;
    layers.push({y:s.y,paint:()=>{
      const height=fieldSpot(c,images,s,g,t,clean);
      if(s.active&&g.phase!=='rescuing'&&g.phase!=='crossing')markers.push([s.x,s.y-height,g.nearTarget&&g.target?.id===s.id]);
    }});
  }
  layers.push({y:p.y,paint:()=>{
    shadow(c,p.x,p.y,13);
    const h=cross?.height||0;
    if(cross?.route==='chase'&&h>5){
      c.save();c.globalAlpha=.25;
      drawExplorer(c,images,character,{...p,x:p.x-2,y:p.y-h+8,hammerAge:99},1);c.restore();
    }
    drawExplorer(c,images,character,{...p,y:p.y-h,hammerAge:99},1.05);
    if(g.carryingRope&&g.phase!=='rescuing'){
      c.lineWidth=1.6;c.strokeStyle='#f1c889';for(let i=0;i<2;i++){c.beginPath();c.ellipse(p.x+12,p.y-20,4.4+i,6.2+i,-.3,0,Math.PI*2);c.stroke();}
    }
  }});
  layers.sort((a,b)=>a.y-b.y);for(const item of layers)item.paint();
  for(const [x,y,near] of markers)questMarker(c,x,y,t,near);
}
export class WuxiaRenderer{
  constructor(canvas,images,options={}){
    this.canvas=canvas;this.ctx=canvas.getContext('2d');this.images=images;this.tutorial=!!options.tutorial;
  }
  briefing(c,character,t){
    drawWuxiaBriefing(c,this.images.entrance,(x,y,scale=1,dir='right',moving=false,walk=t)=>{
      drawExplorer(c,this.images,character,{x,y,dir,moving,walk,hammerAge:99},scale);
    },t);
  }
  drawWaiting(game,character){this.draw(game,character);}
  effect(){}
  draw(game,character){
    const c=this.ctx,t=game.elapsed||0,images=this.images;
    c.save();beginScene(c);c.translate(0,170);c.beginPath();c.rect(0,0,390,500);c.clip();
    c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
    const d=game.phase==='duel'?game.duel:null;
    if(this.tutorial){c.fillStyle=sceneColor;c.fillRect(0,0,390,500);}
    else{
      const bg=d?(d.enemyId==='fan'?'veranda':d.enemyId==='roof'?'ridge':'alley'):game.room===0?'inn':game.room===2?'roof':game.route==='chase'?'alley':'stream';
      c.drawImage(images[bg],0,0,390,500);
    }
    if(d){
      if(d.enemyPose==='windup')windup(c,d,t);
      shadow(c,d.heroX,ground,Math.max(10,23-d.heroHeight*.15));shadow(c,d.enemyX,ground,22);
      fighter(c,images,character,d,t);opponent(c,images,d,t,game.route==='rescue'&&game.flashes===0);
      duelMeter(c,12,12,143,character.name||'탐험가',d.hp,d.maxHp,'#8bd6ca',false);
      duelMeter(c,171,12,207,d.enemyName,d.enemyHp,d.enemyMaxHp,'#eea396',true);
    }else field(c,images,game,character,t,this.tutorial);
    for(const e of game.effects||[]){
      if(e.type!=='card')continue;
      c.save();c.globalAlpha=Math.min(1,Math.max(0,1.6-e.age*1.35));drawClueCard(c,e.x,e.y-35-e.age*30,18,24);c.restore();
    }
    c.restore();
  }
}
