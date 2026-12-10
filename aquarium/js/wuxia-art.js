// Small foreground props stay separate from the painted rooms for depth sorting.
const paths=new Map();
function path(c,d,fill,edge=null,width=1.45){
  let shape=paths.get(d);
  if(!shape){shape=new Path2D(d);paths.set(d,shape);}
  if(fill){c.fillStyle=fill;c.fill(shape);}
  if(edge){c.strokeStyle=edge;c.lineWidth=width;c.lineJoin='round';c.lineCap='round';c.stroke(shape);}
}
function oval(c,x,y,rx,ry,fill,edge=null,width=1){
  c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=fill;c.fill();
  if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke();}
}
export function shadow(c,x,y,w=12){
  oval(c,x,y+1,w,Math.max(2,w*.23),'rgba(27,40,46,.32)');
}
const rim='#333447',wood='#906144',pale='#e5c594',iron='#637481';

function teaTable(c,w,h){
  c.save();c.scale(w/54,h/16);
  path(c,'M-23 -6 L-20 -6 L-19 0 L-23 1 Z M18 -6 L22 -6 L22 0 L19 0Z','#73533e',rim);
  path(c,'M-26 -16 L-17 -24 L23 -24 L27 -18 L27 -12 L-25 -10Z',wood,rim);
  path(c,'M-26 -16 L-17 -24 L22 -24 L26 -18 L-23 -14Z','#c68e5d',rim,1);
  path(c,'M-20 -11 L24 -14 M-18 -20 L18 -21',null,'#e2b681',.8);
  oval(c,5,-20,8,2.2,'#735d50');path(c,'M0 -22 Q-1 -29 5 -29 Q12 -29 12 -22 Q11 -18 5 -18 Q0 -19 0 -22Z','#9fae9d',rim,1);
  path(c,'M10 -26 q7 -3 5 2 q-1 4 -4 2 M1 -24 l-5 -4 l1 5 l4 1 M2 -29 q3 -4 6 -1',null,rim,1.3);
  oval(c,-11,-18.7,3.5,1.5,'#e0d9bb',rim,.9);
  path(c,'M-14 -18.6 q0 5 3 5 q3 0 3 -5', '#a2b7ad',rim,.8);
  c.restore();
}
function rock(c,w,h){
  c.save();c.scale(w/32,h/18);
  path(c,'M-16 -4 Q-15 -14 -8 -19 L2 -24 Q10 -22 13 -16 L17 -5 Q15 -1 4 0 L-9 -1Z','#8c9c93','#596e69');
  path(c,'M-14 -7 L-7 -17 L2 -21 L7 -20 L3 -11 L-7 -7Z','#b4b9a0');
  path(c,'M5 -21 L12 -14 L16 -5 Q10 -2 4 -2L6 -10Z','#71877f');
  path(c,'M-12 -12 l6 -4 l4 1 l4 -4 l4 1',null,'#9aa776',2);
  c.restore();
}
function resident(c,role,t,lean=0){
  const helper=role==='porter', body=helper?'#738e87':'#72596a', light=helper?'#adba99':'#c59284';
  c.save();c.rotate(lean);c.translate(0,Math.sin(t*2)*.45);c.scale(.88,.88);
  if(helper){
    path(c,'M-16 -35 Q-27 -34 -27 -25 L-25 -13 Q-24 -9 -16 -11 L-10 -21Z','#aa8256',rim);
    path(c,'M-25 -28 l9 -3 m-7 8 l8 -3 m-7 7 l6 -2',null,'#d5b77a',1.4);
  }
  path(c,'M-10 -14 L-1 -15 L-2 -3 Q-5 0 -12 -2Z M1 -15 L12 -15 L12 -4 Q7 0 4 -2Z','#4d515e',rim);
  path(c,'M-12 -4 q5 1 10 0 q2 4 -1 5 l-12 0 q-2 -3 3 -5Z M4 -4 q5 2 9 -1 q6 3 4 6 L4 1Z','#42414a',rim,1.2);
  path(c,'M-9 -34 Q-17 -33 -19 -23 L-14 -17 L-13 -8 Q0 -5 14 -10 L14 -21 L20 -24 Q16 -31 8 -35Z',body,rim);
  path(c,'M-10 -34 L0 -26 L9 -34 L13 -32 L1 -20 L-3 -21Z',light,rim,1);
  path(c,'M-13 -19 Q1 -16 14 -21 L14 -17 Q3 -13 -13 -15Z','#684d45',rim,.85);
  if(!helper)path(c,'M-2 -17 Q5 -16 10 -18 L10 -7 L1 -6Z','#d9ba94',rim,.8);
  oval(c,-16,-22,3.3,4.1,'#d49b78',rim,1);oval(c,16,-23,3.2,3.8,'#dba27c',rim,1);
  path(c,'M-7 -39 L7 -39 L7 -32 Q0 -27 -6 -32Z','#d4a17e',rim,1);
  path(c,'M-15 -47 Q-16 -61 0 -63 Q14 -63 16 -49 L14 -42 Q12 -34 2 -33 Q-10 -32 -14 -41Z','#e7b08a',rim);
  oval(c,-5,-44,1.7,2.6,'#2d303e');oval(c,8.2,-45,1.6,2.55,'#2d303e');
  path(c,'M-8 -49 q4 -2 7 0 M5 -50 q4 -2 7 0',null,rim,1.6);
  if(helper){
    path(c,'M-17 -51 Q-16 -60 -5 -62 Q2 -68 7 -67 Q15 -61 17 -51 Q6 -48 -17 -51Z','#727a82',rim);
    path(c,'M-24 -52 Q-4 -60 3 -65 Q13 -60 23 -53 Q13 -48 -5 -48 Q-16 -48 -24 -52Z','#c69f64',rim);
    path(c,'M-19 -52 Q0 -53 13 -56 M-8 -54 l9 -7 m2 6 2 -5',null,'#f3ce8f',1.3);
    path(c,'M-2 -37 q4 2 8 -1',null,'#986b55',1);
  }else{
    path(c,'M-15 -46 Q-20 -63 -4 -63 Q3 -69 13 -62 Q20 -58 15 -45 L11 -54 Q5 -57 4 -60 Q0 -53 -9 -53 L-12 -43Z','#413941',rim,1.3);
    path(c,'M-3 -37 Q1 -42 4 -38 Q6 -42 10 -38 Q7 -36 4 -37 Q1 -35 -3 -37Z','#493c3e');
    oval(c,-2,-63,6,4.5,'#44404e',rim,1);
  }
  c.restore();
}
export function drawResident(c,role,x,y,t,scale=1,lean=0){
  shadow(c,x,y,12*scale);c.save();c.translate(x,y);c.scale(scale,scale);resident(c,role,t,lean);c.restore();
}
export function drawObstacle(c,object){
  if(object.kind==='gap')return;
  const x=object.x+object.w/2,y=object.y+object.h;
  c.save();c.translate(x,y);shadow(c,1,0,object.w*.5);
  if(object.kind==='table')teaTable(c,object.w,object.h);
  else if(object.kind==='rock')rock(c,object.w,object.h);
  c.restore();
}
export function drawEvidence(c,id,x,y,t){
  c.save();c.translate(x,y);shadow(c,0,0,id==='fork'?12:9);
  if(id==='fork'){
    path(c,'M-2 0 L-1 -36 L3 -37 L4 0Z','#a47d54',rim);
    path(c,'M-18 -30 L-12 -35 L15 -33 L15 -25 L-13 -25Z','#ba8d60',rim);
    path(c,'M-12 -24 L14 -27 L21 -22 L16 -17 L-11 -16Z','#e5bc80',rim);
    path(c,'M0 -30 L-10 -29 m3 -3 l-4 3 4 2 M0 -21 l11 -1 m-3 -3 4 3 -3 2',null,'#603e36',1.4);
  }else if(id==='pack'){
    path(c,'M-14 -6 L-10 -18 Q0 -25 10 -20 L16 -10 L12 -2 Q0 1 -13 -2Z','#b4784d',rim);
    path(c,'M-10 -17 Q0 -13 11 -19 M-4 -18 l6 16 M3 -19 l7 13',null,'#f3d294',1.8);
    path(c,'M-4 -18 q-3 -7 1 -5 l4 3 q2 -7 6 -4 q1 3 -5 6',null,'#805b42',1.4);
  }else if(id==='tracks'){
    path(c,'M-15 -2 Q-8 -11 -4 -24 Q7 -26 15 -31 M-5 -20 L-12 -23',null,'#78654d',2.2);
    const drift=Math.sin(t*3)*1.4;c.save();c.translate(drift,0);
    path(c,'M3 -24 Q8 -21 15 -26 L12 -18 Q10 -14 13 -9 L6 -11 Q6 -18 0 -19Z','#6697b1',rim);
    path(c,'M3 -22 Q9 -19 12 -22',null,'#a7d3da',1.3);c.restore();
  }else if(id==='gap'){
    path(c,'M-8 0 L-10 -10 L-5 -13 L-2 -3 L1 -5 L6 -3 L9 1Z','#718094','#394659',1);
    path(c,'M5 -5 l3 -4 4 2',null,'#a0a6ad',1.4);
  }else if(id==='eaves'){
    path(c,'M-12 -2 Q-6 -16 14 -23 Q12 -11 3 -5 Q-4 -1 -12 -2Z','#b8bdc4','#45586a');
    path(c,'M-15 0 Q0 -6 11 -18 M-2 -6 l2 -5 M4 -10 l1 -4',null,'#e6dcc5',1.1);
  }else{
    path(c,'M-12 -12 L7 -17 L15 -7 L-3 -2Z','#f5dbab','#73513f');
    path(c,'M-7 -11 l11 -3 M-5 -8 l8 -2',null,'#926d55',1.1);
    oval(c,6,-7,1.8,1.4,'#bd7354');
  }
  c.restore();
}
export function questMarker(c,x,y,time,close){
  const dy=Math.sin(time*3.1)*2;
  c.save();c.translate(x,y+dy);c.fillStyle=close?'#b4eee1':'#ffe4a5';c.strokeStyle='#52495c';c.lineWidth=1.5;
  c.beginPath();c.moveTo(0,5);c.lineTo(-4.5,-1);c.quadraticCurveTo(-6,-4,-3,-5);c.lineTo(3,-5);c.quadraticCurveTo(6,-4,4.5,-1);c.closePath();c.fill();c.stroke();
  c.restore();
}

