// Artwork is drawn at logical size, then cached at 3× for high-density phone displays.
export const ink='#17263f',tau=Math.PI*2;
export function path(c,d,fill,stroke,width=1){
 const p=new Path2D(d);
 if(fill){c.fillStyle=fill;c.fill(p);}
 if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p);}
}
export function box(c,x,y,w,h,r,fill,stroke,width=1){
 c.beginPath();c.roundRect(x,y,w,h,r);
 if(fill){c.fillStyle=fill;c.fill();}
 if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
}
export function dot(c,x,y,rx,ry,fill,stroke,width=1){
 c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau);c.fillStyle=fill;c.fill();
 if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
}
export function grad(c,x,y,ex,ey,...stops){
 const g=c.createLinearGradient(x,y,ex,ey);
 stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s));return g;
}
export function glow(c,x,y,w,color){
 const g=c.createRadialGradient(x,y,0,x,y,w);
 g.addColorStop(0,color+'df');g.addColorStop(.27,color+'86');g.addColorStop(1,color+'00');
 c.fillStyle=g;c.fillRect(x-w,y-w,w*2,w*2);
}
function cache(w,h,paint,dpi=3){
 const canvas=document.createElement('canvas');canvas.width=w*dpi;canvas.height=h*dpi;
 const c=canvas.getContext('2d');c.scale(dpi,dpi);c.lineCap=c.lineJoin='round';
 paint(c);return canvas;
}
function star(c,x,y,r,fill){
 c.save();c.translate(x,y);c.scale(r,r);path(c,'M0 -1L.29 -.31 1 -.3 .46 .19 .62 .88 0 .51 -.62 .88 -.46 .19 -1 -.3 -.29 -.31Z',fill);c.restore();
}
function crest(c,x,y,s=1){
 c.save();c.translate(x,y);c.scale(s,s);
 path(c,'M0 -4L5 -2 12 -3 9 1 5 2 0 6 -5 2 -9 1 -12 -3 -5 -2Z','#ffd15b',ink,1.15);
 path(c,'M0 -4L5 -2 4 2 0 5 -4 2 -5 -2Z','#f59437','#ffea83',1.2);
 star(c,0,0,3.5,'#fffada');c.restore();
}
// Keep the selected explorer's illustrated face and hair. The shoulders meet the
// chin at the height of that character, and the cap follows the forehead tilt.
const faces={
 haru:[143,'M44 0H200V128H168Q144 152 114 139L96 129 84 129H44Z',-4],
 doyun:[136,'M46 0H210V121H166Q144 144 115 132L96 126H46Z',1],
 soi:[124,'M26 0H223V131H184L171 115H159Q142 130 106 117L78 116V135H26Z',-4],
 narin:[129,'M39 0H217V135H174L163 121Q135 137 102 122L93 120 83 132H39Z',-3]
};
function officerBody(c,id,image){
 const [neck,clip,angle]=faces[id]||faces.haru;
 const trim='#142341',skin='#ffd197',coat='#4588d6';
 c.save();c.translate(128,0);
 for(const sign of [-1,1]){
  c.save();c.scale(sign,1);
  path(c,'M1 174H32L27 226H6L1 193Z','#314875',trim,4);
  path(c,'M5 224Q13 213 29 218Q46 222 44 236Q44 246 23 245Q5 245 5 235Z','#283759',trim,4);
  path(c,'M10 236Q27 242 40 234M26 222L34 225',null,'#9da9c3',3);
  dot(c,46,178,10,12,skin,trim,4);
  path(c,'M21 129Q44 122 54 161L52 171L34 174 25 158Z',coat,trim,4);
  path(c,'M35 163L52 160 54 168 35 173Z','#243f7b',trim,2);
  path(c,'M39 139L48 148 41 156 34 148Z','#3559a9','#ffcc52',2);
  c.restore();
 }
 c.translate(0,neck);c.scale(1,(192-neck)/60);
 path(c,'M-33 52L-31 15Q-30 -7 -16 -6H19Q36 -4 34 15L36 51L23 56H-22Z','#65baff',trim,3.5);
 path(c,'M-24 -4L-3 12 -13 21 -25 8M22 -4L6 12 16 21 25 8','#e9f4ff',trim,2.6);
 path(c,'M0 10H8L10 18 6 22 10 39 4 44 -2 39 2 21 -2 17Z','#253f77',trim,1.4);
 path(c,'M-25 20L-11 22V35H-25Z','#4e9bd9','#305391',2);
 crest(c,22,27,.86);
 c.restore();
 box(c,92,177,73,14,5,'#28436e',trim,3.5);box(c,121,179,20,10,3,'#fadc69',trim,2);
 box(c,94,175,17,21,4,'#344a70',trim,3);
 c.save();c.clip(new Path2D(clip));c.drawImage(image,0,0,256,256,0,0,256,256);c.restore();
 c.save();c.translate(128,51+(neck-130)*.52);c.rotate(angle*Math.PI/180);
 path(c,'M-54 6L-69 -12Q-73 -23 -58 -29Q-7 -53 39 -39L64 -27Q77 -21 71 -10L57 11Z','#275697',trim,4);
 path(c,'M-64 -18Q-14 -49 49 -31L68 -20Q61 -6 34 -4L-52 -7Z','#3678c6');
 path(c,'M-50 -20Q-17 -36 10 -34',null,'#80baff',4);
 path(c,'M-54 -3Q16 -17 57 -5L56 10Q0 0 -50 12Z','#182f5a',trim,3);
 path(c,'M-52 6Q5 -4 57 4',null,'#ffd963',4);
 path(c,'M-31 9Q19 0 60 7Q49 23 -6 22L-36 15Z','#243657',trim,3);
 path(c,'M16 16Q42 14 49 11',null,'#6280a1',3);
 crest(c,11,-15,2.1);dot(c,-43,5,3.5,3.5,'#ffee8b');c.restore();
}
export function makeOfficer(image,id){
 return cache(256,256,c=>officerBody(c,id,image),1);
}
export function officer(c,images,x,y,size,t=0){
 c.save();c.translate(x,y);
 dot(c,0,0,size*.19,size*.035,'#17263f47');
 c.rotate(.025*Math.sin(t*4));
 c.drawImage(images.officer,-size/2,-size*.96,size,size);
 c.restore();
}
export function briefingArt(c,images,t){
 c.save();c.lineCap=c.lineJoin='round';c.translate(21,50+Math.sin(5*t)*.8);
 dot(c,57,48,62,5,'#142b4825');
 const glass=grad(c,18,-6,24,20,'#193251','#34739a','#82c5d8');
 for(const [x,y] of [[21,41],[83,41],[108,36]]){
  dot(c,x,y,9,11,ink);dot(c,x,y,5.5,7,'#587390');dot(c,x,y,3,4,'#d4e3ea');
 }
 path(c,'M0 29V21Q0 15 14 14L26 -4Q30 -9 40 -9H84Q94 -9 99 0L107 12Q116 13 117 22L115 36L98 40Q96 29 86 29Q76 29 74 43L33 45H4Z','#fffefa',ink,2.5);
 path(c,'M15 14L28 -3Q30 -5 37 -5H76Q82 -5 84 1L89 15Z',glass,ink,2);
 path(c,'M45 -4L31 13H40L54 -4M59 -4L45 13H49L62 -4','#d5f3ff9e');
 path(c,'M85 -4L95 -1 103 12 94 13Z',glass,ink,1.8);
 path(c,'M14 15H88L78 24H0Z','#f0f8ff','#8ca6bf',1.1);
 box(c,-1,25,76,18,5,'#286cc2',ink,2);
 path(c,'M76 24L116 17 115 26 96 30Q87 21 76 34Z','#255bb1');
 box(c,5,27,17,8,3,'#fff2ae','#fefefe',1.8);box(c,53,27,17,8,3,'#fff2ae','#fff',1.8);
 box(c,22,27,31,9,3,'#263953',ink,1.5);crest(c,38,31,.8);
 box(c,25,37,23,7,2,'#f6fdff',ink,1.4);
 path(c,'M7 40H19M56 40H70',null,ink,2);
 box(c,36,-15,40,8,2,'#82bdcd',ink,1.8);
 box(c,37,-14,16,6,2,'#ff444a');box(c,59,-14,16,6,2,'#2784fb');
 const on=Math.floor(t*5)%2;
 glow(c,on?45:67,-11,19,on?'#ff4756':'#4598ff');box(c,on?40:62,-13,10,3,1.5,'white');
 for(const s of [-1,1]){
  c.save();c.translate(s<0?35:78,-12);c.scale(s,1);
  if(!!on===(s<0))path(c,'M5 -7L11 -13M6 -2L15 -4',null,s<0?'#ff4b58':'#4084fb',2.3);c.restore();
 }
 c.restore();officer(c,images,131,105,101,t);
}

