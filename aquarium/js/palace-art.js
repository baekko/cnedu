// The same footprint is used for the two ages. The camera translates each cell
// to its top left; only the canopy, rooftops and shadows extend into neighbours.
import {terrainAt} from './palace-maps.js';
import {paint, oval, rect, line, bookcase, blossom} from './palace-props.js';
export {drawPalaceProp} from './palace-props.js';

const tiles = new Map();
const floorTypes = ['stone','grass','planks'];
const groundBox = [0, 0, 45, 41];
const detailBox = [-9, -30, 62, 75];
const gateBox = [-46, -60, 136, 106];

// Reuse small 2x canvases for the static art. The key includes only visual
// variants, never a position or a timer, so travelling doesn't grow the cache.
function sprite(c, key, bounds, draw) {
  const [x,y,w,h] = bounds;
  let image = tiles.get(key);
  if (!image) {
    image = document.createElement('canvas');
    image.width = 2*w;
    image.height = 2*h;
    const brush = image.getContext('2d');
    brush.setTransform(2,0,0,2,-2*x,-2*y);
    brush.lineCap = 'round';
    brush.lineJoin = 'round';
    draw(brush);
    tiles.set(key,image);
  }
  c.drawImage(image,x,y,w,h);
}

function variation(x,y) {
  let hash = Math.imul(x+81,73856093) ^ Math.imul(y+47,19349663);
  hash = Math.imul(hash ^ (hash >>> 16), 0x45d9f3b);
  hash ^= hash >>> 16;
  return (hash >>> 0) % 12;
}

function grass(c,x,y,color) {
  c.save();
  c.translate(x,y);
  paint(c,'M0 0 Q-1 -5 -4 -5 Q-3 -2 -2 0 M-1 0 L0 -7 Q2 -4 1 0 M0 0 Q3 -5 6 -4 L2 0Z',color);
  c.restore();
}

function leaves(c,x,y,color) {
  c.save();
  c.translate(x,y);
  paint(c,'M-2 0 Q-6 -2 -6 -5 Q-2 -5 -2 0 M0 0 Q-1 -6 3 -7 Q4 -3 0 0 M1 0 Q4 -4 7 -2 Q6 1 1 0Z',color);
  c.restore();
}

function grassFloor(c,past,n) {
  rect(c,0,0,45,41,past?'#b2d986':'#a6c7a1');
  const x = 7+(n*7)%27, y = 9+(n*3)%23;
  oval(c,x,y,6,2,past?'#a4ce78':'#9abb98');
  grass(c,x,y,past?'#85b967':'#80ab88');
  if (n%4===1) {
    blossom(c,x+1,y-5,2.6,past?'#fff6ea':'#f0e3b9');
    blossom(c,x+6,y-2,1.8,past?'#ffcbad':'#fcf6df');
  }
  oval(c,38-n,33-n%4,2.7,1,'#ffffd140');
  oval(c,33-n,35-n%4,1.4,.75,'#ffffd140');
}

function stoneFloor(c,past,n,avenue) {
  const stone = past?['#eed8b4','#efdcbc','#f0ddc1','#efdabb']:['#becdc1','#c4d2c8','#c0d1c7','#c1d0c1'];
  rect(c,0,0,45,41,stone[n%4]);
  if (avenue) {
    rect(c,1,0,42,41,past?'#f7e6cb':'#d6dccc');
    line(c,'M4 0 V40 M40 0 V40 M0 0 H44 M4 20 H40','#6d635033',.9);
    line(c,'M6 2 H38 M6 22 H38','#fffaf296',1);
  } else {
    line(c,'M0 0 H44 M0 20 H44 M0 0 V20 M22 20 V40','#67664d27',1);
    line(c,'M2 1 H42 M23 21 H42 M2 21 H20','#ffffff44',.8);
  }
  if (!past && n%4===0) {
    line(c,'M0 20 L8 22 10 26 16 28 M9 24 L14 23','#64766d6e',.85);
    oval(c,6,21,4,1,'#8eb390');
  }
  if (n===1 || n===5 || n===7) {
    oval(c,n*3+5,12,1.6,.6,'#66574d29');
    oval(c,n*3+9,10,.95,.7,'#66574d24');
  }
  if (n===4 || n===6) {
    paint(c,'M12 28Q16 29 19 25Q14 24 12 28Z',past?'#ed907caa':'#c78956ab');
    paint(c,'M22 31Q25 34 27 34Q26 30 22 31Z',past?'#f5adb2':'#ca9d61');
  }
}

