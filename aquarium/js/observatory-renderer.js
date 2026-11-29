import {FieldRenderer,box,oval,text} from './field-renderer.js?v245';
import {beginScene} from './layout.js';
import {OBSERVATORY_LENS} from './observatory-core.js';

const TAU=2*Math.PI;
const WIDTH=390, HEIGHT=500;
const EYEPIECE={x:211,y:347.5};
const SPARKLES=[[102.5,53.5],[187.5,26.5],[263,52.5],[149,83.5],[254,109],[309,92],[136.5,120.5],[278.5,127.5],[214.5,157],[84,178.5],[325.5,188],[118,221.5]];
const ease=t=>{const p=Math.max(0,Math.min(1,t));return p*p*(3-2*p);};
const STAR_COLORS=[
 ['#f1fbff','174,223,255'],
 ['#fff6df','255,204,149'],
 ['#d9f9f5','134,222,211'],
];

function asset(path){
 return new Promise((resolve,reject)=>{
  const image=new Image();
  image.onload=()=>resolve(image);
  image.onerror=()=>reject(Error('천문대 그림을 불러오지 못했어요.'));
  image.src=new URL('../assets/'+path,import.meta.url).href;
 });
}
export async function loadObservatoryAssets(character){
 const [dome,hero,telescope,cosmos]=await Promise.all([
  asset('observatory/dome-v321.webp'),
  asset('hero-v153/'+character.id+'-idle.webp'),
  asset('observatory/telescope-object.webp'),
  asset('space/cosmos.webp'),
 ]);
 return {dome,hero,telescope,cosmos};
}

function disk(c,x,y,r,fill){
 c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
}
function ring(c,x,y,r,color,width=1){
 c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.arc(x,y,r,0,TAU);c.stroke();
}
function star(c,x,y,size,color,halo=0){
 const [core,rgb]=STAR_COLORS[color];
 if(halo){
  const glow=c.createRadialGradient(x,y,0,x,y,halo);
  glow.addColorStop(0,`rgba(${rgb},.67)`);
  glow.addColorStop(.28,`rgba(${rgb},.29)`);
  glow.addColorStop(1,`rgba(${rgb},0)`);
  disk(c,x,y,halo,glow);
 }
 disk(c,x,y,size,core);
}
function observer(c,hero,fromBehind,x,foot,size){
 const frame=fromBehind?1:3;
 c.drawImage(hero,frame*256,0,256,256,x-size/2,foot-size*245/256,size,size);
}
function figure(c,lines,project,color,width){
 c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.beginPath();
 for(const [[ax,ay],[bx,by]] of lines){
  const [x1,y1]=project(ax,ay),[x2,y2]=project(bx,by);
  c.moveTo(x1,y1);c.lineTo(x2,y2);
 }
 c.stroke();
}
function miniature(c,target){
 const points=target.lines.flat(),xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
 const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
 const scale=Math.min(69/Math.max(.001,right-left),37/Math.max(.001,bottom-top));
 const project=(x,y)=>[298+(x-(left+right)/2)*scale,37+(y-(top+bottom)/2)*scale];
 figure(c,target.lines,project,'#6c8f94',1.2);
 const seen=new Set();
 for(const point of points){
  const key=point.join(',');
  if(!seen.has(key)){seen.add(key);const [x,y]=project(...point);disk(c,x,y,1.7,'#436d73');}
 }
}

