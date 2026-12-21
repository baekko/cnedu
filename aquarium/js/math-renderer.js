import {FieldRenderer, box, text} from './field-renderer.js?v245';
import {beginScene} from './layout.js';
import {drawExplorer} from './heroes.js?v=155';
import {mathRotationAngle} from './math-core.js';
import {mathProblems} from './math-plans.js';

const geometry = new WeakMap();
const baseElevation = Math.PI / 6;
const horizontalUnit = 24;
const baseRise = 28;
const verticalUnit = baseRise / Math.cos(baseElevation);
const outlineWidth = 1.45;
const faceCorners = {
  xp: [[1,0,0],[1,1,0],[1,1,1],[1,0,1]],
  xn: [[0,0,0],[0,1,0],[0,1,1],[0,0,1]],
  yp: [[0,1,0],[1,1,0],[1,1,1],[0,1,1]],
  yn: [[0,0,0],[1,0,0],[1,0,1],[0,0,1]],
  top: [[0,0,1],[1,0,1],[1,1,1],[0,1,1]],
  bottom: [[0,0,0],[1,0,0],[1,1,0],[0,1,0]],
};

function modelGeometry(rows) {
  if (geometry.has(rows)) return geometry.get(rows);
  const height = rows.length, width = rows[0].length;
  const vertices = [], vertexIds = new Map(), cubes = [];
  // The original horizontal view was framed around the full footprint.
  const radius = horizontalUnit * Math.SQRT2 * Math.hypot(width / 2, height / 2);
  const maxY = radius / 2;
  let minY = -maxY;
  function vertex(x, y, z) {
    const key = x + ',' + y + ',' + z;
    if (vertexIds.has(key)) return vertexIds.get(key);
    const dx = x - width / 2, dy = y - height / 2;
    const r = horizontalUnit * Math.SQRT2 * Math.hypot(dx, dy);
    minY = Math.min(minY, -r / 2 - baseRise * z);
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
        if (z === 0) exposed.bottom = face(x,y,z,'bottom');
        cubes.push({x,y,z,exposed});
      }
    }
  }

  // The camera can pass under the model, so sort for both vertical directions.
  const orders = new Map();
  for (const sx of [1,-1]) for (const sy of [1,-1]) for (const sz of [1,-1]) {
    const order = cubes.slice().sort((a,b) => sx*(a.x-b.x) + sy*(a.y-b.y) + sz*(a.z-b.z));
    orders.set(`${sx},${sy},${sz}`, order);
  }
  const centerZ = -(maxY + minY) / (2 * baseRise);
  const uprightExtent = (maxY - minY) / 2;
  let turnRadius = 0;
  for (const {x,y,z} of vertices) {
    const depth = horizontalUnit * Math.SQRT2 * Math.hypot(x,y);
    turnRadius = Math.max(turnRadius, Math.hypot(depth, verticalUnit * (z - centerZ)));
  }
  const model = {vertices, orders, radius, centerZ, uprightExtent, turnRadius};
  geometry.set(rows, model);
  return model;
}

function sideColor(direction, low, high) {
  const a = (1 + direction / Math.SQRT2) / 2;
  return 'rgb(' + low.map((v,i) => Math.round(v+(high[i]-v)*a)).join(',') + ')';
}

function projectedStroke(u, v, framing) {
  const area = Math.abs(u[0]*v[1] - u[1]*v[0]);
  const thickness = area / Math.max(Math.hypot(...u), Math.hypot(...v));
  // Leave the face color visible when its two borders approach each other.
  const thinStroke = Math.min(outlineWidth, thickness * .75);
  return outlineWidth + (thinStroke - outlineWidth) * framing;
}

