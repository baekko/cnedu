// Small, readable silhouetted hazards, in the same ground-relative space as the rider.
const ink='#522f32';
function shape(c,d,fill,stroke=ink,w=1.7){
  const path=new Path2D(d);
  if(fill){c.fillStyle=fill;c.fill(path);}
  if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke(path);}
}
export function oval(c,x,y,a,b,color){
  c.beginPath();c.ellipse(x,y,a,b,0,0,Math.PI*2);c.fillStyle=color;c.fill();
}
export function box(c,x,y,w,h,r,color){
  c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
}
export function label(c,word,x,y,size,color){
  c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';
  c.font='800 '+size+'px "Noto Sans KR", "Malgun Gothic", sans-serif';c.fillText(word,x,y);
}
export function star(c,x,y,r,fill){
  c.save();c.translate(x,y);c.scale(r,r);
  shape(c,'M0 -1 Q.12 -.1 1 0 Q.12 .1 0 1 Q-.12 .1 -1 0 Q-.12 -.1 0 -1',fill,null);c.restore();
}
export function log(c,x,y){
  c.save();c.translate(x,y);
  oval(c,1,0,32,4,'#59342f45');
  shape(c,'M2 -23L9 -35 14 -34 12 -20Z','#874434');
  shape(c,'M-18 -26 Q-22 -25 -23 -14 T-16 0H17 Q25 -1 25 -13 T18 -26Z','#995139');
  shape(c,'M-12 -22Q5 -26 19 -22 M-9 -18L0 -17 M8 -17L15 -17',null,'#eba764',2.4);
  shape(c,'M-12 -4L20 -5M6 -9L17 -10',null,'#663331',2.5);
  oval(c,-16,-13,10,14,ink);oval(c,-16,-13,8,12,'#ffd291');oval(c,-16,-13,5,8,'#c57b48');
  oval(c,-16,-13,3.6,6,'#ffe3a3');oval(c,-16,-13,1.5,3,'#aa583e');
  shape(c,'M-4 -26Q1 -16 -3 0L3 0Q7 -13 2 -26Z','#ed6043','#96312c',1.2);
  shape(c,'M-4 -24L2 -24M-2 -20L4 -20',null,'#fff1cf',1.5);
  shape(c,'M7 -29Q1 -38 -6 -34Q-2 -27 7 -29 M9 -30Q12 -43 21 -41Q20 -32 9 -30','#94be52','#466142',1.2);
  c.restore();
}
export function branch(c,x,y,wind,room){
  c.save();c.translate(x,y);
  oval(c,48,-12,24,4,'#44223736');
  shape(c,'M32 -16Q45 -39 28 -71L-31 -70Q-43 -74 -37 -86L19 -93L-29 -126L-26 -136L30 -111L41 -158L49 -158L46 -94Q57 -57 55 -32L64 -13L40 -12Z','#84453b');
  shape(c,'M48 -24Q53 -52 35 -84L41 -100M-30 -81 L26 -87',null,'#ca7a4c',4.5);
  shape(c,'M-32 -79L-13 -79M33 -74L41 -50',null,'#5a3431',2);
  shape(c,'M-29 -86L-21 -88L-16 -70L-25 -70Z','#f0523b','#822c35',1);
  shape(c,'M-25 -86L-21 -71',null,'#ffe1a0',2.6);
  c.translate(Math.sin(wind*2.9)*1.6,0);
  const pal=room===3?['#a3433d','#df6240','#ffb340']:['#245949','#448352','#95c547'];
  for(const [lx,ly,r] of [[0,-116,24],[24,-138,32],[56,-123,37],[-27,-118,18],[-10,-134,22],[78,-115,25]]){
    oval(c,lx,ly,r,r*.86,pal[0]);oval(c,lx-1,ly-6,r*.96,r*.8,pal[1]);
    oval(c,lx-4,ly-r*.65,r*.65,r*.32,pal[2]);
  }
  shape(c,'M-10 -96Q-21 -114 -30 -100Q-24 -91 -10 -96M-4 -90Q0 -104 11 -99Q10 -90 -4 -90',pal[2],pal[0],1);
  c.restore();
}
export function warrant(c,x,y,t){
  c.save();c.translate(x,y+Math.sin(5*t)*2.5);
  oval(c,0,0,19,19,'#fff1a95c');
  oval(c,0,-13,4,5,'#8e4329');oval(c,0,-13,2,3,'#ffde76');
  oval(c,0,0,14,14,'#743126');oval(c,0,0,12.4,12.4,'#fff3a0');
  oval(c,0,0,10.4,10.4,'#f9ae32');
  shape(c,'M-6 -2L0 -2L2 -6L2 -9L4 -6L6 -6L9 -3L8 -1L5 -2L4 2L7 5L5 6L1 3L-3 3L-5 7L-7 7L-5 2L-6 0Q-8 0 -9 4Q-10 -4 -6 -2Z','#743126',null);
  star(c,12,-11,4.5+Math.sin(7*t),'#ffffed');star(c,-16,7,3,'#fff6b5');
  c.restore();
}
export function depot(c,x,y,finish,t){
  c.save();c.translate(x,y-14);
  const red=finish?'#8c3831':'#a45138';
  oval(c,0,0,109,6,'#623d323d');
  for(let j=0;j<2;j++){
    box(c,-99+3*j,-6-6*j,198-6*j,7,2,j?'#ddc09a':'#9c795f');
  }
  box(c,-84,-92,168,80,2,'#6a4334');
  box(c,-80,-84,160,72,1,'#472a26');
  for(const i of [-1,1]){
    box(c,i*59-18,-74,36,61,1,'#f7d7a3');
    for(let j=0;j<5;j++)box(c,i*59-16+j*7,-74,2.5,61,0,'#a9663c');
    for(let j=0;j<5;j++)box(c,i*59-16,-73+j*14,33,3,0,'#a9663c');
  }
  for(const i of [-86,-37,37,86]){
    box(c,i-6,-89,12,78,2,'#61332d');
    box(c,i-4,-89,6,77,1,red);box(c,i-3,-80,2,65,1,'#df8050');
    box(c,i-8,-20,16,9,2,'#888275');
    box(c,i-8,-84,16,8,1,'#338277');
  }
  box(c,-95,-106,190,14,2,'#26615e');
  box(c,-92,-93,184,7,2,red);
  shape(c,'M-117 -113Q-81 -109 -66 -140L66 -140Q80 -109 117 -113Q111 -100 94 -97Q0 -88 -94 -97Q-111 -100 -117 -113Z','#35455b','#382338',2);
  for(let i=-10;i<=10;i++){
    const v=i*9.7;
    shape(c,'M'+(i*6.3)+' -137 L'+v+' '+(-96-6*(i/10)**2),null,'#657990',2.6);
    oval(c,v,-96-6*(i/10)**2,3.7,2.6,'#252d47');
  }
  shape(c,'M-74 -147 Q0 -141 74 -147 L69 -139 Q0 -135 -69 -139Z','#445c73','#282438',2);
  box(c,-30,-102,60,25,3,'#65352a');box(c,-28,-100,56,21,2,'#fbd589');box(c,-26,-98,52,17,2,'#26525a');
  label(c,finish?'한양':'역참',0,-89,13,'#fff4cd');
  for(const sign of [-1,1]){
    const px=sign*105;
    box(c,px-2,-151,4,148,1,'#632e2d');
    oval(c,px,-151,4,5,'#ffca61');
    c.save();c.translate(px,-146);
    c.scale(-1,1);c.rotate(Math.sin(t*5+sign)*.07);
    shape(c,'M0 0Q12 5 35 0L28 13L35 27Q15 30 0 26Z',sign<0?'#ca4037':'#235d8a','#593039',1.2);
    oval(c,14,14,6.5,6.5,'#ffdf98');c.restore();
  }
  c.restore();
}

