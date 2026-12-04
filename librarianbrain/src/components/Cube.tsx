"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type Point = [number, number, number];
type Face = { side: number; vertices: number[] };
type Cell = { x: number; y: number; z: number; faces: Face[] };
type Model = ReturnType<typeof buildModel>;

// Opposite pairs are east/west, back/front, and top/bottom.
const normals: Point[] = [[1,0,0], [-1,0,0], [0,1,0], [0,-1,0], [0,0,1], [0,0,-1]];
const corners: Point[][] = [
  [[1,0,0],[1,1,0],[1,1,1],[1,0,1]],
  [[0,0,0],[0,1,0],[0,1,1],[0,0,1]],
  [[0,1,0],[1,1,0],[1,1,1],[0,1,1]],
  [[0,0,0],[1,0,0],[1,0,1],[0,0,1]],
  [[0,0,1],[1,0,1],[1,1,1],[0,1,1]],
  [[0,0,0],[1,0,0],[1,1,0],[0,1,0]],
];
const elevation = Math.PI / 6;
const radiansPerSecond = (2 * Math.PI) / 36;

function buildModel(heights: number[][]) {
  const depth = heights.length;
  const width = heights[0]?.length ?? 0;
  const height = Math.max(0, ...heights.flat());
  const positions: Point[] = [];
  const ids = new Map<number, number>();
  const cells: Cell[] = [];
  let radius = 1;
  let horizontalRadius = 1;

  function vertex(x: number, y: number, z: number) {
    const key = ((z * (depth + 1)) + y) * (width + 1) + x;
    const known = ids.get(key);
    if (known !== undefined) return known;
    const p: Point = [x - width / 2, y - depth / 2, z - height / 2];
    const id = positions.length;
    ids.set(key, id);
    positions.push(p);
    horizontalRadius = Math.max(horizontalRadius, Math.hypot(p[0], p[1]));
    radius = Math.max(radius, Math.hypot(...p));
    return id;
  }

  for (let y = 0; y < depth; y++) {
    for (let x = 0; x < width; x++) {
      for (let z = 0; z < heights[y][x]; z++) {
        const faces: Face[] = [];
        normals.forEach(([dx,dy,dz], side) => {
          const neighborHeight = heights[y + dy]?.[x + dx] ?? 0;
          if (z + dz >= 0 && z + dz < neighborHeight) return;
          const vertices = corners[side].map(([a,b,c]) => vertex(x+a, y+b, z+c));
          faces.push({side, vertices});
        });
        if (faces.length > 0) cells.push({x,y,z,faces});
      }
    }
  }
  // With an orthographic camera, the three axis signs determine a valid
  // back-to-front order for the full grid, including views from underneath.
  const orders: Cell[][] = [];
  for (let octant = 0; octant < 8; octant++) {
    const sx = (octant & 1) ? 1 : -1;
    const sy = (octant & 2) ? 1 : -1;
    const sz = (octant & 4) ? 1 : -1;
    orders.push(cells.slice().sort((a,b) => sx*(a.x-b.x) + sy*(a.y-b.y) + sz*(a.z-b.z)));
  }
  return { positions, orders, radius, horizontalRadius };
}

function sideFill(horizontalNormal: number) {
  const mix = (horizontalNormal + 1) / 2;
  return 'rgb(' + [239 - 43*mix, 177 - 49*mix, 105 - 33*mix].map(Math.round).join(',') + ')';
}

function paint(ctx: CanvasRenderingContext2D, model: Model, projected: Float64Array,
               width: number, height: number, yaw: number, pitch: number) {
  const sin = Math.sin(yaw), cos = Math.cos(yaw);
  const up = Math.sin(pitch), level = Math.cos(pitch);
  const look: Point = [sin*level, cos*level, up];
  const scale = 0.96 * Math.min(width / (2*model.horizontalRadius), height / (2*model.radius));
  const octant = (look[0] > 0 ? 1 : 0) | (look[1] > 0 ? 2 : 0) | (up > 0 ? 4 : 0);
  for (let i = 0; i < model.positions.length; i++) {
    const [x,y,z] = model.positions[i];
    projected[i*2] = width / 2 + scale * (cos*x - sin*y);
    projected[i*2+1] = height / 2 + scale * (up*(sin*x + cos*y) - level*z);
  }
  // Projected area divided by longest side is the face's narrowest altitude.
  // Taper its border before an edge-on face gets thinner than a screen pixel.
  const axisLengths = look.map(v => Math.sqrt(Math.max(0, 1-v*v)));
  const visible = [look[0], -look[0], look[1], -look[1], up, -up];
  const strokes = look.map((v,i) => {
    const longest = Math.max(axisLengths[(i+1)%3], axisLengths[(i+2)%3]);
    const altitude = scale * Math.abs(v) / longest;
    return Math.min(Math.max(0.72, scale * 0.041), altitude * 0.65);
  });
  const colors = [sideFill(cos), sideFill(-cos), sideFill(-sin), sideFill(sin), '#ffdb97', '#bd8757'];
  ctx.clearRect(0,0,width,height);
  ctx.strokeStyle = '#754f36';
  ctx.lineJoin = 'round';
  for (const cell of model.orders[octant]) {
    for (const {side,vertices} of cell.faces) {
      if (visible[side] < 0.000001) continue;
      const [a,b,c,d] = vertices;
      ctx.beginPath();
      ctx.moveTo(projected[a*2], projected[a*2+1]);
      ctx.lineTo(projected[b*2], projected[b*2+1]);
      ctx.lineTo(projected[c*2], projected[c*2+1]);
      ctx.lineTo(projected[d*2], projected[d*2+1]);
      ctx.closePath();
      ctx.fillStyle = colors[side];
      ctx.fill();
      ctx.lineWidth = strokes[Math.floor(side / 2)];
      ctx.stroke();
    }
  }
}

