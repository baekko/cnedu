// Drawing units are logical scene pixels. The art comes from closed vector
// paths, so it stays sharp at the same scale as the walking characters.
const paths = new Map();
export function paint(c,data,fill,stroke,width=1) {
  let path = paths.get(data);
  if (!path) {
    path = new Path2D(data);
    paths.set(data,path);
  }
  if (fill) {
    c.fillStyle=fill;
    c.fill(path);
  }
  if (stroke) {
    c.strokeStyle=stroke;
    c.lineWidth=width;
    c.stroke(path);
  }
}

export function line(c,data,color,width=1) {
  paint(c,data,null,color,width);
}

export function oval(c,x,y,rx,ry,color) {
  c.beginPath();
  c.ellipse(x,y,rx,ry,0,0,Math.PI*2);
  c.fillStyle=color;
  c.fill();
}

export function rect(c,x,y,w,h,color,r=0) {
  c.fillStyle=color;
  if (!r) {
    c.fillRect(x,y,w,h);
    return;
  }
  c.beginPath();
  c.roundRect(x,y,w,h,r);
  c.fill();
}

export function blossom(c,x,y,size,color) {
  c.save();
  c.translate(x,y);
  c.scale(size,size);
  for(let i=0;i<5;i++) {
    oval(c,0,-.61,.43,.54,color);
    c.rotate(Math.PI*2/5);
  }
  oval(c,0,0,.34,.34,'#ffca64');
  c.restore();
}

function bookStack(c,past,x,y,n) {
  const books = past ? ['#4f9d91','#c66a49','#ddae58','#49648e'] : ['#739190','#9a6d60','#bc9368','#585f7a'];
  for(let i=0;i<3;i++) {
    const offset=(i+n)%3;
    const left=x+offset, top=y-3.7*i;
    rect(c,left,top,12+offset,3.7,books[(i+n)%4],.6);
    rect(c,left+2,top+.8,10+offset,1.8,'#edd9ae',.5);
  }
}

export function bookcase(c,past,n) {
  const casing = past?'#6d3f36':'#614d51';
  const wood = past?'#c16e42':'#8f6e61';
  const edge = past?'#e8a55d':'#b59477';
  rect(c,1,10,43,31,'#3a283841',4);
  rect(c,1,-6,42,44,casing,1.8);
  rect(c,4,-2,36,36,past?'#523132':'#413b44');
  for (const x of [2,21,39]) rect(c,x,-3,3,38,wood);
  for (const y of [14,31]) {
    for (const x of [5,23]) {
      const stack=(x+y+n)%4;
      if (stack===0) {
        for(let i=0;i<4;i++) {
          rect(c,x+2+i*3.2,y-11,2.7,11,i%2 ? '#e7cf94':'#9fa792',1);
          rect(c,x+2+i*3.2,y-7,2.7,2,'#a94e38');
        }
      } else bookStack(c,past,x+1,y-4,stack);
    }
    rect(c,2,y,40,3,wood);
    rect(c,2,y,40,1,edge);
  }
  rect(c,0,-8,44,6,casing,1);
  rect(c,1,-7,42,3,wood,1);
  rect(c,2,-6,40,1,edge);
  if(!past && n%2===1) {
    line(c,'M2 -2 L14 10 M2 8 Q10 8 12 -1 M3 2 Q6 2 7 -1','#e1e6db9c',.8);
    paint(c,'M17 36 L24 34 29 38 21 40Z','#e2cfaa','#a78970',.7);
  }
}

function soil(c,planted) {
  oval(c,22,29,17,7,'#5880465e');
  oval(c,22,27,16,7,'#835843');
  oval(c,21,25.5,15,6,'#bf8350');
  oval(c,22,25,10,4,'#73493a');
  oval(c,9,29,2.2,1.6,'#dda56e');
  oval(c,31,30,1.6,1.1,'#e6b478');
  if (!planted) return;
  line(c,'M21 26 Q18 15 25 5 M20 18 L12 10','#634636',3);
  line(c,'M21 25 Q20 15 25 5 M20 18 L12 10','#b68b49',1.5);
  paint(c,'M23 12 Q15 -2 30 -5 Q33 7 23 12 M20 19 Q4 19 7 6 Q19 5 20 19 M23 17 Q31 4 39 10 Q36 22 23 17Z','#84bc4d','#467657',1.2);
  line(c,'M23 10 L27 0 M17 17 L10 10 M26 16 L34 12','#e1ef84',1.3);
}

