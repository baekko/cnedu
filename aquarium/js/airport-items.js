// Each kind uses the same eight combinations in the shelf, magnifier and tutorial.
// Decoration, silhouette and inventory text draw from the same variant indices.
const colors = [
  {name:'파란색', light:'#a6d9ed', mid:'#5d9ec7', dark:'#477da8', deep:'#365c84'},
  {name:'빨간색', light:'#ffb4a0', mid:'#df756c', dark:'#b65a58', deep:'#82464e'},
  {name:'초록색', light:'#b2deb1', mid:'#77ad82', dark:'#4d8a65', deep:'#3c6953'},
  {name:'보라색', light:'#dbbfed', mid:'#a78bbf', dark:'#896ba3', deep:'#68527e'},
];
const motifs = ['star','heart','moon','star','heart','moon','star','heart'];
const motifNames = {star:'별', heart:'하트', moon:'초승달'};
const hasFeature = [true,false,true,false,true,false,false,true];
const trims = ['dots','stripe','','stripe','','dots','dots','stripe'];
const trimmedKinds = new Set(['suitcase','bottle','cap','notebook']);
const kinds = {
  suitcase:['여행 가방','바퀴가 있는','바퀴가 없는'],
  umbrella:['우산','손잡이가 굽은','손잡이가 곧은'],
  backpack:['배낭','앞주머니가 두 개인','앞주머니가 한 개인'],
  bottle:['물병','손잡이가 있는','손잡이가 없는'],
  wallet:['지갑','줄이 달린','줄이 없는'],
  scarf:['목도리','술이 달린','술이 없는'],
  camera:['카메라','목에 거는 끈이 있는','목에 거는 끈이 없는'],
  cap:['털모자','방울이 달린','방울이 없는'],
  notebook:['공책','스프링이 있는','스프링이 없는'],
  pouch:['파우치','손목 끈이 있는','손목 끈이 없는'],
};

const ink='#364250', metal='#a7bdc5', metalLight='#e0eeeb', cream='#fff3d3',
  ochre='#ab7755', honey='#e5b573';
const p=(d,fill,stroke=ink,width=2.2)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
const l=(d,color=ink,width=2)=>p(d,'none',color,width);
const e=(cx,cy,rx,ry,fill,stroke='none',width=1.5)=>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
const rr=(x,y,w,h,r,fill,stroke='none',width=1.5)=>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;

const patches={
  // Centered primitives allow the same sewn patch to follow a curved object.
  star:{color:'#f8cc68',edge:'#805938',d:'M0 -9 Q.7 -9 1 -8 L3.3 -3.3 L8.4 -2.6 Q10 -2.3 8.7 -1 L5 2.7 L5.9 7.8 Q6.1 9.1 4.8 8.5 L0 6.1 L-4.8 8.5 Q-6.1 9.1 -5.9 7.8 L-5 2.7 L-8.7 -1 Q-10 -2.3 -8.4 -2.6 L-3.3 -3.3 L-1 -8 Q-.7 -9 0 -9Z'},
  heart:{color:'#f6b2bd',edge:'#925564',d:'M0 8.8 C-2.3 7.3 -9.6 2.1 -9.6 -3 C-9.6 -8.9 -3.3 -10.4 0 -5.6 C3.3 -10.4 9.6 -8.9 9.6 -3 C9.6 1.8 2.4 7.1 0 8.8Z'},
  moon:{color:'#f4db95',edge:'#8c6a42',d:'M4 -8.6 C-.9 -7.6 -2.8 -3.2 -1.8 .9 C-.6 5.3 3.6 7.2 8.1 5.5 C5.9 9.3 1.5 10.5 -2.8 9.1 C-8 7.5 -10.7 2 -9.1 -3.1 C-7.3 -8.6 -1.6 -11.4 4 -8.6Z'},
};
function badge(mark,x,y,radius=9){
  const patch=patches[mark];
  return `<g transform="translate(${x} ${y}) scale(${radius/10})">`+
    p(patch.d,patch.color,'#fff7dd',4)+p(patch.d,patch.color,patch.edge,1.55)+'</g>';
}
function decoration(trim,left,right,y){
  if(trim==='stripe')return rr(left,y-3,right-left,6,2.5,'#fff8eb', '#75858b',.65);
  if(trim!=='dots')return '';
  const count=Math.max(3,Math.floor((right-left)/8));
  return Array.from({length:count},(_,i)=>{
    const x=left+3+(right-left-6)*i/(count-1);
    return e(x,y,2.9,2.9,'#fffbef','#81918e',.55);
  }).join('');
}

