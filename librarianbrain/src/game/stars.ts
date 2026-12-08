import starAtlas from "./star-atlas.json" with { type: "json" };

// Data and notices from PLAY THE BOOK's observatory are distributed together.
// See public/stars/observatory-chart-data-LICENSE.txt for projection and credits.
export type SkyPoint = [number, number];
export type SkyStar = [number, number, number];
export type StarLine = [SkyPoint, SkyPoint];

type AtlasFigure = {
  id: string;
  name: string;
  lines: StarLine[];
  stars: SkyStar[];
};

export type StarFigure = AtlasFigure & { x: number; y: number; radius: number };
export type StarWorld = {
  label: string;
  stars: SkyStar[];
  targets: StarFigure[];
  goals: string[];
  start: { x: number; y: number };
};

const atlas = starAtlas as {
  figures: AtlasFigure[];
  charts: { label: string; stars: SkyStar[]; slots: SkyPoint[] }[];
};

export const STAR_SKY = { halfWidth: 1.85, halfHeight: 1.48 } as const;
export const STAR_LENS = {
  radius: 174,
  worldRadius: 0.44,
  aimRadius: 0.11,
  strokeRadius: 0.032,
} as const;
export const STAR_GOAL_COUNT = 7;
export const LEGACY_STAR_GOAL_COUNT = 10;
const STAR_FIELD_COUNT = 30;

// Same room code always reproduces one shared layout and one target order.
function roomRandom(seed: string) {
  let state = 2166136261;
  for (const char of seed.trim().toUpperCase()) {
    state = Math.imul(state ^ char.charCodeAt(0), 16777619) >>> 0;
  }
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function drawDistinct<T>(values: T[], count: number, random: () => number): T[] {
  const deck = values.slice();
  for (let i = 0; i < count; i++) {
    const j = i + Math.floor(random() * (deck.length - i));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck.slice(0, count);
}

function placeFigure(figure: AtlasFigure, [x, y]: SkyPoint): StarFigure {
  const translate = ([a, b]: SkyPoint): SkyPoint => [x + a, y + b];
  return {
    id: figure.id,
    name: figure.name,
    x,
    y,
    radius: Math.max(...figure.stars.map(([a, b]) => Math.hypot(a, b))),
    lines: figure.lines.map(([a, b]) => [translate(a), translate(b)]),
    stars: figure.stars.map(([a, b, mag]) => [x + a, y + b, mag]),
  };
}

export function makeStarWorld(seed: string, goalCount = STAR_GOAL_COUNT): StarWorld {
  const random = roomRandom(seed);
  const chart = atlas.charts[Math.floor(random() * atlas.charts.length)];
  const shuffled = drawDistinct(atlas.figures, atlas.figures.length, random);
  const fullChart = shuffled.map((figure, i) => placeFigure(figure, chart.slots[i]));
  const goals = drawDistinct(fullChart, goalCount, random).map(figure => figure.id);
  // Keep every goal in its original slot. Only non-goal constellations can be removed.
  let targets = fullChart;
  if (goalCount === STAR_GOAL_COUNT) {
    const otherFigures = fullChart.filter(figure => !goals.includes(figure.id));
    const omitted = new Set(drawDistinct(otherFigures, fullChart.length - STAR_FIELD_COUNT, random));
    targets = fullChart.filter(figure => !omitted.has(figure));
  }
  const start = targets.reduce((best, figure) =>
    Math.hypot(figure.x, figure.y) < Math.hypot(best.x, best.y) ? figure : best
  );
  return { label: chart.label, stars: chart.stars, targets, goals, start: { x: start.x, y: start.y } };
}

function distanceToLine(x: number, y: number, [[ax, ay], [bx, by]]: StarLine) {
  const dx = bx - ax;
  const dy = by - ay;
  const fraction = ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy);
  const t = Math.max(0, Math.min(1, fraction));
  return Math.hypot(x - ax - dx * t, y - ay - dy * t);
}

/** Mirrors the observatory’s normal-lens aim. A nearby line precedes a center hit. */
export function pickStarFigure(world: StarWorld, x: number, y: number): StarFigure | null {
  if (!Number.isFinite(x) || !Number.isFinite(y) || Math.abs(x) > STAR_SKY.halfWidth || Math.abs(y) > STAR_SKY.halfHeight) return null;
  let centered: StarFigure | null = null;
  let hit: StarFigure | null = null;
  let nearestCenter: number = STAR_LENS.aimRadius;
  let nearestLine: number = STAR_LENS.strokeRadius;
  for (const figure of world.targets) {
    const distance = Math.hypot(figure.x - x, figure.y - y);
    if (distance <= nearestCenter) {
      centered = figure;
      nearestCenter = distance;
    }
    if (distance > figure.radius + STAR_LENS.strokeRadius) continue;
    for (const line of figure.lines) {
      const gap = distanceToLine(x, y, line);
      if (gap <= nearestLine) {
        hit = figure;
        nearestLine = gap;
      }
    }
  }
  return hit || centered;
}
