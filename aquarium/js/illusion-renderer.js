import {beginScene,spriteAnchor} from './layout.js';
import {drawExplorer} from './heroes.js?v=155';
import {drawClueCard} from './clue-card-art.js';
import {EXHIBITS,bridgePoint,socket,STEP,TILT} from './illusion-core.js';
import {drawGiant} from './illusion-giants.js';
import {drawMachine,drawStairs} from './illusion-machines.js';

export async function loadIllusionAssets(character){
  const pics=['idle','walk'].map(k=>character.id+'-'+k+'.webp');
  return Object.fromEntries(await Promise.all([...pics,'halls'].map(async k=>{
    const img=new Image();
    img.src=new URL('../assets/'+(k==='halls'?'illusion/halls.webp':'hero-v153/'+k),import.meta.url).href;
    await img.decode();
    return [k,img];
  })));
}

const tau=2*Math.PI;
const oval=(c,x,y,w,h,fill,stroke,width=1.5)=>{
  c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.fillStyle=fill;c.fill();
  if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke();}
};
function spark(c,x,y,r,color){
  c.beginPath();c.moveTo(x,y-r);c.quadraticCurveTo(x,y,x+.8*r,y);
  c.quadraticCurveTo(x,y,x,y+r);c.quadraticCurveTo(x,y,x-.8*r,y);
  c.quadraticCurveTo(x,y,x,y-r);c.fillStyle=color;c.fill();
}
function dock(c,pad,room,active){
  const [ink,base,top,accent]=[
    ['#884256','#ea8694','#fff6d9','#e99c68'],
    ['#3e6093','#7295c6','#fffde0','#5ccdc6'],
    ['#4e356a','#93649e','#ffedb7','#cc764c']
  ][room];
  const {x,y}=pad.center;
  c.save();c.translate(x,y);c.scale(1,TILT);c.rotate(pad.a*STEP);
  const reach=Math.hypot(pad.edge.x-x,(pad.edge.y-y)/TILT);
  c.beginPath();c.moveTo(0,0);c.lineTo(0,-reach+4);
  for(const [w,color] of [[27,ink],[24,base],[18,top]]){
    c.lineWidth=w;c.strokeStyle=color;c.stroke();
  }
  c.restore();
  c.save();c.translate(x,y);
  oval(c,0,25,8,7,accent,ink);
  oval(c,0,19,17,8,base,ink);
  oval(c,0,15,23,9,accent,ink);
  const side=c.createLinearGradient(-30,0,30,0);
  [ink,base,top,base,ink].forEach((k,i)=>side.addColorStop(i/4,k));
  oval(c,0,10,29,12,side,ink);
  c.fillStyle=side;c.fillRect(-28,0,56,11);
  for(let i=-2;i<=2;i++)spark(c,10*i,16-i*i,3.5,top);
  oval(c,0,3,30,13,accent,ink);
  oval(c,0,0,30,13,top,ink);
  oval(c,0,0,25,10,top,active?'#39bdaa':accent,2.5);
  oval(c,0,0,20,7,active?'#b6f1d9':'#f9d795');
  c.restore();
}