function suitcase(c,mark,wheels,trim){
  const grip=wheels?
    l('M36 29 V11 Q36 8 39 8 H55 Q59 8 59 12 V29',ink,5.1)+
    l('M36 29 V12 M59 12 V28',metalLight,2.4)+rr(34,5.8,27,6,3,c.deep,ink,1.6)+l('M38 7.5h16',c.light,1.2):
    p('M33 27 V22 Q33 16 39 16 H54 Q60 16 60 22 V27 H55 V22 H38 V27Z',ochre)+l('M38 18.6h16',honey,1.5);
  const wheel=(x)=>l(`M${x} 78v8`,ink,5.8)+rr(x-3.7,83,7.4,8.8,3.1,'#53616a',ink,1.9)+l(`M${x-1.1} 86v2`,metal,1.4);
  return grip+(wheels?wheel(26)+wheel(69):'')+
    p('M23 23 C31 20 54 20 65 21 C74 21 79 25 80 34 L80 73 Q80 81 73 84 Q69 86 59 86 L26 85 Q17 85 16 75 L15 36 Q15 26 23 23Z',c.dark)+
    p('M24 24 Q35 21 57 22 Q68 22 69 32 L70 74 Q70 83 63 84 L26 84 Q18 84 18 74 L17.5 36 Q17.5 27 24 24Z',c.mid,ink,1.7)+
    l('M24 35 Q24 28 32 27 L52 26',c.light,3.4)+
    l('M73 30 Q77 54 74 75',c.light,1.5)+l('M25 75 Q25 79 32 79 H60',c.dark,2.3)+
    l('M29 41 v18 M59 39 v17',c.dark,4)+l('M28 41v17 M58 39v16',c.light,1.5)+
    rr(69,45,6,14,2,c.deep,ink,1.1)+l('M71.2 48v6',metalLight,1)+
    badge(mark,44,48,13.3)+decoration(trim,24,63,68);
}

function bottle(c,mark,handle,trim){
  const grip=handle?
    p('M56 31 Q72 26 77 36 Q80 42 76 49 Q72 56 60 54 L60 47 Q67 49 70 44 Q72 39 69 37 Q66 35 58 39Z',c.dark)+
    l('M62 32 Q73 30 75 38',c.light,2.4):'';
  return grip+p('M33 19 H53 V24 Q54 28 58 31 Q64 35 64 44 V80 Q64 88 56 89 Q43 91 32 89 Q25 88 25 81 V44 Q25 35 30 30 Q34 27 34 24Z',c.mid)+
    p('M55 30 Q62 34 62 45 V81 Q62 87 56 87 L49 88 Q55 85 55 78 V40 Q55 35 52 30Z',c.dark,'none')+
    l('M29.5 58 V44 Q30 37 34.2 33',c.light,3.4)+l('M30 62v2',c.light,3.4)+
    rr(32.5,18.5,22,8,2,metal,ink,1.5)+l('M35 23.6h17',metalLight,1.4)+
    rr(29.5,7,28,14,4,c.deep,ink,2.3)+l('M34 10.1h18',c.light,1.9)+
    l('M35 14v3 M40 14v3 M46 14v3 M52 14v3',metal,1.5)+
    l('M29 83 Q44 86 59 82',c.deep,1.2)+
    badge(mark,44,51,11.7)+decoration(trim,30,58.5,72);
}

