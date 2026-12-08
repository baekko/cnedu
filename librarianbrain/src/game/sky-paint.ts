import { STAR_LENS, STAR_SKY, makeStarWorld, pickStarFigure } from "./stars";

type World = ReturnType<typeof makeStarWorld>;
export type SkyPoint = {x: number; y: number};
type Project = (x: number, y: number) => [number, number];
type Context = CanvasRenderingContext2D;
export type StarFlash = { id: string; at: number };
export const STAR_FLASH_MS = 1400;

const TURN = 2 * Math.PI;
const COLORS = [
  ["#f1fbff", "174,223,255"], ["#fff6df", "255,204,149"], ["#d9f9f5", "134,222,211"],
];
const LENS_WIDTH = 390;
const LENS_HEIGHT = 380;

export function panCamera(camera: SkyPoint, dx: number, dy: number) {
  camera.x = Math.max(-STAR_SKY.halfWidth, Math.min(STAR_SKY.halfWidth, camera.x + dx));
  camera.y = Math.max(-STAR_SKY.halfHeight, Math.min(STAR_SKY.halfHeight, camera.y + dy));
}

export function dragCamera(camera: SkyPoint, dx: number, dy: number, displayWidth: number) {
  if (displayWidth <= 0) return;
  const worldPerPixel = STAR_LENS.worldRadius / STAR_LENS.radius * LENS_WIDTH / displayWidth;
  panCamera(camera, -dx * worldPerPixel, -dy * worldPerPixel);
}

export function normalizeAim(camera: SkyPoint): [number, number] {
  return [(camera.x / STAR_SKY.halfWidth + 1) / 2, (camera.y / STAR_SKY.halfHeight + 1) / 2];
}

function disc(c: Context, x: number, y: number, r: number, fill: string | CanvasGradient) {
  c.fillStyle = fill;
  c.beginPath(); c.arc(x, y, r, 0, TURN); c.fill();
}
function rim(c: Context, x: number, y: number, r: number, color: string, width: number) {
  c.strokeStyle = color; c.lineWidth = width;
  c.beginPath(); c.arc(x, y, r, 0, TURN); c.stroke();
}
function star(c: Context, x: number, y: number, size: number, color: number, halo = 0) {
  const [core, rgb] = COLORS[color];
  if (halo > 0) {
    const gradient = c.createRadialGradient(x, y, 0, x, y, halo);
    gradient.addColorStop(0, `rgba(${rgb},.67)`);
    gradient.addColorStop(.28, `rgba(${rgb},.29)`);
    gradient.addColorStop(1, `rgba(${rgb},0)`);
    disc(c, x, y, halo, gradient);
  }
  disc(c, x, y, size, core);
}
function drawSky(
  c: Context, world: World, projected: Project, visible: (x: number, y: number) => boolean,
  cosmos: HTMLImageElement | null, time: number, found: ReadonlySet<string>, overview: boolean,
  flash?: { id: string; strength: number },
) {
  // Match the atlas photograph crop and world anchoring of the original telescope.
  const imageX = STAR_SKY.halfWidth + 1.24 + .03;
  const imageY = STAR_SKY.halfHeight + 1.24 + .03;
  const [left, top] = projected(-imageX, -imageY);
  const [right, bottom] = projected(imageX, imageY);
  if (cosmos) {
    c.globalAlpha = .84;
    c.drawImage(cosmos, 115, 8, 850, 570, left, top, right - left, bottom - top);
  }
  c.globalAlpha = 1;
  if (!overview) {
    const x = LENS_WIDTH / 2, y = LENS_HEIGHT / 2, r = STAR_LENS.radius;
    const vignette = c.createRadialGradient(x, y, r * .48, x, y, r);
    vignette.addColorStop(0, "#09142600"); vignette.addColorStop(1, "#060e1a9c");
    c.fillStyle = vignette; c.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  for (const [ax, ay, magnitude] of world.stars) {
    const [x, y] = projected(ax, ay);
    if (!visible(x, y)) continue;
    const pulse = .5 + .5 * Math.sin(time * 2.15 + ax * 97 + ay * 163);
    const size = Math.max(.43, 1.62 - magnitude * .225);
    c.globalAlpha = .24 + Math.max(0, 6 - magnitude) * .091 + pulse * .13;
    star(c, x, y, size, Math.sin(ax * 59 + ay * 83) > .63 ? 1 : 0, magnitude < 2.65 ? size * 3.85 : 0);
  }
  c.globalAlpha = 1;
  for (const figure of world.targets) {
    const [cx, cy] = projected(figure.x, figure.y);
    const [edge] = projected(figure.x + figure.radius, figure.y);
    // Account for the entire figure when considering intersection with a circular lens.
    if (!overview && Math.hypot(cx - LENS_WIDTH / 2, cy - LENS_HEIGHT / 2) > STAR_LENS.radius + (edge - cx) + 5) continue;
    const recorded = found.has(figure.id);
    c.strokeStyle = recorded ? "#94e4cf" : overview ? "#82b3d779" : "#82b3d75a";
    c.lineWidth = recorded ? 1.7 : 1.05; c.lineCap = "round"; c.beginPath();
    for (const [[ax, ay], [bx, by]] of figure.lines) {
      c.moveTo(...projected(ax, ay)); c.lineTo(...projected(bx, by));
    }
    c.stroke();
    for (const [ax, ay, magnitude] of figure.stars) {
      const [x, y] = projected(ax, ay);
      if (!visible(x, y)) continue;
      const pulse = (.5 + .5 * Math.sin(time * 2.5 + ax * 79 + ay * 103)) ** 2;
      const brightness = Math.max(0, Math.min(1, (6.5 - magnitude) / 6.5));
      const tint = recorded ? 2 : Math.cos(ax * 83 - ay * 32) > .52 ? 1 : 0;
      c.globalAlpha = .75 + brightness * .12 + pulse * .13;
      // The smaller dots on a full chart keep neighboring faint stars discernible.
      const size = overview ? .74 : 1;
      star(c, x, y, size * (1.05 + .65 * brightness + pulse * .28), tint, size * (4 + brightness * 2 + pulse * 1.85));
      if (brightness > .4 && pulse > .46) {
        const gleam = size * (2.6 + pulse * 2.4);
        c.strokeStyle = `rgba(${COLORS[tint][1]},${.26 + pulse * .23})`;
        c.lineWidth = .62; c.beginPath();
        c.moveTo(x - gleam * .63, y); c.lineTo(x + gleam * .63, y);
        c.moveTo(x, y - gleam); c.lineTo(x, y + gleam); c.stroke();
      }
    }
    c.globalAlpha = 1;
    if (flash?.id === figure.id) {
      // Light the observed constellation itself, including when the reticle is on a line.
      const glow = flash.strength;
      c.save();
      c.globalAlpha = glow;
      c.shadowColor = "#ffce61"; c.shadowBlur = 14;
      c.strokeStyle = "#ffedaa"; c.lineWidth = 3.5; c.beginPath();
      for (const [a, b] of figure.lines) {
        c.moveTo(...projected(...a)); c.lineTo(...projected(...b));
      }
      c.stroke();
      c.fillStyle = "#fffbe0";
      for (const [ax, ay] of figure.stars) {
        const [x, y] = projected(ax, ay);
        if (!visible(x, y)) continue;
        const r = 7 + glow * 4;
        c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + 2, y - 2);
        c.lineTo(x + r * .8, y); c.lineTo(x + 2, y + 2); c.lineTo(x, y + r);
        c.lineTo(x - 2, y + 2); c.lineTo(x - r * .8, y); c.lineTo(x - 2, y - 2);
        c.closePath(); c.fill();
      }
      c.restore();
    }
  }
  c.fillStyle = "#a3becfb5"; c.font = "600 11px sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
  const {halfWidth: w, halfHeight: h} = STAR_SKY;
  const compass: [string, number, number][] = [["북", 0, -h + .05], ["동", -w + .05, 0], ["남", 0, h - .05], ["서", w - .05, 0]];
  for (const [label, wx, wy] of compass) {
    const [x, y] = projected(wx, wy);
    c.fillText(label, x, y);
  }
}

