// The walkways and the artwork share the same 115-unit local coordinate system.
// Draw once at rest. The caller rotates the entire painting about its origin.
const PI = Math.PI;
const brass = ['#96504a','#f6ae5d','#fff7ab','#e38b3f','#9c4840','#ffbe5b','#fff2ae','#b15d38'];
const ink = '#703949';

function brush(c) {
  function paint(p, fill, stroke, width = 1) {
    if (typeof p === 'string') p = new Path2D(p);
    if (fill) {
      c.fillStyle = fill;
      c.fill(p);
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = width;
      c.stroke(p);
    }
    return p;
  }
  function line(p, stroke, width) {
    return paint(p, null, stroke, width);
  }
  function oval(x, y, rx, ry, fill, stroke, width, tilt = 0) {
    const p = new Path2D();
    p.ellipse(x, y, rx, ry, tilt, 0, 2 * PI);
    return paint(p, fill, stroke, width);
  }
  function stops(gradient, colors) {
    colors.forEach((color, i) => gradient.addColorStop(i / (colors.length - 1), color));
    return gradient;
  }
  function fade(x, y, u, v, ...colors) {
    return stops(c.createLinearGradient(x, y, u, v), colors);
  }
  function halo(x, y, r, ...colors) {
    return stops(c.createRadialGradient(x, y, 0, x, y, r), colors);
  }
  function glint(x, y, r, color = '#fffcee') {
    c.save();
    c.translate(x, y);
    c.scale(r, r);
    oval(0, 0, 1.4, 1.4, halo(0, 0, 1.4, '#fff8b8b0', '#fff8b800'));
    paint('M0 -1Q.04 -.1 .69 0Q.04 .07 0 1Q-.04 .1 -.69 0Q-.04 -.07 0 -1Z', color);
    c.restore();
  }
  return { c, paint, line, oval, fade, halo, glint };
}

// Porcelain rose decals. Each flower is built in several curving petal layers.
function rose({c, paint, line, halo}, x, y, size, angle) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(size / 16, size / 16);
  paint('M-13 -8Q-10 -16 -3 -14Q4 -18 9 -12Q17 -13 16 -3Q21 4 12 9Q7 19 0 15Q-11 17 -13 9Q-22 2 -13 -8Z',
    halo(-5, -8, 24, '#ffdbbd','#ff7b86','#ce305a'), '#c6415c', .9);
  paint('M-15 3Q-18 -8 -9 -9C-4 -10 -3 -5 -4 -4C-11 -4 -10 4 -2 8Q-13 7 -15 3M-9 11C1 11 7 9 10 0C14 10 5 18 -9 11Z', '#ffbac0');
  paint('M-4 -9Q7 -18 12 -9Q8 -11 5 -6Q7 5 0 6Q4 0 -4 -9M-13 7Q-5 12 3 6Q-7 8 -9 -4Q-12 2 -13 7Z', '#e63050');
  paint('M-6 -7C-1 -12 8 -8 6 -1Q0 -6 -2 -2C-3 1 1 3 3 1Q0 6 -4 2Q-8 -2 -6 -7Z','#a82148');
  line('M-6 -5Q-2 -10 4 -5Q-3 -5 1 0M-13 -9Q-9 -13 -4 -11M10 6Q17 1 13 -5M-9 7Q-4 10 0 7', '#ffd5c9', 1.55);
  c.restore();
}

function garland(b) {
  const { c, paint, line, oval, fade } = b;
  line('M-99 -15C-93 20 -65 13 -56 -1Q-32 -30 -15 -8M-96 31Q-72 15 -57 24Q-26 39 -16 7',
    '#9d6a43', 1.2);
  for (const [x,y,tilt,size] of [
    [-70,2,-2.7,1],[-62,2,-1.8,1.1],[-65,14,2.7,.95],[-50,12,1.8,1.1],
    [-84,12,2.2,.88],[-83,10,-2.4,.93],[-38,-6,-1.25,.81],[-32,-3,-.55,1],
    [-30,9,.76,.9],[-44,13,.8,1.05],[-81,25,2.55,.6],[-61,23,2.18,.68],
  ]) {
    c.save();
    c.translate(x,y);
    c.rotate(tilt);
    c.scale(size,size);
    paint('M0 0Q5 -12 20 -3Q14 7 0 0', fade(1,-5,3,4,'#c7d969','#589b62','#227262'), '#478060', .65);
    line('M0 0Q12 -3 17 -3', '#e5df89', .8);
    c.restore();
  }
  rose(b, -78, 9, 10, -.26);
  rose(b, -36, -1, 11, .32);
  rose(b, -55, 6, 18, -.55);
  for (const [x,y] of [[-86,-11],[-50,-16],[-25,10],[-45,27],[-78,22],[-69,27]]) {
    for (let j=0; j<5; ++j) {
      const a = j*PI*.4;
      oval(x+Math.sin(a)*3,y+Math.cos(a)*3,1.8,2.2,'#628ed2',null,0,-a);
    }
    oval(x,y,1.9,1.9,'#ffda79','#a86836',.65);
  }
}