function sluice(c,state) {
  const wood=state.past?'#b3613a':'#897162';
  oval(c,22,34,21,6,'#4759454d');
  rect(c,4,0,36,32,'#5b493d',2);
  rect(c,8,3,28,28,'#305269');
  if (!state.sluice) {
    paint(c,'M8 10H36V25L41 35H3L8 25Z','#61c6d0','#45898b');
    line(c,'M11 27L9 31 M18 26 V33 M27 29 V33 M34 29 L36 32','#e8fff3',1.8);
  }
  for(let i=0;i<(state.sluice?5:3);i++) {
    rect(c,7,1+6*i,30,5.5,wood,1);
    rect(c,7,2+6*i,30,1.2,'#ffcd8c77');
  }
  for(const x of [1,35]) {
    rect(c,x,-5,8,39,'#675751',1);
    rect(c,x+1,-4,5,37,'#b7aba1',1);
    rect(c,x,-6,8,4,'#f6dfab',1);
  }
  c.save();
  c.translate(22,7);
  c.rotate(state.sluice?Math.PI/4:0);
  oval(c,0,0,10,10,'#4e4442');
  oval(c,0,0,8.8,8.8,state.past?'#dd9847':'#9a5f40');
  oval(c,0,0,6,6,'#655049');
  line(c,'M-10 0H10 M0 -10V10','#f5bb65',2.5);
  oval(c,0,0,3,3,'#f9e09e');
  c.restore();
}

function lift(c,past,up) {
  const wood = past?'#b36a3f':'#8a7370';
  const rope = past?'#e0b76d':'#a2947c';
  rect(c,3,13,38,26,'#40313d',3);
  for(let y=14;y<35;y+=5) rect(c,4,y,36,4.5,wood,1);
  for (const x of [4,35]) {
    rect(c,x-1,-11,6,43,'#5b4142',1);
    rect(c,x,-10,4,40,wood);
    rect(c,x+2,-4,1.5,35,rope);
  }
  rect(c,1,-10,42,6,'#5b4142',1);
  rect(c,3,-9,38,3,wood);
  oval(c,22,-7,6,6,'#533535');
  oval(c,22,-7,4,4,rope);
  oval(c,22,-7,2,2,'#66472e');
  if(past) {
    c.save();
    c.translate(22,17);
    if(!up) c.scale(1,-1);
    paint(c,'M0 -10 L10 0 H4 V9 H-4 V0 H-10Z','#fff3bc','#6c472c',1.3);
    c.restore();
  } else {
    line(c,'M7 0 L37 25 M7 25 L37 0','#594342',5);
    line(c,'M7 0 L37 25 M7 25 L37 0','#ac8063',3);
  }
}