function mark(c,pad,t,exit,player){
  const {x,y}=pad.edge;
  c.save();c.translate(x,y);
  // Keep the connection readable above the shoulder at a vertical dock.
  const dx=x-player.x, dy=player.y-y;
  if(Math.abs(dx)<26&&dy>=0&&dy<61){
    const offset=(dx<0?-1:1)*(30-Math.abs(dx));
    c.beginPath();c.moveTo(0,0);c.lineTo(offset,0);
    c.strokeStyle=pad.joined?'#075e63':'#914855';c.lineWidth=5;c.stroke();
    c.strokeStyle=pad.joined?'#a2ffdf':'#ffc261';c.lineWidth=2.5;c.stroke();
    c.translate(offset,0);
  }
  c.rotate((exit?4+pad.a:pad.a)*STEP);
  if(pad.joined){
    oval(c,0,0,14+Math.sin(5*t),14+Math.sin(5*t),'#b3ffe897');
    oval(c,0,0,11.6,11.6,'#a2ffdf','#075e63',1.7);
    for(const sign of [-1,1]){
      c.save();c.translate(3.9*sign,-2*sign);c.rotate(.12*sign);
      oval(c,0,-2,2.45,3.7,'#0d8272');oval(c,0,3.3,2,1.7,'#0d8272');
      c.restore();
    }
  }else{
    oval(c,0,0,7.5,7.5,'#ffc261','#914855',1.6);
    oval(c,0,0,4.4,4.4,'#aa4e46');oval(c,-1,-1,2.4,2.4,'#ffe0a2');
  }
  c.restore();
}
function prize(c,g){
  const {x,y}=g.goal,t=g.sceneTime;
  c.save();spriteAnchor(c,x,y-23+3*Math.sin(t*3));
  const glow=c.createRadialGradient(0,0,2,0,0,35);
  glow.addColorStop(0,'#fff28b');glow.addColorStop(1,'#ffed7900');
  oval(c,0,0,35,35,glow);
  drawClueCard(c,0,0,27,35);
  for(let i=0;i<4;i++){
    const a=i*1.57+t*.64;
    spark(c,23*Math.cos(a),22*Math.sin(a),4.5+2*Math.sin(t*4+2*i),'#fffdec');
  }
  c.restore();
}
function caption(c,msg,y){
  c.save();spriteAnchor(c,195,y);
  c.font='bold 14px "Noto Sans KR",sans-serif';
  const w=c.measureText(msg).width+26;
  c.beginPath();c.roundRect(-w/2,-15,w,30,14);c.fillStyle='#233352e8';c.fill();
  c.fillStyle='#fffcef';c.textAlign='center';c.textBaseline='middle';c.fillText(msg,0,0);
  c.restore();
}
function sweep(c,b,t){
  c.save();c.translate(b.x,b.y);c.scale(1,TILT);
  // A pair of arcs indicates which of two disconnected objects will turn.
  for(const sign of [-1,1]){
    c.save();c.scale(sign,sign);
    c.rotate(Math.sin(t*2)*.10);
    const r=b.r+24;
    c.beginPath();c.arc(0,0,r,-.34,.29);
    c.moveTo(r*.96-6,r*.28-11);c.lineTo(r*.96,r*.28);c.lineTo(r*.96+10,r*.28-6);
    c.lineWidth=6;c.strokeStyle='#39346c77';c.stroke();
    c.lineWidth=3.5;c.strokeStyle='#fffced';c.stroke();c.restore();
  }
  c.restore();
}
function burst(c,g){
  for(const e of g.effects){
    if(e.type==='freeze'){
      const k=e.age/.62;
      if(k<1){
        c.save();c.globalAlpha=1-k;
        oval(c,195,250,365*k,365*k,'#77dfff35','#d8fff9',6);
        c.restore();
      }
      continue;
    }
    const k=e.age/.85;
    if(k>=1)continue;
    c.save();spriteAnchor(c,e.x,e.y);c.globalAlpha=1-k*k;
    for(let i=0;i<14;i++){
      const a=i*tau/14,d=(12+67*k)*(.6+.4*(i%2));
      spark(c,d*Math.cos(a),d*Math.sin(a),6,i%2?'#fffde7':'#ffcd51');
    }
    drawClueCard(c,0,-36*k,27,35);
    c.restore();
  }
}
export class IllusionRenderer{
  constructor(canvas,images){
    this.ctx=canvas.getContext('2d');this.images=images;
    this.paintings=new Map();
  }
  paint(c,b,a){
    if(b.kind==='stairs'){drawStairs(c,b,a);return;}
    const key=b.kind+b.r;
    let tile=this.paintings.get(key);
    const width=2*(b.r+32);
    if(!tile){
      tile=document.createElement('canvas');tile.width=tile.height=width*2;
      const brush=tile.getContext('2d');brush.scale(2,2);brush.translate(width/2,width/2);
      brush.lineJoin=brush.lineCap='round';
      if(['cup','pencil','glasses'].includes(b.kind))drawGiant(brush,b.kind,b.r);
      else drawMachine(brush,b);
      this.paintings.set(key,tile);
    }
    c.save();c.translate(b.x,b.y);c.scale(1,TILT);c.rotate(a*STEP);
    c.drawImage(tile,-width/2,-width/2,width,width);c.restore();
  }
  briefing(c,character,t){
    const b=EXHIBITS[0][0],u=t%5.4,k=Math.min(1,u/1.2),a=-2+2*k*k*(3-2*k);
    const s=Math.max(0,Math.min(.98,(u-1.25)/3.9))*b.length;
    c.save();c.lineCap=c.lineJoin='round';c.translate(90,68);c.scale(.36,.36);
    c.translate(-b.x,-b.y);c.globalAlpha=Math.min(1,u*5,(5.4-u)*5);
    this.paint(c,b,a);
    const p=bridgePoint(b,a,s);
    drawExplorer(c,this.images,character,{...p,dir:s?'up':'right',moving:s>0,walk:t,hammerAge:99},1.75);
    c.restore();
  }
  drawWaiting(g,character){this.draw(g,character);}
  effect(){}
  draw(g,character){
    const c=this.ctx,t=g.sceneTime,img=this.images.halls,w=img.width/3;
    c.save();beginScene(c);c.translate(0,170);
    c.beginPath();c.rect(0,0,390,500);c.clip();c.lineJoin=c.lineCap='round';
    c.drawImage(img,Math.ceil(w*g.room)+2,0,Math.floor(w)-4,img.height,0,0,390,500);
    const pads=[];
    g.bridges.forEach((b,i)=>{
      const a=g.angle(i),near=socket(b,a,false,g.autoTime),far=socket(b,a,true,g.autoTime);
      if(g.bridges.length>1&&i===g.leg)sweep(c,b,t);
      if(i===0)dock(c,near,g.room,i===g.leg);
      dock(c,far,g.room,i+1===g.leg);
      this.paint(c,b,a);
      pads.push(near,far);
    });
    pads.forEach((p,i)=>mark(c,p,t,i%2,g.player));
    if(g.zone!=='finish'&&g.banked.size<9)prize(c,g);
    const p=g.player,f=g.fallLeft?1-g.fallLeft/.64:0;
    if(!f)oval(c,p.x,p.y,13,4,'#46305f47');
    c.save();
    if(f){c.globalAlpha=1-f*f;c.translate(8*Math.sin(f*4),110*f*f);}
    if(g.overhang)c.translate(Math.sin(g.overhang*42)*2,0);
    drawExplorer(c,this.images,character,p,1-f*.65);
    c.restore();burst(c,g);
    if(g.freezeLeft>0)caption(c,'시간 정지  '+Math.ceil(g.freezeLeft)+'초',30);
    if(g.messageLeft>0)caption(c,g.message,468);
    c.restore();
  }
}