// The clerk at the last post receives the token and bows.
export function clerk(c,x,y,bow=0) {
  c.save();c.translate(x,y);
  oval(c,0,1,19,3,'#49342c4d');
  for(const side of [-1,1]) {
    box(c,side*5-4,-11,8,9,2,'#fff6d7');
    box(c,side*5-6,-5,10,6,2,'#31263a');
  }
  shape(c,'M-8 -33Q-12 -25 -14 -8Q0 -4 13 -8L10 -30Z','#226872');
  shape(c,'M-1 -28L-5 -8M3 -23L6 -9',null,'#133b4c',1.5);
  c.rotate(-bow*.16);
  shape(c,'M-9 -35Q2 -39 8 -35Q14 -31 13 -21L-11 -19Z','#219285');
  shape(c,'M-9 -35L-4 -25L4 -35',null,'#fce8bd',3.5);
  box(c,-11,-21,23,4,1,'#442436');box(c,-4,-21,5,4,1,'#efac45');
  c.save();c.translate(-1,-44);c.rotate(-bow*.22);
  oval(c,0,-1,15,14,'#27213a');
  oval(c,-1,1,14,12,ink);oval(c,-1,1,13,11,'#ffcb93');
  oval(c,12,1,3,4,'#ffc485');oval(c,8,5,3.6,1.7,'#f49664');
  for(const i of [-9,2]){
    if(bow<.3)oval(c,i,1,1.25,2.3,ink);
    else box(c,i-2,0,4,1.4,.7,ink);
  }
  shape(c,'M-8 6Q-5 9 -2 6',null,'#983e38',1.3);
  shape(c,'M-11 -9L-10 -18Q-7 -24 9 -20L12 -9Z','#21314a');
  box(c,-12,-13,24,4,1,'#ab3035');oval(c,-2,-9,22,3.8,'#1b2439');oval(c,-2,-11,19,1,'#516582');
  c.restore();
  shape(c,'M8 -32Q17 -26 9 -18L-15 -21L-14 -31L3 -28Z','#26968a');
  box(c,-15,-31,5,11,2,'#fff5df');oval(c,-17,-25,4.5,4.5,'#ffc47a');
  c.restore();
}
