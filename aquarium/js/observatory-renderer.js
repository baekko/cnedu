import {beginScene} from './layout.js';
import {OBSERVATORY_LENS} from './observatory-core.js';

const TAU=2*Math.PI;
const WIDTH=390, HEIGHT=500;
const EYEPIECE={x:160,y:348};
const SPARKLES=[[95,50],[182,24],[260,44],[153,83],[245,102],[318,90],[129,125],[280,132],[211,157],[81,176],[340,179],[111,218]];
const THEMES={
 bronze:'#a0b4bb',
 blue:'#8bc8e3',
 ink:'#e0f0f8',
 quiet:'#9ebaca',
};
const ease=t=>{const p=Math.max(0,Math.min(1,t));return p*p*(3-2*p);};

function asset(path){
 return new Promise((resolve,reject)=>{
  const image=new Image();
  image.onload=()=>resolve(image);
  image.onerror=()=>reject(Error('천문대 그림을 불러오지 못했어요.'));
  image.src=new URL('../assets/'+path,import.meta.url).href;
 });
}
export async function loadObservatoryAssets(character){
 const [dome,hero]=await Promise.all([
  asset('observatory/dome.webp'),
  asset('hero-v153/'+character.id+'-idle.webp'),
 ]);
 return {dome,hero};
}

function disk(c,x,y,r,fill){
 c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
}
function ring(c,x,y,r,color,width=1){
 c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.arc(x,y,r,0,TAU);c.stroke();
}
function panel(c,x,y,w,h,r,fill,stroke){
 c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill();
 if(stroke){c.strokeStyle=stroke;c.lineWidth=1;c.stroke();}
}
function label(c,message,x,y,size,color,weight=500,align='center'){
 c.fillStyle=color;c.font=weight+' '+size+'px system-ui,sans-serif';
 c.textAlign=align;c.textBaseline='middle';c.fillText(message,x,y);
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
 const project=(x,y)=>[298+(x-(left+right)/2)*scale,40+(y-(top+bottom)/2)*scale];
 figure(c,target.lines,project,'#a8d8ef',1.2);
 const seen=new Set();
 for(const point of points){
  const key=point.join(',');
  if(!seen.has(key)){seen.add(key);const [x,y]=project(...point);disk(c,x,y,1.7,'#f1f9ff');}
 }
}