export default function Cube({ heights, allowSwitch = true, verticalAxis }: { heights: number[][]; allowSwitch?: boolean; verticalAxis?: boolean }) {
  // Polling can deliver a fresh array for the same problem. Keep its rotation
  // continuous until a genuinely different matrix arrives.
  const signature = JSON.stringify(heights);
  const model = useMemo(() => buildModel(JSON.parse(signature)), [signature]);
  const canvas = useRef<HTMLCanvasElement>(null);
  const vertical = useRef(false);
  const [isVertical, setVertical] = useState(false);
  useEffect(() => {
    if (verticalAxis !== undefined) vertical.current = verticalAxis;
  }, [verticalAxis]);

  useEffect(() => {
    const element = canvas.current;
    const ctx = element?.getContext('2d');
    if (!element || !ctx) return;
    let width = 0, height = 0;
    let yaw = Math.PI * 0.23, pitch = elevation;
    let frame = 0, last: number | undefined;
    const projected = new Float64Array(model.positions.length * 2);
    function resize() {
      if (!element || !ctx) return;
      const bounds = element.getBoundingClientRect();
      width = bounds.width;
      height = bounds.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      element.width = Math.max(1, Math.round(width*dpr));
      element.height = Math.max(1, Math.round(height*dpr));
      if (width && height) ctx.setTransform(element.width/width, 0, 0, element.height/height, 0, 0);
    }
    function draw(time: number) {
      if (!ctx) return;
      const dt = last === undefined ? 0 : Math.min((time-last)/1000, 0.08);
      last = time;
      if (vertical.current) {
        pitch += radiansPerSecond*dt;
      } else {
        yaw += radiansPerSecond*dt;
        // Return gently to the counting angle if the player switches mid-turn.
        const delta = Math.atan2(Math.sin(elevation-pitch), Math.cos(elevation-pitch));
        pitch += delta * (1-Math.exp(-2.1*dt));
      }
      if (width && height) paint(ctx, model, projected, width, height, yaw, pitch);
      frame = requestAnimationFrame(draw);
    }
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [model]);

  return <div className="cube-view" data-controls={allowSwitch}>
    <style>{`
      .cube-view{width:100%;display:flex;flex-direction:column;align-items:center;gap:.25rem}
      .cube-stage{display:block;width:100%;height:auto;aspect-ratio:1;max-height:52svh;min-width:0;object-fit:fill}
      .cube-view[data-controls=false] .cube-stage{max-height:70svh}
      .cube-view .cube-axis{display:inline-flex;align-items:center;justify-content:center;gap:.6rem;min-height:44px;padding:.4rem .9rem;background:#e8f1ed;color:#194d42;border:1px solid #aac7be;border-radius:999px;font:inherit;font-weight:650;cursor:pointer}
      .cube-axis .cube-track{display:inline-flex;align-items:center;width:30px;height:18px;border-radius:12px;background:#6e8580;padding:2px;box-sizing:border-box}
      .cube-axis .cube-track:before{display:block;content:'';width:14px;height:14px;border-radius:50%;background:white}
      .cube-axis[aria-checked=true] .cube-track{background:#087562}
      .cube-axis[aria-checked=true] .cube-track:before{transform:translateX(12px)}
      .cube-axis:focus-visible{outline:3px solid #087562;outline-offset:3px}
    `}</style>
    <canvas ref={canvas} className="cube-stage" width={450} height={450} role="img" aria-label="빈 공간 없이 바닥부터 쌓은 정육면체 모형이 천천히 회전합니다." />
    {allowSwitch && verticalAxis === undefined && <button type="button" className="cube-axis" role="switch" aria-label="세로 회전" aria-checked={isVertical}
      onClick={() => { vertical.current = !vertical.current; setVertical(vertical.current); }}>
      <span aria-hidden="true" className="cube-track" />{isVertical ? '세로 회전' : '가로 회전'}
    </button>}
  </div>;
}