export function roofGap(c,crossing,route,step,time){
  // A recessed lower roof is visible between the two broken rows of tiles.
  c.save();c.beginPath();c.rect(0,301,390,29);c.clip();c.fillStyle='#202d46';c.fillRect(0,301,390,29);
  for(let i=-1;i<18;i++){
    let x=i*25+6;
    c.fillStyle=i%2?'#384862':'#42516b';c.beginPath();c.moveTo(x,329);c.lineTo(x+13,309);c.lineTo(x+25,310);c.lineTo(x+17,330);c.fill();
  }c.restore();
  for(let side=0;side<2;side++){
    const y=side?328:301,d=side?-1:1;
    c.beginPath();c.moveTo(0,y);
    for(let x=0,i=0;x<=405;x+=15,i++){c.lineTo(x,y+Math.sin(i*2.79+side)*2);c.lineTo(x+8,y+d*(2+i%3));}
    c.strokeStyle=side?'#7f8da0':'#172538';c.lineWidth=3;c.stroke();
  }
  if(route==='rescue'&&step>=1){
    const t=crossing?.progress??(step>=2?1:0);const fromX=206,farX=205;
    for(const x of [199,212]){
      c.strokeStyle='#b38a5a';c.lineWidth=3.5;c.beginPath();c.moveTo(x,294);c.lineTo(x-1,303);c.stroke();
    }
    if(t>0){
      const nearY=296+Math.min(1,t*2)*48, slack=Math.max(0,1-t*1.8)*10;
      c.beginPath();c.moveTo(farX,294);c.quadraticCurveTo(fromX+slack+3,(294+nearY)/2+slack,fromX,nearY);
      c.lineWidth=4.2;c.strokeStyle='#4a3944';c.stroke();
      c.lineWidth=2.25;c.strokeStyle='#e5b981';c.stroke();
      c.fillStyle='#ebe4ae';for(let y=301;y<nearY;y+=9){c.fillRect(fromX-2.3,y,4.6,1.6);}
    }
    drawResident(c,'porter',185,296,time,.76,crossing?Math.sin(t*Math.PI*2)*.10:-.03);
  }
}

