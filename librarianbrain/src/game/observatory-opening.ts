// Opening from PLAY THE BOOK's aquarium/js/observatory-renderer.js, with Doyun.
export const OBSERVATORY_OPENING_MS = 2100;

const WIDTH = 390;
const HEIGHT = 500;
const EYE_X = 199;
const EYE_Y = 398.5;
const SPARKLES = [
  [102.5, 53.5], [187.5, 26.5], [263, 52.5], [149, 83.5], [254, 109], [309, 92],
  [136.5, 120.5], [278.5, 127.5], [214.5, 157], [84, 178.5], [325.5, 188], [118, 221.5],
];

export type ObservatoryOpeningArt = {
  dome: HTMLImageElement;
  doyun: HTMLImageElement;
  layer: HTMLCanvasElement;
};

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("천문대 그림을 불러오지 못했습니다."));
    image.src = src;
  });
}

export async function loadObservatoryOpening(domeUrl: string, doyunUrl: string): Promise<ObservatoryOpeningArt> {
  const [dome, doyun] = await Promise.all([loadImage(domeUrl), loadImage(doyunUrl)]);
  return { dome, doyun, layer: document.createElement("canvas") };
}

function smooth(value: number) {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
}

/** Draw over a freshly painted map or lens. The last frame is fully transparent. */
export function paintObservatoryOpening(
  canvas: HTMLCanvasElement, art: ObservatoryOpeningArt, elapsedMs: number, reducedMotion = false,
) {
  if (elapsedMs >= OBSERVATORY_OPENING_MS || !canvas.width || !canvas.height) return;
  const out = canvas.getContext("2d");
  const c = art.layer.getContext("2d");
  if (!out || !c) return;
  const t = Math.max(0, elapsedMs) / OBSERVATORY_OPENING_MS;
  const travel = reducedMotion ? 0 : smooth((t - .29) / .71);
  const fade = smooth((t - .49) / .51);

  // Both game canvases are shorter than the original portrait stage.
  // Crop the upper dome first and keep Doyun's feet and the eyepiece in view.
  const fit = Math.max(canvas.width / WIDTH, canvas.height / HEIGHT);
  const width = canvas.width / fit;
  const height = canvas.height / fit;
  const left = (WIDTH - width) / 2;
  const top = HEIGHT - height;
  const centerY = height >= HEIGHT - .001 ? 252 : top + height / 2;
  const bufferScale = Math.min(fit, 2);
  const bufferWidth = Math.max(1, Math.round(width * bufferScale));
  const bufferHeight = Math.max(1, Math.round(height * bufferScale));
  if (art.layer.width !== bufferWidth) art.layer.width = bufferWidth;
  if (art.layer.height !== bufferHeight) art.layer.height = bufferHeight;
  const sx = bufferWidth / width;
  const sy = bufferHeight / height;
  c.save();
  c.setTransform(sx, 0, 0, sy, -left * sx, -top * sy);
  c.translate(EYE_X + (WIDTH / 2 - EYE_X) * travel, EYE_Y + (centerY - EYE_Y) * travel);
  c.scale(1 + 3.15 * travel, 1 + 3.15 * travel);
  c.translate(-EYE_X, -EYE_Y);
  c.drawImage(art.dome, 0, 0, WIDTH, HEIGHT);

  // The profile pupil in Doyun's 256px frame is (158,96), with foot line y=245.
  const size = 104;
  const scale = size / 256;
  const x = EYE_X - 9 - (158 - 128) * scale;
  const foot = EYE_Y + 2 + (245 - 96) * scale;
  c.fillStyle = "#3c2a3175";
  c.beginPath(); c.ellipse(x + 2, foot + 1, 19, 4.25, 0, 0, Math.PI * 2); c.fill();
  const frame = t < .25 ? 1 : 3;
  c.drawImage(art.doyun, frame * 256, 0, 256, 256, x - size / 2, foot - 245 * scale, size, size);
  c.fillStyle = "#f1f5ff";
  const seconds = reducedMotion ? 0 : t * 2.1;
  SPARKLES.forEach(([px, py], i) => {
    c.globalAlpha = .23 + .48 * (.5 + .5 * Math.sin(seconds * 2.1 + i * 2.39)) ** 3;
    c.beginPath(); c.arc(px, py, i % 4 === 0 ? 1.15 : .7, 0, Math.PI * 2); c.fill();
  });
  c.restore();

  // Flatten the room, character and stars before the dissolve so the room
  // never shows through Doyun while the real live star chart appears.
  out.save();
  out.setTransform(1, 0, 0, 1, 0, 0);
  out.globalAlpha = 1 - fade;
  out.drawImage(art.layer, 0, 0, canvas.width, canvas.height);
  out.restore();
}
