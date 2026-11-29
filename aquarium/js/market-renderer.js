import {FieldRenderer,box,oval,text} from './field-renderer.js?v245';
import {drawExplorer} from './heroes.js?v=155';
import {beginScene} from './layout.js';
import {MARKET_JUNCTIONS,MARKET_ROADS,MARKET_STALLS} from './market-core.js';

const WIDTH=390,HEIGHT=500;
const CARGO={
 vegetable:{line:'#456b48',bg:'#e4ead0'},
 fish:{line:'#376a7b',bg:'#dde9ee'},
 ricecake:{line:'#925c50',bg:'#f1e2d9'},
};

function asset(path){
 return new Promise((resolve,reject)=>{
  const image=new Image();
  image.onload=()=>resolve(image);
  image.onerror=()=>reject(Error('전통시장 그림을 불러오지 못했어요.'));
  image.src=new URL('../assets/'+path,import.meta.url).href;
 });
}

export async function loadMarketAssets(character){
 const idle=character.id+'-idle.webp';
 const [vegetable,fish,ricecake,cart,hero]=await Promise.all([
  asset('market/vegetable.webp'),asset('market/fish.webp'),asset('market/ricecake.webp'),
  asset('market/cart.webp'),asset('hero-v153/'+idle),
 ]);
 return {vegetable,fish,ricecake,cart,[idle]:hero};
}

function fit(c,img,x,y,maxW,maxH){
 const scale=Math.min(maxW/img.width,maxH/img.height),w=img.width*scale,h=img.height*scale;
 c.drawImage(img,x-w/2,y-h/2,w,h);
}

function strokePaths(c,routes,width,color){
 c.lineWidth=width;c.strokeStyle=color;c.lineCap='round';c.lineJoin='round';c.beginPath();
 for(const route of routes)route.forEach(([x,y],i)=>i===0?c.moveTo(x,y):c.lineTo(x,y));
 c.stroke();
}

function rim(c,x,y,w,h,color,radius=5,width=1){
 c.lineWidth=width;c.strokeStyle=color;c.beginPath();c.roundRect(x,y,w,h,radius);c.stroke();
}

function planter(c,x,y,size){
 oval(c,x+2,y+5,size*17,size*8,'#6e675028');
 oval(c,x,y,size*15,size*10,'#917959');
 oval(c,x,y-2,size*12.5,size*8,'#594c40');
 for(const [dx,dy,r,tone] of [[-7,-2,6,'#678460'],[0,-7,7,'#6e9068'],[7,-1,5,'#78936d'],[-1,1,5,'#8da47b']]){
  oval(c,x+dx*size,y+dy*size,r*size,r*.84*size,tone);
 }
}

function crates(c,x,y){
 oval(c,x+13,y+18,17,8,'#80654d27');
 for(const [dx,dy] of [[0,0],[13,8]]){
  box(c,x+dx,y+dy,16,14,'#bc9266',2);
  box(c,x+dx+2,y+dy+2,12,10,'#9f7852',1);
  c.strokeStyle='#c7a275';c.lineWidth=.8;c.beginPath();
  c.moveTo(x+dx+4,y+dy+3);c.lineTo(x+dx+4,y+dy+11);
  c.moveTo(x+dx+10,y+dy+3);c.lineTo(x+dx+10,y+dy+11);c.stroke();
 }
}

function sceneBackground(images){
 const canvas=document.createElement('canvas');canvas.width=WIDTH*2;canvas.height=HEIGHT*2;
 const c=canvas.getContext('2d');c.scale(2,2);
 const light=c.createLinearGradient(0,0,WIDTH,HEIGHT);light.addColorStop(0,'#eee2c6');light.addColorStop(1,'#d9c8a8');
 c.fillStyle=light;c.fillRect(0,0,WIDTH,HEIGHT);
 for(let row=0;row<29;row++){
  for(let col=-1;col<15;col++){
   const x=col*28+(row%2)*14,y=row*18;
   box(c,x+1,y+1,26.7,16.7,(row*13+col*17)%4===0?'#f3e9d74d':'#b59a711b',2);
  }
 }
 strokePaths(c,MARKET_ROADS,60,'#b4a1845d');
 strokePaths(c,MARKET_ROADS,54,'#f9f1d7b8');
 c.save();c.setLineDash([2,7]);
 strokePaths(c,MARKET_ROADS,1,'#a7936b75');c.restore();
 for(const {x,y} of MARKET_JUNCTIONS){
  box(c,x-25,y-25,50,50,'#e3d4b7',8);
  rim(c,x-25.5,y-25.5,51,51,'#eae0c7',8);
  for(const dx of [-17,8])for(const dy of [-17,8]){
   box(c,x+dx,y+dy,9,9,'#eadec5',1.5);
  }
 }
 for(const [kind,stall] of Object.entries(MARKET_STALLS)){
  const side=stall.x>WIDTH-70,cargo=CARGO[kind];
  fit(c,images[kind],stall.x,stall.y-(side?43:47),side?60:110,side?58:78);
  box(c,stall.x-22,stall.y-16,44,32,cargo.bg,6);
  c.save();c.setLineDash([3,3]);rim(c,stall.x-22,stall.y-16,44,32,cargo.line,6);c.restore();
  box(c,stall.x-23,stall.y-25,46,15,'#fbf5e5',5);
  text(c,stall.name,stall.x,stall.y-17.5,10,cargo.line);
 }
 for(const [x,y,s] of [[34,80,1],[195,49,.9],[350,65,1.1],[31,366,.88],[177,357,.95],[349,396,.9],[195,444,1.1]]){
  planter(c,x,y,s);
 }
 for(const [x,y] of [[26,112],[175,116],[338,116],[26,327],[344,434]])crates(c,x,y);
 return canvas;
}