export function strandedBank(c,x,y,time){
  c.save();c.translate(x,y);
  path(c,'M-34 -14 Q-19 -21 -7 -13 Q2 -7 12 -8 Q21 -11 28 -1 Q33 8 15 13 Q5 12 -5 15 Q-19 21 -35 12 Q-46 3 -34 -14Z','#709da1','#657c76',1.6);
  path(c,'M-34 -8 Q-25 -12 -17 -9 M-16 6 Q-2 9 6 4 M6 -3 Q16 -7 23 -3',null,'#aed0c6',1.1);
  for(let i=0;i<2;i++){const p=(time*.48+i*.5)%1;c.globalAlpha=(1-p)*.65;c.strokeStyle='#e1e1bc';c.lineWidth=1;c.beginPath();c.ellipse(-6,2,2+8*p,1+2*p,0,0,Math.PI*2);c.stroke();}
  c.globalAlpha=1;path(c,'M-11 2 L-10 -5 L-4 -8 L3 -7 L6 -3 L4 2Z','#7b8b7d','#526e69',1.1);
  path(c,'M18 10 Q23 4 27 4 Q32 5 34 12 L33 16 L23 16Z','#9c9f87','#667e72',1.2);
  c.restore();
}
export function ropeBetween(c,x1,y1,x2,y2,sag){
  c.beginPath();c.moveTo(x1,y1);c.quadraticCurveTo((x1+x2)*.5,(y1+y2)*.5+sag,x2,y2);
  c.strokeStyle='#60483a';c.lineWidth=3.3;c.stroke();c.strokeStyle='#e5bd83';c.lineWidth=1.8;c.stroke();
}
