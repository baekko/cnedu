// Every street, collision solid, local map and dispatch route is built from
// the same surveyed blocks. Coordinates are in driving-world units.
const W=4800,H=6000;
export const DISTRICTS={
 A:{name:'중심가',color:'#5886cc',x:0,y:0,w:2400,h:2070},
 B:{name:'주택가',color:'#439c85',x:2400,y:0,w:2400,h:2070},
 C:{name:'전통시장',color:'#d88645',x:0,y:2070,w:2400,h:1830},
 D:{name:'항만',color:'#8967af',x:2400,y:2070,w:2400,h:1830},
 E:{name:'강변',color:'#327f9f',x:0,y:3900,w:4800,h:2100},
};
export const zoneAt=(x,y)=>y>=3900?'E':y>=2070?(x<2400?'C':'D'):x<2400?'A':'B';
const xs=[146,568,887,1320,1760,2050,2400,2852,3180,3550,3950,4260,4654];
const ys=[157,605,965,1360,1760,2070,2450,2770,3150,3460,3900,4310,4860,5350,5843];
const xWidth=[116,204,76,300,116,76,204,116,76,204,116,76,116];
const yWidth=[116,204,76,116,76,204,116,76,204,76,300,116,116,204,116];
const blocks=[],nodes=[],edges=[],landmarks=[];
const bridges=[1,3,6,9,12];
const missingX=new Set(),missingY=new Set(),used=new Set(),merges=new Map();
// Roads ending at the edges of a courtyard or station form T junctions.
function merge(i,j,n,m){
 merges.set(i+','+j,[n,m]);
 for(let a=i;a<i+n;a++)for(let b=j;b<j+m;b++){
  if(a!==i||b!==j)used.add(a+','+b);
  if(a!==i)missingX.add(a+','+b);
  if(b!==j)missingY.add(a+','+b);
 }
}
for(const m of [
 [0,0,1,2],[1,0,2,1],[3,0,1,2],[4,1,2,1],[1,2,2,1],[3,3,1,2],[4,3,2,1],
 [7,0,2,1],[10,0,2,2],[6,1,1,2],[8,1,1,2],[9,2,2,1],[7,3,2,2],[10,4,2,1],
 [1,5,2,1],[3,5,2,1],[0,6,1,2],[4,6,2,1],[1,7,2,1],[3,8,1,2],[0,9,2,1],[4,9,2,1],
 [6,5,2,1],[9,5,1,2],[10,5,2,1],[7,6,2,2],[10,7,2,1],[6,8,1,2],[8,8,2,1],[10,8,2,2],
 [0,10,2,1],[3,10,2,1],[6,10,2,1],[9,10,2,1],
 [1,12,2,1],[4,12,2,1],[7,12,2,1],[10,12,2,1],[3,13,2,1],[6,13,2,1],[9,13,2,1]
])merge(...m);
const special={
 '3,3':['station','경찰서'],'1,2':['bank','은행'],'4,1':['park','시청광장'],'0,0':['parking','주차장'],
 '7,3':['school','초등학교'],'10,0':['park','동네공원'],'9,2':['parking','주차장'],
 '1,5':['market','중앙시장'],'4,6':['market','과일골목'],'1,7':['market','야시장'],'3,8':['parking','주차장'],
 '7,6':['factory','공장'],'10,8':['yard','부두'],'10,5':['yard','물류창고'],'6,8':['parking','주차장'],
 '0,10':['park','강변공원'],'6,10':['park','수변광장'],'1,12':['mall','쇼핑몰'],'7,12':['mall','백화점'],
 '3,13':['park','호수공원'],'9,13':['parking','주차장'],
};
function block(x,y,w,h,kind='normal',name){
 const cx=x+w/2,cy=y+h/2,zone=zoneAt(cx,cy);
 const b={id:blocks.length,x,y,w,h,kind,zone};
 blocks.push(b);
 if(name)landmarks.push({x:cx,y:cy,zone,name,kind,block:b.id});
}
for(let j=0;j<ys.length-1;j++)for(let i=0;i<xs.length-1;i++){
 const key=i+','+j;
 if(j===11||used.has(key))continue;
 const [n,m]=merges.get(key)||[1,1];
 const x=xs[i]+xWidth[i]/2,y=ys[j]+yWidth[j]/2;
 const w=xs[i+n]-xWidth[i+n]/2-x,h=ys[j+m]-yWidth[j+m]/2-y;
 block(x,y,w,h,...(special[key]||[]));
}
// The river is one continuous band, interrupted only by actual bridges.
const riverY=ys[11]+yWidth[11]/2,riverH=ys[12]-yWidth[12]/2-riverY;
let bank=0;
for(const i of bridges){
 block(bank,riverY,xs[i]-xWidth[i]/2-bank,riverH,'river');
 bank=xs[i]+xWidth[i]/2;
}
block(bank,riverY,W-bank,riverH,'river');
// The painted edge of the city is a continuous non-drivable border.
block(0,0,W,ys[0]-58,'edge');
block(0,ys.at(-1)+58,W,H-ys.at(-1)-58,'edge');
for(const x of [0,xs.at(-1)+58]){
 block(x,ys[0]-58,88,riverY-ys[0]+58,'edge');
 block(x,riverY+riverH,88,ys.at(-1)+58-riverY-riverH,'edge');
}
function node(x,y){
 const n={x,y,id:nodes.length,zone:zoneAt(x,y),links:[]};
 nodes.push(n);return n;
}
const grid=new Map();
function junction(i,j){
 const k=i+','+j;
 if(!grid.has(k))grid.set(k,node(xs[i],ys[j]));
 return grid.get(k);
}
function link(u,v,width,kind){
 const x1=u.x,x2=v.x,y1=u.y,y2=v.y,lanes=width===300?6:width===204?4:width===116?2:1;
 const e={id:edges.length,a:u.id,b:v.id,x1,x2,y1,y2,width,lanes,limit:lanes===6?100:lanes===4?80:lanes===2?60:40,
  length:Math.hypot(x2-x1,y2-y1),kind:kind||(lanes===1?'alley':'road'),zone:zoneAt((x1+x2)/2,(y1+y2)/2)};
 edges.push(e);
 u.links.push({to:v.id,edge:e.id});v.links.push({to:u.id,edge:e.id});
 return e;
}
for(let j=0;j<ys.length;j++)for(let i=0;i<xs.length;i++){
 if(i<xs.length-1&&!missingY.has(i+','+j)){
  const tunnel=(j===13&&[7,8].includes(i))||(j===5&&i===9);
  link(junction(i,j),junction(i+1,j),yWidth[j],tunnel?'tunnel':undefined);
 }
 if(j<ys.length-1&&!missingX.has(i+','+j)&&(j!==11||bridges.includes(i))){
  link(junction(i,j),junction(i,j+1),xWidth[i],j===11?'bridge':undefined);
 }
}
// Cut side streets into selected long parcels. Some let drivers cross a
// car park, others end in a loading court. All are real graph edges.
function join(x,y){
 const old=nodes.find(v=>v.x===x&&v.y===y);
 if(old)return old;
 const e=edges.find(e=>x>=e.x1&&x<=e.x2&&y>=e.y1&&y<=e.y2);
 if(!e)throw Error('Missing street junction');
 const u=nodes[e.a],v=nodes[e.b],mid=node(x,y);
 u.links.find(l=>l.edge===e.id).to=mid.id;
 v.links=v.links.filter(l=>l.edge!==e.id);
 e.b=mid.id;e.x2=x;e.y2=y;e.length=Math.hypot(x-u.x,y-u.y);
 mid.links.push({edge:e.id,to:u.id});link(mid,v,e.width,e.kind);
 return mid;
}
function sideStreet(id,from,to){
 const b=blocks[id],horizontal=b.h>b.w;
 const start=horizontal?b.x:b.y,len=horizontal?b.w:b.h;
 const end=to??start+len-132;
 const center=horizontal?b.y+b.h/2:b.x+b.w/2;
 const middle=(horizontal?ys:xs).find(v=>Math.abs(v-center)<90)??center;
 const axis=along=>horizontal?[along,middle]:[middle,along];
 const a=join(...axis(from)),z=to?join(...axis(to)):node(...axis(end));
 link(a,z,76,'alley');
 const far=end+38,part=to?len:far-start;
 if(horizontal){
  const height=b.h;
  b.h=middle-38-b.y;b.w=part;
  block(b.x,middle+38,part,height-b.h-76,b.kind);
  if(!to)block(far,b.y,len-part,height,b.kind);
 }else{
  const width=b.w;
  b.w=middle-38-b.x;b.h=part;
  block(middle+38,b.y,width-b.w-76,part,b.kind);
  if(!to)block(b.x,far,width,len-part,b.kind);
 }
}
sideStreet(0,146,568);
sideStreet(22,965,1360);
sideStreet(69,1320,1760);
sideStreet(72,2400,2852);
sideStreet(105,5350,5843);
sideStreet(30,2852);
sideStreet(75,3150);
sideStreet(97,4860);
for(const b of blocks){
 if(b.kind==='park')b.radius=Math.min(70,b.w*.3,b.h*.3);
}