const paint={
 player:['#fbfdff','#8bccf1','#276bc2'],support:['#d6efff','#639dd2','#2754a1'],
 sport:['#ff5150','#cf263a','#811e3f'],suv:['#495578','#283551','#162540'],
 compact:['#ffb92d','#ff8125','#c44636'],sedan:['#eff8ff','#a8b5cb','#52698b'],
 van:['#bc86f9','#8651cb','#47318d'],taxi:['#ffcb40','#f79518','#be5d25'],
 truck:['#71b2cd','#487aa2','#374c74'],bus:['#79cfbe','#32949e','#14657b'],
 bike:['#f05f50','#bc3d42','#5b283d']
};
const civilian=[['#5ed5cd','#3aa3ac','#346690'],['#ff9275','#df6856','#aa3440'],['#95c2f5','#4589c7','#325299'],['#f3f0d6','#cbcba7','#82858a'],['#c5cdfb','#7d8ed2','#494c9d']];
function vehicle(c,kind,tint){
 const [base,side,deep]=paint[kind]||civilian[tint];
 const law=kind==='player'||kind==='support',utility=kind==='truck'||kind==='bus',sport=kind==='sport',van=kind==='van'||kind==='suv',short=kind==='mini'||kind==='compact';
 const glass=grad(c,-11,-18,6,21,'#0f2445','#2e5576','#6299b4','#162f51');
 const body=grad(c,-20,0,20,0,deep,base,base,base,side,deep);
 if(kind==='bike'){
  box(c,-5,-36,10,72,4,ink);box(c,-12,-26,24,52,8,body,ink,2);
  path(c,'M-20 -15H20',null,ink,5);dot(c,0,-8,14,13,base,ink,3);
  dot(c,0,-10,11,10,'#faf4d4',ink,2);
  path(c,'M-10 -12Q0 -20 10 -12L9 -10Q2 -15 -10 -10Z',glass);
  box(c,-8,20,16,6,2,'#ff5853',ink,2);return;
 }
 for(const s of [-1,1]){
  c.save();c.scale(s,1);
  for(const y of [-26,15])box(c,16.8,y,4.7,14,2,ink);
  c.restore();
 }
 const contour=utility||van?'M-20 27V-28Q-20 -37 -12 -37H12Q20 -37 20 -28V27Q20 36 14 36H-14Q-20 36 -20 27Z':
 'M-20 26L-19 13V-8L-20 -19Q-19 -34 -13 -35Q0 -38 13 -35Q19 -34 20 -19L19 -8V13L20 26Q20 36 13 36H-13Q-20 36 -20 26Z';
 path(c,contour,body,ink,2.1);
 path(c,'M-16 -28Q-12 -34 -4 -33H8L0 -30Z','#ffffff80');
 path(c,'M-7 -35H7L5 -32H-5Z',ink);
 for(const sign of [-1,1]){
  c.save();c.scale(sign,1);
  path(c,'M10 -33Q16 -33 17 -25L11 -28Z','#fff7bf',ink,1);
  box(c,17,-10,6,4,1.7,base,ink,1.4);
  if(law)path(c,'M7 -31L12 -30 17 -2H10Z','#276bc2');
  c.restore();
 }
 if(utility){
  path(c,'M-17 -29Q0 -34 17 -29L16 -19H-16Z',glass,ink,1.5);
  box(c,-18,-15,36,45,2,kind==='truck'?'#dde5e7':base,ink,1);
  if(kind==='truck'){
   for(let i=0;i<7;i++)box(c,-15+i*4.6,-13,2.8,38,1,'#b3c2d1');
   path(c,'M-18 -11H18M-18 22H18',null,'#f9ffff',1.3);
  }else{
   for(const y of [-8,12]){box(c,-10,y,20,10,2,'#93b3bb',ink);for(let i=2;i<9;i+=2)box(c,-8,y+i,16,.9,.44,'#e5f2f3');}
  }
 }else{
  for(const sign of [-1,1]){
   c.save();c.scale(sign,1);
   path(c,'M16 -13L18 20 13 15 13 -8Z','#24324c',deep);
   path(c,'M14 0L18 -4M14 8L18 6',null,'#8bbed0',1);
   c.restore();
  }
  c.save();if(van)c.translate(0,-5);else if(short)c.translate(0,-3);
  path(c,'M-17 -16Q0 -21 17 -16L13 -5Q0 -9 -13 -5Z',glass,ink,1.5);
  path(c,'M-9 -17L-15 -12 -13 -7 -3 -18M-1 -18L-11 -7 -9 -7 2 -18','#9cddf18f');
  path(c,'M-11 -5Q0 -8 11 -5L13 14Q0 17 -13 14Z',base,side,1.3);
  path(c,'M-10 -4L-9 10M-10 -4L-4 -5',null,'#ffffffbd',1.55);
  c.restore();
  path(c,van?'M-14 17H14L16 24H-16Z':'M-13 14Q0 16 13 14L16 23Q0 26 -16 23Z',glass,ink,1.5);
  path(c,'M-8 16L-12 23H-8L-1 16Z','#a9deed8a');
  if(law){
   box(c,-15,-4,30,8,2,ink);
   box(c,-13.5,-2.5,11,5,1.4,'#ff3c51');box(c,2.5,-2.5,11,5,1.4,'#3282ef');
   box(c,-2,-2.5,4,5,1,'#fafdfc');crest(c,0,9,.76);
   path(c,'M-17 26H17L16 32H-16Z','#195bc1');
  }else if(kind==='taxi'){
   box(c,-10,-1,20,9,2,'#fffbdb',ink,1.3);
   c.font='900 6px sans-serif';c.fillStyle=ink;c.textAlign='center';c.fillText('TAXI',0,6);
  }else if(paint[kind]){
   // Mask emblem identifies every fugitive model, independent of its paint colour.
   if(sport){path(c,'M-4 -35H-1V-19H-4ZM1 -35H4V-19H1Z','#fff0d9');}
   c.save();c.translate(0,van?0:3);
   path(c,'M-10 -4Q0 -6 10 -4Q10 7 4 5L0 2 -4 5Q-10 7 -10 -4Z',ink,'#ffede3',1.1);
   path(c,'M-7 -1L-2 1Q-6 4 -7 -1ZM7 -1L2 1Q6 4 7 -1Z','#fff5cc');c.restore();
   if(van)for(const s of [-1,1])box(c,s*11-1,-10,2,24,1,'#f1edf9ab');
  }
 }
 box(c,-18,28,36,7,2,deep,ink,1.4);
 for(const x of [-16,7]){
  box(c,x,29,9,4,1.5,'#fa474a',ink,.9);
  box(c,x+1,29.5,6,1,.5,'#ffa687');
 }
 box(c,-5,30,10,4,1,'#fffce4',ink,.6);
 path(c,'M-14 35H14',null,ink,2);
 if(sport){box(c,-21,24,42,4,1.7,'#31334d',ink,1.4);box(c,-18,24,36,1.4,.7,'#7d8aa1');}
}
const cars=new Map();
export function carSprite(v){
 const tint=paint[v.kind]?0:((v.id||0)*7+1)%civilian.length,key=v.kind+tint;
 if(!cars.has(key))cars.set(key,cache(48,80,c=>{c.translate(24,40);vehicle(c,v.kind,tint);}));
 return cars.get(key);
}