function attendant(c,keeper,t) {
  c.translate(22,35);
  oval(c,0,0,15,4,'#38384543');
  for (const side of [-1,1]) {
    c.save();
    c.scale(side,1);
    rect(c,2,-9,7,8,'#574d64',3);
    rect(c,2,-5,9,5,'#382f44',3);
    rect(c,4,-4,6,2,'#efe9db',1);
    c.restore();
  }
  const ink = '#3e3343';
  const robe = keeper?'#546994':'#58a18b';
  const sash = keeper?'#c65451':'#efae4e';
  c.translate(0,.65*Math.sin(t*2.4));
  paint(c,'M-7 -25 Q-16 -23 -15 -12 L-10 -10 -12 -6 Q0 -2 12 -6 L10 -11 15 -12 Q17 -22 7 -25Z',robe,ink,1.3);
  line(c,'M-8 -22 L3 -14 M9 -22 L-3 -12','#fff0d9',2.5);
  line(c,'M-9 -13 Q0 -11 9 -13',sash,3);
  line(c,'M-6 -11 L-8 -7 M6 -11 L8 -7','#323d594d',1.4);
  oval(c,-12,-11,3,3.3,ink);
  oval(c,-12,-11,2.2,2.5,'#ffd3ab');
  oval(c,11,-12,3,3.3,'#ffd3ab');
  if (keeper) {
    c.save();
    c.translate(10,-14);
    c.rotate(.2);
    rect(c,-5,-7,10,14,'#4c3540',1);
    rect(c,-4,-6,8,12,'#db9a52',1);
    rect(c,-1,-5,3,8,'#fff1c9');
    c.restore();
  } else {
    line(c,'M12 -8 L9 -16 M11 -12 L16 -17','#604232',1.6);
    paint(c,'M9 -13 Q3 -14 5 -20 Q11 -19 9 -13 M12 -13 Q13 -21 19 -18 Q19 -13 12 -13Z','#a9d36b','#547447',.8);
  }
  oval(c,0,-34,14,14,ink);
  oval(c,0,-33,12.6,11.9,'#ffdab2');
  for (const side of [-1,1]) {
    oval(c,side*12.5,-32,2.8,3.2,ink);
    oval(c,side*12.5,-32,2,2.3,'#efb38c');
    oval(c,side*5.3,-32,1.8,2.25,'#3c293f');
    oval(c,side*5.3+.3,-33,.64,.75,'#fff');
    oval(c,side*9,-28.6,2.2,1.2,'#f2977f');
  }
  line(c,'M-2 -27 Q0 -25 2 -27','#843e36',1);
  if(keeper) {
    paint(c,'M-11 -39 L-9 -53Q0 -56 9 -53L11 -39Z','#35354a',ink,1.3);
    rect(c,-18,-42,36,4,ink,2);
    rect(c,-10,-44,20,2,'#6a7892');
    line(c,'M-3 -28 Q-4 -24 -8 -25 M3 -28 Q4 -24 8 -25','#786764',1.9);
    paint(c,'M-5 -24 Q0 -21 5 -24 L1 -18 -3 -19Z','#e6ded3','#7f7579',.9);
    line(c,'M-8 -37 L-4 -38 M4 -38 L8 -37','#6f5755',1.2);
  } else {
    paint(c,'M-12 -32 L-14 -41 Q-2 -55 14 -41 L13 -32 -1 -41 Q-7 -35 -12 -32Z','#50414a',ink,1);
    paint(c,'M-19 -39 L-5 -50 Q0 -53 5 -50 L19 -39 Q0 -36 -19 -39Z','#eebd6b','#745444',1.2);
    line(c,'M-14 -41 Q0 -40 14 -41 M-5 -49 L-11 -42 M6 -49 L11 -42','#ba7e49',1);
    blossom(c,10,-41,3.4,'#ef7376');
  }
}

