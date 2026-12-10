// Coordinates in the book's scenes use the same origin as movement and collision.
const paths = new Map();
function paint(c, data, fill, edge, width = 1.3){
  let shape = paths.get(data);
  if(!shape){shape = new Path2D(data);paths.set(data,shape);}
  if(fill){c.fillStyle=fill;c.fill(shape);}
  if(edge){c.strokeStyle=edge;c.lineWidth=width;c.lineJoin='round';c.lineCap='round';c.stroke(shape);}
}
function ellipse(c,x,y,rx,ry,color){
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();
}
export function shadow(c,x,y,width=15){
  ellipse(c,x,y+1,width,Math.max(2,width*.2),'rgba(28,35,50,.30)');
}
export function questMarker(c,x,y,time,close){
  c.save();c.translate(x,y+Math.sin(time*3)*2);
  paint(c,'M0 6L-5 -1Q-7 -5 -3 -6H3Q7 -6 5 -1Z',close?'#abffe9':'#ffdda1','#4b4155',1.7);c.restore();
}
function air(c,room,t){
  c.save();c.lineCap='round';
  if(room===0){
    c.strokeStyle='rgba(206,225,237,.40)';c.lineWidth=1;
    for(let i=0;i<24;i++){
      const base=(i*97)%418,dist=(t*165+i*33)%516;
      const x=(base+413-dist*.09)%413;
      c.beginPath();c.moveTo(x,dist-12);c.lineTo(x-2.3,dist+2);c.stroke();
    }
  }else if(room===1||room===2||room===3){
    const snow=room===3,wind=room===2;
    for(let i=0;i<(snow?30:11);i++){
      const x=(i*71+t*(snow?11:wind?73:26))%430-18;
      const y=(i*43+t*(snow?22:wind?2.2:4))%503+Math.sin(t*1.6+i)*5;
      c.save();c.translate(x,y);c.rotate(snow?0:Math.sin(t*1.7+i)*.6+.27);
      if(snow){ellipse(c,0,0,1.2+i%3*.27,1.2+i%3*.27,'rgba(252,250,242,.82)');}
      else if(wind){
        c.strokeStyle='rgba(202,221,220,.39)';c.lineWidth=.9;c.beginPath();c.moveTo(-8,0);c.quadraticCurveTo(1,-2,10,0);c.stroke();
      }else{paint(c,'M-5 1Q-2 -3 5 0Q0 3 -5 1Z',i%2?'#a2b76d':'#94aa7b');}
      c.restore();
    }
  }else if(room===4){
    for(let i=0;i<11;i++){
      const x=(i*83+Math.sin(t*.8+i)*5)%395,y=390-(t*15+i*43)%320;
      ellipse(c,x,y,1.15,1.6,'rgba(255,178,134,.58)');
    }
  }
  c.restore();
}
export function environment(c,image,room,time){
  c.drawImage(image,0,0,390,500);
  air(c,room,time);
}
export function fieldObstacle(c,a){
  const x=a.x+a.w*.5,y=a.y+a.h;
  c.save();c.translate(x,y);c.scale(a.w/45,a.h/17);shadow(c,0,0,21);
  if(a.kind==='table'||a.kind==='bench'){
    paint(c,'M-19 -10H-15L-15 0H-19ZM13 -10H18V0H14Z','#584639','#483c37');
    paint(c,'M-23 -14 -16 -20 21 -20 23 -15V-11L-22 -10Z','#bd8c68','#63483c');
    paint(c,'M-20 -15 18 -15',null,'#e2b793',1);
  }else{
    paint(c,'M-22 -5-16 -15-3 -22 5 -20 14 -18 22 -6 17 -1-9 1Z','#82939a','#536575');
    paint(c,'M-14 -13-3 -20 5 -18-3 -13-10 -9Z','#acbab4');
    paint(c,'M1 -2 10 -10 13 -15 20 -6 16 -2Z','#697d87');
  }
  c.restore();
}
function rope(c,x1,y1,x2,y2){
  c.strokeStyle='#5d4545';c.lineWidth=3;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();
  c.strokeStyle='#e2ad75';c.lineWidth=1.6;c.stroke();
}
function trainingRack(c,ax,ay,floor,extent){
  const end=ax+extent;
  c.save();c.lineCap='round';
  c.strokeStyle='#574a40';c.lineWidth=6;c.beginPath();
  c.moveTo(end,floor);c.lineTo(end,ay+3);c.lineTo(ax-7,ay+1);c.stroke();
  c.strokeStyle='#bb9270';c.lineWidth=3;c.stroke();
  c.lineWidth=3;c.beginPath();c.moveTo(end,ay+33);c.lineTo(end-29,ay+3);c.stroke();
  c.strokeStyle='#e8c991';c.lineWidth=1.5;
  for(let i=0;i<3;i++){c.beginPath();c.moveTo(end-4,ay+4+i*3);c.lineTo(end+3,ay+i*3);c.stroke();}
  c.restore();
}
export function trainingProp(c,tr,floor,vertical,t){
  const x=tr.targetX,y=floor-tr.targetHeight*vertical,ax=tr.anchorX,ay=floor-tr.anchorHeight*vertical;
  c.save();c.lineJoin='round';c.lineCap='round';
  if(tr.skill==='kick'){
    trainingRack(c,ax,ay,floor,75);
    rope(c,ax,ay,x,y);c.save();c.translate(ax,ay);
    paint(c,'M-26 -2 20 -2 24 1-28 2Z','#744a41','#48383b');
    paint(c,'M1 0Q-9 -12 -13 -7Q-16 -3 -6 -1L-15 8-7 8 1 2 8 13 12 10 5 1Q17 3 16 -2Q16 -8 1 0Z','#ef847b','#8e4549',1);
    c.restore();c.save();c.translate(x,y);c.rotate(Math.atan2(ax-x,y-ay)*.4);
    ellipse(c,0,0,14,15,'#6d533e');ellipse(c,-.5,-1,12.5,13.5,'#d89e5c');
    paint(c,'M-11 -6Q-3 -13 10 -6M-13 -1Q-2 -9 12 -3M-12 5Q1 -4 13 3M-7 11Q3 2 12 7',null,'#f5cb86',1.6);
    paint(c,'M-5 -12Q1 -1 6 12M2 -13Q8 -3 10 6',null,'#967249',1.1);
    paint(c,'M-9 8Q-2 11 8 8L9 11Q0 14 -8 11Z','#cd6c67');c.restore();
  }else if(tr.skill==='wave'){
    const supportY=floor-111;
    trainingRack(c,216,supportY,floor,125);
    rope(c,x,supportY+2,x,y-20);
    c.save();c.translate(x,y);
    c.strokeStyle='#604e47';c.lineWidth=1.8;c.beginPath();c.arc(0,-15,5,Math.PI,Math.PI*2);c.stroke();
    paint(c,'M-8 -14Q-19 -5 -13 9Q-8 14 0 15Q11 15 14 6Q17 -6 8 -14Z','#ffd3a7','#73483f',1.6);
    paint(c,'M-5 -13Q-12 -2 -6 12M6 -12Q12 -1 7 12M0 -12V13',null,'#d77966',1.1);
    paint(c,'M-9 -16H9V-12H-9ZM-8 12H8V15H-8Z','#a85c4e','#674844',.9);
    paint(c,'M0 15V22M-2 20 -3 24M2 19 3 24',null,'#cb7261',1.4);c.restore();
  }else if(tr.skill==='rise'){
    trainingRack(c,ax,ay,floor,70);
    rope(c,ax,ay+2,x,y-16);
    // Chalk footsteps indicate the launch point for the bell drill.
    c.save();c.translate(164,floor+2);c.rotate(-.10);
    c.strokeStyle='rgba(255,231,174,.82)';c.lineWidth=1.2;c.setLineDash([2.7,2.4]);
    c.beginPath();c.ellipse(-3,0,7,2.4,0,0,Math.PI*2);c.ellipse(6,3,6,2.3,0,0,Math.PI*2);c.stroke();c.restore();
    c.save();c.translate(x,y);const angle=tr.bellTouched?Math.sin(t*17)*.24:Math.sin(t*2)*.045;c.rotate(angle);
    paint(c,'M-12 6Q-8 2 -9 -4Q-7 -13 -1 -13Q8 -14 9 -5Q9 2 13 6Q3 12 -12 6Z','#dcc08c','#6a5c50',1.8);
    paint(c,'M-9 5Q0 8 10 5M-5 -5Q-4 -9 0 -10',null,'#fff1b7',1.4);
    ellipse(c,0,8,2.2,3,'#65554d');c.restore();
  }else if(tr.skill==='break'){
    shadow(c,x,floor,24);
    paintShield(c,x,y,floor,tr.guarded,t);
  }
  c.restore();
}
function paintShield(c,x,y,floor,guarded,t){
  c.fillStyle='#5c514f';c.fillRect(x-3,y+4,6,floor-y-3);
  c.beginPath();c.moveTo(x-16,floor-1);c.lineTo(x,floor-7);c.lineTo(x+16,floor-1);
  c.strokeStyle='#655753';c.lineWidth=4;c.stroke();
  c.save();c.translate(x,y);c.scale(guarded?1:.44,1);c.rotate(guarded?0:Math.sin(t*5)*.09);
  paint(c,'M0 -29Q12 -28 21 -19L19 6Q16 22 0 31Q-16 22 -19 6L-21 -19Q-10 -28 0 -29Z',guarded?'#718d9b':'#b18b69','#424851',2);
  paint(c,'M0 -23Q10 -21 15 -15L14 4Q13 17 0 25Q-12 16 -14 4L-15 -15Z',null,guarded?'#c5dde2':'#edd3a7',1.5);
  paint(c,'M0 -13 8 -1 0 13-8 -1Z',guarded?'#cce9ef':'#ddbb8e','#596876',1.1);
  c.restore();
}