// Street-level scenery. Origin is the curb. Positive X points away from the road.
function tree(c,blossom){
 const p=blossom?['#a46183','#eb86a6','#ffa9be','#ffd2d8','#fff0cf']:['#195355','#238561','#54bb74','#8bda74','#ceea92'];
 dot(c,-4,7,19,17,'#1a284450');box(c,-5,1,10,21,3,'#946348',ink,1.4);
 for(const [x,y,a]of [[0,7,11],[-10,3,9],[11,1,9],[-6,-7,11],[6,-5,12],[2,-13,8]])dot(c,x,y,a+1.5,a+1.5,p[0]);
 for(const [x,y,a]of [[0,7,11],[-10,3,9],[11,1,9],[-6,-7,11],[6,-5,12],[2,-13,8]]){
  dot(c,x,y,a,a,p[1]);dot(c,x+1,y-3,a-1,a*.68,p[y>0?2:3]);
 }
 for(const [x,y] of [[-3,3],[7,1],[11,0],[2,-15],[-9,-10],[-6,-13]])dot(c,x,y,1.8,1.5,p[4]);
}
const lintels=['#e45058','#4681c6','#ed833e','#12ad97'];
function shop(c,i){
 const paint=lintels[i%4];
 box(c,30,-61,84,129,4,'#473e61',ink,1.6);
 box(c,31,-60,79,121,3,'#e8ab79',ink,1.4);
 for(let y=-53;y<60;y+=24){
  box(c,33,y,11,18,2,'#34566c',ink,1);box(c,33,y+2,8,13,1,'#86e1e3');
 }
 box(c,43,-65,75,125,3,'#fff4c8','#805972',1.8);
 box(c,50,-59,63,111,2,'#dacaae','#ab8c7d',1);
 box(c,55,-46,25,24,2,'#dee9df','#775d69',1);
 dot(c,67,-34,9,9,'#8b999b');dot(c,67,-34,5,5,'#58677d');
 box(c,27,-57,15,42,3,'#fff2c8',ink,1.4);
 for(let a=0;a<3;a++)box(c,27,-55+a*14,15,7,1,paint);
 box(c,23,-8,22,61,4,'#612d52');
 for(let a=0;a<7;a++){
  box(c,23,a*8-7,21,9,4,a%2?'#d3c3a8':paint);
  box(c,26,a*8-8,19,9,4,a%2?'#fff5d3':paint);
 }
 box(c,25,-7,3,55,1,'#17263f36');
}
function lamp(c,tunnel=false){
 box(c,8,-4,11,11,3,ink);box(c,9,-4,9,8,2,'#96b6c4',ink);
 box(c,-6,-2,23,3,1,'#d3ece1',ink,1.2);
 box(c,-12,-5,13,9,4,ink);box(c,-11,-4,10,6,3,'#fffbcb');
 if(tunnel)glow(c,-7,0,27,'#ffcd5b');
}
function scaffold(c){
 box(c,21,-63,72,139,2,'#a6582d',ink,1);
 for(let i=0;i<4;i++){
  box(c,25,-60+i*32,80,29,2,'#f49f36',ink,1.2);
  for(let k=0;k<6;k++)box(c,34+k*9,-55+i*32,5,18,1,'#d17e32');
  box(c,27,-58+i*32,65,2,1,'#ffd273');
 }
 box(c,17,-15,48,34,3,'#ffcd43',ink,1.6);
 box(c,20,-12,16,25,2,'#3c6170',ink,1.4);path(c,'M21 -9L22 3 34 -8Z','#7897a2');
 box(c,39,-37,9,46,2,'#ffd23c',ink,1);dot(c,44,3,5,5,'#ed9444',ink);
}
function block(c,zone,i){
 if(zone==='city'||zone==='crossing'){
  shop(c,i);
  if(zone==='crossing'){
   box(c,5,-53,13,34,4,'#3a5060',ink);
   for(let k=0;k<3;k++)dot(c,11.5,-46+k*10,3.7,3.7,['#92515c','#85794c','#50f2af'][k],ink);
   glow(c,11,-26,10,'#5bffce');
  }
  c.save();c.translate(20,19);tree(c,i===3);c.restore();
  box(c,11,-5,8,5,2,'#d97c47',ink);
  if(i%2)lamp(c);
 }else if(zone==='river'||zone==='bridge'||zone==='port'){
  for(let a=0;a<9;a++){
   const x=24+((a*19+i*7)%47),y=a*16-60;
   path(c,'M'+x+' '+y+'l6 3 6 -3 6 3',null,a%2?'#4cafcb':'#9ee6e3',1.9);
  }
  if(zone==='bridge'){
   box(c,4,-72,19,144,1,'#ba4a51',ink,1);
   box(c,7,-72,7,144,0,'#ff9c6a');
   for(const s of [-1,1]){
    c.save();c.scale(1,s);path(c,'M10 9L72 72',null,ink,9);path(c,'M10 9L72 72',null,'#ed7a5d',6);c.restore();
   }
   box(c,3,-14,40,28,3,'#c34c4b',ink,1.4);box(c,7,-14,34,17,2,'#ff966d',ink,1);
   for(const x of [11,36])dot(c,x,-6,2,2,'#e96356',ink);lamp(c);
  }else if(zone==='river'){
   box(c,0,-73,22,146,0,'#91cc7b');
   box(c,19,-73,7,146,0,'#dce4cc','#609785');
   box(c,26,-72,5,144,0,'#3197ac');
   for(let j=0;j<2;j++){
    c.save();c.translate(17,-31+j*72);tree(c,i%2===j);c.restore();
   }
  }else{
   for(let j=0;j<2;j++){
    const y=-70+70*j;box(c,17,y,83,64,2,'#54526a',ink);
    box(c,17,y,82,59,1,lintels[(j+i)%4],ink);
    for(let k=0;k<8;k++)box(c,20,y+4+k*6.8,76,3.1,.9,'#14274444');
    box(c,20,y+40,14,12,1,'#fcf3d8');path(c,'M23 '+(y+43)+'v6m4 -6v6m4 -6v6',null,ink,1.4);
   }
  }
 }else if(zone==='work'){
  scaffold(c);
  for(let k=-1;k<=1;k++){
   c.save();c.translate(10,k*40);
   box(c,-7,0,14,12,2,ink);dot(c,0,4,6,5,'#ff6641');
   dot(c,0,1,4,4,'#fff9c9');dot(c,0,-2,3,3,'#ff6d30');c.restore();
  }
 }else if(zone==='tunnel'){
  for(let j=0;j<3;j++)box(c,7,-72+j*48,94,45,1,'#33405f',ink);
  box(c,11,-73,5,146,0,'#647494');box(c,27,-73,5,146,0,'#1c2241');
  box(c,29,-54,3,57,1,'#5bbdf1');box(c,8,-46,9,66,3,'#f7e6b6',ink,1);
  glow(c,13,-16,34,'#f4c074');box(c,29,18,30,8,2,'#25304b');lamp(c,true);
 }
}
const scenery=new Map();
export function roadside(c,zone,i){
 i=(i%4+4)%4;
 const key=zone+i;
 if(!scenery.has(key))scenery.set(key,cache(122,150,b=>{b.translate(17,75);block(b,zone,i);},2));
 c.drawImage(scenery.get(key),-17,-75,122,150);
}