export class ObservatoryRenderer{
 constructor(canvas,images){
  this.canvas=canvas;
  this.c=canvas.getContext('2d');
  this.images=images;
 }
 dome(c,time){
  c.drawImage(this.images.dome,0,0,WIDTH,HEIGHT);
  c.drawImage(this.images.hero,256,0,256,256,143-50.5,432-101*245/256,101,101);
  SPARKLES.forEach(([x,y],index)=>{
   const glow=.23+.48*(.5+.5*Math.sin(time*2.1+index*2.39))**3;
   c.globalAlpha=glow;
   disk(c,x,y,index%4===0?1.15:.7,'#f1f5ff');
  });
  c.globalAlpha=1;
 }
 briefing(c,character,time){
  c.save();c.beginPath();c.roundRect(29,5,202,220,10);c.clip();
  c.translate(29,-28);c.scale(202/WIDTH,202/WIDTH);this.dome(c,time);c.restore();
 }
 draw(game){
  const c=this.c;
  beginScene(c);c.clearRect(0,0,WIDTH,844);c.save();c.translate(0,170);
  c.beginPath();c.rect(0,0,WIDTH,HEIGHT);c.clip();
  if(game.intro){
   const t=game.introProgress,travel=ease((t-.24)/.76),fade=ease((t-.46)/.54);
   c.save();
   c.translate(EYEPIECE.x+(OBSERVATORY_LENS.x-EYEPIECE.x)*travel,EYEPIECE.y+(OBSERVATORY_LENS.y-EYEPIECE.y)*travel);
   c.scale(1+3.15*travel,1+3.15*travel);
   c.translate(-EYEPIECE.x,-EYEPIECE.y);
   this.dome(c,t*2.1);
   c.restore();
   if(fade>0){c.globalAlpha=fade;this.scope(c,game);c.globalAlpha=1;}
  }else this.scope(c,game);
  c.restore();
 }
 scope(c,game){
  const {x,y,radius,worldRadius}=OBSERVATORY_LENS;
  const fill=c.createLinearGradient(0,0,WIDTH,HEIGHT);
  fill.addColorStop(0,'#091522');fill.addColorStop(.7,'#172a3b');fill.addColorStop(1,'#0d1a2b');
  c.fillStyle=fill;c.fillRect(0,0,WIDTH,HEIGHT);
  disk(c,x,y,radius+11,'#060e1c');
  ring(c,x,y,radius+9,'#496573',1);
  ring(c,x,y,radius+5,'#284b5d',6);
  ring(c,x,y,radius+2,THEMES.bronze,.9);
  this.sky(c,game);
  const tip=game.target?'렌즈를 끌어서 별자리를 찾아요':'관측을 마쳤어요';
  label(c,tip,x,451,12,THEMES.quiet);
  for(let index=0;index<9;index++){
   const dotX=x+(index-4)*16;
   if(index<game.banked.size)disk(c,dotX,476,3,THEMES.blue);
   else ring(c,dotX,476,2.7,'#657f91',.8);
  }
  panel(c,27,7,336,64,12,'#102336','#476675');
  if(game.target){
   label(c,game.target.name,45,30,20,THEMES.ink,750,'left');
   label(c,'찾을 별자리 '+(game.banked.size+1)+' / 9',45,52,10.5,THEMES.quiet,550,'left');
   miniature(c,game.target);
  }else label(c,'별자리 관측 완료',x,39,20,THEMES.ink,750);
 }
 sky(c,game){
  const {x,y,radius,worldRadius}=OBSERVATORY_LENS,scale=radius/worldRadius;
  const project=(a,b)=>[x+(a-game.camera.x)*scale,y+(b-game.camera.y)*scale];
  const opacity=c.globalAlpha;
  c.save();c.beginPath();c.arc(x,y,radius,0,TAU);c.clip();
  const night=c.createRadialGradient(x,y-40,8,x,y,radius*1.05);
  night.addColorStop(0,'#142b49');night.addColorStop(.64,'#0d203a');night.addColorStop(1,'#07101e');
  c.fillStyle=night;c.fillRect(x-radius,y-radius,2*radius,2*radius);
  const [zenithX,zenithY]=project(0,0);
  ring(c,zenithX,zenithY,scale,'#8fb3cc43',1);
  for(const target of game.chart.targets){
   if(Math.hypot(target.x-game.camera.x,target.y-game.camera.y)>worldRadius+.34)continue;
   const recorded=game.order.slice(0,game.banked.size).includes(target);
   figure(c,target.lines,project,recorded?'#95d6e6b5':'#87b5de76',recorded?1.5:1.05);
  }
  for(const [ax,ay,magnitude] of game.chart.stars){
   const [starX,starY]=project(ax,ay);
   if((starX-x)**2+(starY-y)**2>radius**2)continue;
   const size=Math.max(.65,2.55-magnitude*.28);
   const bright=Math.max(.38,Math.min(1,1.06-magnitude*.078));
   c.globalAlpha=bright*opacity;
   if(magnitude<1.8)disk(c,starX,starY,size+2,'#c2e6ff22');
   disk(c,starX,starY,size,'#edf5ff');
  }
  c.globalAlpha=opacity;
  for(const [tag,ax,ay] of [['북',0,-.979],['동',-.979,0],['남',0,.979],['서',.979,0]]){
   const [tagX,tagY]=project(ax,ay);
   label(c,tag,tagX,tagY,12,'#a3becf',650);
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