function cap(c,mark,pompom,trim){
  const pom=pompom?p('M36 13 C33 10 36 5 40 5 Q43 1 47 4 Q52 1 56 6 Q61 7 59 12 Q62 17 56 20 Q54 24 48 22 Q42 25 38 20 Q34 19 36 14Z',c.light)+
    l('M40 11 q2 -4 5 -3 m4 9 q4 -1 5 -4',c.mid,1.8):'';
  return pom+p('M14 65 Q15 43 26 31 Q34 22 43 20 Q49 18 55 21 Q67 24 74 39 Q80 50 81 64 L77 72 H19Z',c.mid)+
    p('M55 22 Q69 27 77 48 Q79 56 79 65 L68 67 Q69 47 63 34 Q60 27 55 22Z',c.dark,'none')+
    l('M22 58 Q25 38 37 28',c.light,3)+l('M36 57 Q37 38 44 25 M58 56 Q60 39 52 26',c.dark,1.65)+
    l('M40 55 Q40 41 44 33',c.light,1.2)+
    p('M14 59 Q43 54 79 58 Q84 59 85 64 L85 73 Q85 79 79 81 Q47 87 18 82 Q11 81 11 76 L11 65 Q11 61 14 59Z',c.dark)+
    l('M15 63 Q43 59 78 61',c.light,1.9)+l('M18 78 Q45 82 78 76',c.deep,1.25)+
    badge(mark,47.8,43,11.4)+decoration(trim,18,77,70.5);
}