export function drawMathModel(c, rows, area, selectedLayer, yaw = 0, pitch = 0, framing = 0) {
  const m = modelGeometry(rows), cos = Math.cos(yaw), sin = Math.sin(yaw);
  const frontX = cos+sin, frontY = cos-sin;
  const elevation = baseElevation + pitch;
  const sinElevation = Math.sin(elevation), cosElevation = Math.cos(elevation);
  const depth = horizontalUnit * sinElevation, rise = verticalUnit * cosElevation;
  const viewX = frontX * cosElevation, viewY = frontY * cosElevation;
  const sx = viewX >= 0 ? 1 : -1, sy = viewY >= 0 ? 1 : -1, sz = sinElevation >= 0 ? 1 : -1;
  const xFace = sx > 0 ? 'xp' : 'xn', yFace = sy > 0 ? 'yp' : 'yn';
  const zFace = sz > 0 ? 'top' : 'bottom';
  const alongX = [horizontalUnit * frontY, depth * frontX];
  const alongY = [-horizontalUnit * frontX, depth * frontY];
  const alongZ = [0, -rise];
  const projected = m.vertices.map(({x,y,z}) =>
    [alongX[0]*x+alongY[0]*y, alongX[1]*x+alongY[1]*y+alongZ[1]*(z-m.centerZ)]);
  const strokeX = projectedStroke(alongY, alongZ, framing);
  const strokeY = projectedStroke(alongX, alongZ, framing);
  const strokeZ = projectedStroke(alongX, alongY, framing);
  // Reserve the entire turning circle in vertical mode. The chord bound
  // keeps vertices inside the frame while changing between the two views.
  const extraRoom = 2 * m.turnRadius * Math.abs(Math.sin(pitch / 2));
  const transitionExtent = m.uprightExtent + (m.turnRadius - m.uprightExtent) * framing;
  const yExtent = Math.max(transitionExtent, Math.min(m.turnRadius, m.uprightExtent + extraRoom));
  const scale = Math.min((area.w-4)/(2*m.radius), (area.h-4)/(2*yExtent));
  c.save();
  c.translate(area.x+area.w/2, area.y+area.h/2);
  c.scale(scale,scale);
  c.lineJoin = 'round';
  function paint(corners, fill, strokeWidth) {
    c.beginPath();
    corners.forEach((v,i) => {
      const [x,y] = projected[v];
      if (i === 0) c.moveTo(x,y); else c.lineTo(x,y);
    });
    c.closePath(); c.fillStyle=fill; c.fill();
    if (strokeWidth > 0) {
      c.lineWidth = strokeWidth;
      c.stroke();
    }
  }
  c.strokeStyle='#684722';
  const colorPair = (light, dark) => [sideColor(sx*frontY,light,dark), sideColor(-sy*frontX,light,dark)];
  const upper = colorPair([245,184,93],[209,130,53]);
  const bottom = colorPair([222,164,90],[181,112,56]);
  const highlight = colorPair([153,190,154],[92,143,116]);
  for (const {z,exposed} of m.orders.get(`${sx},${sy},${sz}`)) {
    const selected = z === selectedLayer;
    const [colorX,colorY] = selected ? highlight : z === 0 ? bottom : upper;
    if (Math.abs(viewX)>1e-9 && exposed[xFace]) paint(exposed[xFace], colorX, strokeX);
    if (Math.abs(viewY)>1e-9 && exposed[yFace]) paint(exposed[yFace], colorY, strokeY);
    if (Math.abs(sinElevation)>1e-9 && exposed[zFace]) {
      const fill = selected ? '#d3e8c5' : sz < 0 ? '#c58a48' : z === 0 ? '#edbf7f' : '#ffda89';
      paint(exposed[zFace], fill, strokeZ);
    }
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
      const {yaw, pitch, framing} = game.modelAngles;
      drawMathModel(c, rows, {x:51,y:92,w:288,h:game.hintShown?142:207}, game.demoLayer, yaw, pitch, framing);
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
    drawMathModel(c, mathProblems.get('A02').heights, {x:60,y:15,w:115,h:88}, selectedLayer, mathRotationAngle(time));
    drawExplorer(c, this.images, character, {
      x:32+18*(approach-retreat), y:102, dir:retreat > 0 && phase < 5.8 ? 'left' : 'right',
      moving, walk:.7*(retreat || approach), hammerAge:99,
    });
  }
}