function relic(c,room,index,t) {
  oval(c,22,31,13,3,'#4936434b');
  c.translate(22,16+1.6*Math.sin(3*t+index));
  const ink='#574459', jade='#66ccb9';
  switch(room*3+index) {
    case 0:
      c.rotate(.22);
      line(c,'M0 -8 Q-7 -18 0 -18 Q7 -18 0 -8','#bc4c4e',1.9);
      rect(c,-8,-11,16,25,ink,3);
      rect(c,-6.5,-9.5,13,22,'#f2b860',2);
      oval(c,0,-7,1.4,1.4,'#76434b');
      line(c,'M-3 -3 H3 M-3 0 H3 M0 0 V4 M-3 4 H3 M-3 7 H3','#854837',1.25);
      break;
    case 1:
      paint(c,'M-6 -11 V-14 H6 V-11 Q3 -10 4 -6 C5 -2 16 2 8 10 Q0 14 -8 10 C-16 2 -5 -2 -4 -6 Q-3 -10 -6 -11Z',jade,ink,1.5);
      line(c,'M-5 -11 H5 M-7 10 H7','#367974',1.8);
      line(c,'M-7 0 Q-10 3 -7 6','#eaffeb',1.7);
      blossom(c,2,4,3,'#e1f6ca');
      break;
    case 2:
      line(c,'M-11 13 L7 -6',ink,4.7);
      line(c,'M-11 13 L7 -6','#ffde8b',2.2);
      blossom(c,5,-6,8,ink);
      blossom(c,5,-6,6.5,jade);
      oval(c,5,-6,2.7,2.7,'#fff4b0');
      line(c,'M11 -5 V4','#ab6547',1.6);
      oval(c,11,6,2.2,3.5,'#d9505b');
      break;
    case 3:
      rect(c,-14,-8,28,18,ink,3);
      rect(c,-12,-6,24,14,'#284c6b',2);
      line(c,'M-13 -1 H13','#f9d894',1.5);
      blossom(c,-7,3,3,'#94ddda');
      blossom(c,7,3,3,'#f3adae');
      rect(c,-2,-2,4,6,'#ffe6ab',1);
      break;
    case 4:
      paint(c,'M-8 10 Q-14 5 -10 -1L-15 -7 -11 -8 -7 -5 Q-3 -11 2 -8 Q11 -8 11 2 Q10 11 6 11Z','#fff9eb',ink,1.5);
      oval(c,0,-7,3.5,1.5,'#577394');
      line(c,'M-7 6Q-1 3 -4 0M0 9 Q6 4 6 -1','#5f90bb',1.4);
      blossom(c,4,0,3,'#7ca3c4');
      break;
    case 5:
      paint(c,'M0 12L-16 -4 Q-3 -20 16 -4Z','#ffe9bd',ink,1.4);
      line(c,'M0 12 L-9 -6 M0 12 V-8 M0 12 L10 -6','#ddae6b');
      line(c,'M-16 -4 Q-3 -20 16 -4','#b6525d',2);
      blossom(c,-5,-3,3,'#de6b6b');
      blossom(c,4,-5,3.4,'#ec9a85');
      oval(c,0,10,2,2,ink);
      break;
    case 6:
      rect(c,-15,-8,30,19,ink,1.8);
      rect(c,-13,-7,26,16,'#955843',1.3);
      for (let i=-9;i<=9;i+=4.5) {
        rect(c,i,-4,1.6,10,'#f3cc92');
        rect(c,i-1,1,3.6,1.4,'#f3cc92');
      }
      break;
    case 7:
      c.rotate(-.16);
      rect(c,-11,-12,22,26,ink,2);
      rect(c,-9,-10,18,22,'#f7e3bf',1.5);
      rect(c,-10,-11,19,20,'#bd4f4f',1);
      rect(c,0,-9,6,11,'#ffdea1',.7);
      line(c,'M-7 -9 V9 M-10 -6H-5 M-10 0H-5 M-10 5H-5','#ffeaca',.9);
      break;
    case 8:
      rect(c,-12,-2,24,14,ink,2);
      rect(c,-10,-1,20,9,'#c04a40',1.8);
      rect(c,-9,2,18,2,'#ffbc55');
      paint(c,'M-8 -2L-5 -8 -8 -11 -3 -14 0 -10 4 -14 8 -11 5 -8 8 -2Z','#f5b751',ink,1.5);
      oval(c,0,-6,2,2,'#e46040');
      break;
  }
}

export function drawPalaceProp(c,map,state,object,t) {
  c.save();
  c.lineJoin='round';
  c.lineCap='round';
  switch(object.type) {
    case 'relic': relic(c,map.room,object.index,t); break;
    case 'gardener': attendant(c,false,t); break;
    case 'keeper': attendant(c,true,t); break;
    case 'soil': soil(c,false); break;
    case 'sapling': soil(c,true); break;
    case 'sluice': sluice(c,state); break;
    case 'lift': lift(c,state.past,object.up); break;
    case 'shelf':
      bookcase(c,true,3);
      rect(c,1,-6,42,3,'#7ecdb6',1);
      rect(c,1,31,42,3,'#7ecdb6',1);
      rect(c,17,12,10,7,'#ffc272',1);
      break;
  }
  c.restore();
}