function notebook(c,mark,spiral,trim){
  // The cover, page block and binding share the same local plane.
  const spine=spiral?[23,36,49,62].map(y=>
    e(27,y,2.3,2.3,'#515867')+
    p(`M26 ${y-1.6} Q14.5 ${y-6} 14 ${y+.1} Q13.5 ${y+4} 18 ${y+5}`,'none',ink,3.6)+
    l(`M25 ${y-1.6} Q16 ${y-4.3} 15.5 ${y+.8}`,metalLight,1.4)).join(''):
    p('M19 14 H29 V76 H19Z',c.deep,'none')+l('M28.5 17 V72',c.light,1.5);
  return '<g transform="rotate(-6 48 49)">'+
    p('M22 11 H69 Q75 11 75 17 V81 Q75 85 71 86 H24 Q17 86 17 80 V18 Q17 12 22 11Z',c.dark)+
    p('M22 70 H71 V81 Q57 83 25 82 Q20 82 20 78Z','#fff0cf',ink,1.3)+
    l('M26 78.5 H68 M31 81 H67','#c9b99e',1)+
    p('M21 10 H67 Q72 10 72 15 V72 Q71 76 66 76 H22 Q18 76 18 72 V15 Q18 11 21 10Z',c.mid)+
    l('M32 14 H64 Q68 14 68 18',c.light,2.5)+
    l('M67.5 22 V69',c.dark,1.5)+spine+badge(mark,49,38,13)+
    decoration(trim,32,64,59)+'</g>';
}
function umbrella(c, mark, feature, trim) {
  return [
    // Metal stem terminates inside the chunky wooden grip.
    l('M48 31V75',ink,4.8),l('M48 35V73',metalLight,2.1),
    feature
      ? l('M48 67V77C48 90 30 90 30 77',ink,8.4)
        +l('M48 67V77C48 90 30 90 30 77',ochre,4.6)
        +l('M46.8 67.5V76.5C46.8 81.5 44.3 84 41.2 84.4',honey,1.4)
      : rr(44.5,66.5,7,20,3.1,ochre,ink,2.2)+l('M47 70V81',honey,1.5),
    p('M46.2 17.1L46.8 9.2Q48 5.3 49.4 9.2L49.9 17.1Z',metal,ink,1.9),
    p('M8.5 46.3C11.6 29.4 26.3 15.5 46.4 14.2Q48.1 12.8 49.5 14.2C70.2 15.3 85 28 88.3 46.1Q81.5 41.9 75.1 48.2Q65.9 42.8 58.8 48.7Q46.8 44.9 37.7 49Q29.8 43.8 22.1 48.1Q15.2 42.8 8.5 46.3Z',c.mid),
    p('M9.3 45.2C14 29.5 25.9 18.3 41 15.6C31.8 20.8 24.4 32.7 22.3 46.8Q16.2 42.1 9.3 45.2Z',c.light,'none'),
    p('M52.5 15.1C67.7 17 82.3 28.6 87.2 45Q80.8 41.5 75 46.7C73.3 35.1 63.4 20.9 52.5 15.1Z',c.dark,'none'),
    l('M23.1 46.3C25.2 36.1 30.4 25.3 38.2 19.3',c.dark,1.55),
    l('M55.5 18.1C65 23.5 71.6 33.3 74.9 45.7',c.deep,1.55),
    l('M16.1 35.1C19.8 28.8 24.3 24.2 29.2 21.1',cream,1.35),
    badge(mark,48,32.5,8.3)
  ].join('');
}
function backpack(c, mark, feature, trim) {
  function pocket(x, width) {
    return rr(x,59,width,17.2,3.6,c.dark,ink,1.8)
      +p('M'+(x+1)+' 61.5Q'+(x+1.2)+' 59.4 '+(x+4)+' 59.4H'+(x+width-4)+'Q'+(x+width-1)+' 59.4 '+(x+width-1)+' 61.5V64.4H'+(x+1)+'Z',c.light,'none')
      +l('M'+(x+1.6)+' 64.5H'+(x+width-1.6),c.deep,1.35)
      +l('M'+(x+width-5.4)+' 64.9v3.1',honey,1.7);
  }
  return [
    p('M21.5 37C14.5 44.1 13.2 59.3 15.2 72.3Q16.4 78.1 22.5 79.1L27.4 74.3L26.8 36.6Z',c.dark),
    p('M72.6 36.1C80.9 42 82.7 57.5 80.8 71.9Q80.2 76.8 73.6 79L69.3 74.2L68.5 36.5Z',c.dark),
    l('M17.6 61Q17.2 70.4 19.1 72.4',c.light,1.8),l('M78.7 59.9Q80.1 66.9 77.8 72.1',c.mid,1.8),
    p('M36 24V17.4C36 3.8 60.3 3.8 60.3 17.5V24H54.3V17.7C54.3 12 42.1 12 42.1 17.8V24Z',c.dark),
    l('M39.1 18C39.1 12.8 42.5 10.3 47.1 10.1',c.light,1.9),
    p('M19.4 72.6L21.1 44.4C21.3 26.1 30.6 18.7 46.9 18.2C64.5 17.7 74.3 25.3 75.2 42.4L77 72.8Q77.6 83.3 67 84.2Q47.6 86.4 28.2 83.9Q18.7 83.1 19.4 72.6Z',c.mid),
    p('M66.3 26.7C69.7 31.9 70 37.5 70.8 47.3L71.7 73.1Q72 80.8 65.8 83.1Q77 83.2 75.9 72.9L74.3 42.9C74 35.4 71.9 30.8 66.3 26.7Z',c.dark,'none'),
    l('M25 49.3L25.5 41.4Q26.9 26.1 39.1 23.5',c.light,2.35),
    p('M26.6 41.1C27.4 28.4 34 23.2 47.1 22.9C60.1 22.6 67.3 28.4 68.8 41.3L68.8 44.4C66.6 50.8 58.8 54.3 47.8 54.6C38 54.5 29.1 50.9 26.7 45.1Z',c.mid,c.deep,1.55),
    l('M29.2 42.2Q29.8 30.1 40.3 27',c.light,1.35),
    l('M25.5 79Q45.2 82.4 68.7 79',c.deep,1.45),
    badge(mark,48,38.6,9),
    feature ? pocket(26,19)+pocket(51,19) : pocket(33,30)
  ].join('');
}
function scarf(c, mark, feature, trim) {
  const rear='M48.2 33.4Q54.5 29 62.4 32.1C64.6 44.4 71.8 57.7 78.4 67.6L63.5 76.1C55.7 62.3 51.7 50.4 48.2 33.4Z';
  const front='M34.7 28.8L52.2 33.5C46.9 48.6 38.3 65.6 34.5 79.2L15.8 73.6C20.8 58.7 29.5 42.4 34.7 28.8Z';
  const fringe=(x,y,dx,dy)=>l('M'+x+' '+y+'q'+(dx*.3)+' '+(dy*.6)+' '+dx+' '+dy,ink,3.65)+l('M'+x+' '+y+'q'+(dx*.3)+' '+(dy*.6)+' '+dx+' '+dy,c.light,1.7);
  return [
    feature ? [[64,74.5,3,5],[67.8,72.4,3,5.5],[71.9,70.1,3.6,5.8],[76,67.5,3.7,4.8]].map(v=>fringe(...v)).join('') : '',
    p(rear,c.dark),
    p('M59.4 37.2C63.7 48.6 68.5 58.5 75.7 67.8L71.4 70.2C64.5 59.7 59.5 47.2 57.6 39Z',c.mid,'none'),
    l('M62.1 70.7L74.8 63.4',c.light,2),
    feature ? [[17.3,72.2,-2,7],[21.9,73.7,-2.7,8],[26.8,75.1,-2,7.2],[31.9,77,-2.5,7.5]].map(v=>fringe(...v)).join('') : '',
    p(front,c.mid),
    p('M47.4 35.1L50.9 34.5C45.9 49.3 37.8 65.4 33.8 77.6L30.1 76.6C32.9 65 42.1 47.8 47.4 35.1Z',c.dark,'none'),
    l('M21.3 60.6Q26.3 47.6 31.8 37.7',c.light,2),
    l('M18.1 69.1L35.1 74.3',c.light,2),
    p('M28.1 27.9C27.2 17.1 35.2 10.6 46.3 10.2C57.6 9.4 67.8 12.6 70.6 20.9C73.7 30.4 68.8 40.9 61 44.1Q54.8 46.5 48.8 43.5L34.1 36.8Q28 34.8 28.1 27.9Z',c.mid),
    p('M31.6 26.4C31.9 17.5 39.5 13.4 48.5 13.4C55.9 13.4 61.3 15.3 65.4 19C56.4 16.2 43.6 16.6 36.9 24.9Z',c.light,'none'),
    p('M36.4 28.4C39.2 23.1 44.6 21.4 51 21.3Q60.9 20.9 65.1 26.2C63.4 29.2 60.8 31.4 56.3 32.7Q44.2 33.7 36.4 28.4Z',c.deep,ink,1.6),
    p('M28.6 27.1C32.2 31.9 43.2 34.8 56.1 33.4Q65.8 32.4 70.6 24.5Q71.8 37.2 61.4 43.2Q55 46.8 48.2 42.9L34.5 36.6Q28.9 34.2 28.6 27.1Z',c.mid,ink,1.8),
    l('M32.2 31.4Q40.4 37 53.1 36.7',c.light,1.7),
    badge(mark,34.1,55.7,7.5)
  ].join('');
}
function camera(c, mark, feature, trim) {
  const neck = 'M14 46 C11 35 12 21 22 14 C32 7 61 7 72 13 C82 19 85 33 82 46';
  return [
    feature ? l(neck,ink,6.8) + l(neck,'#a17657',3.5)
      + l('M25 14 C35 9 57 9 67 12','#e0bb8f',1.3) : '',
    rr(9.5,41,7,8,2.7,metal,ink,1.5), rr(79,41,7,8,2.7,metal,ink,1.5),
    rr(18.6,29,13,6,2.2,metal,ink,1.7),
    p('M10.5 43 Q10.5 35 18 35 H34 L38.3 29 Q39.7 27.5 42.2 27.5 H55 Q57.7 27.5 59 30.5 L61.5 34.8 H78 Q85 34.8 85 42 V69 Q85 76.5 77.5 76.5 H18 Q10.5 76.5 10.5 69 Z',metalLight),
    p('M12 48 H83.5 V68.8 Q83.5 74.7 77.3 74.7 H18.2 Q12 74.7 12 68.8 Z',c.mid,'none'),
    p('M13 65 Q19 70 27 70 H76 Q81 70 83.5 66 V69 Q83.5 74.7 77.3 74.7 H18.4 Q12 74.7 12 68.9 Z',c.dark,'none'),
    l('M12.2 47.8 H83.5',ink,1.8),
    l('M15.5 42.5 Q15.5 38.1 19.7 38.1 H30.5','#fff8e8',2.1),
    rr(65,37.9,12.8,6.5,1.7,ink,'none'), rr(67.4,39.4,6,2.9,.8,'#a3c6c8','none'),
    e(38.6,56.4,16.8,16.8,'#58626e',ink,2),
    e(38.6,55.8,13.1,13.1,metalLight,ink,1.6),
    e(38.6,55.8,10.4,10.4,'#364855',ink,1.6),
    e(38.6,55.8,7.9,7.9,'#263a4e','none'),
    p('M31.5 54.8 A7.3 7.3 0 0 1 40.6 48.9 Q35.4 50.3 33.9 55.6 Z','#9cd8da','none'),
    e(41.7,59.2,1.7,1.7,'#88b4cf','none'),
    badge(mark,68.4,59.5,8.8)
  ].join('');
}

