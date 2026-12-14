// Scenery is built as narrow, repeating scrolls. Keep two landscapes in
// memory, regardless of route length, and draw all moving props in road space.
const TAU = 2*Math.PI, WIDTH = 390;
const mod = (n,m) => ((n%m)+m)%m;
const clamp = (n,min,max) => Math.max(min,Math.min(max,n));
const rooms = [
  {sky:['#59bfe8','#addfea','#fff4c8'],sun:'#fffbce',far:'#99c9ba',ridge:'#66aa92',haze:'#ffffd672',bird:'#447786',grass:['#92bd57','#719f45','#517c3f'],road:['#ffda96','#dfac61','#ffeab4']},
  {sky:['#599fce','#acdee2','#f6f4db'],sun:'#fff6ca',far:'#7faebe',ridge:'#427d8a',haze:'#f6fffd86',bird:'#355e75',grass:['#6eac76','#448a66','#326254'],road:['#edce98','#bc8554','#ffedc6']},
  {sky:['#80cfe7','#ffdeaf','#ffdfa1'],sun:'#fff9c5',far:'#9bb4b8',ridge:'#699793',haze:'#fff6ce74',bird:'#566d78',grass:['#cab15a','#b18e49','#876039'],road:['#fad193','#c18a54','#ffeab7']},
  {sky:['#9989c5','#ff9c87','#ffe9a8'],sun:'#fff7bd',far:'#c37f83',ridge:'#956e80',haze:'#fff2ba5c',bird:'#774c61',grass:['#c5844d','#ae6443','#854c37'],road:['#e7b989','#b17454','#ffe0ad']}
];
function rng(seed) {
  return () => ((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}
function shape(c,d,fill,edge,w=1) {
  const p=new Path2D(d);
  if(fill){c.fillStyle=fill;c.fill(p);}
  if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke(p);}
}
function oval(c,x,y,w,h,f,a=0){
  c.beginPath();c.ellipse(x,y,w,h,a,0,TAU);c.fillStyle=f;c.fill();
}
function rect(c,x,y,w,h,f){c.fillStyle=f;c.fillRect(x,y,w,h);}
function line(c,x,y,xx,yy,f,w){
  c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.strokeStyle=f;c.lineWidth=w;c.stroke();
}
function wash(c,y,z,colors) {
  const grad=c.createLinearGradient(0,y,0,z);
  colors.forEach((f,i)=>grad.addColorStop(i/(colors.length-1),f));
  return grad;
}
function at(c,x,y,s,paint){
  c.save();c.translate(x,y);c.scale(s,s);paint();c.restore();
}
// Leave each band a transparent gutter so overhanging leaves wrap to
// the adjacent tile. Each motif is rasterised only once per landscape.
function band(width,y,h,paint,overhang=70) {
  const span=width+2*overhang;
  const tile=document.createElement('canvas');
  tile.width=2*span;
  tile.height=2*h;
  const b=tile.getContext('2d');
  b.setTransform(2,0,0,2,2*overhang,-2*y);
  b.lineCap=b.lineJoin='round';
  paint(b,width);
  return {tile,width,y,h,span,overhang};
}
function scroll(c,{tile,width,y,h,span,overhang},shift) {
  const x=-Math.round(mod(shift,width)*2)/2-overhang;
  if(x+overhang*2>0)c.drawImage(tile,x-width,y,span,h);
  c.drawImage(tile,x,y,span,h);
  if(x+width<WIDTH)c.drawImage(tile,x+width,y,span,h);
}
function clouds(c) {
  for(const [x,y,s] of [[55,102,.82],[128,63,.5],[336,90,.75],[434,153,1.2],[575,80,1.15],[670,143,.62],[185,135,.44]]){
    at(c,x,y,s,()=>{
      shape(c,'M-61 1Q-55 -4 -39 -4Q-33 -17 -20 -12C-15 -36 19 -37 23 -16Q40 -20 43 -7Q59 -7 71 0L-2 3Z','#fff9e8d6');
      shape(c,'M-46 9Q-22 6 38 7Q28 12 -46 9M46 7H69Q62 11 46 7','#fff9e8ba');
    });
  }
}
function ridge(c,f,back=false) {
  if(back){
    shape(c,'M0 174Q22 173 64 146L84 148Q110 135 128 136L169 154L206 138L223 140L262 109L274 112L285 106Q298 106 335 145L354 144L381 164L420 157L463 168L509 132L549 118L587 140Q619 151 638 147L659 135L702 158L730 162Q746 174 760 174V320H0Z',f);
    shape(c,'M206 193L262 109L274 112L285 106L252 154L244 148Z M270 173L305 118L300 151Z M496 181L509 132L549 118L521 157L523 142Z M44 176L64 146L84 148L67 162Z','#ffedc32d');
  }else{
    shape(c,'M0 222Q42 222 104 169L123 174Q136 167 152 159L169 163C221 210 262 203 281 192Q301 185 326 191Q382 159 396 164L419 151L434 154Q464 166 479 181L513 177L569 205Q602 201 645 170L668 166Q732 222 760 222V333H0Z',f);
    shape(c,'M70 220L152 159L132 192L133 181Z M373 203L419 151L412 173L417 169Z M623 201L668 166L660 179Z','#ffefbc35');
  }
}
function mountainPine(c,x,y,s,col='#1c5260') {
  at(c,x,y,s,()=>{
    shape(c,'M-3 0Q1 -17 -6 -23L-11 -35L1 -26L5 -47L6 -25L19 -36L5 -18L3 0Z',col);
    for(const [bx,by,w,h] of [[-15,-31,17,5],[-14,-37,12,6],[16,-33,14,6],[21,-39,9,4],[4,-49,13,6],[8,-53,7,4]])oval(c,bx,by,w,h,col);
  });
}
function precipice(c,x,y,s,face,light,shadow,tree) {
  at(c,x,y,s,()=>{
    shape(c,'M-100 213L-80 156L-70 142L-77 136L-53 58L-44 55L-31 17L-18 12L-14 4L15 0L31 14L39 49L53 52L71 122L80 130L109 215Z',face);
    shape(c,'M-100 213L-80 156L-70 142L-77 136L-53 58L-44 55L-31 17L-18 12L-14 4L15 0L4 12L-4 54L-12 38L-23 100L-28 77L-40 115L-34 78L-54 127L-57 116Z',light);
    shape(c,'M-2 144L11 49L15 61L13 15L30 14L39 49L52 52L67 111L55 105L48 75L53 135L37 90L37 122L25 98L21 180L12 124L4 170Z',shadow);
    shape(c,'M-44 55L-20 46L-18 23L-13 30L-24 75L-23 54L-48 75ZM-51 102L-64 142L-51 124L-59 153L-75 159Z',face);
    for(let i=0;i<9;i++)line(c,-30+i*7,48+i*4,-41+i*8,89+(i%4)*14,'#eefdf52c',1.6);
    mountainPine(c,-8,6,.42,tree);mountainPine(c,-20,9,.28,tree);mountainPine(c,47,56,.5,tree);mountainPine(c,-65,106,.4,tree);
  });
}
function peaks(c,w,i) {
  const r=rooms[i];
  ridge(c,r.far,true);
  if(i===1){
    precipice(c,95,99,.83,'#6099af','#92bfca','#5188a2','#518498');
    precipice(c,304,107,.75,'#659db3','#a3c6cc','#558ca9','#578999');
    precipice(c,483,82,1,'#5d9cae','#94c2c3','#49889c','#528397');
    precipice(c,675,109,.68,'#6da7b6','#92c4ce','#5a94a6','#649097');
  }
  c.globalCompositeOperation='source-atop';
  rect(c,0,125,w,86,wash(c,125,211,['#ffe8d100',r.haze]));
  rect(c,0,211,w,109,r.haze);
}
function breeze(c,w) {
  for(const [x,y,r,h] of [[71,182,59,3],[201,190,99,2],[231,185,86,3],[137,179,54,1.5],[461,160,57,2],[501,168,90,2.5],[668,193,78,2.3]]){
    oval(c,x,y,r,h,'#fffde881');
  }
}
function roof(c,x,y,s,thatch,dusk=false){
  at(c,x,y,s,()=>{
    if(thatch){
      shape(c,'M-48 1Q-41 -19 -25 -24Q3 -30 26 -23Q44 -15 50 1C46 4 43 1 38 4Q31 1 25 4Q19 2 13 4Q4 2 -2 4Q-11 1 -21 4Q-29 2 -34 4Q-42 2 -47 4Z','#c77d38','#915632',1.3);
      shape(c,'M-46 -1Q-37 -20 -24 -22Q3 -30 26 -22Q41 -15 48 -1L34 -3L33 1L26 -3L21 0L15 -2L9 0L2 -4L-4 -1L-8 -4L-12 -1L-17 -4L-21 0L-26 -3L-28 0L-33 -3L-39 0Z','#f3b64c');
      shape(c,'M-39 -11Q-30 -28 8 -25L25 -23L37 -15L19 -19L-5 -17L-18 -11L-15 -17L-29 -10L-27 -14Z','#ffdb70');
      for(let k=-3;k<=3;k++)line(c,k*7,-23+Math.abs(k),k*11,2,'#936136',1.2);
      shape(c,'M-42 -9Q0 -14 43 -9M-28 -21Q0 -25 29 -21',null,'#a26c39',1.4);
    }else{
      shape(c,'M-61 -9Q-44 -3 -28 -27L28 -27Q42 -4 61 -9L56 2Q0 10 -56 2Z',dusk?'#4a4157':'#495b69','#433649',1);
      shape(c,'M-54 -6Q-41 -5 -30 -26L31 -26Q42 -5 54 -6Q0 0 -54 -6Z',dusk?'#645775':'#657889');
      for(let k=-6;k<=6;k++){
        line(c,k*4.6,-25,k*7.6,-3-.065*k*k,dusk?'#a78285':'#9caeb6',1.35);
        line(c,k*4.6+1.25,-25,k*7.6+2,-3-.065*k*k,'#3c4258',1.8);
      }
      shape(c,'M-59 -8Q0 4 59 -8M-35 -31Q0 -25 35 -31',null,'#42364b',5.8);
      shape(c,'M-59 -11Q0 1 59 -11M-35 -34Q0 -28 35 -34',null,dusk?'#ffc59a':'#c2d3d4',1.7);
      for(let k=-9;k<=9;k++)oval(c,k*6,-3-k*k*.07,1.8,1.8,dusk?'#886572':'#80919d');
    }
  });
}
function house(c,x,y,s,thatch=true,dusk=false) {
  at(c,x,y,s,()=>{
    rect(c,-42,-38,84,38,'#7c4532');rect(c,-39,-30,78,28,dusk?'#e2a68d':'#fff1cd');
    rect(c,-46,-4,92,5,dusk?'#a75946':'#a16c4b');rect(c,-47,-2,94,4,dusk?'#8c6270':'#ad9379');
    rect(c,-41,-31,82,7,'#80443065');
    for(let k=0;k<3;k++){
      const l=-37+26*k;
      const high=k===1;
      rect(c,l+2,-23,18,high?22:15,'#884932');
      rect(c,l+4,-21,14,high?18:11,dusk?'#ffd287':'#fff2b2');
      for(let p=0;p<3;p++)rect(c,l+7+p*4,-22,1,high?20:12,'#9e5b44');
      for(let p=0;p<(high?3:2);p++)rect(c,l+3,-18+p*5,15,1,'#9e5b44');
      rect(c,l-1,-31,3,28,'#955237');
    }
    roof(c,0,-32,.94,thatch,dusk);
  });
}
function broadleaf(c,x,y,s,tints) {
  at(c,x,y,s,()=>{
    shape(c,'M-4 0L-1 -24L-14 -40L-3 -32L4 -49L3 -27L16 -37L3 -20L4 0Z','#724b3a');
    for(const [a,b,v] of [[-13,-42,17],[11,-42,18],[2,-57,20],[-6,-34,12],[20,-36,13]]){
      oval(c,a,b,v,v*.87,tints[0]);
      oval(c,a-1,b-3,v*.95,v*.73,tints[1]);
      oval(c,a-4,b-v*.53,v*.57,v*.31,tints[2],-.4);
    }
  });
}
const foliage=['#407755','#66a650','#96c752'];
const autumn=['#9c5942','#d7733d','#ffac51'];
function blossoms(c,x,y,s,pink=true) {
  at(c,x,y,s,()=>{
    shape(c,'M-12 1Q5 -12 -8 -51L-26 -72L-21 -83L-21 -72L-10 -63L-13 -83L-6 -64L4 -91L10 -99L2 -75L0 -59L24 -77L29 -91L29 -72L3 -48Q7 -24 22 -32L5 -20L11 1Z','#804537');
    shape(c,'M-9 0Q4 -12 -6 -54L-19 -71L-8 -62L-1 -45L1 -14Z','#af6850');
    const colors=pink?['#ca6776','#f9858b','#ffadac','#ffdad2']:['#a34948','#d4593c','#fc7740','#ffc154'];
    const rand=rng(159);
    for(const [a,b,v] of [[-32,-69,20],[-9,-61,22],[29,-68,25],[-21,-87,21],[11,-82,28],[1,-103,18],[42,-80,13]]){
      oval(c,a,b,v*1.15,v*.9,colors[0]);
      for(let j=0;j<8;j++)oval(c,a+Math.cos(j*TAU/8)*v*.82,b+Math.sin(j*TAU/8)*v*.65-4,v*.47,v*.42,colors[1]);
      oval(c,a-2,b-8,v*1.06,v*.75,colors[2]);
      for(let j=0;j<16;j++){
        const u=a+(rand()-.5)*v*1.88, t=b+(rand()-.5)*v*1.2-10;
        oval(c,u,t,1+rand()*3,1+rand()*2,colors[rand()<.83?3:1]);
      }
    }
  });
}
function lowHills(c,w,i) {
  const p=rooms[i];
  ridge(c,p.ridge);
  if(i===1){
    precipice(c,185,137,1.2,'#548795','#79adae','#366b7a','#3b7580');
    precipice(c,551,128,.98,'#477e8f','#70aaa9','#376e81','#336679');
  }
  c.globalCompositeOperation='source-atop';
  rect(c,0,165,w,100,wash(c,165,265,['#fff7e600',p.haze]));
  rect(c,0,265,w,48,p.haze);
  c.globalCompositeOperation='source-over';
  const rand=rng(278);
  for(let x=0;x<w;x+=4){
    const y=232+7*Math.sin(TAU*x/190)+5*Math.cos(TAU*x/380)+rand()*4;
    if(i===1)mountainPine(c,x,y,.27+rand()*.17,'#528488');
    else oval(c,x,y,8+rand()*4,rand()*13+5,['#75ae73','','#74a189','#a06066'][i]);
  }
}
function village(c,w) {
  const rand=rng(269);
  rect(c,0,232,w,57,'#93bc5a');
  for(const x of [39,157,366,479,694]){
    broadleaf(c,x,242,.55,foliage);
    house(c,x+39,245,.54);
    house(c,x+82,249,.49);
  }
  rect(c,0,243,w,41,'#bcd55c');
  shape(c,'M0 249L132 246L300 252L513 244L640 251L820 249V287H0Z','#dfd449');
  shape(c,'M140 250L405 259L383 246L459 261L690 254L807 268L590 283L200 273Z','#afc74d');
  shape(c,'M0 274Q140 246 320 272Q450 260 590 268Q723 264 820 274V306H0Z','#f8c248');
  for(let j=0;j<62;j++){
    const x=Math.floor(rand()*w), y=251+Math.floor(rand()*44);
    line(c,x,y,x+5+rand()*30,y,'#fffaa15a',1.5);
  }
  for(const x of [16,64,120,270,408,457,534,701,787])broadleaf(c,x,274+rand()*10,.61+rand()*.39,foliage);
  house(c,102,285,.95);house(c,199,280,.77);house(c,312,284,1.25);
  house(c,550,277,1.06,false);house(c,641,286,.95);house(c,711,272,.78);
  blossoms(c,244,280,.64);blossoms(c,438,274,.75);
  for(let i=0;i<2;i++){
    const x=150+i*442;
    rect(c,x,260,5,18,'#ac7147');rect(c,x+1,256,3,6,'#d6ad75');rect(c,x-1,257,7,2,'#704f39');
    for(let j=0;j<3;j++)oval(c,x+4+j*6,252-7*j,4+j*1.3,3+j*.45,'#fff9e69a');
  }
  for(let x=0;x<w;x+=9)oval(c,x,287,8+rand()*6,3+rand()*6,'#82a94a');
  rect(c,0,289,w,47,'#dbaa3f');
  for(let j=0;j<360;j++){
    const x=rand()*w, y=294+rand()*21;
    line(c,x,y,x-rand()*3,y-6,'#b2823e',.7);
    oval(c,x,y-7,1.7,4,rand()<.5?'#ffe071':'#fff2aa',-.58);
  }
  shape(c,'M0 309Q140 299 284 308Q411 322 554 309Q650 301 820 309V340H0Z','#8eb745');
}
function pine(c,x,y,s) {
  at(c,x,y,s,()=>{
    shape(c,'M-16 0C14 -17 -22 -31 -5 -58L-11 -66L-26 -66L-35 -80L-25 -73L-12 -73L-26 -96L-11 -85L1 -62L12 -95L5 -117L16 -100L29 -114L19 -92L19 -74L31 -84L36 -99L35 -82L51 -94L35 -74L18 -65L5 -47L17 -51L20 -60L41 -59L24 -56L17 -44L4 -39C-1 -24 10 -13 14 1Z','#644233');
    shape(c,'M-9 0C13 -19 -20 -32 1 -55L16 -90L10 -63L1 -43Q-5 -27 6 -15L2 -1Z','#a25538');
    shape(c,'M-3 -10L-6 -24M4 -27L0 -39M2 -53L9 -65M-10 -71L-17 -75',null,'#bd7248',2);
    for(const [a,b,v] of [[32,-65,21],[-31,-79,29],[42,-95,26],[-17,-101,24],[10,-117,36]]){
      oval(c,a,b,v*1.1,v*.33,'#26584a');
      for(let j=-1;j<=1;j++){
        oval(c,a+v*.62*j,b-v*.23+v*.12*j*j,v*.58,v*.37,'#36795b');
        oval(c,a+v*.62*j-1,b-v*.34+v*.15*j*j,v*.57,v*.29,'#65a150');
        oval(c,a+v*.62*j-4,b-v*.47+v*.14*j*j,v*.34,v*.12,'#90bb60',-.25);
      }
    }
  });
}
function ravine(c,w) {
  rect(c,0,232,w,118,'#4c9794');
  precipice(c,147,182,.79,'#4c7382','#789995','#355e72','#2a5b63');
  precipice(c,349,149,.95,'#497481','#779b95','#2d5c6c','#235360');
  precipice(c,596,176,.93,'#537f84','#7c9f91','#355e66','#21565d');
  precipice(c,732,135,.91,'#457278','#69948c','#28535b','#265662');
  const rand=rng(178);
  for(let x=0;x<w;x+=13)mountainPine(c,x,300-rand()*25,.48+rand()*.55,'#315f66');
  for(const [x,y,k] of [[206,226,1],[475,202,1.14],[12,250,.74]]){
    at(c,x,y,k,()=>{
      shape(c,'M-36 90L-16 -1L4 -15L58 -16L90 18L113 102Z','#3f6768');
      shape(c,'M-14 55L-6 6L36 -10L82 -2L100 25L57 21L47 44L13 41L6 73Z','#6e9388');
      shape(c,'M6 0Q4 38 -6 89H64Q51 49 49 1Z','#96e8e8');
      shape(c,'M7 0H17Q12 63 0 92H-4Q6 50 7 0M19 0L24 0L17 43L18 25L12 42Z M26 0L39 0L37 70L31 23L27 44Z M42 0L48 0Q50 60 58 86L50 92L44 59L48 68Z','#e6fff9');
      for(let j=0;j<22;j++)oval(c,rand()*94-16,-6+rand()*6,5+rand()*12,2+rand()*8,j%2?'#34775e':'#519467');
      for(let j=0;j<15;j++)oval(c,rand()*86-19,83+rand()*7,6+rand()*11,4+rand()*10,'#d7f8f2');
    });
  }
  rect(c,0,305,w,41,wash(c,305,337,['#b8e3d800','#ccebdd']));
  for(let x=0;x<w;x+=24)mountainPine(c,x,360,.5+rand()*.6,'#387963');
  pine(c,103,333,1.08);pine(c,301,353,.72);pine(c,398,332,1.1);pine(c,640,339,1.17);
  broadleaf(c,578,334,.68,autumn);broadleaf(c,349,331,.58,autumn);
}
function boat(c,x,y,s) {
  at(c,x,y,s,()=>{
    oval(c,5,4,62,4,'#30747f6a');
    shape(c,'M-57 -12Q-8 -3 59 -14L44 1H-46Z','#825438','#583e38',1.8);
    shape(c,'M-53 -8Q0 0 55 -10L42 1H-44Z','#534047');
    shape(c,'M-54 -12Q0 -4 58 -14',null,'#fcba6b',2.3);
    line(c,7,-9,7,-92,'#835136',2.6);
    line(c,-34,-9,-34,-58,'#835136',2.3);
    shape(c,'M-17 -84Q-1 -81 25 -86Q36 -54 29 -20L-19 -14Q-10 -45 -17 -84Z','#fff1ce','#b68452',1.4);
    shape(c,'M5 -81L26 -84Q36 -55 29 -22L17 -20Q23 -49 5 -81Z','#f7cb8a');
    for(let j=0;j<6;j++)shape(c,'M-14 '+(-79+j*11)+'l'+(39+j*.65)+' '+(-2-j*.64),null,'#c79764',1.3);
    shape(c,'M-45 -53L-24 -56Q-18 -35 -26 -21L-50 -18Q-44 -39 -45 -53Z','#ffe8bd','#b7885e');
    for(let j=0;j<3;j++)line(c,-45,-47+j*10,-24,-50+j*10,'#ae7c52',1);
    shape(c,'M8 -93L25 -91L8 -86Z','#d85136');
    line(c,27,-85,56,-12,'#8b6346',.95);
    line(c,-34,-57,-17,-84,'#8b6346',.95);
    shape(c,'M34 -13V-20H44V-14M-57 -13H-49Q-50 -13 -46 -9','#ad795b');
    for(let i=0;i<9;i++)line(c,-40+i*9,3+i%3*2,-24+i*9,3+i%3*2,'#dff5e3',1.4);
  });
}
function riverside(c,w){
  rect(c,0,230,w,154,wash(c,230,355,['#a0dbd5','#43acc4','#3694a6']));
  const rand=rng(494);
  for(const [x,y,s] of [[82,173,.45],[329,183,.57],[629,156,.51],[708,172,.43]]){
    precipice(c,x,y,s,'#b67f56','#efc176','#926055','#75494a');
    broadleaf(c,x-6,y+4,s*.4,autumn);
    broadleaf(c,x+15,y+8,s*.53,foliage);
    const shore=y+s*213;
    oval(c,x,shore+2,s*144,6,'#26869a');
    oval(c,x,shore-1,s*126,5,'#f7d18a');
    for(let j=0;j<12;j++)oval(c,x+s*(j-6)*19,shore-4,5+rand()*6,4+rand()*9,j%2?'#80a451':'#628450');
    line(c,x-35,shore+6,x+17,shore+6,'#ffedbb',1.4);
  }
  shape(c,'M0 254Q113 252 185 272Q165 278 0 279Z M820 254Q659 257 555 266Q590 277 820 279Z','#a3ba5d');
  shape(c,'M0 267Q76 267 131 279Q72 286 0 287ZM820 267Q682 275 635 279Q668 286 820 287Z','#f4cd86');
  for(let j=0;j<112;j++){
    const x=rand()*w, y=232+rand()*92;
    line(c,x,y,x+2+rand()*19,y,j%3?'#ffefd082':'#fff7ceca',.8+rand()*.8);
  }
  boat(c,234,299,1.08);boat(c,494,274,.72);boat(c,548,289,.5);
  shape(c,'M0 330Q94 307 141 319Q202 340 275 329C474 298 495 323 633 311Q738 308 820 330V381H0Z','#aec458');
  for(let x=4;x<w;x+=8){
    const y=339+rand()*15;
    const d=rand()*25+12;
    line(c,x,y,x-4,y-d,'#968046',1.5);oval(c,x-4,y-d,1.8,5.5,'#fff1b2',-.4);
  }
}
function gate(c,x,y,s){
  at(c,x,y,s,()=>{
    rect(c,-76,-46,152,46,'#c79980');
    for(let k=0;k<5;k++){
      for(let a=-75+(k%2)*12;a<=60;a+=24){
        rect(c,a,-45+k*9,22,7.5,(a+2*k)%7?'#e5b898':'#eec69e');
      }
    }
    shape(c,'M-24 0V-15A24 24 0 0 1 24 -15V0Z','#f3d4a1');
    shape(c,'M-17 0V-14A17 16 0 0 1 17 -14V0Z','#70404c');
    shape(c,'M-12 0V-12A12 13 0 0 1 12 -12V0Z','#352e42');
    for(let k=-4;k<=4;k++)line(c,Math.cos(k*.36)*16,-14+Math.sin(k*.36)*16,Math.cos(k*.36)*24,-14+Math.sin(k*.36)*24,'#a87160',.8);
    rect(c,-81,-48,162,4,'#844945');rect(c,-79,-50,158,2,'#ffc490');
    for(const [yy,sc] of [[-50,1],[-91,.8]])at(c,0,yy,sc,()=>{
      rect(c,-57,-38,114,38,'#842e37');
      for(let k=-2;k<=2;k++){
        const a=k*22;
        rect(c,a-9,-26,18,23,'#d47853');
        rect(c,a-7,-22,14,17,'#ffd180');
        for(let n=-1;n<=1;n++)rect(c,a+3*n,-23,1,18,'#a3413e');
        rect(c,a-7,-15,14,1,'#a3413e');
        rect(c,a-11,-30,3,30,'#c64e37');
      }
      rect(c,-70,-33,140,6,'#42716a');
      rect(c,-63,-27,126,1.7,'#f1b36b');
      for(let k=-10;k<=10;k++)rect(c,k*6,-32,2,4,'#93ad75');
      roof(c,0,-37,1.46,false,true);
      rect(c,-14,-27,28,11,'#35475a');rect(c,-12,-26,24,1.1,'#e4b475');
      for(let k=-1;k<=1;k++){
        rect(c,k*7-2,-23,4,3,'#edc385');
        line(c,k*7,-24,k*7,-18,'#edc385',1);
      }
    });
  });
}
function city(c,w){
  const rand=rng(302);
  rect(c,0,232,w,120,'#9c594b');
  for(let x=0;x<w;x+=50)house(c,x,243+rand()*16,.65+rand()*.25,false,true);
  for(let x=0;x<w;x+=65)house(c,x,276+rand()*14,.75+rand()*.45,false,true);
  rect(c,0,280,w,78,'#be8167');
  for(let j=0;j<9;j++){
    for(let x=-20+10*(j%2);x<w;x+=20)rect(c,x,281+j*9,18.5,8,rand()<.8?'#e0ab85':'#ecbc89');
  }
  for(let x=0;x<w;x+=20){
    rect(c,x,271,17,11,'#ecc79b');rect(c,x,269,17,3,'#8a5652');rect(c,x+7,274,3,6,'#945854');
  }
  gate(c,222,308,1.14);gate(c,696,303,.74);
  blossoms(c,53,346,1.16,false);broadleaf(c,401,339,1.18,autumn);
  for(const x of [111,335,645,748]){
    line(c,x,337,x,205,'#6d3e3a',2.5);
    oval(c,x,204,2.7,4,'#ffbf66');
    shape(c,'M'+x+' 208q-14 -1 -29 11l7 2 -5 10q10 -4 27 -2Z',x>470?'#477c84':'#ba3846');
    oval(c,x-10,218,4.5,4.5,'#ffd17a');
  }
  house(c,502,339,1.63,false,true);house(c,622,329,1.06,false,true);
  broadleaf(c,718,345,.8,autumn);broadleaf(c,173,352,.8,autumn);
}
function foreground(c,w,i){
  const grasses=rooms[i].grass,rand=rng(101+i);
  if(i===0){
    blossoms(c,52,335,.97);
    broadleaf(c,395,335,.83,foliage);
    blossoms(c,604,333,1.19);
    for(let x=0;x<w;x+=32){
      rect(c,x,308,6,33,'#92553a');rect(c,x,309,2,31,'#e9af6c');rect(c,x-1,307,8,3,'#fedb95');
      line(c,x,316,x+32,316,'#a56842',4);line(c,x,314,x+32,314,'#fedc8c',1.5);
    }
  }else if(i===1){
    pine(c,37,371,1.57);pine(c,484,363,1.25);pine(c,722,371,1.8);
  }else if(i===2){
    broadleaf(c,47,354,1.11,autumn);pine(c,470,345,.88);
    blossoms(c,763,361,1.26,false);
  }else{
    blossoms(c,57,351,.95,false);
    pine(c,386,349,.8);broadleaf(c,477,339,.88,autumn);blossoms(c,732,358,.98,false);
  }
  const y=[332,347,350,339][i];
  rect(c,0,y,w,386-y,grasses[0]);
  for(let x=0;x<w;x+=10){
    const dy=rand()*12, radius=10+rand()*20;
    oval(c,x,y+dy,radius,radius*.58,grasses[1]);oval(c,x,y+dy+5,radius*.9,radius*.48,grasses[0]);
    oval(c,x,y+dy-radius*.47,radius*.72,3,'#ffde8740');
  }
  for(let j=0;j<120;j++){
    const x=rand()*w,dy=y+rand()*(380-y);
    line(c,x,dy,x-4,dy-rand()*13,grasses[1],1.3);
    line(c,x,dy,x+4,dy-rand()*10,grasses[1],1.5);
    if(j%3===0)oval(c,x+2,dy-6,2,2,j%2?'#fff6cc':'#ffb36a');
  }
}
function road(c,w,i) {
  const {road,grass}=rooms[i],rand=rng(73+i);
  rect(c,0,373,w,16,grass[1]);
  rect(c,0,380,w,7,grass[2]);
  rect(c,0,386,w,114,road[1]);
  rect(c,0,386,w,18,road[0]);
  rect(c,0,386,w,2,road[2]);
  rect(c,0,401,w,4,'#985c4033');
  if(i===3){
    for(let j=0;j<6;j++)for(let x=-32+16*(j%2);x<w;x+=32){
      const y=405+j*16;
      rect(c,x,y,31,15,rand()<.55?'#b97d63':'#c1886b');
      rect(c,x,y,31,1.3,road[0]);
      line(c,x+7,y+9,x+11+rand()*9,y+9,'#84523d45',2.7);
    }
  }
  for(let j=0;j<145;j++){
    const x=rand()*w,y=391+rand()*107;
    if(y<402)line(c,x,y,x+4+rand()*14,y,rand()<.5?road[2]:road[1],1.4);
    else if(i!==3){
      oval(c,x,y,1+rand()*6,1+rand()*2,rand()<.5?'#8a4d382d':'#ffebb03e',rand()-.5);
    }
  }
  for(let x=0;x<w;x+=4){
    const r=rand()*15;
    oval(c,x,378,2.2,r*.62,grass[x%3],r*.1-.75);
    if(rand()<.13)oval(c,x,375-r*.6,2.5,2.3,rand()<.5?'#fff1bb':'#ff8270');
  }
  // Vary tufts and stones on the near shoulder independently of the shoe line.
  const bush=i===2?['#bea64c','#92813e','#626734']:grass;
  shape(c,'M0 454Q39 451 103 455Q159 463 222 446Q286 436 359 452Q411 468 480 447Q536 445 576 454V500H0Z',bush[0]);
  shape(c,'M0 468Q60 479 113 465Q156 449 218 465Q310 473 403 465Q490 456 576 468V500H0Z',bush[1]);
  for(let x=1;x<w;x+=4+rand()*12){
    const y=470+rand()*36-16*Math.sin(TAU*x/96);
    const tint=rand()>.5?bush[2]:bush[1];
    for(let j=-1;j<=1;j++){
      const angle=j*(.55+rand()*.32);
      const r=6+rand()*13;
      oval(c,x+Math.sin(angle)*r*.61,y-Math.cos(angle)*r*.55,4+rand()*2,r,tint,angle);
      if(j!==1)line(c,x,y,x+Math.sin(angle)*r,y-Math.cos(angle)*r,'#ffffac4a',1.4);
    }
    if(rand()<.24){
      const f=rand()<.6?'#fff5be':'#ffaf78';
      const h=y-18;
      for(let k=0;k<5;k++)oval(c,x+Math.sin(TAU*k/5)*4,h+Math.cos(TAU*k/5)*4,3,3,f);
      oval(c,x,h,3,3,'#ed862a');
    }
  }
  for(const x of [14,191,218,408,496]){
    const scale=.6+rand()*.6;
    at(c,x,442+rand()*11,scale,()=>{
      oval(c,0,1,16,3,'#4b382135');
      shape(c,'M-13 0L-9 -9L-1 -13L9 -10L14 0Z','#907763');
      shape(c,'M-13 0L-9 -9L-1 -13L9 -10L-3 -8L-10 0Z','#e6cc9c');
      shape(c,'M-6 -1L-2 -8L8 -8L10 -2Z','#b39c7e');
    });
  }
}
function bridge(c,left,right,time) {
  const water=wash(c,339,500,['#68b6c0','#2e869f','#2f6484']);
  rect(c,left-90,381,right-left+180,119,water);
  const n=right-left;
  for(let j=0;j<15;j++){
    const x=left-19+mod(j*53-time*15,n+43),y=427+mod(j*27+Math.sin(time+j),68);
    line(c,x,y,x+4+j%4*4,y,'#cfefee87',1.5);
  }
  for(let side=0;side<2;side++){
    c.save();c.translate(side?right:left,386);c.scale(side?-1:1,1);
    shape(c,'M-106 4H-78L-75 30L-81 45L-74 69L-82 91L-69 114H-106Z','#774d37');
    for(let k=0;k<7;k++){
      const x=k%2?-97:-103;
      rect(c,x,13+k*15,18,14,'#b08768');
      rect(c,x,13+k*15,18,2,'#d2a57c');
    }
    rect(c,-28,11,11,103,'#573f38');
    rect(c,-26,11,3,103,'#a85c3a');
    line(c,-82,14,-21,79,'#66402d',9);
    line(c,-83,10,-22,75,'#bd7845',2.8);
    line(c,-83,68,-19,15,'#704634',10);
    line(c,-83,65,-19,12,'#b67648',3);
    rect(c,-102,6,98,14,'#83462b');rect(c,-102,9,98,2,'#bb7540');
    rect(c,-102,16,98,4,'#633826');
    for(let k=0;k<5;k++){
      const x=-21*(k+1);
      rect(c,x,0,21,9,'#6d3830');
      rect(c,x+1,0,19,7,'#d49356');rect(c,x+1,0,19,2,'#ffdc88');
      oval(c,x+6,5,1.4,1.4,'#684132');
    }
    for(let j=0;j<4;j++)oval(c,-24+10*Math.cos(j*1.5),90+j*4,7,3,'#b7ecf1a0');
    rect(c,-27,18,9,2,'#bb7a42');rect(c,-27,21,9,2,'#dca05a');
    shape(c,'M-4 9L-2 14L-7 12L-5 23L-12 18Z','#a46846');
    c.restore();
  }
}
function birds(c,i,t,d) {
  const dx=mod(230-d*.04+t*18,560)-65;
  for(let k=0;k<5;k++){
    const x=dx+16*k,y=78+Math.sin(t*1.6+k)*3+Math.abs(2-k)*6;
    const lift=Math.sin(t*5+k)*2.7;
    c.beginPath();c.moveTo(x-5,y+lift-2);
    c.quadraticCurveTo(x-3,y-3,x,y);
    c.quadraticCurveTo(x+2,y-3,x+5,y+lift-1.7);
    c.strokeStyle=rooms[i].bird;c.lineWidth=1.6;c.stroke();
  }
}
function motion(c,i,d,t) {
  if(i===1){
    const offset=mod(d*.25,820);
    for(const [x,y,k] of [[206,226,1],[475,202,1.14],[12,250,.74]]){
      const sx=mod(x-offset+100,820)-100;
      if(sx>400||sx<-100)continue;
      for(let j=0;j<7;j++){
        const ay=mod(t*87+12*j,66)*k+y+2,ax=sx+(4+j*6)*k;
        line(c,ax,ay,ax,ay+11,'#f4ffff9e',1.6);
      }
    }
  }
  for(let k=0;k<(i===2?20:10);k++){
    const x=mod(13+k*163-t*13-d*.48,425)-15;
    if(i===2){
      const y=242+k*19%67;
      line(c,x,y,x+5+4*Math.sin(k+t*3),y,'#fff8cc85',1.3);
    }else{
      const y=mod(318+k*41+t*15,336);
      oval(c,x,y,2.6,1.5,['#ffb2ac','#cde57e',null,'#ffba69'][i],t*2+k);
    }
  }
}
// The renderer crossfades adjacent rooms. Prepare the next panorama a
// scroll at a time during the ride, keeping only two complete sets of tiles.
const layers={
  far:i=>band(760,39,291,(c,w)=>peaks(c,w,i),16),
  near:i=>band(760,83,265,(c,w)=>lowHills(c,w,i),20),
  land:i=>band(820,106,280,[village,ravine,riverside,city][i]),
  front:i=>band(800,95,291,(c,w)=>foreground(c,w,i)),
  track:i=>band(576,350,150,(c,w)=>road(c,w,i),40)
};
const names=Object.keys(layers);
let latest,adjacent,steadyFrames=0;
function scenery(i) {
  if(latest?.i!==i){
    const room=adjacent?.i===i ? adjacent : {i};
    room.clouds=latest?.clouds || band(760,25,158,clouds,16);
    room.breeze=latest?.breeze || band(760,143,84,breeze,0);
    for(const name of names)room[name] ||= layers[name](i);
    adjacent=latest;
    latest=room;
    steadyFrames=0;
  }else if(i<3 && ++steadyFrames%12===0 && steadyFrames<=12*names.length){
    if(adjacent?.i!==i+1)adjacent={i:i+1};
    const name=names[steadyFrames/12-1];
    adjacent[name] ||= layers[name](i+1);
  }
  return latest;
}
export function drawRelayScene(c,{distance=0,room=0,time=0,ground=386,gaps=[]}) {
  const i=clamp(room|0,0,3),p=rooms[i],art=scenery(i);
  const rise=ground-386;
  c.save();
  c.lineJoin=c.lineCap='round';
  rect(c,0,0,390,ground+114,wash(c,0,ground*.61,p.sky));
  const sx=[297,113,265,295][i],sy=[77,87,93,115][i]+rise*.47;
  for(let k=2;k>=0;k--)oval(c,sx,sy,33+14*k,33+14*k,k?'#fff9bf30':p.sun);
  c.translate(0,rise*.52);
  scroll(c,art.clouds,distance*.025+time*2.8);
  birds(c,i,time,distance);
  c.translate(0,rise*.48);
  scroll(c,art.far,distance*.055);
  scroll(c,art.breeze,distance*.078+time*4);
  scroll(c,art.near,distance*.114);
  scroll(c,art.land,distance*.25);
  motion(c,i,distance,time);
  scroll(c,art.front,distance*.52);
  // A little aerial perspective lets the near rider and branch silhouettes
  // read clearly even in front of dark pine trees and palace roofs.
  rect(c,0,173,390,213,wash(c,173,386,['#fff6db00','#fff5da23','#fff8e233','#fff7d824']));
  scroll(c,art.track,distance);
  for(const {left,right} of gaps)if(left<495&&right>-105)bridge(c,left,right,time);
  c.restore();
}