function planks(c,past,n) {
  rect(c,0,0,45,41,past?'#dba271':'#b2a69b');
  rect(c,0,20,45,20,past?'#e5b17f':'#bbaea0');
  line(c,'M0 0 H44 M0 20 H44 M0 0 V20 M22 20 V40','#69474556',1);
  line(c,'M1 1 H43 M1 21 H21 M23 21 H43','#fff5d884',1);
  line(c,n%2?'M3 12 Q12 9 21 12 T40 12 M6 36 H18':'M11 4 Q20 8 34 5 M24 31 Q28 28 38 30','#78443f30',.9);
  if (n%4===3) {
    oval(c,29,10,3.5,1.6,'#8e594549');
    oval(c,29,10,1.8,.8,'#ffebba8c');
  }
  if (!past && n%3===1) {
    paint(c,'M0 4 L16 8 3 7 0 15Z M22 28 L38 32 22 30Z','#69545868');
  }
}

function pond(c,past,n,bank) {
  rect(c,0,0,45,41,past?'#60c8c3':'#68a9b3');
  if (bank&1) {
    rect(c,0,0,45,8,'#18496933');
    line(c,'M0 2 Q11 5 22 2T44 2','#dcffecbf',1.6);
    line(c,'M0 0 H44','#466c69',2);
  }
  if (bank&2) line(c,'M44 0 V40','#d0f4e1a8',3);
  if (bank&4) {
    line(c,'M0 39 H44','#54867d',2);
    for (let i=0;i<4;i++) {
      const rx=6+i*11, ry=39-(n+i)%3;
      oval(c,rx,ry,7,3,'#3c6f737d');
      oval(c,rx,ry-2,6,3,'#717e71');
      oval(c,rx,ry-3,5.5,2.2,past?'#b4b69a':'#acc2b3');
    }
    if(n===1 || n===7) {
      const reed = past?'#5a904b':'#698453';
      line(c,'M18 39 L14 17 M17 39 L21 20 M13 39 L8 28 M20 39 L26 31',reed,1.4);
      line(c,'M14 21 L13 15 M21 21 L22 17','#9f6441',3);
      leaves(c,16,39,reed);
    }
  }
  if (bank&8) line(c,'M1 0 V40','#d0f4e1a8',3);
  if (n===0 || n===5 || n===8) {
    c.save();
    c.translate(12+n*2,16+(n*5)%17);
    oval(c,0,2,10,5,'#23587152');
    paint(c,'M0 0 L9 -2 C3 -8 -9 -5 -10 0 C-11 6 7 7 10 1Z',past?'#7fac53':'#6c9f78','#427f6d',.9);
    line(c,'M-8 -1 Q-6 -4 -2 -3','#bfe18d',1.5);
    if (past && n!==0) {
      paint(c,'M0 0 Q-7 0 -6 -6 L-2 -4 Q-2 -7 0 -9 Q3 -6 2 -4 L6 -6 Q6 -1 0 0Z','#f893af','#ba647d',.8);
      line(c,'M-2 -4 Q0 0 2 -4','#ffeae8',1.7);
    }
    c.restore();
  }
}

function koi(c,x,y,t) {
  c.save();
  c.translate(22+Math.sin(t*.65+x)*7,18+Math.cos(t*.8+y)*4);
  c.rotate(Math.cos(t*.65+x)*.35+x);
  oval(c,0,2,8,3,'#2c68674f');
  paint(c,'M8 0 Q4 -6 -5 -1 L-10 -4 -9 0 -10 4 -5 1 Q4 6 8 0Z','#fff0d7d9');
  oval(c,3,-.2,2.5,2.4,'#ef8846');
  oval(c,-2,1,1.6,1.3,'#e89263');
  oval(c,6,-.8,.56,.56,'#753b39');
  c.restore();
}

