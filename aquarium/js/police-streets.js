import {CITY} from './police-city.js';
import {drawBlock} from './police-blocks.js';
import {ink,box,dot,path,grad,glow} from './police-art.js';

// Static road paint and masonry have the same world coordinates as the collider.
// Intersections consume half the width of the meeting road at either end.
const {edges,nodes,blocks}=CITY;
const silver='#fbf9e5d8',gold='#ffd64c';
const streets=edges.map(e=>{
 const vertical=e.x1===e.x2;
 const cross=i=>Math.max(0,...nodes[i].links.map(({edge})=>edges[edge]).filter(s=>(s.x1===s.x2)!==vertical).map(s=>s.width));
 const near=cross(e.a),far=cross(e.b);
 const width=e.width;
 return {...e,vertical,near,far,start:near*.5,end:e.length-far*.5,
  x:e.x1-(vertical?width/2:0),y:e.y1-(vertical?0:width/2),w:vertical?width:e.length,h:vertical?e.length:width};
});
const tunnels=streets.filter(e=>e.kind==='tunnel');
export function underpass(v){
 return tunnels.some(s=>v.x>s.x&&v.y>s.y&&v.x<s.x+s.w&&v.y<s.y+s.h);
}
function place(c,e){
 c.save();c.translate(e.x1,e.y1);if(!e.vertical)c.rotate(-Math.PI/2);
}
// One drawing axis for all avenues. Local +y goes from the first junction to the next.
function surface(c,e){
 const w=e.width,h=w/2,n=e.lanes,a=e.start,b=e.end,len=b-a;
 if(len<=0)return;
 place(c,e);
 const base=n===1?'#938783':e.kind==='bridge'?'#587089':n===2?'#788395':n===4?'#6d7f92':'#64798d';
 c.fillStyle=grad(c,-h,0,h,0,n===1?'#675f64':'#4f6279',base,base,base,n===1?'#675f64':'#4f6279');
 c.fillRect(-h,a,w,len);
 if(n===1){
  // Seams, a drain channel and worn sections distinguish the market's tight passages.
  c.fillStyle=e.zone==='C'?'#ffe2ba22':'#bdb7b926';
  for(let i=a+11;i<b;i+=36)c.fillRect(-h,i,w,1.5);
  c.fillStyle='#4b3e512b';c.fillRect(h-12,a,5,len);
 }else{
  c.fillStyle='#172b4610';
  for(let j=0;j<n;j++){
   const x=(j+.5)*w/n-h;
   for(const t of [-1,1])c.fillRect(x+t*11-4.5,a,9,len);
  }
 }
 for(let j=0;j<Math.floor(len/40);j++){
  const y=a+14+j*40,x=Math.sin((j+1)*7+e.id)*h*.83;
  box(c,x,y,1+j%4,2.7,1,j%2?'#e7f3fd27':'#212e4121');
 }
 if(e.kind==='tunnel'){
  const shade=grad(c,0,a,0,b,'#28326015','#192447cd','#121c44dc','#192447cd','#28326015');
  c.fillStyle=shade;c.fillRect(-h,a,w,len);
 }
 c.restore();
}
function signal(c,x,y,red){
 c.save();c.translate(x,y);
 box(c,-17,-5,35,15,5,'#202e4f44');box(c,-16,-7,32,13,4,'#162d40','#101b29',1.3);
 box(c,-12,-6,25,1.6,.8,'#8091a1');
 for(const k of [-1,0,1])dot(c,k*10,0,3.45,3.45,k===(red?-1:1)?(red?'#ff5348':'#55ffbc'):['#744756','#7d6544','#126c65'][k+1]);
 glow(c,red?-10:10,0,8,red?'#ff6756':'#52f9a9');c.restore();
}
function entry(c,e,width,len,index){
 const n=e.lanes,w=e.width,h=w*.5;
 const node=nodes[index];
 if(node.links.length===1){
  // The side street physically continues to the loading wall, not past it.
  for(let i=0;i<8;i++)box(c,-h+i*9.5,-36,9.5,8,0,i%2?ink:'#ffce54');
  c.save();c.translate(0,-8);
  path(c,'M-13 10H0V-4Q0 -15 11 -15H12Q20 -15 20 -6V6H15V-6Q15 -10 11 -10Q5 -10 5 -4V14H-13V20L-22 12L-13 4Z',silver);
  c.restore();
 }
 if(!width||n<2||len<50)return 0;
 const zebra=width>=116&&len>114,mark=zebra?32:6;
 if(zebra){
  const k=Math.floor((w-14)/13);
  for(let i=0;i<k;i++)box(c,-h+7+(i+.2)*(w-14)/k,4,(w-14)/k*.55,24,.75,'#fffcebce');
 }
 if(node.roundabout){
  // Give way at the entry, with a sweep to the right rather than a through arrow.
  for(let j=0;j<9;j++){
   c.save();c.translate(14+j*15,mark+3);
   path(c,'M-5 0H5L0 8Z',silver);c.restore();
  }
  for(let i=0;i<n/2;i++){
   c.save();c.translate((i+.5)*w/n,mark+42);
   path(c,'M-8 12Q-8 -5 4 -8L3 -14L16 -9L7 1L6 -3Q-3 0-3 12Z',silver);
   c.restore();
  }
  return mark+10;
 }
 // Right-hand driving. Only incoming lanes have a stop bar at this end.
 box(c,4,mark,h-13,3,1,silver);
 if(width>=204&&n>=4&&len>117)signal(c,h-25,mark+12,!e.vertical);
 if(len>166){
  // Only stencil turn arrows for streets the car can actually enter here.
  const sign=index===e.a?-1:1;
  const dx=e.vertical?0:sign,dy=e.vertical?sign:0;
  const exits=node.links.map(l=>nodes[l.to]).map(v=>({
   along:(v.x-node.x)*dx+(v.y-node.y)*dy,
   across:(v.y-node.y)*dx-(v.x-node.x)*dy
  }));
  const through=exits.some(v=>v.along>0),left=exits.some(v=>v.across<0),right=exits.some(v=>v.across>0);
  for(let j=0;j<n/2;j++){
   const x=(j+.5)*w/n;
   c.save();c.translate(x,mark+40);
   if(through)path(c,'M-2.6 12V-4H-8L0 -15 8 -4H2.6V12Z',silver);
   else box(c,-2.5,1,5,11,0,silver);
   for(const turn of [-1,1]){
    if((turn<0&&!left)||(turn>0&&!right))continue;
    if(through&&(n<4||(turn<0?j>0:j<n/2-1)))continue;
    if(!through&&n>2&&left&&right&&(turn<0?j>=n/4:j<n/4))continue;
    c.save();c.scale(turn,1);
    path(c,'M-2 5L8 -3V-8L17 -1 8 6V3L2 10H-2Z',silver);c.restore();
   }
   c.restore();
  }
 }
 if(len>326&&n>=4){
  c.save();c.translate(w/n*.5,mark+96);
  c.strokeStyle='#fff8d697';c.lineWidth=2.5;c.beginPath();c.ellipse(0,0,13,18,0,0,Math.PI*2);c.stroke();
  c.font='800 11px sans-serif';c.fillStyle='#fff8d6c7';c.textAlign='center';c.textBaseline='middle';
  c.fillText(String(e.limit),0,1);c.restore();
 }
 return mark+1;
}
function culvert(c,x,y){
 box(c,x-7,y,14,21,2,'#39435a91','#ccd6dc60');
 for(let j=0;j<4;j++)box(c,x-5,y+3+j*4.3,10,2,1,'#1a2f42a0');
}
function markings(c,e){
 const a=e.start,b=e.end,len=b-a,w=e.width,h=w*.5,n=e.lanes;
 if(len<=0)return;
 place(c,e);
 const bars=[];
 for(const s of [1,-1]){
  c.save();c.translate(0,s>0?a:b);c.scale(s,s);
  const front=s>0?e.near:e.far;
  bars.push(entry(c,e,front,len,s>0?e.a:e.b));
  if(n>1)box(c,h-7,0,1.75,len,.7,'#fffde58c');
  if(len>147)culvert(c,-h+11,len*.36);
  if(e.kind==='bridge'){
   // Riveted steel deck, repeating reflectors and offset suspension pylons.
   box(c,h-9,0,11,len,0,'#29415b');box(c,h-6,0,7,len,0,'#d34742');
   for(let i=10;i<len-6;i+=39){
    box(c,h-7,i,8,17,1,'#ffead0');
    box(c,h-10,i+6,4,6,1,'#fdb849',ink,.7);
   }
   for(let j=34;j<len-25;j+=142){
    box(c,h-13,j-11,20,22,2,'#dd5650',ink,1.3);
    box(c,h-10,j-9,13,14,2,'#ff9a5a','#903d44',1);
   }
  }else if(e.kind==='tunnel'){
   box(c,h-12,0,12,len,0,'#263a58');box(c,h-9,0,2,len,0,'#4fa3c1');
   for(let j=16;j<len-16;j+=45){
    box(c,h-8,j-12,5,23,1.8,'#ffefca',ink,1);
    glow(c,h-9,j,31,'#ffd799');
    box(c,h-14,j+12,5,5,1,'#84e1f8');
   }
   for(let j=0;j<Math.floor(w/20);j++){
    const x=j*10;
    box(c,x,0,10,5,0,j%2?'#f9bc41':'#253760');
   }
  }
  c.restore();
 }
 const start=a+bars[0],end=b-bars[1];
 if(n>1&&end>start){
  if(n===2)box(c,-1.45,start,2.9,end-start,1,gold);
  else for(const s of [-1,1])box(c,s*2.8-1.3,start,2.6,end-start,1,gold);
  if(n>=4)for(let j=1;j<n;j++){
   if(j===n/2)continue;
   const x=j*w/n-h;
   for(let y=start+5;y<end-3;y+=53)box(c,x-1.15,y,2.3,Math.min(29,end-y-2),.85,silver);
  }
 }
 if(n===1&&len>154){
  for(let j=a+53;j<b-32;j+=158){
   dot(c,7,j,8,8,'#5a5965','#baafa0',1);
   for(let k=-2;k<=2;k++)box(c,2,j+k*2.2,10,1,.4,'#928f8c');
  }
  if(e.zone==='C'){
   for(const y of [a+12,b-22])for(let x=-h+6;x<h-10;x+=11)box(c,x,y,6,10,1,'#ffe485af');
  }
 }
 c.restore();
}
// The circulating carriageway is open between the island and all four exits.
// At the right-hand point the tangent points north (anticlockwise traffic).
function circleLanes(c){
 c.save();
 dot(c,0,0,142,142,'#5b7288');
 for(const r of [67,79,118,130])dot(c,0,0,r,r,null,'#394f6b40',8);
 dot(c,0,0,56,56,null,gold,2.5);
 c.setLineDash([15,12]);
 dot(c,0,0,89,89,null,'#fcf5dabe',2.4);
 dot(c,0,0,139,139,null,'#dce5e597',2);
 c.setLineDash([]);
 for(let i=0;i<8;i++){
  c.save();c.rotate((i+.5)*Math.PI/4);c.translate(110,0);
  path(c,'M-4 15Q-2 6-3 -4H-10L-1 -17 9 -4H3Q4 8 2 15Z',silver);
  c.restore();
 }
 for(let i=0;i<4;i++){
  c.rotate(Math.PI/2);
  path(c,'M-147 -126Q-142 -142 -126 -147',null,'#f7edc380',2.5);
  path(c,'M-139 -121L-121 -139M-145 -116L-116 -145',null,'#fee09d90',2);
 }
 c.restore();
}
function fountain(c,b){
 c.save();c.translate(b.x+b.w*.5,b.y+b.h*.5);
 const r=b.radius;
 dot(c,3,5,r,r,'#16284170');
 dot(c,0,0,r-1,r-1,'#ece1c1',ink,2);
 dot(c,0,0,r-6,r-6,'#66aa57','#427362',1.5);
 for(let i=0;i<24;i++){
  c.save();c.rotate(i*Math.PI/12);
  box(c,-1,-r+1,1.6,4,0,'#af9678');
  if(i%3===0){
   dot(c,0,-36,6.7,6.7,'#216955','#195857');
   dot(c,-1,-37,5.6,4.8,'#57b873');dot(c,-2,-38,3,2,'#9bde7d');
  }else{
   dot(c,0,-37,4.8,5.2,'#397956');
   for(const x of [-2,2])dot(c,x,-37+x*.52,2.9,2.9,i%2?'#ff8a92':'#ffe55d');
   dot(c,-2,-38,1.1,1.1,'#fff7bd');
  }
  c.restore();
 }
 dot(c,0,2,30,30,'#697d97',ink,1.5);
 dot(c,0,-1,29,29,'#fff3ce','#45677c',1.5);
 dot(c,0,-1,25,25,grad(c,0,-25,0,24,'#2188c1','#56d6eb','#93f0ec'),'#298097',1.4);
 dot(c,0,-1,18,18,null,'#f1ffff8c',1.3);
 for(let i=0;i<8;i++){
  c.save();c.rotate(i*Math.PI/4);
  path(c,'M-1 -5Q6 -13 0 -19',null,'#f0ffff',2);
  dot(c,0,-19,3,2,'#f0fbff');dot(c,-4,-20,1.2,1.2,'#fff');
  c.restore();
 }
 dot(c,0,-1,9,9,'#43b1ce','#fffbdf',2);
 dot(c,0,-3,5,5,'#dcffff');dot(c,-1,-5,2,2,'#fff');c.restore();
}
function junction(c,node){
 const links=node.links.map(({edge})=>streets[edge]);
 const width=Math.max(0,...links.filter(s=>s.vertical).map(s=>s.width)),height=Math.max(0,...links.filter(s=>!s.vertical).map(s=>s.width));
 if(!width||!height)return;
 c.save();c.translate(node.x,node.y);
 c.fillStyle=width<90&&height<90?'#8d827f':'#6c7d90';c.fillRect(-width*.5,-height*.5,width,height);
 if(node.roundabout){circleLanes(c);c.restore();return;}
 // Through-road dash guides. No full divider passes across a perpendicular highway.
 const wide=Math.max(width,height),narrow=Math.min(width,height);
 if(height>width)c.rotate(Math.PI*.5);
 if(wide>190&&narrow>=115&&links.length===4){
  for(const side of [-1,1])for(let i=-narrow/2+10;i<narrow/2-4;i+=21){
   box(c,side*50-1,i,1.8,7,.6,'#fffaee68');
  }
 }else if(wide>110&&narrow<100&&links.filter(s=>s.width===wide).length===2){
  for(let y=-narrow*.5;y<narrow*.5;y+=22)box(c,-1.4,y,2.8,12,.7,'#ffda588f');
 }
 c.restore();
}
function boat(c,x,y,s,red){
 c.save();c.translate(x,y);c.scale(s,s);
 path(c,'M-30 21Q-58 12-75 10M-27 12L-58 2M-26 -7L-70 -17',null,'#c6f1ee9c',3);
 path(c,'M-27 -12H10Q27 -12 38 0Q25 15 10 15H-27Z','#125a7799');
 path(c,'M-27 -15H10Q27 -15 38 -3Q25 11 10 11H-27Z','#fff9e8','#234763',2);
 path(c,'M-24 -9H10L30 -3L10 7H-24Z',red?'#ff7557':'#ffa733');
 box(c,-14,-12,28,19,5,'#eff4ff','#284566',1.5);
 box(c,-11,-10,17,13,4,'#66bbca','#43869e',1);
 path(c,'M7 -11L14 -7V1L7 6Z','#296298');
 box(c,-33,-10,7,13,2,'#233653');c.restore();
}
function river(c,b){
 const {x,y,w,h}=b;
 c.save();c.translate(x,y);
 c.beginPath();c.roundRect(0,0,w,h,14);c.clip();
 c.fillStyle=grad(c,0,0,0,h,'#15799c','#46bdca','#358fbd','#147199');
 c.fillRect(0,0,w,h);
 for(let i=0;i<h/18;i++){
  for(let j=0;j<w/75;j++){
   const u=(i*71+j*37)%43,v=(j*27+i*i)%17;
   c.save();c.translate(j*75+u,i*18+v);c.scale(1+u/50,1);
   path(c,'M0 0l8 3 8 -3 9 3',null,(u%3?'#b3f0ed73':'#19739b76'),1.4);
   c.restore();
  }
 }
 if(h>76)for(let i=123;i<w-90;i+=310)boat(c,i,h*(.35+((i+b.id)%8)*.044),.87,i%4===1);
 for(const k of [-1,1]){
  c.save();c.translate(k>0?w:0,k>0?h:0);c.scale(-k,-k);
  box(c,0,0,w,19,0,'#263b58');box(c,0,0,w,14,0,'#ece0bc');
  box(c,0,0,w,8,0,'#85bb71');
  for(let m=12;m<w;m+=31)box(c,m,11,5,7,1,'#56768b');
  box(c,0,0,8,h,0,'#344562');
  box(c,0,0,5,h,0,'#ff8c57');
  for(let m=28;m<h-30;m+=142){
   c.save();c.translate(5,m);path(c,'M0 0L49 -48M0 0L49 51',null,'#6b3852',9);
   path(c,'M0 0L49 -48M0 0L49 51',null,'#ff845b',5);
   box(c,-1,-15,25,30,2,'#d8524f',ink,2);box(c,2,-13,15,22,2,'#ffaf67',ink);
   for(const y of [-10,6])dot(c,9,y,2.5,2.5,'#e66c4f');
   c.restore();
  }
  c.restore();
 }
 c.restore();
}
function boundary(c,b,left,top,size){
 const alongX=b.w>b.h,tx=alongX?left-b.x:top-b.y,span=alongX?b.w:b.h,width=alongX?b.h:b.w;
 c.save();c.translate(b.x,b.y);if(!alongX)c.transform(0,1,1,0,0,0);
 const reversed=alongX?b.y>0:b.x>0;
 if(reversed){c.translate(0,width);c.scale(1,-1);}
 c.fillStyle='#85b779';c.fillRect(0,0,span,width);
 box(c,0,width-17,span,17,0,'#ebe4cb','#4b5b66',2);
 for(let j=Math.max(0,Math.floor((tx-40)/50));j*50<span&&j*50<tx+size+50;j++){
  const x=j*50+24,y=width-39-j%3*8;
  box(c,x,width-16,1,16,0,'#988f85');
  dot(c,x,y,24,22,'#467955');dot(c,x,y-6,22,20,'#5eae5c',ink,1.1);
  dot(c,x-5,y-11,15,13,'#97ce62');dot(c,x+5,y,9,9,'#7abe5d');
  for(const s of [-9,-3,9])dot(c,x+s,y-12+(s+3)*.3,1.9,1.8,'#ffe497');
 }
 c.restore();
}
// Two units of bleed hide seams as the rotated camera crosses tile boundaries.
// A bounded, shared pool means both the game and the How To preview reuse tiles.
const SIZE=320,PAD=2,RASTER=1.5,capacity=34,tiles=new Map();
function paintTile(tx,ty){
 const left=tx*SIZE-PAD,top=ty*SIZE-PAD,size=SIZE+2*PAD;
 let tile;
 if(tiles.size>=capacity){
  const first=tiles.keys().next().value;tile=tiles.get(first);tiles.delete(first);
 }else{
  tile=document.createElement('canvas');tile.width=tile.height=size*RASTER;
 }
 const c=tile.getContext('2d',{alpha:false});c.save();
 c.setTransform(RASTER,0,0,RASTER,-left*RASTER,-top*RASTER);
 c.lineCap=c.lineJoin='round';
 c.fillStyle='#85b779';c.fillRect(left,top,size,size);
 if(top+size>CITY.riverY&&top<CITY.riverY+CITY.riverH){
  c.fillStyle='#379cb9';c.fillRect(left,CITY.riverY,size,CITY.riverH);
 }
 c.fillStyle='#6c7d90';c.fillRect(0,0,CITY.w,CITY.h);
 const visible=o=>o.x<left+size+17&&o.y<top+size+17&&o.x+o.w>left-17&&o.y+o.h>top-17;
 const roads=streets.filter(visible);
 for(const e of roads)surface(c,e);
 for(const n of nodes)if(n.x>left-151&&n.x<left+size+151&&n.y>top-151&&n.y<top+size+151)junction(c,n);
 for(const e of roads)markings(c,e);
 for(const b of blocks){
  if(!visible(b))continue;
  if(b.kind==='edge'){boundary(c,b,left,top,size);continue;}
  if(b.kind==='river'){river(c,b);continue;}
  if(b.kind==='island'){fountain(c,b);continue;}
  box(c,b.x+2,b.y+4,b.w+3,b.h+3,(b.radius??14)+1,'#23304537');
  drawBlock(c,b);
 }
 c.restore();return tile;
}
// One possible next tile per idle slot. The current viewport always wins if
// a driver turns back and the prefetched tile is no longer needed.
let waiting=false,lastUsed=0,releaseTimer=0;
function release(){
 const left=12000-(performance.now()-lastUsed);
 if(left>0){releaseTimer=setTimeout(release,left);return;}
 for(const tile of tiles.values())tile.width=tile.height=1;
 tiles.clear();releaseTimer=0;
}
function preload(player,i,j,k,l){
 if(!player||waiting||!globalThis.requestIdleCallback||Math.abs(player.speed)<90)return;
 const {vx,vy}=player;
 let x=i,y=j;
 if(Math.abs(vx)>Math.abs(vy)){
  x=vx<0?i-1:j+1;y=k;
  while(y<=l&&tiles.has(y*100+x))y++;
  if(y>l)return;
 }else{
  y=vy<0?k-1:l+1;
  while(x<=j&&tiles.has(y*100+x))x++;
  if(x>j)return;
 }
 const key=y*100+x;
 waiting=true;
 globalThis.requestIdleCallback(budget=>{
  waiting=false;
  if(budget.timeRemaining()<4||tiles.has(key)||performance.now()-lastUsed>100)return;
  tiles.set(key,paintTile(x,y));
 });
}
export function drawStreets(c,camera){
 const {x,y,angle,zoom}=camera,cos=Math.abs(Math.cos(angle)),sin=Math.abs(Math.sin(angle));
 const w=(201*cos+256*sin)/zoom,h=(201*sin+256*cos)/zoom;
 const x0=Math.floor((x-w)/SIZE),x1=Math.floor((x+w)/SIZE);
 const y0=Math.floor((y-h)/SIZE),y1=Math.floor((y+h)/SIZE);
 lastUsed=performance.now();
 if(!releaseTimer)releaseTimer=setTimeout(release,12000);
 for(let tx=x0;tx<=x1;tx++){
  for(let ty=y0;ty<=y1;ty++){
   const key=ty*100+tx;
   const tile=tiles.get(key)||paintTile(tx,ty);
   tiles.delete(key);tiles.set(key,tile);
   c.drawImage(tile,tx*SIZE-PAD,ty*SIZE-PAD,SIZE+PAD*2,SIZE+PAD*2);
  }
 }
 preload(camera.player,x0,x1,y0,y1);
}
