// All obstacle art shares the courier's foot line. The decorated fold, branch
// and birds clear a crouching head at 69 px. Tree roots and posts are upstage.
const TAU=Math.PI*2, ink='#442133', bark='#4b2630';
const atlas=new Map(), paths=new Map();
function path(c,d,fill,edge,width=1.3){
  let p=paths.get(d);
  if(!p){p=new Path2D(d);paths.set(d,p);}
  if(fill){c.fillStyle=fill;c.fill(p);}
  if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke(p);}
}
function paint(c,x,y,rx,ry,color,angle=0){
  c.beginPath();c.ellipse(x,y,rx,ry,angle,0,TAU);c.fillStyle=color;c.fill();
}
function line(c,x,y,bx,by,color,w){
  c.beginPath();c.moveTo(x,y);c.lineTo(bx,by);c.strokeStyle=color;c.lineWidth=w;c.stroke();
}
function wash(c,x,y,x2,y2,...colors){
  const g=c.createLinearGradient(x,y,x2,y2);
  colors.forEach((f,i)=>g.addColorStop(i/(colors.length-1),f));
  return g;
}
// The highly detailed forms are rasterized at 3x once per variant. Only the
// wing beat, wind, dust and rolling rock need to move from frame to frame.
function stamp(c,name,x,y,w,h,painter){
  let image=atlas.get(name);
  if(!image){
    image=document.createElement('canvas');
    image.width=w*3;image.height=h*3;
    const pen=image.getContext('2d');
    pen.setTransform(3,0,0,3,-3*x,-3*y);
    pen.lineJoin=pen.lineCap='round';
    painter(pen);
    atlas.set(name,image);
  }
  c.drawImage(image,x,y,w,h);
}
function shadow(c,x,y,r){
  paint(c,x,y+.3,r+4,4.4,'#4b1f2729');
  paint(c,x,y,r,3,'#3b222b52');
}
function seed(v){
  return ()=>((v=Math.imul(1664525,v)+1013904223>>>0)/4294967296);
}
function cloth(c,x,y,angle,s=1){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(s,s);
  path(c,'M-3 -1Q-9 -6 -17 -4L-14 -1L-17 2Q-11 0 -8 3L-2 4M-4 0Q-6 6 -12 8L-9 9L-9 13Q-2 10 0 3', '#cb2c27',bark,1);
  path(c,'M-4 0Q-11 -4 -15 -3M-5 4L-9 9',null,'#ff9352',1.5);
  path(c,'M-2 -4Q-6 -3 -4 2L-2 4L3 2Q5 -1 1 -4Z','#ef4b2b',bark,.9);
  path(c,'M-3 0L2 -2',null,'#ffe78f',1.3);
  c.restore();
}
function logArt(c){
  shadow(c,0,0,24);
  // A fork of heartwood, thick bark, a ragged saw cut and an old binding.
  path(c,'M-14 -26Q-6 -26 1 -24L21 -26Q29 -15 22 -3L17 0L8 -1L-14 1Z',
    wash(c,0,-25,0,-1,'#f6b064','#b86231','#98401f','#5e2931'),ink,1.6);
  path(c,'M-7 -16Q4 -19 13 -17L18 -18M-4 -9Q5 -6 8 -9Q14 -12 24 -11M-5 -3L19 -5',
    null,'#632633',1.55);
  path(c,'M-10 -23Q-3 -22 1 -23M-5 -18L20 -21M-3 -11L15 -14M15 -7L21 -8',null,'#ffbd66',1.2);
  path(c,'M7 -20L10 -26L14 -31L16 -28L20 -30L16 -22L14 -20','#8e4530',bark,1.2);
  path(c,'M10 -22L14 -29L16 -28L18 -29',null,'#f6c972',1.85);
  path(c,'M-17 -25L-11 -26Q-3 -24 -3 -13Q-2 -1 -13 1L-19 -1Q-28 -10 -21 -21Z',
    wash(c,-18,-25,-13,1,'#fff59f','#ffc069','#d3763d'),ink,1.4);
  path(c,'M-13 -23Q-21 -23 -21 -13Q-20 -1 -13 -2Q-5 -3 -5 -13Q-6 -22 -13 -23Z',
    null,'#ac5435',1);
  path(c,'M-9 -7Q-15 -2 -18 -10Q-21 -21 -12 -20Q-5 -17 -9 -10Q-13 -5 -16 -12Q-16 -18 -12 -16L-12 -13',
    null,'#b1552c',1.1);
  path(c,'M-21 -21L-15 -16M-16 0L-14 -5M-4 -18L-7 -16',null,'#783532',1.1);
  path(c,'M-1 -25Q5 -18 1 0L6 0Q10 -15 4 -25Z','#dc3826',ink,1);
  path(c,'M1 -24Q6 -15 3 0',null,'#ffb843',1.35);
  path(c,'M13 -27Q8 -37 2 -33Q4 -27 13 -27M15 -29Q20 -39 26 -34Q21 -28 15 -29',
    '#87b838','#3b4b28',1);
  path(c,'M3 -33L10 -30M24 -34L19 -32',null,'#eff372',1.05);
  paint(c,20,-15,2.2,1.8,'#61273c');
  paint(c,20,-15,1,1,'#ed8b43');
  for(const [x,y] of [[-25,1],[-19,1],[21,1],[25,-2],[22,2]]){
    paint(c,x,y,2,.9,'#763b2a',-.3);
    paint(c,x-.4,y-.6,1.4,.5,'#ffc875',-.3);
  }
}
function rockArt(c){
  // Angular planes take a rotating glint, with a warm sandstone fracture.
  path(c,'M-19 -4L-14 -14L-3 -20L7 -18L17 -10L20 -1L17 9L7 17L-5 20L-15 13L-20 5Z',
    wash(c,-11,-19,9,18,'#c7c8c3','#6b8295','#394363','#37304c'),'#312135',1.6);
  path(c,'M-19 -4L-14 -14L-3 -20L7 -18L-1 -12L-11 -9L-16 -1Z','#fff2cd');
  path(c,'M-1 -12L7 -18L17 -10L11 -6Z','#9ab3be');
  path(c,'M-19 -4L-16 -1L-11 -9L-7 2L-10 11L-15 13L-19 5Z','#708699');
  path(c,'M-16 -1L-11 -9L-7 2L-10 9Z','#91a4a8');
  path(c,'M-8 2L-11 -9L-1 -12L10 -6L6 4L-1 8Z','#7d8daa');
  path(c,'M-11 -9L-1 -12L4 -9L-6 -8L-8 -1Z','#cbd3d7');
  path(c,'M11 -6L17 -10L19 -1L17 9L12 4Z','#434a66');
  path(c,'M6 4L10 -6L12 4L17 9L7 17L6 11L-1 8Z','#313751');
  path(c,'M-10 11L-7 2L-1 8L-3 15Z','#576786');
  path(c,'M-17 6L-12 13L-5 18L2 16L-4 15L-8 12Z','#aa7263');
  path(c,'M-4 -18L-4 -11L1 -6L-3 4L-2 -5L-7 -10Z','#3a3849');
  path(c,'M-3 -17L-4 -11L1 -6L-1 -2',null,'#ffdb88',.9);
  path(c,'M10 -5L7 3L3 5M-13 10L-16 4',null,'#95a4be',1.1);
  paint(c,3,1,1.3,.7,'#b6c6c5',-.5);
}
function boulder(c,t,roll){
  shadow(c,-1,0,19);
  // Sand and sparks under the moving point of contact.
  for(let i=0;i<9;i++){
    const u=(t*2.5+i*.61)%1;
    const x=5+u*(24+i%3*5), y=-4*Math.sin(Math.PI*u)*(i%3+1);
    c.save();
    c.globalAlpha*=1-u;
    paint(c,x,y,1+3*u,1+u*2,i%3?'#ffd574':'#86614a');
    c.restore();
  }
  c.translate(0,-20-.85*Math.abs(Math.sin(3*roll)));
  c.save();c.rotate(roll);
  stamp(c,'rock',-23,-23,46,46,rockArt);
  c.restore();
  paint(c,-9,-11,6,2.5,'#fff5d1a3',-.63);
  path(c,'M-20 -9Q-17 -19 -5 -22M-1 -23L2 -23',null,'#fffce6cf',1.1);
}
function sack(c,x,y,s,angle,light,dark){
  c.save();c.translate(x,y);c.scale(s,s);c.rotate(angle);
  path(c,'M-14 5Q-16 -1 -4 -9L-7 -13L-3 -12L2 -15L5 -13L3 -9Q15 -5 14 3Q13 9 0 8Q-10 9 -14 5Z',
    wash(c,-4,-11,3,8,light,light,dark),ink,1.25);
  path(c,'M-2 -8Q-10 -3 -8 2M2 -8L9 -2M3 5L10 4',null,dark,1.2);
  path(c,'M-12 1Q-13 6 -8 6M0 -7L-3 -1',null,'#fff6cc',1.3);
  path(c,'M-4 -9L4 -9M3 -9L6 -6',null,'#85342b',2);
  c.restore();
}
function cartArt(c){
  shadow(c,0,0,36);
  // Split handles protrude toward the oncoming horse.
  path(c,'M-35 -6L-9 -18L3 -9L-3 -6L-9 -13L-34 -2Z','#c37732',bark,1.5);
  line(c,-33,-5,-14,-14,'#ffd27b',1.1);
  path(c,'M-22 -23L33 -19L29 -2L-17 -9Z','#61312c',ink,1.55);
  sack(c,21,-23,.95,.43,'#d2b97c','#8d5428');
  sack(c,-9,-28,.96,-.36,'#fbce8c','#b25625');
  sack(c,5,-32,.98,.03,'#ffe3a5','#a65e34');
  sack(c,15,-25,.84,.29,'#eee4ba','#bc9762');
  path(c,'M-19 -25 L31 -18 L29 -4L-16 -8Z',wash(c,0,-22,0,-5,'#c17c46','#8c4327','#5d2731'),ink,1.3);
  path(c,'M-21 -27L33 -20L32 -16L-21 -22Z','#d79142',bark);
  path(c,'M-20 -26L32 -19M-12 -20L28 -15M8 -9L27 -7',null,'#ffe796',1.1);
  path(c,'M-6 -16L30 -12M17 -8L24 -7',null,'#582029',1.1);
  path(c,'M23 -22L28 -21L25 -2L21 -3Z','#31616a',ink,1);
  paint(c,25,-18,1.2,1.1,'#ffdf80');
  path(c,'M1 -23L6 -22L5 -7L1 -8Z','#b73529',ink,1);
  // Taut straw lashings over the fold of each sack.
  path(c,'M-8 -35L-3 -23M18 -33L16 -18M16 -33L14 -18',null,'#723b29',2.6);
  path(c,'M-8 -35L-3 -23M18 -33L16 -18M16 -33L14 -18',null,'#ffd580',1.2);
  for(const [r,color] of [[14,ink],[12.6,'#c98143'],[10,ink],[9,'#493633']])paint(c,-8,-13,r,r,color);
  for(let i=0;i<8;i++){
    const a=i*TAU/8-.25;
    line(c,-8,-13,-8+Math.cos(a)*10,-13+Math.sin(a)*10,'#e19b49',1.7);
  }
  path(c,'M-20 -15Q-18 -26 -6 -25',null,'#ffdd8a',1.65);
  paint(c,-8,-13,5,5,'#542b31');paint(c,-8,-13,3.8,3.8,'#b2723a');paint(c,-8,-13,1.8,1.8,'#f6c366');
  for(let i=0;i<7;i++)paint(c,13+i*3.4,-1.5+Math.sin(i)*1.15,1.7,1,'#ffdf9d',.45);
}