function flagstones(c,n) {
  const stone=n%2?'#ccb993':'#d6ccb2';
  oval(c,10,25,9,5,'#6e886480');
  oval(c,10,24,9,4.4,stone);
  oval(c,29,15,10,6,'#6e886480');
  oval(c,29,14,10,5.5,stone);
  line(c,'M4 22 L12 21 M23 12 L31 10','#fff2cc9c',1);
}

// Thin rugs make each reading room distinct while the boards around them
// keep the route through every doorway visible.
function readingRug(c,past,n) {
  const border=past?'#8c4635':'#6c5e63';
  const pattern=past?'#f3c187':'#cdb89f';
  rect(c,1,2,130,75,border,4);
  rect(c,4,5,124,69,pattern,2);
  rect(c,6,7,120,65,past?['#b9654c','#9e4b3e','#547e77'][n%3]:'#887278',2);
  rect(c,8,9,116,61,past?'#cb8663':'#a18a85',2);
  c.save();
  c.globalAlpha=.56;
  c.translate(66,40);
  for(let k=0;k<4;k++) {
    paint(c,'M0 -22 Q18 -14 0 0 Q-18 -14 0 -22Z',null,pattern,1.6);
    c.rotate(Math.PI/2);
  }
  blossom(c,0,0,7,pattern);
  for (const x of [-49,49]) for(const y of [-21,21]) blossom(c,x,y,3.6,pattern);
  c.restore();
}

function isPond(tile) {
  return tile==='water' || tile==='bridge' || tile==='log';
}

function waterline(map,state,x,y) {
  const water = (dx,dy) => isPond(terrainAt(map,state,x+dx,y+dy));
  return (!water(0,-1)?1:0) | (!water(1,0)?2:0) | (!water(0,1)?4:0) | (!water(-1,0)?8:0);
}

export function drawPalaceFloor(c,map,state,x,y,tile,t) {
  const past = state.past, n = variation(x,y);
  let ground = floorTypes[map.room];
  if (isPond(tile)) ground='water';
  else if (tile==='dry') ground='dry';
  const avenue = map.gate && x===map.gate.x;
  const edge = ground==='water'?waterline(map,state,x,y):0;
  const key = ground+'-'+(past?1:0)+'-'+n+'-'+(avenue?1:0)+'-'+edge;
  sprite(c,key,groundBox,ctx=>{
    if (ground==='water') pond(ctx,past,n,edge);
    else if (ground==='grass') grassFloor(ctx,past,n);
    else if (ground==='planks') planks(ctx,past,n);
    else if (ground==='stone') stoneFloor(ctx,past,n,avenue);
    else {
      rect(ctx,0,0,45,41,'#d1b89b');
      oval(ctx,n+7,8,4,2,'#9d9387');
      oval(ctx,n+7,7,3.5,1.5,'#e0d8c3');
      oval(ctx,30,29,6+n%4,2,'#8cb4bb');
      line(ctx,'M24 28 H31','#d9f8ef',1);
      line(ctx,'M7 22 L15 25 18 24 M14 25 L13 30','#b89e81',1);
    }
  });
  if (tile==='water') {
    if (n===10 && map.room===1) koi(c,x,y,t);
    const phase=t*1.6+n;
    const center=20+7*Math.sin(phase);
    c.save();
    c.translate(center,n%2 ? 29 : 12);
    c.globalAlpha *= .42+.22*Math.cos(phase);
    line(c,'M-10 0 Q-7 1 -4 0 T2 0 M5 -2 L9 -2','#ecfff9',1.3);
    c.restore();
  }
}

const slate = ['#334563','#495f80','#758da8','#9fb8c4'];
const weathered = ['#414f65','#56697a','#799097','#9fb6b4'];

