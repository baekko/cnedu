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