function wallet(c, mark, feature, trim) {
  const wrist = 'M67 39 C70 31 73 17 81.7 14.4 C89 12.4 92.1 17.8 89.8 24.6 C87.3 32 76.6 38.7 69.7 42.1';
  return [
    feature ? l(wrist,ink,5.7)+l(wrist,ochre,3.1)+l('M77.5 20 Q81.9 14.1 85.7 16.4',honey,1.1) : '',
    p('M14.5 36.3 Q14.5 30.3 21.2 29.8 L64.5 26.9 Q69 26.6 71.8 30.1 L77.8 37.2 V59.2 L17.5 65 Z',c.dark),
    p('M19 34.8 L64 31.5 Q66.6 31.3 68.1 33.1 L70.8 36.3 L20.2 40.3 Z','#ddbf96',ink,1.4),
    l('M22.5 36 L65 33.2','#fff0cb',1.1),
    p('M12.8 43 Q12.4 37.4 19.6 36.9 L70.6 33.7 Q78.8 33.3 79.4 40.8 L80.9 65.2 Q81.5 72.3 74.2 73 L21.8 76.2 Q14.2 76.6 13.8 69.4 Z',c.mid),
    p('M15.3 62.5 Q18.4 70.6 25 70.5 L75.9 67.4 Q78.7 67.2 79.1 64.2 L79.5 66.2 Q79.6 70.9 73.6 71.4 L21.7 74.7 Q16 74.9 15.3 69.1 Z',c.dark,'none'),
    l('M17.1 45 Q16.7 40.8 21.4 40.4 L66 37.6',c.light,2.3),
    l('M20.2 70.9 L69.8 67.9',c.deep,1.1),
    p('M71 46.7 L82.1 46.1 Q84.1 45.9 84.4 48 L84.8 55.4 Q84.9 57.2 82.8 57.5 L71.8 58.1 Q66 58.4 65.8 52.8 Q65.4 47.3 71 46.7 Z',c.dark,ink,1.8),
    e(71.5,52.3,2.4,2.4,honey,ink,1.2),
    badge(mark,39.5,54.5,10.8)
  ].join('');
}