function cargo(c,kind){
 const tint=CARGO[kind];
 box(c,-13,-8,18,16,tint.bg,3);
 rim(c,-13,-8,18,16,tint.line,3,1);
 if(kind==='vegetable'){
  for(const y of [-4,0,4]){
   c.fillStyle='#d88956';c.beginPath();c.moveTo(-9,y);c.quadraticCurveTo(-3,y-3,0,y-1);
   c.lineTo(2,y);c.quadraticCurveTo(-2,y+2,-9,y);c.fill();
   c.strokeStyle='#668d58';c.lineWidth=1.2;c.beginPath();c.moveTo(-1,y);c.lineTo(2,y-1.4);c.stroke();
  }
 }else if(kind==='fish'){
  for(const y of [-3.3,3.3]){
   oval(c,-6,y,4.3,2.2,'#79a7b4');
   c.fillStyle='#527f90';c.beginPath();c.moveTo(-2.3,y);c.lineTo(1.6,y-2);c.lineTo(1.6,y+2);c.fill();
   oval(c,-8.3,y-.3,.62,.62,'#294f60');
  }
 }else{
  for(const x of [-9,-4,1])for(const y of [-3,2.6]){
   oval(c,x,y,2.1,2.05,(x+y)<-6?'#e3b1a9':'#fcf0d9');
  }
 }
}

function drawCart(c,img,cart,selected){
 c.save();c.translate(cart.x,cart.y);
 oval(c,1.4,4,20,12,'#4839273b');
 if(selected){
  c.lineWidth=2;c.strokeStyle='#f8f4e8';c.beginPath();c.arc(0,0,24,0,Math.PI*2);c.stroke();
  c.lineWidth=1.3;c.strokeStyle='#456a64';c.stroke();
 }
 c.rotate(cart.angle);
 fit(c,img,0,0,48,35);
 if(cart.state!=='unloading'||cart.unloadLeft>cart.unloadSeconds*.45)cargo(c,cart.kind);
 c.restore();
}

function labelForCart(c,cart,selected){
 const state=cart.state;
 let label,fill,ink;
 if(state==='held'){label='정지';fill='#e8c3b8';ink='#7a4740';}
 else if(state==='blocked'){label='길 막힘';fill='#eed7bb';ink='#825335';}
 else if(state==='unloading'){label='짐 내리는 중';fill='#f8f0d9';ink='#605d4e';}
 else if(selected){label='이동';fill='#dcece0';ink='#345d53';}
 else return;
 const nearStall=Object.values(MARKET_STALLS).some(stall=>Math.abs(cart.x-stall.x)<43&&Math.abs(cart.y-stall.y)<35);
 const w=label.length*10+11,y=nearStall?cart.y+22:cart.y-30;
 const x=Math.max(w/2+2,Math.min(WIDTH-w/2-2,cart.x));
 box(c,x-w/2,y,w,15,fill,6);rim(c,x-w/2,y,w,15,'#fdf6e6',6,.85);
 text(c,label,x,y+7.8,9,ink);
}

function route(c,cart,selected){
 const ahead=[[cart.x,cart.y],...cart.route.slice(cart.waypoint)];
 if(ahead.length<2)return;
 const tint=CARGO[cart.kind].line;
 c.save();c.globalAlpha=selected ? .83 : .48;
 c.setLineDash(selected?[5,4]:[3,5]);
 c.lineDashOffset=0;
 strokePaths(c,[ahead],selected?3.4:2.5,'#fff5dc');
 strokePaths(c,[ahead],selected?1.8:1.2,tint);
 c.restore();
}

export class MarketRenderer extends FieldRenderer{
 constructor(canvas,images){
  super(canvas,images);this.background=sceneBackground(images);
 }

 hitCart(game,x,y){
  return game.cartAt(x,y)?.id??null;
 }

 briefing(c,character,time){
  const x=104+14*Math.sin(time*1.8);
  drawExplorer(c,this.images,character,{x:47,y:106,dir:'right',moving:false,hammerAge:99});
  drawCart(c,this.images.cart,{x,y:82,angle:0,kind:'vegetable',state:'moving'},false);
 }

 draw(game,character){
  if(!game)return;
  const c=this.c;beginScene(c);c.clearRect(0,0,WIDTH,844);
  c.save();c.translate(0,170);c.beginPath();c.rect(0,0,WIDTH,HEIGHT);c.clip();
  c.drawImage(this.background,0,0,WIDTH,HEIGHT);
  if(character){
   oval(c,45,462,15,4,'#51463438');
   drawExplorer(c,this.images,character,{x:45,y:462,dir:'right',moving:false,hammerAge:99});
  }
  const carts=game.carts.filter(cart=>cart.state!=='delivered'&&cart.state!=='incoming');
  const selected=game.selected?.id;
  for(const cart of carts)if(cart.state!=='unloading')route(c,cart,cart.id===selected);
  for(const cart of [...carts].sort((a,b)=>a.y-b.y))drawCart(c,this.images.cart,cart,cart.id===selected);
  for(const cart of carts)labelForCart(c,cart,cart.id===selected);
  if(game.demoTap?.until>game.elapsed){
   const {x,y,until}=game.demoTap,life=Math.min(1,(until-game.elapsed)/.5);
   c.save();c.globalAlpha=life;c.lineWidth=2.2;c.strokeStyle='#518f81';c.beginPath();
   c.arc(x,y,14+(1-life)*20,0,Math.PI*2);c.stroke();c.restore();
  }
  this.end(c,game,false);
 }
}
