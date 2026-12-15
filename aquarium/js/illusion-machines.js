// Decorative faces are painted once in exhibit coordinates. Steps alone have
// vertical relief, so each riser is projected afresh and sorted back to front.
import {project,STEP} from './illusion-core.js';

const PI=Math.PI,TAU=2*PI;
const ink='#613951',brass=['#923e3c','#ee9347','#fff19b','#ffc461','#b75939'];
const ice=['#526ab8','#7eb9ec','#e4ffff','#9fd6ff','#5c77bc'];
function brushes(c){
  function paint(path,fill,stroke,width=1){
    const p=typeof path==='string'?new Path2D(path):path;
    if(fill){c.fillStyle=fill;c.fill(p);}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p);}
  }
  function ring(x,y,r,f,s,w=1){
    const p=new Path2D();p.arc(x,y,r,0,TAU);paint(p,f,s,w);
  }
  function grad(x,y,x2,y2,colors){
    const g=c.createLinearGradient(x,y,x2,y2);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));return g;
  }
  function jewel(x,y,r,color='#fff3b3'){
    c.save();c.translate(x,y);c.scale(r,r);
    paint('M0 -1 Q.09 -.08 .8 0 Q.09 .08 0 1 Q-.09 .08 -.8 0 Q-.09 -.08 0 -1',color);
    c.restore();
  }
  return {paint,grad,ring,jewel};
}
export function drawStairs(c,b,a){
  const {grad}=brushes(c),n=b.r>90?11:8,w=b.r>90?28:21;
  const face=(points,color,outline='#495c91',width=1.3)=>{
    c.beginPath();for(const p of points)c.lineTo(p.x,p.y);
    c.closePath();c.fillStyle=color;c.fill();
    if(outline){c.strokeStyle=outline;c.lineWidth=width;c.stroke();}
  };
  const indices=Array.from({length:n},(_,i)=>i);
  const cos=Math.cos(a*STEP),sin=Math.sin(a*STEP);
  if(cos>0)indices.reverse();
  const point=(x,i,d)=>project(b,a,x,b.r-2*i*b.r/n,i*b.rise/n+d);
  for(const i of indices){
    const p=(x,j=0,h=0)=>point(x,i+j,h-j*b.rise/n);
    const side=sin>0?w:-w;
    const A=p(-w),B=p(w),C=p(w,1),D=p(-w,1);
    const gradient=grad(A.x,A.y,B.x,B.y,['#f7b871','#fffacb','#ffffff','#d4f1ff','#93a3d7']);
    const depth=j=>12+j*b.rise/n;
    if(Math.abs(sin)>.001)face([p(side),p(side,0,-12),p(side,1,-depth(0)),p(side,1)],'#7185c4');
    const j=cos>=0?0:1;
    face([p(-w,j),p(w,j),p(w,j,-depth(j)),p(-w,j,-depth(j))],
      grad(A.x,A.y,B.x,B.y,['#41578b','#7fb8e8','#5882c4','#374f90']));
    face([A,B,C,D],gradient);
    face([p(-w),p(w),p(w,.18),p(-w,.18)],'#edaf63','#ae734a',.6);
    face([p(-w,.19),p(w,.19),p(w,.28),p(-w,.28)],'#fffbe0',null);
    for(const s of [-1,1]){
      const x=s*(w-4);
      face([p(x,.3),p(x+s*2,.62),p(x,.89),p(x-s*2,.62)],'#9e76ac',null);
    }
  }
  // End posts and pearl finials distinguish the upper landing.
  for(const s of [-1,1]){
    const head=point(w*s,n,11),base=point(w*s,n,-4);
    for(const [color,size] of [['#50437e',7],['#ffc769',4]]){
      c.beginPath();c.moveTo(head.x,head.y);c.lineTo(base.x,base.y);
      c.lineWidth=size;c.strokeStyle=color;c.stroke();
    }
    const {ring}=brushes(c);
    ring(head.x,head.y,5,'#ffcd65','#744461',1.4);
    ring(head.x-1,head.y-1.8,2.4,'#fffcd8');
  }
}