function pouch(c, mark, feature, trim) {
  const loop = 'M70 39.8 C73 32.4 76.7 19 81 15.1 C85.6 10.6 90.1 13.1 89.2 19.8 C88 28 80.4 35.6 73.3 41.8';
  return [
    feature ? l(loop,ink,6.5)+l(loop,c.light,3.3)+l('M80.3 18.2 Q83.5 13.4 85.8 14.7','#fff0cd',1.2) : '',
    p('M19 37 Q19.8 32.1 25.4 31.5 Q47.4 28.5 65.8 31.1 Q71.2 31.7 73.1 36.5 L81.6 62.9 Q83.4 69.3 78.7 72.2 Q75.5 74.7 68.9 75 Q43.4 77.9 21.4 74.9 Q12.2 74 12 67.7 Q12 64.2 13.2 60.3 Z',c.mid),
    p('M71.4 39.5 Q70.8 49.5 73.8 60.2 Q74.7 66.9 70.2 69.2 Q50.4 74 25 70.9 Q17.7 70.3 13.6 66.6 Q13.3 72.2 21.3 73.3 Q45.9 76.5 69.5 73.4 Q78.2 73 80.2 68.3 Q81 66.5 80.1 63.2 Z',c.dark,'none'),
    l('M17.8 61.1 Q18.5 54 21.7 46.6',c.light,2.7),
    l('M25 69.9 Q48.3 72.4 67.6 69.7',c.deep,1.2),
    p('M19 38.1 Q19.5 33.2 24.7 32.8 Q47.4 29.6 65.8 32.4 Q70 33 71.5 36.9 L72.2 39.4 Q47.1 37.4 18.1 41 Z',c.dark,ink,1.6),
    l('M23 37.1 Q45.7 34 68.4 36.5',honey,2.3),
    p('M61.4 35.7 L66.6 35.9 L66.7 39.1 L61.3 38.8 Z',metalLight,ink,1.2),
    p('M65.1 38.2 L70.3 41.4 Q71.5 42.1 70.8 43.8 Q69.7 45.1 68.6 44.1 L64 40.2 Z',ochre,ink,1.2),
    badge(mark,45.4,54,10.8)
  ].join('');
}
const drawings={suitcase,umbrella,backpack,bottle,wallet,scarf,camera,cap,notebook,pouch};
export const airportItemKinds = Object.freeze(Object.keys(drawings));