function cup(b) {
  const { c, paint, line, oval, fade, halo, glint } = b;
  const gold = fade(-113,0,9,0,...brass);
  // The middle section of the handle is the exact collision Bézier.
  const handle = new Path2D('M-41 52C-19 74 -24 118 0 115Q136 0 0 -115C-21 -119 -32 -86 -36 -77');
  c.save();
  c.translate(0, 1.5);
  line(handle, '#7a3048', 35);
  line(handle, fade(-9,-100,78,106,'#f59167','#9e4760','#cc6261','#ae3859'), 32);
  c.restore();
  line(handle, ink, 35);
  line(handle, fade(45,-120,40,114,...brass), 32);
  line(handle, '#a33355', 29);
  line(handle, fade(0,-102,60,120,'#ff877f','#f95580','#ff91a8','#ef3d71','#c63360'), 27);
  line(handle, fade(0,115,19,-117,'#ff928d','#ff839d','#ffadbf','#ffd0c7','#ffa9a7'), 19);
  line(handle, fade(0,-113,0,113,'#fff5c986','#fda3a800','#fff1cf86','#ffe4af00'), 10);
  line('M5 -107Q119 -7 14 99', '#fff9c68e', 3);
  line('M13 -116Q51 -83 69 -45M79 -3Q81 22 62 59M52 74Q33 101 10 119', '#fff3d8', 1.8);
  line('M13 -105Q45 -73 49 -57M60 -24Q66 -4 63 6M43 63Q34 78 26 87', '#fff7dec0', 2.4);
  line('M-22 -101Q-13 -117 -5 -115M-18 103Q-10 116 1 111', '#fff8d0c9', 2.6);
  const cuffs = line('M-39 -105Q-22 -107 -12 -89M-36 104Q-15 103 -7.5 87', ink, 6);
  line(cuffs, fade(-39,0,-6,0,...brass),4.5);
  glint(53,-70,9);
  glint(77,31,6);
  glint(23,102,6);

  // Low gold-rimmed foot, then the translucent glaze across the bowl.
  c.save();
  c.scale(.968,1);
  oval(-54,87,36,12, '#9c4c52', ink, 1.5);
  paint('M-75 60Q-72 71 -88 81C-105 102 -3 102 -20 81Q-36 71 -33 60Z',
    fade(-90,0,-18,0,'#b98e9c','#fff3d2','#ffecca','#df9e88','#fff6ca'),ink,1.7);
  line('M-89 84C-87 99 -21 99 -19 84', ink, 7.5);
  line('M-89 84C-87 99 -21 99 -19 84', gold, 5);
  line('M-82 86Q-74 91 -52 91', '#fff6bd', 1.2);
  oval(-54,69,25,8,gold,'#af5a39',1.4);
  const bowl = paint('M-112 -68Q-111 -30 -107 8C-102 86 -6 101 -1 8L5 -68Z',
    fade(-112,-15,5,-20,'#c38685','#ffdfba','#fffce2','#fff6e5','#ffd7c4','#dba2b3','#bd7389'), ink,2);
  c.save();
  c.clip(bowl);
  paint(bowl,halo(-63,-18,91,'#ffffff00','#fff3ce00','#aa4d6969'));
  paint('M-115 -68H9L7 -35Q-56 7 -113 -35Z',fade(-113,0,6,0,'#4d5998','#8bd1f7','#65add7','#4479b6','#4c508a'));
  line('M-113 -35Q-56 7 7 -35', '#884c31', 5.8);
  line('M-113 -35Q-56 7 7 -35', gold, 4.7);
  line('M-113 -41Q-56 1 7 -41', '#fff6c3', 1.15);
  line('M-112 -55Q-105 -42 -98 -48Q-92 -32 -83 -38Q-75 -24 -65 -32Q-55 -20 -44 -32Q-34 -24 -24 -38Q-16 -32 -10 -48Q-3 -42 4 -55', '#fff4ca', 1.65);
  for (const [x,y] of [[-98,-47],[-83,-37],[-65,-31],[-44,-31],[-24,-37],[-10,-47]]) {
    oval(x,y,2.25,2.8,'#ffe4a3','#ac704a',.65);
    oval(x-.6,y-.9,1,1.3,'#fffefa');
  }
  line('M-108 17Q-54 73 0 17', gold,4);
  line('M-108 23Q-54 79 0 23', '#fce6ac',1.4);
  for (let i=-4; i<=4; ++i) {
    const x = -54+11*i;
    const y = 51-i*i*1.13;
    oval(x,y,3.5,8-.16*i*i, '#ffe6b68a','#b9745ba3',.8,i*.12);
    oval(x-1,y-2,1,3,'#fffae0');
  }
  c.save();
  c.translate(0,3.5);
  garland(b);
  c.restore();
  paint('M-108 -58Q-99 -6 -102 2Q-95 40 -86 34Q-91 -8 -88 -55Z',fade(-108,5,-88,0,'#fff8dc18','#fffbe166','#fff9d300'));
  line('M-100 -24Q-98 1 -95 6M-94 13L-93 18','#fffde9b0',3.5);
  line('M-5 -35Q-6 20 -17 33','#ffd1c1aa',3);
  c.restore();

  // Recessed lip and heart-shaped milk foam on the tea.
  oval(-53.5,-68,60.5,26.5, gold,ink,1.8);
  oval(-53.5,-69,58.6,23.4,'#fff5c8');
  const inside = oval(-53.5,-69,55,21,fade(-54,-90,-54,-63,'#955c67','#e6b39a','#fff2b2'),'#b77852',1.25);
  c.save();
  c.clip(inside);
  oval(-53,-64,54,17,halo(-63,-56,51,'#ffd497','#e48445','#b34d2b','#642536'),'#ffca82',1);
  line('M-98 -66Q-72 -87 -16 -70M-75 -54Q-91 -56 -96 -61','#ffdca8b5',1.5);
  paint('M-51 -53C-68 -61 -84 -62 -77 -68Q-66 -74 -53 -66Q-40 -74 -30 -68C-23 -61 -49 -59 -51 -53','#fff5d8');
  line('M-72 -66Q-59 -65 -52 -59Q-49 -63 -36 -66','#e6a46c',1.6);
  for (const [x,y,r] of [[-89,-69,1.3],[-86,-71,1.1],[-22,-62,1.9],[-18,-65,1.1],[-76,-57,1]]) oval(x,y,r,r*.7,'#fff6cd');
  c.restore();
  line('M-109 -77Q-96 -90 -66 -92M-101 -57Q-94 -52 -84 -51','#fffde8',2);
  glint(-96,-81,6);
  glint(-76,-17,5);
  glint(-25,35,5);
  glint(-75,91,4);
  c.restore();
}

