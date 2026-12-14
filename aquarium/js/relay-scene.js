import {RELAY} from './relay-core.js';
import {clamp} from './field-base.js';

// Two panoramas per atlas. The ground moves at the same speed as the hooves.
const TAU=2*Math.PI, WIDTH=390;
const mod=(n,m)=>((n%m)+m)%m;
const rooms=[
  {bird:'#426579',grass:['#bdd766','#82ae44','#476b3c'],road:['#ffe3a3','#dfa25f','#f9cf88'],leaf:'#ffb7af'},
  {bird:'#355673',grass:['#b4ca5d','#578f52','#265749'],road:['#f6d999','#c69262','#e9c592'],leaf:'#d1e481'},
  {bird:'#645d71',grass:['#ffd06b','#d88b40','#925236'],road:['#ffdc96','#c18553','#edb871'],leaf:'#ff9e46'},
  {bird:'#6c4258',grass:['#fdb260','#c36039','#74384a'],road:['#f7d4aa','#aa7875','#dea07b'],leaf:'#ffba5b'}
];
function rng(seed) {
  return () => ((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}
function shape(c,d,fill,edge,w=1) {
  const p=new Path2D(d);
  if(fill){c.fillStyle=fill;c.fill(p);}
  if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke(p);}
}
function oval(c,x,y,w,h,f,a=0){
  c.beginPath();c.ellipse(x,y,w,h,a,0,TAU);c.fillStyle=f;c.fill();
}
function rect(c,x,y,w,h,f){c.fillStyle=f;c.fillRect(x,y,w,h);}
function line(c,x,y,xx,yy,f,w){
  c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.strokeStyle=f;c.lineWidth=w;c.stroke();
}
function wash(c,y,z,colors) {
  const grad=c.createLinearGradient(0,y,0,z);
  colors.forEach((f,i)=>grad.addColorStop(i/(colors.length-1),f));
  return grad;
}
function at(c,x,y,s,paint){
  c.save();c.translate(x,y);c.scale(s,s);paint();c.restore();
}
// Leave each band a transparent gutter so overhanging leaves wrap to
// the adjacent tile. Each motif is rasterised only once per landscape.
function band(width,y,h,paint,overhang=70) {
  const span=width+2*overhang;
  const tile=document.createElement('canvas');
  tile.width=2*span;
  tile.height=2*h;
  const b=tile.getContext('2d');
  b.setTransform(2,0,0,2,2*overhang,-2*y);
  b.lineCap=b.lineJoin='round';
  paint(b,width);
  return {tile,width,y,h,span,overhang};
}
function scroll(c,{tile,width,y,h,span,overhang},shift) {
  const x=-Math.round(mod(shift,width)*2)/2-overhang;
  if(x+overhang*2>0)c.drawImage(tile,x-width,y,span,h);
  c.drawImage(tile,x,y,span,h);
  if(x+width<WIDTH)c.drawImage(tile,x+width,y,span,h);
}

function tuft(c,x,y,k,grass,r,blossom){
  const h=(5+r()*6)*k;
  for(let i=-2;i<=2;i++){
    const a=i*.44+.4*r(),dx=Math.sin(a)*h,dy=Math.cos(a)*h;
    oval(c,x+dx*.5,y-dy*.5,k*(.7+r()),h*(.34+r()*.3),grass[(i+3)%3],a);
  }
  if(!blossom)return;
  x+=k*(r()*5-2); y-=h;
  const f=r()<.45?'#fff8c7':blossom;
  for(let j=0;j<5;j++){
    const a=j*TAU/5;
    oval(c,x+Math.cos(a)*2*k,y+Math.sin(a)*2*k,1.6*k,1.2*k,f,a);
  }
  oval(c,x,y,1.1*k,1.1*k,'#db7d24');
}
function road(c,w,i){
  const {road,grass}=rooms[i],rand=rng(79+i),city=i===3;
  // A shallow, sunlit verge separates the moving dirt track from the hills.
  rect(c,0,365,w,25,wash(c,365,385,['#ffe9b700',grass[1]+'88',grass[2]]));
  for(let x=0;x<w;x+=1+rand()*5){
    tuft(c,x,383+rand()*5,.45+rand()*.85,grass,rand,rand()<.12?(i?'#ffac45':'#ff9172'):null);
  }
  rect(c,0,381,w,119,wash(c,381,465,[road[1],road[0],road[2],road[1]]));
  if(city){
    for(let row=0;row<9;row++)for(let x=0;x<w;x+=48){
      const y=381+row*14;
      const dx=x+(row%2)*24;
      for(const px of dx+48>w?[dx,dx-w]:[dx]){
        c.beginPath();c.roundRect(px,y,47,13,2);
        c.fillStyle=['#ffe0b32e','#a3615126','#9e646d3a','#ffd69751'][Math.floor(rand()*4)];c.fill();
        line(c,px+1,y+12,px+46,y+12,'#7e494836',1.6);
        line(c,px+2,y+.5,px+45,y+.5,'#fff6d155',1);
      }
    }
  }else{
    for(let j=0;j<2;j++){
      const y=396+j*19;
      rect(c,0,y,w,3,'#9d51221d');rect(c,0,y+3,w,1.5,'#fffce64d');
    }
  }
  for(let j=0;j<680;j++){
    const x=rand()*w,y=382+rand()*80;
    const ink=rand()<.5?'#84402332':'#fff7c770';
    if(j%3===0)line(c,x,y,x+1+rand()*15,y,ink,.55+rand());
    else oval(c,x,y,.25+rand()*1.8,.2+rand(),ink);
    if(j<33){
      const r=1+rand()*3;
      oval(c,x,y,r*1.35,r*.43,'#834f433b');oval(c,x,y-.42*r,r,r*.58,'#ae795c');oval(c,x-.16*r,y-.7*r,r*.66,r*.3,'#f8d797');
    }
  }
  for(let k=0;k<240;k++){
    const x=k*w/240,y=382+rand()*2;
    line(c,x,y,x+rand()*6,y,rand()<.55?'#ffe49f':'#8b5e37ab',rand()*2);
  }
}
function shoulder(c,w,i){
  const {grass}=rooms[i],r=rng(984+i);
  rect(c,0,450,w,50,wash(c,450,500,[grass[1],grass[2]]));
  for(let x=0;x<w;x+=2+r()*3){
    const y=450+9*Math.sin(x*TAU/192)+4*r();
    oval(c,x,y+10,6,16,grass[r()<.5?1:2]);
    tuft(c,x,y+1,1+r(),grass,r,r()<.16?(i?'#ffcb5e':'#ff937c'):null);
  }
  for(let x=0;x<w;x+=4+r()*8)tuft(c,x,477+r()*32,1.5+r(),grass,r,r()<.15?'#fff7c8':null);
  for(const x of [23,116,199,414,542])at(c,x,439+r()*13,.52+r()*.61,()=>{
    oval(c,0,1,17,3,'#4b382138');
    shape(c,'M-13 0L-9 -9L-1 -13L9 -10L14 0Z','#897164');
    shape(c,'M-13 0L-9 -9L-1 -13L9 -10L-3 -8L-10 0Z','#e7cc98');
    shape(c,'M-6 -1L-2 -8L8 -8L10 -2Z','#b39c7e');
    tuft(c,6,2,.86,grass,r);
  });
}
function bridge(c,left,right,time) {
  const water=wash(c,339,500,['#68b6c0','#2e869f','#2f6484']);
  rect(c,left-90,381,right-left+180,119,water);
  const n=right-left;
  for(let j=0;j<15;j++){
    const x=left-19+mod(j*53-time*15,n+43),y=387+mod(j*27+Math.sin(time+j),103);
    line(c,x,y,x+4+j%4*4,y,'#cfefee87',1.5);
  }
  for(let side=0;side<2;side++){
    c.save();c.translate(side?right:left,386);c.scale(side?-1:1,1);
    shape(c,'M-106 4H-78L-75 30L-81 45L-74 69L-82 91L-69 114H-106Z','#774d37');
    for(let k=0;k<7;k++){
      const x=k%2?-97:-103;
      rect(c,x,13+k*15,18,14,'#b08768');
      rect(c,x,13+k*15,18,2,'#d2a57c');
    }
    rect(c,-28,11,11,103,'#573f38');
    rect(c,-26,11,3,103,'#a85c3a');
    line(c,-82,14,-21,79,'#66402d',9);
    line(c,-83,10,-22,75,'#bd7845',2.8);
    line(c,-83,68,-19,15,'#704634',10);
    line(c,-83,65,-19,12,'#b67648',3);
    rect(c,-102,6,98,14,'#83462b');rect(c,-102,9,98,2,'#bb7540');
    rect(c,-102,16,98,4,'#633826');
    for(let k=0;k<5;k++){
      const x=-21*(k+1);
      rect(c,x,0,21,9,'#6d3830');
      rect(c,x+1,0,19,7,'#d49356');rect(c,x+1,0,19,2,'#ffdc88');
      oval(c,x+6,5,1.4,1.4,'#684132');
    }
    for(let j=0;j<4;j++)oval(c,-24+10*Math.cos(j*1.5),90+j*4,7,3,'#b7ecf1a0');
    rect(c,-27,18,9,2,'#bb7a42');rect(c,-27,21,9,2,'#dca05a');
    shape(c,'M-4 9L-2 14L-7 12L-5 23L-12 18Z','#a46846');
    c.restore();
  }
}
function birds(c,i,t,d) {
  const dx=mod(230-d*.04+t*18,560)-65;
  for(let k=0;k<5;k++){
    const x=dx+16*k,y=78+Math.sin(t*1.6+k)*3+Math.abs(2-k)*6;
    const lift=Math.sin(t*5+k)*2.7;
    c.beginPath();c.moveTo(x-5,y+lift-2);
    c.quadraticCurveTo(x-3,y-3,x,y);
    c.quadraticCurveTo(x+2,y-3,x+5,y+lift-1.7);
    c.strokeStyle=rooms[i].bird;c.lineWidth=1.6;c.stroke();
  }
}

const strips=new Map();
function terrain(i){
  if(!strips.has(i)){
    if(strips.size>=2)strips.delete(strips.keys().next().value);
    strips.set(i,{
      road:band(576,349,151,(c,w)=>road(c,w,i),20),
      shoulder:band(576,403,97,(c,w)=>shoulder(c,w,i),40)
    });
  }
  return strips.get(i);
}
function scenery(c,images,i,d,t){
  const r=RELAY.boundaries;
  const u=clamp((d-r[i])/(r[i+1]-r[i]),0,1);
  const atlas=i<2?images.morning:images.evening;
  const crop=WIDTH*508/386;
  c.drawImage(atlas,u*(1536-crop),512*(i%2)+2,crop,508,0,0,WIDTH,386);
  birds(c,i,t,d);
  for(let k=0;k<15;k++){
    const x=mod(13+k*163-t*13-d*.48+11*Math.sin(t*2+k),425)-15;
    const y=mod(318+k*41+t*16,345);
    oval(c,x,y,1.65+k%3*.55,.95,rooms[i].leaf,t*2+k);
  }
  const layer=terrain(i);
  scroll(c,layer.road,d);
  scroll(c,layer.shoulder,d*1.22);
}
export function drawRelayScene(c,{images,distance,room,time,gaps}){
  scenery(c,images,room,distance,time);
  const left=RELAY.boundaries[room+1]-distance;
  if(room<3&&left<127){
    const u=clamp(1-left/127,0,1);
    c.save();c.globalAlpha*=u*u*(3-2*u);
    scenery(c,images,room+1,distance,time);c.restore();
  }
  for(const g of gaps)bridge(c,g.left,g.right,time);
}
