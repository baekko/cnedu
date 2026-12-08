// The counter, item shelves and phrase exercises all use these same eight variants.
const colors = [
  { name: '파란색', light: '#a8e0ff', mid: '#428ed8', dark: '#265b9a', deep: '#163964' },
  { name: '빨간색', light: '#ffbc9b', mid: '#dd554e', dark: '#9f3640', deep: '#652e3e' },
  { name: '초록색', light: '#c3eba1', mid: '#65a756', dark: '#3d754b', deep: '#28513f' },
  { name: '보라색', light: '#e0c2ff', mid: '#a16acb', dark: '#70509a', deep: '#493965' }
];
const motifs = ['star', 'heart', 'moon', 'star', 'heart', 'moon', 'star', 'heart'];
const motifNames = { star: '별', heart: '하트', moon: '초승달' };
const hasFeature = [true, false, true, false, true, false, false, true];
const trims = ['dots', 'stripe', '', 'stripe', '', 'dots', 'dots', 'stripe'];
// A trim sits on a solid part of the shell, cover or cuff, below its main badge.
const trimAreas = {
  suitcase: {x: 16, y: 44, width: 32},
  bottle: {x: 20, y: 51, width: 21},
  cap: {x: 12, y: 44, width: 40},
  notebook: {x: 21, y: 40, width: 25},
};
const kinds = {
  suitcase: ['여행 가방', '바퀴가 있는', '바퀴가 없는'],
  umbrella: ['우산', '손잡이가 굽은', '손잡이가 곧은'],
  backpack: ['배낭', '앞주머니가 두 개인', '앞주머니가 한 개인'],
  bottle: ['물병', '손잡이가 있는', '손잡이가 없는'],
  wallet: ['지갑', '줄이 달린', '줄이 없는'],
  scarf: ['목도리', '술이 달린', '술이 없는'],
  camera: ['카메라', '목에 거는 끈이 있는', '목에 거는 끈이 없는'],
  cap: ['털모자', '방울이 달린', '방울이 없는'],
  notebook: ['공책', '스프링이 있는', '스프링이 없는'],
  pouch: ['파우치', '손목 끈이 있는', '손목 끈이 없는']
};

const ink = '#2c2838';
const metal = '#a4b8c6';
const metalLight = '#e0eef0';
const ochre = '#b87a42';
const honey = '#f1bd69';
const cream = '#fff0c4';