// Riverside circle. A 100-unit circular island has the same collision
// boundary and map footprint as the flower bed painted inside the ring.
const roundabout=junction(3,10);
roundabout.roundabout=true;
block(roundabout.x-50,roundabout.y-50,100,100,'island');
blocks.at(-1).radius=50;
// Static buckets keep geometry queries independent of the size of the city.
const size=320,cell=(x,y)=>Math.floor(x/size)+Math.floor(y/size)*64;
const solids=new Map(),roads=new Map();
function index(map,obj,x1,y1,x2,y2){
 for(let i=Math.floor(x1/size);i<=Math.floor(x2/size);i++)for(let j=Math.floor(y1/size);j<=Math.floor(y2/size);j++){
  const k=i+j*64;
  if(!map.has(k))map.set(k,[]);
  map.get(k).push(obj);
 }
}
for(const b of blocks)index(solids,b,b.x-125,b.y-125,b.x+b.w+125,b.y+b.h+125);
for(const e of edges)index(roads,e,e.x1-190,e.y1-190,e.x2+190,e.y2+190);
export function blocksNear(x,y,r=100){
 const list=r<=125?solids.get(cell(x,y))||[]:blocks;
 return list.filter(b=>b.x<=x+r&&b.x+b.w>=x-r&&b.y<=y+r&&b.y+b.h>=y-r);
}
export function nearestRoad(x,y){
 let best,score=Infinity;
 for(const e of roads.get(cell(x,y))||edges){
  const dx=Math.max(e.x1-x,0,x-e.x2),dy=Math.max(e.y1-y,0,y-e.y2);
  const d=dx*dx+dy*dy;
  if(d<score||(d===score&&e.width>best.width)){score=d;best=e;}
 }
 return best;
}
const start={x:xs[3]+xWidth[3]/4,y:1810,angle:0,node:junction(3,4).id};
start.edge=nodes[start.node].links.find(l=>nodes[l.to].y>ys[4]).edge;
export const CITY={w:W,h:H,blocks,nodes,edges,start,landmarks,riverY,riverH,roundabout};