export class ObservatoryRenderer extends FieldRenderer{
 dome(c,time,fromBehind){
  c.drawImage(this.images.dome,0,0,WIDTH,HEIGHT);
  const x=EYEPIECE.x-14,foot=EYEPIECE.y+62.5;
  oval(c,x+2,foot+1,19,4.25,'#3c2a3175');
  observer(c,this.images.hero,fromBehind,x,foot,104);
  SPARKLES.forEach(([x,y],index)=>{
   const glow=.23+.48*(.5+.5*Math.sin(time*2.1+index*2.39))**3;
   c.globalAlpha=glow;
   disk(c,x,y,index%4===0?1.15:.7,'#f1f5ff');
  });
  c.globalAlpha=1;
 }
 briefing(c,_character,time){
  const {telescope,hero}=this.images;
  c.drawImage(telescope,84,19,84,84);
  const lean=ease((time%3)/.65);
  observer(c,hero,false,75+lean*3,97-lean*1.5,60);
 }
 draw(game){
  const c=this.c;
  beginScene(c);c.clearRect(0,0,WIDTH,844);c.save();c.translate(0,170);
  c.beginPath();c.rect(0,0,WIDTH,HEIGHT);c.clip();
  if(game.intro){
   const t=game.introProgress,travel=ease((t-.29)/.71),fade=ease((t-.49)/.51);
   c.save();
   c.translate(EYEPIECE.x+(OBSERVATORY_LENS.x-EYEPIECE.x)*travel,EYEPIECE.y+(OBSERVATORY_LENS.y-EYEPIECE.y)*travel);
   c.scale(1+3.15*travel,1+3.15*travel);
   c.translate(-EYEPIECE.x,-EYEPIECE.y);
   this.dome(c,t*2.1,t<.25);
   c.restore();
   if(fade>0){c.globalAlpha=fade;this.scope(c,game);c.globalAlpha=1;}
  }else this.scope(c,game);
  this.end(c,game,false);
 }
 scope(c,game){
  const {x,y,radius}=OBSERVATORY_LENS;
  const fill=c.createLinearGradient(0,0,WIDTH,HEIGHT);
  fill.addColorStop(0,'#203e43');fill.addColorStop(1,'#182d39');
  c.fillStyle=fill;c.fillRect(0,0,WIDTH,HEIGHT);
  disk(c,x,y,radius+11,'#060e1c');
  ring(c,x,y,radius+9,'#647574',1);
  ring(c,x,y,radius+5,'#3e585b',6);
  ring(c,x,y,radius+2,'#9daeb0',.9);
  this.sky(c,game);
  if(game.target){
   box(c,34,12,322,51,'#fff6e3',9);
   text(c,'목표 별자리',50,25,10,'#61786c','left');
   text(c,game.target.name,50,45,17,'#354f4a','left');
   miniature(c,game.target);
  }
 }
 sky(c,game){
  const {x,y,radius,worldRadius}=OBSERVATORY_LENS,scale=radius/worldRadius;
  const project=(a,b)=>[x+(a-game.camera.x)*scale,y+(b-game.camera.y)*scale];
  const opacity=c.globalAlpha;
  c.save();c.beginPath();c.arc(x,y,radius,0,TAU);c.clip();
  c.fillStyle='#081222';c.fillRect(x-radius,y-radius,2*radius,2*radius);
  const [skyX,skyY]=project(-1.47,-1.47);
  // Reuse the station's star field above Earth's horizon. Catalog stars remain at their chart coordinates.
  c.globalAlpha=opacity*.84;
  c.drawImage(this.images.cosmos,115,8,850,570,skyX,skyY,scale*2.94,scale*2.94);
  c.globalAlpha=opacity;
  const vignette=c.createRadialGradient(x,y,radius*.48,x,y,radius);
  vignette.addColorStop(0,'#09142600');vignette.addColorStop(1,'#060e1a9c');
  c.fillStyle=vignette;c.fillRect(x-radius,y-radius,2*radius,2*radius);
  const inside=(starX,starY)=>Math.hypot(starX-x,starY-y)<radius+5;
  const time=game.elapsed;
  for(const [ax,ay,magnitude] of game.chart.stars){
   const [starX,starY]=project(ax,ay);
   if(!inside(starX,starY))continue;
   const pulse=.5+.5*Math.sin(time*2.15+ax*97+ay*163);
   const size=Math.max(.43,1.62-magnitude*.225);
   c.globalAlpha=opacity*(.24+Math.max(0,6-magnitude)*.091+pulse*.13);
   star(c,starX,starY,size,Math.sin(ax*59+ay*83)>.63?1:0,magnitude<2.65?size*3.85:0);
  }
  c.globalAlpha=opacity;
  const landmarks=new Map();
  const recordedTargets=game.order.slice(0,game.banked.size);
  for(const target of game.chart.targets){
   if(Math.hypot(target.x-game.camera.x,target.y-game.camera.y)>worldRadius+.34)continue;
   const recorded=recordedTargets.includes(target);
   figure(c,target.lines,project,recorded?'#84d5c76c':'#779ccc3e',recorded?1.2:.95);
   for(const line of target.lines)for(const [ax,ay] of line){
    const key=ax+','+ay;
    if(recorded||!landmarks.has(key))landmarks.set(key,{ax,ay,recorded});
   }
  }
  for(const {ax,ay,recorded} of landmarks.values()){
   const [starX,starY]=project(ax,ay);
   if(!inside(starX,starY))continue;
   const pulse=(.5+.5*Math.sin(time*2.5+ax*79+ay*103))**2;
   const tint=recorded?2:Math.cos(ax*83-ay*32)>.52?1:0;
   c.globalAlpha=opacity*(.77+pulse*.22);
   star(c,starX,starY,1.24+pulse*.37,tint,4.8+pulse*2.5);
   if(pulse>.47){
    const gleam=2.6+pulse*2.4;
    c.strokeStyle=`rgba(${STAR_COLORS[tint][1]},${.26+pulse*.23})`;
    c.lineWidth=.62;c.beginPath();
    c.moveTo(starX-gleam*.63,starY);c.lineTo(starX+gleam*.63,starY);
    c.moveTo(starX,starY-gleam);c.lineTo(starX,starY+gleam);
    c.stroke();
   }
  }
  c.globalAlpha=opacity;
  for(const [tag,ax,ay] of [['북',0,-.979],['동',-.979,0],['남',0,.979],['서',.979,0]]){
   const [tagX,tagY]=project(ax,ay);
   text(c,tag,tagX,tagY,11,'#a3becf9c');
  }
  const highlight=game.lastRecord;
  const cursor=highlight?(highlight.correct?'#a6e8cd':'#e8aaa5'):'#c4dce8';
  const aim=game.candidate?15:11;
  c.lineWidth=1.15;c.strokeStyle=cursor;c.beginPath();
  for(let side=0;side<4;side++){
   const angle=(side+.5)*Math.PI/2;
   c.moveTo(x+aim*Math.cos(angle-.3),y+aim*Math.sin(angle-.3));
   c.arc(x,y,aim,angle-.3,angle+.3);
  }
  c.stroke();disk(c,x,y,1.45,cursor);
  c.restore();
 }
}