function tiledWall(c,past,vertical,n) {
  const [ink,ridge,lit,edge] = past?slate:weathered;
  const brick = past?'#9c8c85':'#798887';
  rect(c,0,2,45,39,'#39435036');
  rect(c,0,-1,44.5,38,brick);
  rect(c,0,8,44.5,17,past?'#f0d3a9':'#cbbba3');
  rect(c,0,24,44.5,3,past?'#aa5142':'#8c7164');
  line(c,'M0 31 H44 M14 27 V31 M32 31 V36 M0 36 H44','#4e5362a8',1);
  line(c,'M0 28 H44 M0 32 H44','#fff3d061',1);
  if (vertical) {
    rect(c,2,0,40,41,ink);
    for(let row=0;row<5;row++) {
      const y = row*8;
      rect(c,4,y+1,36,7,ridge,1.5);
      rect(c,4,y+1,36,1.6,lit,1);
    }
    rect(c,17,0,10,41,ink);
    rect(c,19,0,6,41,lit);
    rect(c,20,0,1.5,41,edge);
    return;
  }
  if (past) {
    rect(c,0,10,44.5,4,'#40877b');
    for (const x of [4,26]) {
      rect(c,x,12,3.5,4,'#bc4a38');
      rect(c,x-1,11,5.5,2,'#f1b750');
    }
  } else if (n%3===0) {
    line(c,'M20 8 L23 14 19 17 21 22 M20 17 L17 15','#9c8e80',1);
    paint(c,'M4 9 L7 23 10 17 16 15 20 9Z','#94a477');
  }
  rect(c,0,-5,45,16,ink);
  rect(c,0,-6,45,4,lit);
  for (let i=0;i<7;i++) {
    const x = 44*(i+.5)/7;
    rect(c,x-2.6,-2,5.2,12,ridge,2);
    rect(c,x-2,-2,1.6,10,lit,1);
    oval(c,x,10,2.9,2.3,ink);
    oval(c,x,9.6,1.8,1.3,lit);
  }
  line(c,'M0 -4 H44',edge,1);
  if (n%4===2) {
    rect(c,17,8,10,29,past?'#7f4939':'#74685e',1);
    rect(c,18,11,6,23,past?'#d37049':'#ad9070',1);
    rect(c,15,8,14,6,past?'#397b70':'#716f65',1);
    rect(c,15,31,14,6,'#706e71',1);
    rect(c,16,31,12,3,'#d0c9ad');
    if(past) {
      oval(c,22,20,6,7,'#be4432');
      oval(c,21,19,4,6,'#ff9b49');
      rect(c,19,13,6,1.8,'#895037');
      rect(c,20,26,4,1.8,'#895037');
    } else {
      leaves(c,19,32,'#7c9563');
    }
  }
  if (!past && n%3===1) {
    leaves(c,9,31,'#647f66');
    leaves(c,17,35,'#7d9e73');
  }
}

function archiveWall(c,past,n) {
  const frame = past?'#934428':'#665355';
  rect(c,0,1,45,40,'#3525374a');
  rect(c,0,-5,45,41,frame);
  rect(c,3,1,38,27,past?'#ffdfa0':'#94a8ae');
  for(let i=0;i<6;i++) rect(c,5+i*6,1,1.5,27,frame);
  rect(c,2,7,41,1.8,frame);
  rect(c,2,22,41,1.8,frame);
  rect(c,0,-7,45,5,past?'#39746b':'#494f65');
  rect(c,0,30,45,3,past?'#b97948':'#806459');
  if(!past && n%2===0) {
    paint(c,'M12 9 L17 6 15 16 12 17Z M30 13 L34 18 34 23 30 21Z','#656b71');
    line(c,'M6 3 H17 M1 8 V21 M3 4 L14 14 M3 14 Q12 12 11 0','#e0dfd5a8',.7);
  }
}

function debris(c,n) {
  oval(c,22,32,23,8,'#303d5252');
  c.save();
  if (n%2===1) { c.translate(44,0); c.scale(-1,1); }
  paint(c,'M3 19L14 5 23 3 31 11 28 29 6 28Z','#819092','#54626f');
  paint(c,'M3 19L14 5 23 3 31 11 16 15Z','#b5bfb6');
  paint(c,'M4 17 L36 9 39 14 6 22Z','#a3745f','#674f4b',1);
  line(c,'M6 18 L36 11','#dd9b6c',1.7);
  paint(c,'M14 28L23 17 39 16 44 28 39 34 19 35Z','#869098','#536073',1.1);
  paint(c,'M15 28L23 17 39 16 32 24Z','#c4cac0');
  paint(c,'M32 24 L39 16 44 28 39 34Z','#6b7884');
  paint(c,'M1 31L5 22 13 20 22 27 18 35 6 36Z','#8a9091','#59606c',1.2);
  paint(c,'M1 31L5 22 13 20 19 25 9 26Z','#bcc6b8');
  if(n%3!==0) {
    leaves(c,12,34,'#7a9a64');
    grass(c,36,35,'#769060');
  }
  c.restore();
}