const rect = (x, y, w, h, fill) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`;
const path = (d, fill) => `<path d="${d}" fill="${fill}"/>`;

function drawTrim(kind, trim) {
  const area = trimAreas[kind];
  if (!area || !trim) return '';
  const {x, y, width} = area;
  const white = '#fffaf2';
  if (trim === 'stripe') {
    return rect(x, y, width, 5, ink) + rect(x, y + 1, width, 3, white);
  }
  const dot = 'M1 0h3v1h1v3H4v1H1V4H0V1h1z';
  const count = 1 + Math.floor((width - 5) / 8);
  const margin = Math.floor((width - ((count - 1) * 8 + 5)) / 2);
  return Array.from({length: count}, (_, i) =>
    `<g transform="translate(${x + margin + i * 8} ${y})"><path d="${dot}" stroke="${ink}" stroke-width="1" fill="${white}"/></g>`
  ).join('');
}

// Sixteen-pixel embroidered shapes have contrasting borders even on purple and red fabric.
const motifShapes = {
  star: 'M7 0h2v3h2v2h5v3h-2v2h-2v3h1v3h-3v-2H6v2H3v-3h1v-3H2V8H0V5h5V3h2z',
  heart: 'M2 2h4v2h4V2h4v2h2v6h-2v2h-2v2h-2v2H6v-2H4v-2H2v-2H0V4h2z',
  moon: 'M7 0h5v2H9v2H7v6h2v2h5v-2h2v3h-2v2h-3v1H6v-1H3v-2H1v-3H0V6h1V3h3V1h3z'
};
const motifFill = { star: '#ffda77', heart: '#ffb9c7', moon: '#fff2ac' };
function badge(which, x, y, size = 1) {
  return `<g transform="translate(${x} ${y}) scale(${size})"><path d="${motifShapes[which]}" fill="${motifFill[which]}" stroke="${ink}" stroke-width="2" stroke-linejoin="round"/></g>`;
}

function suitcase(c, mark, wheels) {
  return [
    // Telescoping grip, with two metal rails set behind the shell.
    path('M23 4h18v4h-2v13h-4V9h-6v12h-4V8h-2z', ink),
    rect(26,5,12,2,metal), rect(26,10,2,8,metalLight), rect(36,10,2,8,metalLight),
    wheels ? path('M16 51h9v8h-2v2h-6v-2h-1zm25 0h9v8h-2v2h-6v-2h-1z',ink) : '',
    wheels ? rect(18,56,3,3,metal) + rect(43,56,3,3,metal) : '',
    path('M16 15h30v2h4v3h3v30h-2v4h-4v2H17v-2h-4v-3h-2V21h2v-4h3z',ink),
    path('M17 18h28v2h4v3h1v25h-2v4H17v-2h-3V22h3z',c.mid),
    path('M42 18h3v2h4v3h1v25h-2v4h-6z',c.dark),
    rect(17,21,3,25,c.light), rect(20,18,18,2,c.light),
    rect(22,24,2,23,c.dark),rect(37,24,2,23,c.dark),
    rect(44,25,2,18,c.deep),rect(17,49,23,2,c.dark),
    badge(mark,23,26)
  ].join('');
}

function umbrella(c, mark, curved) {
  return [
    rect(30,7,4,32,ink),rect(31,9,2,3,metalLight),
    rect(30,28,4,23,ink),rect(31,31,2,18,metalLight),
    curved ? path('M29 45h6v11h-2v3h-3v2h-7v-2h-3v-3h-1v-6h5v5h2v1h3z',ink)
      + path('M31 47h2v8h-2v3h-7v-2h-2v-4h1v3h3v1h5z',honey)
      : rect(28,45,8,15,ink) + rect(30,47,4,10,honey) + rect(32,49,2,8,ochre),
    path('M30 10h5v2h6v2h5v3h5v4h4v4h3v5h2v9h-3v-2h-4v-2h-5v2h-3v2h-3v-2h-3v-2h-6v2h-3v2h-3v-2h-3v-2h-6v2h-3v2h-3v-2H9v-2H5v2H3v-8h2v-5h4v-5h4v-4h5v-2h5v-2h7z',ink),
    path('M28 14h7v2h5v3h4v4h3v5h2v5h-3v2h-3v-2h-6v-1h-6v2h-4v-2h-9v2h-3v-3h2v-7h3v-5h4v-3h4z',c.mid),
    path('M23 15h4v1h-4v3h-4v5h-3v7h-2v4h-2v-2H6v-3h2v-5h3v-4h4v-3h4v-2h4z',c.light),
    path('M37 15h4v2h4v3h4v3h4v4h3v5h1v2h-5v-2h-4v-5h-2v-5h-3v-4h-6z',c.dark),
    badge(mark,23,17,0.9)
  ].join('');
}

function backpack(c, mark, doublePocket) {
  function pocket(x, width) {
    return rect(x,41,width,12,c.deep) + rect(x+2,43,width-4,8,c.dark)
      + rect(x+2,43,width-4,2,c.light) + rect(x+width-5,45,2,3,cream);
  }
  return [
    path('M23 12V6h3V4h12v2h3v7h-5V9h-8v4z',ink),
    rect(27,6,10,2,ochre),
    path('M16 21h4v25h-4v4h-5v-3H9V33h2v-8h5zm32 0h4v5h2v8h2v14h-2v3h-5v-5h-4z',ink),
    rect(11,35,3,9,c.dark),rect(51,35,3,10,c.dark),
    path('M22 11h19v2h5v4h3v6h2v30h-2v4h-4v2H18v-2h-4v-5h-1V25h2v-7h3v-4h4z',ink),
    path('M23 14h17v2h4v3h2v5h2v28h-2v3H19v-2h-3V26h2v-7h3v-3h2z',c.mid),
    path('M40 16h4v3h2v6h2v27h-2v3h-5V28h-2z',c.dark),
    path('M22 17h12v2H23v3h-3v6h-2v-8h4z',c.light),
    path('M18 32h3v3h20v-3h3v5h-3v2H21v-2h-3z',c.deep),
    badge(mark,24,18,0.9),
    doublePocket ? pocket(18,12)+pocket(33,12) : pocket(22,20)
  ].join('');
}

function bottle(c, mark, handle) {
  return [
    handle ? path('M41 23h9v2h5v4h2v10h-2v4h-4v2h-9v-6h7v-2h2v-6h-2v-2h-8z',ink)
      + path('M45 25h5v2h3v3h2v8h-2v3h-4v1h-6v-2h6v-2h3v-9h-3v-2h-4z',c.light) : '',
    path('M23 3h16v2h2v10h-3v4h2v3h4v5h2v27h-2v5h-4v2H20v-2h-4v-5h-1V28h2v-6h4v-3h2v-4h-3V6h3z',ink),
    rect(23,6,15,7,c.deep),rect(23,6,15,2,c.light),
    rect(25,9,2,3,c.mid),rect(31,9,2,3,c.mid),rect(36,9,2,3,c.mid),
    rect(25,15,11,5,metal),rect(25,16,11,1,metalLight),
    path('M25 20h11v3h4v4h3v27h-2v3H20v-3h-2V29h2v-5h5z',c.mid),
    path('M37 24h3v4h3v26h-2v3h-5v-3h2z',c.dark),
    rect(20,29,3,22,c.light),rect(23,25,6,2,c.light),rect(23,55,12,2,c.light),
    badge(mark,23,33)
  ].join('');
}

function wallet(c, mark, strap) {
  return [
    strap ? path('M42 24v-5h3v-5h4v-4h8v3h3v9h-3v5h-4v3h-7v-5h6v-3h3v-4h1v-3h-5v3h-3v6z',ink)
      + path('M45 22v-4h2v-4h4v-2h5v2h2v7h-2v4h-4v3h-5v-2h5v-3h3v-3h1v-5h-6v3h-3v4z',ochre) : '',
    path('M12 20h31v2h5v3h3v4h3v19h-2v4h-4v2H13v-2H9v-3H7V27h2v-4h3z',ink),
    path('M13 23h29v2h4v2H14v2h-4v-3h3z',c.dark),
    rect(15,25,27,2,cream),
    path('M14 28h33v2h4v17h-2v4H14v-2h-4V32h4z',c.mid),
    path('M15 30h27v2H15v15h-3V32h3z',c.light),
    rect(15,48,29,2,c.dark),
    path('M44 33h11v12H44v-2h-3v-8h3z',ink),
    rect(44,35,9,8,c.dark),rect(45,37,3,3,honey),
    badge(mark,21,31)
  ].join('');
}

function scarf(c, mark, fringes) {
  return [
    // The rear tail is darker and ends one row above the longer front tail.
    path('M31 22h14v7h2v8h3v9h2v7H36v-4h-2v-7h-2v-9h-2z',ink),
    path('M34 25h8v7h2v7h3v8h2v3H38v-4h-2v-7h-2z',c.dark),
    path('M18 8h24v2h6v4h3v8h-2v5h-5v3h-8v23h-2v4H15v-3h-2V30h3v-8h-3v-8h2v-4h3z',ink),
    path('M19 11h22v2h5v3h2v5h-2v4h-5v2H25v-2h-8v-4h-2v-5h4z',c.mid),
    path('M20 13h19v2H23v2h-5v-2h2z',c.light),
    path('M45 18h3v4h-3v3h-6v2H26v-3h12v-2h7z',c.dark),
    path('M20 24h8v3h5v25h-2v2H16V31h3z',c.mid),
    rect(17,32,3,19,c.light),rect(29,28,3,22,c.dark),
    rect(17,50,15,2,c.dark),rect(38,46,10,2,c.light),
    fringes ? [16,21,26,31].map((x,i)=>rect(x,55,3,i%2?6:8,ink)+rect(x,56,2,i%2?4:6,c.light)).join('')
      + [37,42,47].map((x,i)=>rect(x,52,3,i%2?6:4,ink)+rect(x,53,2,i%2?4:2,c.mid)).join('') : '',
    badge(mark,18,31,0.88)
  ].join('');
}

function camera(c, mark, strap) {
  return [
    strap ? path('M7 32V21h2v-7h4V9h5V6h27v3h6v4h4v8h2v11h-5V21h-2v-6h-4v-3h-4v-1H21v1h-6v4h-3v7h-1v9z',ink)
      + path('M9 30v-8h2v-7h4v-5h5V8h23v2h6v4h4v7h2v9h-2v-8h-2v-7h-4v-3h-5v-2H20v2h-5v4h-3v7h-1v7z',ochre) : '',
    path('M12 22h10v4h3v-4h3v-3h13v3h3v4h9v2h4v4h2v19h-3v4H9v-3H6V32h2v-4h4z',ink),
    rect(14,24,6,3,metal),rect(30,22,9,4,metalLight),
    path('M12 29h41v2h3v6H9v-5h3z',metal),
    rect(12,30,12,2,metalLight),rect(45,30,7,4,ink),rect(46,31,4,2,cream),
    path('M10 35h44v2h2v12h-2v3H11v-3H9V37h1z',c.mid),
    rect(11,37,3,12,c.light),rect(13,50,38,2,c.dark),
    path('M19 31h10v2h4v4h2v8h-2v4h-4v2H19v-2h-4v-4h-2v-8h2v-4h4z',ink),
    path('M20 34h8v2h3v3h1v5h-3v3h-9v-2h-3v-8h3z',metal),
    path('M21 36h6v2h3v6h-3v2h-6v-2h-2v-6h2z','#29445a'),
    rect(21,38,3,3,'#a6e0eb'),rect(25,42,3,2,'#557b93'),
    badge(mark,37,36,0.9)
  ].join('');
}

function cap(c, mark, pompom) {
  return [
    pompom ? path('M27 2h9v2h4v3h2v7h-3v3h-4v2h-9v-3h-4v-3h-2V7h3V4h4z',ink)
      + path('M28 4h7v2h4v6h-3v3h-7v-2h-5V8h3V6h1z',c.light)
      + rect(34,10,5,3,c.mid) + rect(25,7,3,3,cream) : '',
    path('M27 13h11v2h6v3h5v5h3v7h2v9h3v13h-3v4h-7v2H18v-2h-7v-3H7V39h3v-9h3v-8h4v-5h5v-2h5z',ink),
    path('M28 16h9v2h6v3h4v5h3v6h2v8H12v-9h3v-7h4v-4h5v-2h4z',c.mid),
    path('M25 19h3v2h-4v4h-3v6h-2v8h-5v-7h3v-8h4v-3h4z',c.light),
    path('M38 18h4v3h4v5h3v7h2v6h-5v-8h-2v-7h-4z',c.dark),
    path('M11 39h42v3h2v9h-3v3h-7v1H20v-1h-8v-3H9V42h2z',c.dark),
    rect(12,40,40,2,c.light),
    [13,19,25,31,37,43,49].map(x=>rect(x,44,2,7,c.mid)).join(''),
    badge(mark,25,22)
  ].join('');
}

function notebook(c, mark, spiral) {
  return [
    path('M16 7h31v2h4v3h2v43h-2v3h-4v2H16v-2h-4V11h4z',ink),
    path('M16 12h32v2h2v40h-3v3H16z',cream),
    rect(18,54,29,1,ochre),
    path('M16 7h29v2h4v4h2v36h-4v3H16v2h-4V11h4z',ink),
    path('M17 10h27v2h4v35h-3v2H16V12h1z',c.mid),
    rect(19,11,2,36,c.light),rect(44,13,3,33,c.dark),
    rect(24,43,15,2,c.dark),
    spiral ? [15,23,31,39].map(y=>path(`M12 ${y}h7v5h-8v-1H9v-3h3z`,ink)
      + rect(11,y+1,6,2,metalLight)).join('')
      : rect(14,12,4,37,c.deep) + rect(15,12,1,36,c.dark),
    badge(mark,23,20,1.1)
  ].join('');
}

function pouch(c, mark, loop) {
  return [
    loop ? path('M43 27h4V16h2v-5h4V8h6v3h3v9h-2v6h-4v4h-6v3h-6v-5h6v-3h4v-4h3v-7h-2v2h-2v8h-3v5h-7z',ink)
      + path('M48 26V16h3v-5h4v-1h3v3h2v6h-2v6h-3v3h-5v-2h4v-4h3v-4h1v-5h-4v3h-2v8h-2v3z',ochre) : '',
    path('M15 23h30v2h5v4h2v7h3v10h-2v5h-5v3H14v-2H9v-4H7V37h2v-7h3v-5h3z',ink),
    path('M16 26h28v2h4v4H13v-3h3z',c.dark),
    rect(17,27,27,2,honey),
    [19,23,27,31,35,39].map(x=>rect(x,27,2,1,cream)).join(''),
    path('M13 31h32v2h4v5h3v7h-2v4h-4v2H15v-2h-4v-3H9v-7h2v-6h2z',c.mid),
    path('M47 33h2v6h3v6h-2v4h-5v2H22v-3h22v-2h3z',c.dark),
    rect(13,35,3,11,c.light),rect(16,32,8,2,c.light),
    rect(43,27,5,4,ink),rect(44,28,3,2,honey),rect(46,31,2,4,ochre),
    badge(mark,22,33,0.96)
  ].join('');
}

const drawings = { suitcase, umbrella, backpack, bottle, wallet, scarf, camera, cap, notebook, pouch };

function validItem(kind, index) {
  return Object.prototype.hasOwnProperty.call(drawings, kind) && Number.isInteger(index) && index >= 0 && index < motifs.length;
}

export function itemLabel(kind, index) {
  if (!validItem(kind, index)) return '';
  const [name, withFeature, withoutFeature] = kinds[kind];
  const feature = hasFeature[index] ? withFeature : withoutFeature;
  const trim = trimAreas[kind] && trims[index];
  const trimLabel = trim === 'dots' ? ' 흰 물방울무늬' : trim === 'stripe' ? ' 흰 가로띠' : '';
  return `${feature} ${colors[Math.floor(index / 2)].name}${trimLabel} ${motifNames[motifs[index]]}무늬 ${name}`;
}

export function itemArt(kind, index) {
  if (!validItem(kind, index)) return '';
  const label = itemLabel(kind, index);
  const drawing = drawings[kind](colors[Math.floor(index / 2)], motifs[index], hasFeature[index]);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="${label}" shape-rendering="crispEdges" focusable="false"><title>${label}</title>${drawing}${drawTrim(kind, trims[index])}</svg>`;
}