// Compare the same color, badge and physical feature that are drawn below.
// Every pair of same-color variants has different badges.
export function similarItemVariants(target, shuffledVariants) {
  const others = shuffledVariants.filter(index => index !== target);
  const sameColor = others.find(index => Math.floor(index / 2) === Math.floor(target / 2));
  const sameBadge = others.find(index => motifs[index] === motifs[target]);
  const sameFeature = others.find(index =>
    index !== sameColor && index !== sameBadge && hasFeature[index] === hasFeature[target]
  );
  return [target, sameColor, sameBadge, sameFeature];
}

function validItem(kind,index){
  return Object.hasOwn(drawings,kind)&&Number.isInteger(index)&&index>=0&&index<motifs.length;
}
export function itemLabel(kind,index){
  if(!validItem(kind,index))return '';
  const [name,withFeature,withoutFeature]=kinds[kind];
  const trim=trimmedKinds.has(kind)?trims[index]:'';
  const decorationName=trim==='dots'?' 흰 물방울무늬':trim==='stripe'?' 흰 가로띠':'';
  return `${hasFeature[index]?withFeature:withoutFeature} ${colors[Math.floor(index/2)].name}${decorationName} ${motifNames[motifs[index]]}무늬 ${name}`;
}
export function itemArt(kind,index){
  if(!validItem(kind,index))return '';
  const label=itemLabel(kind,index);
  const drawing=drawings[kind](colors[Math.floor(index/2)],motifs[index],hasFeature[index],trims[index]);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" role="img" aria-label="${label}" focusable="false" preserveAspectRatio="xMidYMid meet" shape-rendering="geometricPrecision" stroke-linejoin="round" stroke-linecap="round"><title>${label}</title>${drawing}</svg>`;
}