function tree(c,past,n) {
  oval(c,21,32,23,8,'#3d5a5252');
  paint(c,'M12 33 Q18 24 17 16 L6 6 9 4 19 11 23 0 26 2 25 16 36 10 35 14 26 22 Q26 31 33 34 L22 32 18 36 18 32Z','#855847','#5d483e',1.2);
  line(c,'M18 28 Q23 21 20 17 M16 13L11 8','#bf8761',1.5);
  const colors = past?
    (n%4===0 ? ['#a34e5d','#db7883','#fca5a3','#ffd1be'] : ['#397963','#5fa557','#91c861','#c5dc79']) :
    (n%3===0 ? ['#925a4d','#bd7251','#e2a05a','#f1bf76'] : ['#3f7063','#5a9080','#7eb387','#b1ce84']);
  const [dark,shade,leaf,sun] = colors;
  c.save();
  if(n%2===0) { c.translate(44,0); c.scale(-1,1); }
  paint(c,'M-3 4 Q-6 -4 4 -7 Q2 -17 13 -17 Q16 -26 28 -23 Q37 -23 39 -13 Q50 -11 47 -1 Q52 8 42 12 Q41 20 27 16 Q20 22 13 15 Q3 18 2 11 Q-4 10 -3 4Z',dark,dark,1.5);
  paint(c,'M-3 4 Q-5 -4 6 -7 Q5 -17 14 -16 Q17 -25 28 -22 Q38 -21 37 -12 Q49 -10 45 0 Q50 7 42 9 Q40 13 32 10 Q28 15 22 10 Q18 15 10 11 Q3 13 3 6 Q-2 9 -3 4Z',shade);
  paint(c,'M-1 0 Q1 -8 9 -6 Q5 -15 17 -15 Q18 -22 27 -21 Q36 -19 34 -12 Q44 -14 44 -4 Q39 1 33 -2 Q32 5 23 3 Q18 9 10 3 Q5 5 -1 0Z',leaf);
  paint(c,'M13 -10 Q11 -14 18 -14 Q21 -22 29 -18 Q32 -16 28 -14 Q24 -15 20 -11 Q17 -13 13 -10 M5 -4 Q7 -7 11 -4 Q7 0 5 -4',sun);
  line(c,'M33 4 Q37 7 40 3 M6 7 Q9 9 11 7 M19 -5 Q21 -2 24 -6',sun,1.4);
  if(past && n%4===0) {
    blossom(c,14,2,3,'#fff0ce');
    blossom(c,30,-9,2.7,'#fff0ce');
    blossom(c,35,5,2,'#ffe7cb');
  }
  c.restore();
  oval(c,34,34,13,5,past?'#77ab5f':'#699676');
  oval(c,32,31,10,5,past?'#99c565':'#85ab73');
  blossom(c,37,33,2.6,past?'#fff5c8':'#ffe9bd');
  blossom(c,31,29,2.3,past?'#ffac9f':'#eab585');
  grass(c,8,35,past?'#87af53':'#6f9962');
  leaves(c,31,36,past?'#68994e':'#65896b');
}

function bridge(c,log,n) {
  rect(c,4,0,38,41,'#254c5b59');
  if(log) {
    rect(c,6,0,32,41,'#744b39');
    rect(c,8,0,28,41,'#bb8050');
    rect(c,10,0,24,41,'#d6a066');
    line(c,'M12 0 Q16 9 11 22 T12 40 M32 0 Q28 26 32 40 M16 2 L18 13 M19 32 L18 37','#9b6847',1.2);
    line(c,'M21 1 Q26 10 23 20 M26 33 L28 39','#f5c77f',1.5);
    oval(c,22,19,3,5,'#a06840');
    oval(c,22,19,1.5,2.5,'#d29654');
    leaves(c,n%2===0?6:37,24,'#6c8e47');
  } else {
    rect(c,3,0,38,41,'#7e857e');
    for(let i=0;i<4;i++) {
      rect(c,7,10*i,30,9.5,'#eae2c9');
      rect(c,8,10*i,28,1,'#fff9e3');
    }
    for (const x of [2,35]) {
      rect(c,x,0,7,41,'#858c91');
      rect(c,x+1,0,4,41,'#c6c8bf');
      rect(c,x-1,13,9,12,'#848689',1);
      rect(c,x-1,12,9,8,'#ecebdc',2);
      oval(c,x+3.5,12,4,3.5,'#c3c8c7');
      oval(c,x+3,11,3,2,'#fff9e5');
    }
  }
}