function arch(c,b){
  const {ring,paint,jewel,grad}=brushes(c),r=b.r,isFrame=b.kind==='frame';
  const path=new Path2D(),line=new Path2D();
  for(const p of b.points){line.lineTo(p.x,p.y);path.lineTo(p.x,p.y);}
  const width=r*.58;
  if(isFrame){path.lineTo(-width,-r*.65);path.lineTo(-width,r*.65);}
  else path.lineTo(7,r);
  path.closePath();
  c.save();c.clip(path);
  if(isFrame){
    // Tiny landscape painted inside a cut-corner gilt frame.
    c.rotate(-PI/2);
    c.fillStyle=grad(0,-width,0,width,['#564588','#f9aaa6','#ffde9d','#71ccc2']);
    c.fillRect(-r,-width-2,2*r,2*width+4);
    ring(-26,-12,11,'#fff9bf');
    paint('M-75 13L-55 -17 -35 4 -10 -5 3 1 33 -23 73 5V50H-75Z','#9074ac');
    paint('M-44 -5L-55 -17 -65 -4 -55 -9ZM18 -10L33 -23 46 -12 32 -16Z','#ffefda');
    paint('M-75 12 Q-34 -11 16 12 Q47 -4 75 3V50H-75Z','#447692');
    paint('M-75 7 Q0 14 75 7V50H-75Z','#6ac8cb');
    paint('M-33 13h23m-29 4h15m4 1h7m-7 5h20m19 -9h26','#fff', '#ffefb4',1.6);
    paint('M0 -15Q5 -17 7 -13Q8 -17 14 -17 M-4 -23Q-2 -25 0 -21Q1 -24 4 -24',null,'#493866',1.6);
  }else{
    c.fillStyle=grad(-52,-38,12,61,['#533f9f','#92dcff','#dcfbff','#6fc5ed','#7a63c8']);
    c.fillRect(-r,-r-2,r*2,2*r+4);
    paint('M-60 -44L10 -1V16L-60 -26ZM-60 -18L10 24V33L-60 -11Z','#ffffff77');
    const panes='M5 0H-53 M5 0 L-36 -36 M5 0 L-36 36 M-10 -74V74';
    paint(panes,null,'#364e92',5);paint(panes,null,'#fff3c1',2.8);
    ring(4,0,22,null,'#364e92',6);ring(4,0,22,null,'#fcd693',3.5);
    for(let i=0;i<7;i++){
      const a=i*PI/6;
      ring(4-16*Math.sin(a),16*Math.cos(a),2.7,'#ffe59e','#865b77',1);
    }
  }
  c.restore();
  const colors=isFrame?brass:ice,edge=isFrame?ink:'#354f87';
  paint(path,null,edge,10);paint(path,null,grad(-42,0,45,0,colors),6.8);
  paint(line,null,edge,24);
  paint(line,null,grad(-12,-r,13,r,colors),21);
  paint(line,null,isFrame?'#a54d41':'#425b9f',14);
  paint(line,null,isFrame?'#ffd289':'#91eafa',11);
  for(const idx of [0,30,80,130,160]){
    const {x,y}=b.points[idx];ring(x,y,6,'#fff1a6',edge,1.2);
    ring(x,y,3.8,isFrame?'#da5270':'#447ab6',edge,.8);jewel(x-1,y-1,2.8,'#fff');
  }
  if(!isFrame){
    for(const y of [-48,0,48]){
      ring(3,y,7,'#ffcf7b',ink,1.6);ring(3,y,4,'#b9688d',ink);
      jewel(2,y-1,3,'#fff');
    }
  }
}