function pencil(b) {
  const { c, paint, line, oval, fade, halo, glint } = b;
  const steel = fade(-26,0,26,0,'#755468','#d6a381','#fff7cf','#ebc29f','#956c64','#d59a68','#fff4b2','#995d46');
  const shape = paint('M-24 66V-64L-2 -115Q0 -119 2 -115L24 -64V66Z',
    fade(-24,0,24,0,'#dc7e46','#ffe399','#fff1ba','#eda665','#c8744d'), ink,2);
  c.save();
  c.clip(shape);
  // Facets of the sharpened cedar, following the ridges of the painted sides.
  paint('M-26 -60L0 -116L-11 -58Z','#ffdd96');
  paint('M25 -60L0 -116L12 -56Z','#cc724368');
  line('M-12 -78L-5 -98M-13 -70L-11 -76M-4 -74L-1 -92M3 -80L5 -71M9 -77L6 -89M15 -78L17 -70','#a4533052',1.45);
  line('M-16 -77L-9 -93M-10 -65L-6 -83M4 -91L7 -76M10 -85L15 -69','#fff2baab',1.35);
  paint('M-10 -97Q0 -94 11 -97L0 -124Z',fade(-9,0,8,0,'#30294c','#84718a','#3e354f','#241d42'));
  line('M-1 -109L-4 -99','#ded6ee',1.6);
  paint('M-25 -65Q-20 -76 -11 -64Q0 -79 11 -64Q20 -76 25 -65V68H-25Z',
    fade(-24,10,24,10,'#dd5929','#ff9526','#ffc940','#ffd844','#ff9d1f','#c0492a'),'#b7582d',1.2);
  paint('M-24 -64Q-19 -73 -11 -64V63H-24Z',fade(-23,0,-11,0,'#ffbf36','#ffeb76','#f88e21'));
  paint('M11 -64Q20 -75 24 -64V62H11Z',fade(11,0,24,0,'#fc8414','#f56512','#d04424','#f08432'));
  paint('M-11 -64Q0 -79 11 -64V63H-11Z',fade(0,-72,0,60,'#ffce4e','#ffe367','#ffb01e','#ffcf37','#ec8227'));
  line('M-11 54V-64Q-2 -77 10 -64','#fff99a',1.9);
  line('M11 -63V53M-21 56V-63Q-19 -67 -18 -67','#fff5b7b0',1.25);
  line('M-18 -62V-18M-18 -11V0M-18 26V49','#fff9c0cf',2.6);
  line('M15 -61V36M15 42V53','#a74a235e',1.2);
  paint('M-26 47Q0 54 26 47V65H-26Z',fade(0,47,0,59,'#c34d2a00','#a33737a8'));
  c.restore();
  line(shape,ink,1.8);

  // Foil stamp and tiny stars on the centre facet.
  for (const s of [-1,1]) {
    c.save();
    c.scale(1,s);
    paint('M0 12Q1 18 5 20Q1 21 0 28Q-1 21 -5 20Q-1 18 0 12Z','#fff3a8','#d88026',1);
    line('M-2 32V44M2 32V44','#c87224',.95);
    oval(0,48,1.5,1.5,'#fff5be','#c87224',.8);
    c.restore();
  }
  paint('M0 -10L3 -4L9 -3L5 2L6 9L0 6L-6 9L-5 2L-9 -3L-3 -4Z',
    halo(-3,-4,13,'#89ccff','#568dd6','#3f4074'),'#b26422',1.5);
  line('M-8 -3L-3 -4L0 -10L3 -4L8 -3','#fffce0',1.4);
  glint(-2,-3,4);

  // Rose eraser and rolled brass ferrule.
  paint('M-23 76H23V109Q23 123 0 123Q-23 123 -23 109Z',
    fade(-23,0,23,0,'#bf3951','#ff9f9e','#ff8293','#f95470','#c53664','#ec7081'),ink,2);
  paint('M-22 80H22V102Q7 94 -22 94Z',fade(0,84,0,100,'#862540ae','#c2315800'));
  line('M-18 96V107Q-18 114 -11 114M-6 116L-2 116','#ffd5c3',2.6);
  line('M-18 117Q0 127 19 116','#ac294d90',2);
  paint('M-25 54Q0 61 25 54V84Q0 91 -25 84Z', steel,ink,2);
  for (let i=-21;i<=21;i+=3) {
    const y=59+(1-i*i/484)*3.5;
    line('M'+i+' '+y+'v8','#6c3c4480',1);
    line('M'+(i+1)+' '+y+'v8','#fff1bcbb',.8);
  }
  paint('M-25 71Q0 77 25 71V80Q0 86 -25 80Z',fade(-23,0,23,0,'#443873','#79bcfa','#5287cb','#383773','#7766a8'),'#60394f',1.2);
  for (const y of [53,69,81]) {
    c.save();
    c.translate(0,y);
    paint('M-25 0Q0 6 25 0Q28 2 25 5Q0 11 -25 5Q-28 2 -25 0Z',steel,ink,1.5);
    line('M-21 1.6Q-5 5 8 3.8','#fff8cf',1.45);
    c.restore();
  }
  glint(-14,57,6);
  glint(18,83,4);
  glint(-13,-51,5);
}

