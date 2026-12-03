import {FieldRenderer, box, text} from './field-renderer.js?v245';
import {beginScene} from './layout.js';
import {drawExplorer} from './heroes.js?v=155';
import {mathProblems} from './math-plans.js';

const geometry = new WeakMap();
const rotationSeconds = 22;
const rotationAngle = time => (time % rotationSeconds) * 2 * Math.PI / rotationSeconds;
const lowElevation = 34 * Math.PI / 180;
const highElevation = 55 * Math.PI / 180;
const verticalUnit = 28 / Math.cos(Math.PI / 6);
const faceCorners = {
  xp: [[1,0,0],[1,1,0],[1,1,1],[1,0,1]],
  xn: [[0,0,0],[0,1,0],[0,1,1],[0,0,1]],
  yp: [[0,1,0],[1,1,0],[1,1,1],[0,1,1]],
  yn: [[0,0,0],[1,0,0],[1,0,1],[0,0,1]],
  top: [[0,0,1],[1,0,1],[1,1,1],[0,1,1]],
};

function modelGeometry(rows) {
  if (geometry.has(rows)) return geometry.get(rows);
  const height = rows.length, width = rows[0].length;
  const vertices = [], vertexIds = new Map(), cubes = [];
  let radius = 0, minY = 0, maxY = 0;
  function vertex(x, y, z) {
    const key = x + ',' + y + ',' + z;
    if (vertexIds.has(key)) return vertexIds.get(key);
    const dx = x - width / 2, dy = y - height / 2;
    const r = 24 * Math.SQRT2 * Math.hypot(dx, dy);
    const h = verticalUnit * z;
    const steepestProjection = Math.max(lowElevation, Math.min(highElevation, Math.atan2(r,h)));
    radius = Math.max(radius, r);
    minY = Math.min(minY, -Math.sin(steepestProjection)*r - Math.cos(steepestProjection)*h);
    maxY = Math.max(maxY, Math.sin(highElevation)*r - Math.cos(highElevation)*h);
    const index = vertices.length;
    vertices.push({x:dx,y:dy,z});
    vertexIds.set(key, index);
    return index;
  }
  function face(x, y, z, side) {
    return faceCorners[side].map(([a,b,c]) => vertex(x+a, y+b, z+c));
  }
  for (let y=0; y<height; y++) {
    for (let x=0; x<width; x++) {
      for (let z=0; z<rows[y][x]; z++) {
        const exposed = {};
        if ((rows[y][x+1] || 0) <= z) exposed.xp = face(x,y,z,'xp');
        if ((rows[y][x-1] || 0) <= z) exposed.xn = face(x,y,z,'xn');
        if ((rows[y+1]?.[x] || 0) <= z) exposed.yp = face(x,y,z,'yp');
        if ((rows[y-1]?.[x] || 0) <= z) exposed.yn = face(x,y,z,'yn');
        if (rows[y][x] === z+1) exposed.top = face(x,y,z,'top');
        cubes.push({x,y,z,exposed});
      }
    }
  }

  // Along a viewing ray, indices along both camera-facing horizontal axes
  // and the vertical axis increase. A fixed order per quadrant therefore
  // resolves occlusion, including hidden supports, across the whole turn.
  const orders = new Map();
  for (const sx of [1,-1]) for (const sy of [1,-1]) {
    const order = cubes.slice().sort((a,b) => sx*(a.x-b.x) + sy*(a.y-b.y) + a.z-b.z);
    orders.set(sx+','+sy, order);
  }
  const model = {vertices, orders, radius, minY, maxY};
  geometry.set(rows, model);
  return model;
}

function sideColor(direction, low, high) {
  const a = (1 + direction / Math.SQRT2) / 2;
  return 'rgb(' + low.map((v,i) => Math.round(v+(high[i]-v)*a)).join(',') + ')';
}