function dial(c,r){
  const {ring,paint,jewel,grad}=brushes(c),w=r-21;
  ring(0,0,w+4,grad(-w,-w,w,w,brass),ink,2.4);
  ring(0,0,w-3,grad(-w,0,w,0,['#43337b','#7061aa','#322559']),'#713f66',2.5);
  ring(0,0,w-8,null,'#fbbd71',1.5);
  ring(0,0,w*.61,null,'#f9c184',1);
  ring(0,0,w*.54,null,'#ffdb92',1);
  for(let i=0;i<60;i++){
    c.save();c.rotate(i*TAU/60);
    const big=i%5===0;
    c.fillStyle=big?'#fff1b4':'#d5a7c5';c.fillRect(big?-1:-.5,9-w,big?2:1,big?5:2);
    if(big&&r>90){
      c.fillStyle='#ffe7a2';c.font='bold 14px Georgia,serif';c.textAlign='center';
      c.fillText(['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'][i/5],0,28-w);
    }
    if(i%10===0)jewel(0,w*.42,r*.057);
    c.restore();
  }
  c.save();c.rotate(PI*.64);
  const len=w*.63;
  paint('M-4 0L-4 '+(16-len)+' -8 '+(18-len)+' 0 '+(-len)+' 8 '+(18-len)+' 4 '+(16-len)+' 4 0Z','#d7776c',ink,1.8);
  c.restore();
}
function gear(c,r){
  const {paint,ring,grad}=brushes(c),p=new Path2D(),m=r-19;
  for(let i=0;i<14;i++){
    for(const [d,ext] of [[0,0],[.22,0],[.31,9],[.69,9],[.78,0]]){
      const a=TAU*(i+d)/14;
      p.lineTo((m+ext)*Math.sin(a),(m+ext)*Math.cos(a));
    }
  }
  p.closePath();
  const fill=grad(-r,-r,r*.6,r,brass);
  c.save();c.translate(0,6);paint(p,'#a35047','#3a2958',2.4);c.restore();
  paint(p,fill,ink,2);
  ring(0,0,m-6,'#342464',ink,2);ring(0,0,m-10,null,'#e99664',1.4);
  for(let j=0;j<8;j++){
    c.save();c.rotate(j*PI/4);paint('M-6 0L-4 -44H4L6 0Z',fill,ink,1.5);
    ring(0,-51,2,'#fff2b4',ink,.9);c.restore();
  }
  ring(0,0,28,fill,ink,2);ring(0,0,22,'#684085',ink,1.8);
}
function carousel(c,r){
  const {paint,ring,jewel,grad}=brushes(c),m=r-14;
  ring(0,4,m+2,'#9d4665',ink,2);
  for(let i=0;i<16;i++){
    c.save();c.rotate(i*TAU/16);
    const color=i%2?'#ffe9b4':'#f4667b';
    paint('M0 0Q9 -35 11 -55 Q0 -68 -11 -55Q-9 -35 0 0Z',color,'#8a4667',1.2);
    ring(0,-56,2.5,'#ffec9d',ink);
    c.restore();
  }
  ring(0,0,46,'#744896',ink,2);ring(0,0,42,null,'#ffc16f',2);
  ring(0,0,27,grad(-18,-20,8,22,brass),ink,1.5);
  for(const s of [-1,1]){
    c.save();c.scale(s,s);c.translate(33,0);
    for(const y of [-16,16])jewel(-3,y,5);
    paint('M-16 0H16',null,'#fbc45f',2);
    paint('M-7 6Q-14 6 -11 15Q-17 4 -8 2L-7 -4Q-12 -6 -10 -14L-7 -12 -4 -17 -1 -12 -3 -9Q5 -5 4 0L9 -8 12 -8 7 3 12 8 10 11 4 7 -4 7Z','#fff4c7','#512f57',1.1);
    paint('M-8 -5L-4 -4Q-2 0 -8 4Z','#f4838a',ink);
    c.restore();
  }
  ring(0,0,17,'#ffe682','#a9445a',1.8);
}
export function drawMachine(c,b){
  const {r,kind}=b;
  if(kind==='frame'||kind==='window'){arch(c,b);return;}
  const {paint,ring,grad,jewel}=brushes(c);
  if(kind==='clock')dial(c,r);
  if(kind==='gear')gear(c,r);
  if(kind==='carousel')carousel(c,r);
  const fill=grad(-15,0,15,0,brass),end=r-19;
  const tip=kind==='clock'?'M0 '+(-r-5)+'L-19 '+(-end)+'H-12':'M-12 '+(-r);
  const path=tip+'L-13 '+end+' Q-20 '+(r+6)+' 0 '+(r+6)+' Q20 '+(r+6)+' 13 '+end+
    (kind==='clock'?' L12 '+(-end)+'H19Z':' L12 '+(-r)+'Z');
  paint(path,fill,ink,2.2);
  const color=kind==='carousel'?'#e65b73':kind==='gear'?'#de7d4a':'#4e4d91';
  c.beginPath();c.roundRect(-7,-r+18,14,2*r-28,6);c.fillStyle=color;c.fill();
  for(const i of [-1,1]){
    jewel(0,i*r*.59,5.6,'#fff6b5');
    ring(0,i*r*.38,2.2,'#fff4ab');
  }
  ring(0,0,18,fill,ink,1.8);ring(0,0,12,grad(-8,-8,9,8,['#fff9cf','#fb879c','#c44382','#65356e']),ink,2);
  ring(-4,-4,3,'#fffcd0');jewel(6,5,4);
}