function passage(c) {
  rect(c,2,-1,40,37,'#53434c',4);
  for (let i=0;i<5;i++) {
    rect(c,5,2+6*i,34,4,['#74636a','#827070','#9e897f','#b6a294','#ccb5a1'][i],1);
  }
  line(c,'M7 13 L22 6 37 13 M7 19 L22 12 37 19','#f5daa1',2);
}

export function drawPalaceTile(c,map,state,x,y,tile) {
  if(tile==='floor') {
    if(map.room===1 && y===15 && x>1 && x<map.width-2) {
      flagstones(c,variation(x,y));
    }
    if(map.room===2 && x%6===3 && (y===2 || y===8)) {
      c.save();
      c.translate(-44,0);
      readingRug(c,state.past,(x-3)/6+y);
      c.restore();
    }
    return;
  }
  if(tile==='water' || tile==='dry' || tile==='gate') return;
  // The gate owns the debris in its doorway, including in the briefing.
  if(map.gate && map.gate.x===x && map.gate.y===y) return;
  const past=state.past;
  const courtyardTree=tile==='tree' && map.gate && y>=map.gate.y;
  const n=courtyardTree ? (x<map.gate.x?0:4) : variation(x,y);
  const vertical = tile==='wall' && map.room!==2 && (x===0 || x===map.width-1) && y>0 && y<map.height-1;
  const key=tile+'-'+map.room+'-'+(past?1:0)+'-'+(vertical?1:0)+'-'+n;
  sprite(c,key,detailBox,ctx=>{
    switch(tile) {
      case 'wall':
        if(map.room===2) archiveWall(ctx,past,n);
        else tiledWall(ctx,past,vertical,n);
        break;
      case 'tree': tree(ctx,past,n); break;
      case 'rubble': debris(ctx,n); break;
      case 'bridge': bridge(ctx,false,n); break;
      case 'log': bridge(ctx,true,n); break;
      case 'shelves': bookcase(ctx,past,n); break;
      case 'secret': passage(ctx); break;
    }
  });
}

function pavilionRoof(c,past) {
  const [ink,tile,lit,edge] = past ? slate : weathered;
  // A raised ridge and two sweeping hip ends, with fan-shaped tile channels.
  paint(c,'M-64 -16 Q-51 -7 -33 -29 L33 -29 Q51 -7 64 -16 Q59 -3 43 -4 Q0 0 -43 -4 Q-59 -3 -64 -16Z',ink,ink,1.5);
  paint(c,'M-62 -15 Q-45 -12 -32 -29 L32 -29 Q45 -12 62 -15 Q51 -8 36 -9 Q0 -4 -36 -9 Q-51 -8 -62 -15Z',tile);
  for (let i=-11;i<=11;i++) {
    const x = i*5, y = -7-6*(i/11)**2;
    const path = 'M'+(x*.56)+' -28 Q'+(x*.67)+' -16 '+x+' '+y;
    line(c,path,ink,2.8);
    line(c,path,lit,1.5);
    oval(c,x,y,1.5,1.2,edge);
  }
  line(c,'M-61 -15 Q-47 -10 -31 -28 M61 -15 Q47 -10 31 -28',ink,4);
  line(c,'M-63 -16 Q-47 -12 -31 -29 M63 -16 Q47 -12 31 -29',edge,1.8);
  line(c,'M-38 -33 Q-35 -28 -29 -29 H29 Q36 -28 38 -33',ink,4.6);
  line(c,'M-38 -34 Q-35 -30 -29 -31 H29 Q36 -30 38 -34',edge,1.7);
}