export function drawMathModel(c, rows, area, selectedLayer, angle = 0) {
  const m = modelGeometry(rows), cos = Math.cos(angle), sin = Math.sin(angle);
  const frontX = cos+sin, frontY = cos-sin;
  const elevation = lowElevation + (highElevation-lowElevation) * cos*cos;
  const depth = 24*Math.sin(elevation), rise = verticalUnit*Math.cos(elevation);
  const sx = frontX >= 0 ? 1 : -1, sy = frontY >= 0 ? 1 : -1;
  const xFace = sx > 0 ? 'xp' : 'xn', yFace = sy > 0 ? 'yp' : 'yn';
  // Keep the same scale and pivot through the turn, including the raised view.
  const projected = m.vertices.map(({x,y,z}) =>
    [24*(frontY*x-frontX*y), depth*(frontX*x+frontY*y)-rise*z]);
  const scale = Math.min((area.w-4)/(2*m.radius), (area.h-4)/(m.maxY-m.minY));
  c.save();
  c.translate(area.x+area.w/2, area.y+(area.h-(m.maxY-m.minY)*scale)/2-m.minY*scale);
  c.scale(scale,scale);
  c.lineJoin = 'round';
  function paint(corners, fill) {
    c.beginPath();
    corners.forEach((v,i) => {
      const [x,y] = projected[v];
      if (i === 0) c.moveTo(x,y); else c.lineTo(x,y);
    });
    c.closePath(); c.fillStyle=fill; c.fill(); c.stroke();
  }
  c.strokeStyle='#684722'; c.lineWidth=1.45;
  const colorPair = (light, dark) => [sideColor(sx*frontY,light,dark), sideColor(-sy*frontX,light,dark)];
  const upper = colorPair([245,184,93],[209,130,53]);
  const bottom = colorPair([222,164,90],[181,112,56]);
  const highlight = colorPair([153,190,154],[92,143,116]);
  for (const {z,exposed} of m.orders.get(sx+','+sy)) {
    const selected = z === selectedLayer;
    const [colorX,colorY] = selected ? highlight : z === 0 ? bottom : upper;
    if (Math.abs(frontX)>1e-9 && exposed[xFace]) paint(exposed[xFace], colorX);
    if (Math.abs(frontY)>1e-9 && exposed[yFace]) paint(exposed[yFace], colorY);
    if (exposed.top) paint(exposed.top, selected ? '#d3e8c5' : z === 0 ? '#edbf7f' : '#ffda89');
  }
  c.restore();
}

function drawLayers(c, rows, bounds) {
  const layers = Math.max(...rows.flat());
  const spacing = Math.min(56, (bounds.w - 8) / layers);
  const cell = Math.min(8, (spacing - 6)/rows[0].length, 37/rows.length);
  const start = bounds.x + (bounds.w - layers * spacing)/2;
  box(c, bounds.x, bounds.y, bounds.w, 63, '#f8f5eaff', 6);
  for (let z = 0; z < layers; z++) {
    const middle = start + (z + .5) * spacing;
    text(c, (z+1) + '층', middle, bounds.y + 10, 10, '#315c4d');
    const left = middle - rows[0].length * cell / 2;
    for (let y = 0; y < rows.length; y++) {
      for (let x = 0; x < rows[0].length; x++) {
        const occupied = rows[y][x] > z;
        c.fillStyle = occupied ? '#e9ae55' : '#e3e9df';
        c.strokeStyle = occupied ? '#785a37' : '#aebbac'; c.lineWidth = .7;
        const px = left + x*cell, py = bounds.y + 21 + y*cell;
        c.fillRect(px,py,cell,cell); c.strokeRect(px,py,cell,cell);
      }
    }
  }
}

function image(path) {
  return new Promise((resolve, reject) => {
    const asset = new Image();
    asset.onload = () => resolve(asset);
    asset.onerror = () => reject(Error('수학체험관 그림을 불러오지 못했어요.'));
    asset.src = new URL('../assets/' + path, import.meta.url).href;
  });
}

export async function loadMathAssets(character) {
  const idle = character.id + '-idle.webp';
  const walk = character.id + '-walk.webp';
  const [room, entrance, heroIdle, heroWalk] = await Promise.all([
    image('math/room.webp'), image('math/entrance.webp'), image('hero-v153/' + idle),
    image('hero-v153/' + walk),
  ]);
  return {room, entrance, [idle]: heroIdle, [walk]: heroWalk};
}

export class MathRenderer extends FieldRenderer {
  draw(game, character) { this.drawScene(game, character, true); }

  drawWaiting(game, character) { this.drawScene(game, character, false); }

  drawScene(game, character, showModel) {
    const c = this.c;
    beginScene(c);
    c.clearRect(0,0,390,844);
    c.save(); c.translate(0,170);
    c.beginPath(); c.rect(0,0,390,500); c.clip();
    c.drawImage(this.images.room,0,0,390,500);
    if (showModel) {
      const rows = game.problem.heights;
      drawMathModel(c, rows, {x:51,y:92,w:288,h:game.hintShown?142:207}, game.demoLayer, rotationAngle(game.problemAge));
      if (game.hintShown) drawLayers(c, rows, {x:51,y:238,w:288});
    }
    this.hero(c, game, character);
    this.end(c, game, false);
  }

  briefing(c, character, time = 0) {
    const phase = time % 6;
    const approach = Math.max(0, Math.min(1, (phase - .2) / .7));
    const retreat = Math.max(0, Math.min(1, (phase - 4.9) / .7));
    const moving = (approach > 0 && approach < 1) || (retreat > 0 && retreat < 1);
    const selectedLayer = phase >= 1.2 && phase < 4.6 ? Number(phase >= 2.9) : undefined;
    drawMathModel(c, mathProblems.get('A02').heights, {x:60,y:15,w:115,h:88}, selectedLayer, rotationAngle(time));
    drawExplorer(c, this.images, character, {
      x:32+18*(approach-retreat), y:102, dir:retreat > 0 && phase < 5.8 ? 'left' : 'right',
      moving, walk:.7*(retreat || approach), hammerAge:99,
    });
  }
}