function glasses(b) {
  const { c, paint, line, oval, fade, halo, glint } = b;
  const gold = fade(-42,-96,48,106,...brass,...brass);
  const bronze = '#633447';
  // Hinges and folded-back temples lie behind the glass, opening to one side.
  for (const side of [-1,1]) {
    c.save();
    c.scale(1,side);
    const arm = new Path2D('M1 111Q12 111 26 102L78 69Q94 58 95 44');
    line(arm,bronze,8);
    line(arm,fade(26,107,77,57,...brass),5.6);
    line('M15 107L65 77','#fffada',1.45);
    const tip = new Path2D('M67 76Q94 62 96 43Q97 38 95 34');
    line(tip,bronze,11);
    line(tip,fade(85,39,93,65,'#573871','#895070','#c56345','#743648'),8);
    line('M72 74Q92 63 94 49','#ffcd8b',1.75);
    oval(94,39,1.5,2.9,'#ead0ae');
    c.restore();
  }

  for (const y of [-59,59]) {
    c.save();
    c.translate(0,y);
    const lens = oval(0,0,48,48,fade(-16,-44,18,47,'#404b95d9','#4e9de5c7','#8feaffae','#b4e9ff82','#8276daaf'));
    c.save();
    c.clip(lens);
    paint(lens,halo(-4,0,49,'#f6fcff00','#f6faff00','#ffffff00','#444eac90'));
    paint('M-44 32L19 -50H-10L-59 11ZM-35 41L30 -43L25 -46L-39 36Z',
      fade(-21,-20,6,16,'#fffffca8','#fffaff60','#b5eeff11'));
    line('M-37 -16Q-30 -34 -13 -37M-8 -39L-4 -39M35 9Q32 19 24 26','#f0fbffcb',2.8);
    line('M-19 35Q-5 43 12 39','#fffcbe9c',1.45);
    oval(-23,-23,6,2.2,'#ffffffd9',null,0,-.78);
    glint(21,13,5);
    c.restore();
    line(lens,bronze,6.8);
    line(lens,gold,4.4);
    line(lens,'#fff2ba',.95);
    c.restore();
  }

  // A single glossy enamel inlay traces the passable S and its nose bridge.
  const way = new Path2D();
  way.moveTo(0,115);
  way.lineTo(0,108);
  way.arc(0,59,49,PI/2,-PI/2,true);
  way.lineTo(0,-10);
  way.arc(0,-59,49,PI/2,PI*1.5);
  way.lineTo(0,-115);
  c.save();
  c.translate(1.2,2.6);
  line(way,bronze,25);
  c.restore();
  line(way,bronze,25);
  line(way,gold,22.4);
  line(way,'#333360',18.2);
  line(way,fade(0,-112,0,113,'#aa81d9','#4353bd','#6aa4ee','#4852c1','#4548aa','#638be1','#806add'),16.8);
  line(way,fade(0,-112,0,113,'#afdcff','#769ffd','#8ce5ff','#87bafa','#6083f0','#69dcff','#a091f9'),10.9);
  for (const side of [-1,1]) {
    c.save();
    c.scale(side,side);
    line('M10 104Q23 102 34 91M40 84Q55 58 38 35M34 29L30 25', '#d2f5ffcf',2.15);
    line('M13 1Q29 5 38 15M53 85Q58 76 59 66M49 93Q36 111 21 114', '#fffad8',1.3);
    line('M10 23Q36 30 36 58', '#e8d3ff9c',1.2);
    glint(46,54,6.5);
    glint(29,94,4.7);
    // Jewel-set hinge at each landing.
    paint('M-12 105Q-9 100 0 100Q10 100 13 105L12 118Q8 124 0 124Q-10 124 -12 118Z',
      fade(-12,0,13,0,...brass),bronze,1.5);
    oval(0,111,6.8,7,halo(-2,108,8,'#fff4b1','#e68b4f','#ab4652'),bronze,1.35);
    oval(-2,109,2,1.65,'#fffbd1');
    c.restore();
  }
  const bridge = fade(-13,0,13,0,...brass);
  for (const y of [-9,9]) {
    const band = new Path2D('M-11 '+y+'h22');
    line(band,bronze,5);
    line(band,bridge,3.5);
  }
  glint(-7,-9,5);
}

export function drawGiant(c, kind, r = 115) {
  c.save();
  c.scale(r / 115, r / 115);
  c.lineJoin = c.lineCap = 'round';
  const b = brush(c);
  if (kind === 'cup') cup(b);
  else if (kind === 'pencil') pencil(b);
  else if (kind === 'glasses') glasses(b);
  c.restore();
}