function gateBuilding(c,past) {
  const wood=past?'#a83f36':'#855c54', highlight=past?'#f0895b':'#b98667';
  const beam=past?'#288275':'#55716c', pale=past?'#ffe29b':'#cdd7b4';
  c.translate(22,0);
  rect(c,-52,21,104,19,'#31425838',8);
  // Keep the open doorway aligned with the legal passage in the centre cell.
  rect(c,-22,0,44,38,'#53605342');
  for (const side of [-1,1]) {
    c.save();
    c.scale(side,1);
    rect(c,21,1,28,36,wood);
    rect(c,31,2,13,22,'#573946');
    for(let i=0;i<3;i++) rect(c,32+i*4,3,1.5,20,highlight);
    rect(c,30,13,14,1.8,wood);
    rect(c,29,25,21,10,past?'#cab091':'#919b92');
    for(const x of [19,43]) {
      rect(c,x+1,-6,8,39,'#633b3c',1);
      rect(c,x+1,-6,6,37,wood,1);
      rect(c,x+2,-3,1.7,32,highlight,1);
      rect(c,x,-6,10,7,beam,1);
      rect(c,x,0,10,2,pale,.8);
      rect(c,x-1,29,12,8,'#747d82',1);
      rect(c,x-1,29,12,4,'#d8d7c4',1);
    }
    if(past) {
      line(c,'M39 -4 V9 M39 18 V25','#673f3b',1.5);
      oval(c,39,12,5,7,'#773d37');
      oval(c,39,12,4.3,5.8,'#ef6549');
      oval(c,38,11,2.4,4.6,'#ffab50');
      rect(c,36,5,6,2,'#5b3d36',.7);
      rect(c,36,17,6,2,'#5b3d36',.7);
      rect(c,38,20,2,5,'#d55b37');
    } else {
      line(c,'M34 3 L40 9 36 21 M44 27 L40 32','#5b4848',1.5);
      leaves(c,37,33,'#7ea06a');
      grass(c,47,36,'#5c7a53');
      paint(c,'M43 4 Q39 11 41 16 Q43 12 44 9 Q48 22 47 25 Q51 19 50 8Z','#708350');
      leaves(c,46,10,'#90a260');
    }
    c.restore();
  }
  rect(c,-52,-16,104,15,'#5c3540',1);
  rect(c,-52,-13,104,10,beam);
  for(let i=-6;i<=6;i++) {
    const x=i*8;
    rect(c,x-3,-10,6,6,'#7bb298',1);
    rect(c,x-2,-9,4,4,wood,.8);
    oval(c,x,-7,1.2,1.2,pale);
  }
  rect(c,-51,-4,102,1.4,pale);
  // The upper gallery recedes behind the lower eaves.
  rect(c,-37,-40,74,20,wood);
  for(let i=-3;i<=3;i++) {
    rect(c,i*10-3.7,-36,7.4,10,beam,1);
    rect(c,i*10-2,-36,1,9,pale);
    rect(c,i*10+1,-36,1,9,pale);
  }
  rect(c,-38,-29,76,2.7,highlight);
  c.save();
  c.translate(0,-31);
  c.scale(.76,.75);
  pavilionRoof(c,past);
  c.restore();
  pavilionRoof(c,past);
  rect(c,-13,-12,26,13,'#402e39',2);
  rect(c,-11,-11,22,11,pale,1);
  rect(c,-10,-10,20,9,'#26435a',1);
  blossom(c,0,-5.6,3.5,pale);
  for(const x of [-7,7]) oval(c,x,-5.6,1,1,pale);
  if(!past) {
    paint(c,'M-49 -14 L-39 -22 -30 -19 -32 -10 -45 -7Z','#364855');
    line(c,'M-47 -15 L-31 -11 M-43 -18 L-32 -15','#947463',1.9);
    leaves(c,28,-34,'#808951');
    grass(c,33,-32,'#889957');
    leaves(c,48,-9,'#819d74');
    paint(c,'M-27 30L18 4 21 9 -22 37Z','#87604d','#5f4946',1.1);
    line(c,'M-23 30 L17 7','#bb8862',1.8);
  }
}

export function drawPalaceGate(c,map,state) {
  sprite(c,'gate-'+state.past,gateBox,ctx=>{
    gateBuilding(ctx,state.past);
    if(!state.past) {
      ctx.translate(-22,0);
      debris(ctx,2);
    }
  });
}