export function paintStarMap(
  canvas: HTMLCanvasElement, world: World, camera: SkyPoint, overview: boolean, found: ReadonlySet<string>,
  locked: boolean, time: number, cosmos: HTMLImageElement | null, flash?: { id: string; strength: number },
) {
  const c = canvas.getContext("2d");
  if (!c || canvas.width < 2 || canvas.height < 2) return;
  const width = overview ? 760 : LENS_WIDTH;
  const height = overview ? 608 : LENS_HEIGHT;
  c.save(); c.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
  if (overview) {
    c.fillStyle = "#081222"; c.fillRect(0, 0, width, height);
    const scale = Math.min((width - 18) / (2 * STAR_SKY.halfWidth), (height - 18) / (2 * STAR_SKY.halfHeight));
    const project: Project = (x, y) => [width / 2 + x * scale, height / 2 + y * scale];
    drawSky(c, world, project, () => true, cosmos, time, found, true);
  } else {
    const x = width / 2, y = height / 2, r = STAR_LENS.radius;
    const metal = c.createLinearGradient(0, 0, width, height);
    metal.addColorStop(0, "#203e43"); metal.addColorStop(1, "#182d39");
    c.fillStyle = metal; c.fillRect(0, 0, width, height);
    disc(c, x, y, r + 11, "#060e1c"); rim(c, x, y, r + 9, "#647574", 1);
    rim(c, x, y, r + 5, "#3e585b", 6); rim(c, x, y, r + 2, locked ? "#da9b99" : "#9daeb0", locked ? 2.1 : .9);
    c.beginPath(); c.arc(x, y, r, 0, TURN); c.clip();
    c.fillStyle = "#081222"; c.fillRect(x - r, y - r, 2 * r, 2 * r);
    const scale = r / STAR_LENS.worldRadius;
    const project: Project = (wx, wy) => [x + (wx - camera.x) * scale, y + (wy - camera.y) * scale];
    drawSky(c, world, project, (px, py) => Math.hypot(px - x, py - y) < r + 5, cosmos, time, found, false, flash);
    const cursor = locked ? "#e8aaa5" : "#c4dce8";
    const aim = !locked && pickStarFigure(world, camera.x, camera.y) ? 15 : 11;
    c.lineWidth = 1.15; c.strokeStyle = cursor; c.beginPath();
    for (let k = 0; k < 4; k++) {
      const angle = (k + .5) * Math.PI / 2;
      c.moveTo(x + aim * Math.cos(angle - .3), y + aim * Math.sin(angle - .3));
      c.arc(x, y, aim, angle - .3, angle + .3);
    }
    c.stroke(); disc(c, x, y, 1.45, cursor);
  }
  c.restore();
}