function canopy(c,x,y,w,h,p,rand){
  c.save();c.translate(x,y);c.scale(w/44,h/26);
  path(c,'M-44 4Q-39 -5 -33 -5Q-36 -10 -28 -11Q-25 -18 -13 -16Q-9 -27 2 -23Q12 -27 19 -17Q32 -20 33 -9Q43 -9 42 -2L46 2Q41 8 35 7Q30 16 20 10Q12 18 8 12Q1 21 -8 13Q-19 17 -23 10Q-31 13 -34 7Z',p[0],p[0],1.15);
  // Small directional brush marks break the outline, weighted to the sun.
  for(let j=0;j<150;j++){
    const u=rand()*TAU,r=Math.sqrt(rand());
    const lx=Math.cos(u)*r*42,ly=Math.sin(u)*r*17-6+.07*Math.abs(lx);
    const level=Math.max(1,Math.min(4,Math.floor((17-ly-lx*.13+5*rand())/8)));
    const angle=lx*.008+(rand()-.5)*1.4;
    paint(c,lx,ly,3.5+3*rand(),1.2+rand()*2.6,p[level],angle);
    if(j%4===0)paint(c,lx-1.2,ly-1,2.3,.85,p[Math.min(5,level+1)],angle);
  }
  for(let i=0;i<25;i++){
    const lx=rand()*71-35;
    paint(c,lx,-15-rand()*10+Math.abs(lx)*.26,1+rand()*2,.7+rand()*.6,p[5],rand()-.7);
  }
  c.restore();
}
function tree(c,autumn){
  const p=autumn ? ['#66332f','#9f3526','#bc4029','#d8662e','#f69032','#ffd963'] :
    ['#143c3a','#185342','#227347','#4c9944','#8abd42','#e5ea64'];
  const rand=seed(953);
  shadow(c,51,-13,29);
  canopy(c,57,-123,45,30,p,rand);
  // An old tree leans out from the rear verge. The lower limb is clear of
  // foliage; its entire bottom edge carries the same 69 px clearance.
  path(c,'M21 -12Q30 -20 34 -35Q40 -46 36 -60L32 -69Q4 -71 -11 -69L-30 -69Q-40 -70 -35 -86L-19 -88L-11 -109L-7 -111L-8 -92L8 -96Q17 -103 14 -118L-17 -133L-4 -133L16 -126L32 -149L39 -150L32 -122L52 -132L52 -125L34 -108Q25 -97 38 -88L59 -105L65 -129L73 -130L71 -111L88 -115L87 -108Q67 -103 64 -96L52 -77C49 -52 63 -50 55 -34L63 -23L75 -11L57 -15L53 -9L36 -12L25 -10Z',
    wash(c,5,-142,52,-13,'#97623b','#733327','#b26935','#5b2730'),ink,1.75);
  path(c,'M-34 -77Q-3 -76 19 -80Q32 -83 40 -54L35 -64L33 -69L-31 -69ZM-12 -89L-8 -96L-9 -88Q20 -97 21 -117Q29 -103 23 -93L24 -89L37 -84Q27 -93 31 -103Q31 -94 41 -84L61 -102Q47 -86 49 -72Q58 -59 55 -47Q46 -69 35 -75L22 -83Z','#52262c');
  path(c,'M-33 -84Q-12 -86 8 -93L-3 -87L17 -90Q13 -85 -33 -84M31 -14Q44 -34 42 -50L47 -43L47 -36Z','#ec9f50');
  path(c,'M23 -89Q27 -82 42 -74M44 -19Q58 -41 45 -62M47 -17L42 -12M21 -111L26 -125L30 -130M36 -20L41 -38M31 -71L22 -75L13 -75M48 -80L60 -95',null,'#5b2a29',1.55);
  path(c,'M-9 -80L-3 -81M2 -82Q21 -87 35 -76M8 -90L16 -94M22 -114L23 -102M52 -40L48 -54M27 -23Q37 -34 36 -43',null,'#eb9553',1.2);
  path(c,'M0 -70Q-6 -72 -5 -81L-7 -89L-4 -89L-3 -84Q-3 -73 5 -70M38 -83Q44 -78 45 -75',null,'#894232',1.5);
  paint(c,17,-80,6.4,3.7,'#713123',.11);paint(c,17,-80,4.4,2.5,'#b96231',.14);paint(c,17,-80,2.9,1.2,'#592326');
  path(c,'M-32 -86L-23 -87L-18 -69L-28 -69Z',wash(c,-28,-86,-23,-69,'#ff7f37','#eb2e20','#a31e27'),ink,1.05);
  path(c,'M-30 -85L-26 -69M-25 -86L-20 -71',null,'#ffd572',1.05);
  path(c,'M-14 -85Q-19 -93 -18 -107L-15 -108Q-15 -96 -11 -96L-8 -102L-8 -91M-12 -113L-23 -128L-21 -131L-7 -119L-3 -112L18 -122L15 -113L-9 -108Z',
    '#84402c',bark,1.2);
  path(c,'M-17 -99L-14 -92M-17 -124L-7 -115',null,'#f4a457',1);
  for(const args of [[-17,-137,35,18],[69,-116,30,19],[14,-131,34,21],[49,-149,46,24],[20,-164,34,18],[-18,-108,23,13],[67,-92,20,13]]){
    canopy(c,...args,p,rand);
  }
  for(const [x,y] of [[-21,-88],[5,-94],[32,-78],[26,-16],[57,-18],[69,-15]]){
    for(let i=0;i<9;i++){
      const a=rand()*Math.PI;
      paint(c,x+6*Math.cos(a),y-5*Math.sin(a),3+rand()*3,1.5,p[2+i%4],-a);
    }
  }
}
function crane(c,x,y,t){
  c.save();c.translate(x,y+Math.sin(t-.45)*1.45);
  // Both wings have a bent elbow phase, then the black primaries unfurl.
  // The return stroke never dips below the belly.
  for(const far of [true,false]){
    if(!far){
      path(c,'M8 -2L23 -1M11 0L19 2L25 2',null,'#2b2640',1.5);
      path(c,'M-17 -5Q-9 -4 -5 -5Q5 -9 15 -2L17 2Q6 6 -1 3L-13 -2L-17 -2Z','#fff6ce','#282034',1.35);
      path(c,'M-11 -2Q-2 -2 1 2Q5 4 10 1L14 3Q4 8 -11 -2Z','#a2b9ce');
      path(c,'M-18 -1Q-10 -2 -5 1L1 1L-4 -5L-16 -6Z','#242335');
      path(c,'M-18 -5L-28 -1L-16 -2Z','#ffad4b','#493040',.85);
      paint(c,-16,-4,4,3.5,'#2c2233');
      paint(c,-16,-6,3.3,1.8,'#f23a26');
      paint(c,-17,-4,.85,.88,'#fff4d7');
      path(c,'M-13 -5Q-6 -3 4 -9L0 -5Q-9 -2 -13 -5Z','#fffceb');
    }
    const phase=t+(far ? .4 : 0),lift=.5+.5*Math.cos(phase);
    c.save();c.translate(far?-2:1,-2);c.rotate(-.02+.33*(1-lift)+Math.sin(phase)*.14);
    c.scale(far ? .87 : 1,.29+.71*lift);
    path(c,'M0 2Q-8 -7 -6 -17L1 -32L7 -25L15 -16L14 -13L11 -15L13 -10L10 -10L11 -7L7 -5L6 -2Z',
      far?'#a8bbcb':'#fffbe4','#2b293b',1.15);
    path(c,'M-6 -14L-1 -30L5 -37L5 -31L11 -35L9 -29L16 -31L13 -25L19 -26L15 -21L19 -20L14 -17L9 -19L3 -19L-3 -16Z',
      far?'#36435c':'#292532','#2c2233',.85);
    path(c,'M-3 -17L2 -28M4 -21L10 -28M11 -20L15 -22',null,'#62728a',1.05);
    path(c,'M-3 -14L4 -18L1 -13L6 -18L5 -11L10 -16L8 -7',
      far?'#8195b0':'#b3c9d7');
    path(c,'M-2 -13Q-3 -6 3 -3L1 -7L6 -5L4 -11L10 -9L8 -16',null,far?'#6d7f99':'#fcdb9c',1);
    c.restore();
  }
  c.restore();
}
function lantern(c,x,y,t){
  c.save();c.translate(x,y);c.rotate(Math.sin(t)*.13);
  line(c,0,0,0,6,'#412038',1.4);
  paint(c,0,14,12,13,'#ffd3403d');
  path(c,'M-4 4Q-9 5 -8 14Q-7 22 0 22Q8 22 8 12Q8 5 4 4Z',
    wash(c,-8,13,8,13,'#b62424','#ff7933','#ffe072','#ff602a','#b71629'),ink,1.15);
  path(c,'M-7 10Q0 12 7 10M-7 15Q0 17 7 15',null,'#d6352791',.95);
  line(c,-4,4,4,4,'#453044',3);
  line(c,-3,22,3,22,'#62243a',2.5);
  path(c,'M0 22L-2 29L0 27L2 29Z','#e43825','#772335',.7);
  paint(c,-3,8,1.3,3,'#fff5b5',.44);
  c.restore();
}
function stall(c){
  for(const x of [-70,70]){
    shadow(c,x,-13,9);
    c.save();c.translate(x,0);
    path(c,'M-4 -144H4V-17H-4Z',wash(c,-4,0,4,0,'#c36c35','#673134','#9e5133'),ink,1.25);
    path(c,'M-7 -16L-5 -24H5L8 -14H-7Z','#9b9794','#423344',1.2);
    path(c,'M-6 -17L-4 -23L3 -23L-1 -20Z','#f9ddb1');
    for(const h of [-135,-111,-32]) {
      line(c,-4,h,4,h,'#553040',5);
      line(c,-4,h-1,4,h-1,'#ffcb73',1);
    }
    c.restore();
  }
  path(c,'M-79 -139Q-3 -135 78 -139L78 -131Q-5 -126 -78 -131Z','#703432',ink);
  path(c,'M-76 -138Q-2 -134 76 -138',null,'#ffca72',1.6);
  path(c,'M-75 -135 Q-10 -132 74 -135L82 -102Q0 -95 -82 -102Z',
    wash(c,0,-136,0,-99,'#062d48','#167681','#30a6a3','#09626a'),ink,1.6);
  for(let j=-4;j<=4;j++){
    const x=j*17;
    line(c,x,-134,x*1.09,-102,j%2?'#12435e':'#82cbbc',2);
    line(c,x+3,-129,x*1.09+2,-107,'#1e8285',1);
  }
  path(c,'M-81 -104Q0 -97 81 -104',null,'#ffcc65',2.2);
  path(c,'M-80 -101Q0 -95 80 -101L80 -93Q0 -87 -80 -93Z','#48243a',ink,1.3);
  for(let i=-4;i<=4;i++){
    const x=i*16.5;
    paint(c,x,-95,4,3,'#c1503b');
    paint(c,x,-95,2,1.8,'#ffc674');
  }
}
function festival(c,t){
  stamp(c,'stall',-90,-150,180,144,stall);
  for(let i=-2;i<=2;i++){
    const x=i*29;
    c.save();c.translate(x,-95-Math.abs(i));
    const wind=Math.sin(t*3+i*.7);
    c.transform(1,0,.089*wind,1,0,0);
    const shades=[['#ba2228','#ff5732','#8d1b32'],['#edb136','#ffed97','#c85a21'],['#18456e','#2e91af','#163b65']];
    const colors=shades[(i+2)%3];
    path(c,'M-14 -1H14L14 24Q3 26 -14 24Z',wash(c,-13,0,14,0,...colors),ink,1.15);
    path(c,'M-11 0L-10 16L-5 22L-5 0Z','#fff2d527');
    path(c,'M8 0L6 22L11 19L13 0Z','#451d472b');
    path(c,'M-13 20Q0 22 14 20M-13 3L13 3',null,'#ffdb81',.95);
    // Cloud and flower embroidery, no text.
    path(c,'M-9 11Q-9 8 -5 9Q-4 5 0 7Q3 4 5 8Q10 7 9 12Q7 17 3 15Q1 20 -2 16Q-6 18 -7 14Q-10 14 -9 11Z',
      '#fff1ae',colors[2],.75);
    paint(c,0,11.8,3.4,3.2,colors[2]);
    paint(c,0,11.8,1.4,1.4,'#ffe88a');
    c.restore();
  }
  for(const i of [-1,1])lantern(c,i*71,-100,t*2.7+i*.8);
}
export function drawHazard(c,o,x,y,time=0){
  c.save();c.translate(x,y);c.lineJoin=c.lineCap='round';
  switch(o.type){
    case 'log':
      stamp(c,'log',-34,-41,68,49,logArt);
      break;
    case 'boulder': boulder(c,time,Number.isFinite(o.roll)?o.roll:-time*4);break;
    case 'cart':
      stamp(c,'cart',-43,-51,86,59,cartArt);
      cloth(c,3,-22,Math.sin(time*4)*.14,.7);
      break;
    case 'branch': {
      const fall=o.room===3;
      stamp(c,fall?'redTree':'greenTree',-64,-200,186,198,p=>tree(p,fall));
      cloth(c,-25,-80,Math.sin(time*3.1)*.12+.3,.73);
      break;
    }
    case 'flock':
      for(const i of [1,-1,0])crane(c,i*37,-76-(i===1?8:i===-1?6:0),time*7.9-i*1.5);
      break;
    case 'awning': festival(c,time);break;
  }
  c.restore();
}
