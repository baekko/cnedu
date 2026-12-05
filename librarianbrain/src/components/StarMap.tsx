"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { PointerEvent } from "react";
import type { ContestState } from "@/game/contract";
import { contestTime } from "@/game/client";
import { assetUrl } from "@/game/network";
import { makeStarWorld } from "@/game/stars";
import { dragCamera, normalizeAim, paintStarMap, panCamera } from "@/game/sky-paint";
import "./star-map.css";

type World = ReturnType<typeof makeStarWorld>;
type Figure = World["targets"][number];
type Props = {
  state: ContestState;
  projector?: boolean;
  onRecord?: (x: number, y: number) => void;
  disabled?: boolean;
};

function TargetShape({ figure }: { figure: Figure }) {
  const { lines } = figure;
  if (!lines.length) return null;
  const nodes = new Map(lines.flat().map(p => [p.join(","), p]));
  const points = [...nodes.values()];
  const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
  const minX = Math.min(...xs), minY = Math.min(...ys);
  const maxX = Math.max(...xs), maxY = Math.max(...ys);
  const scale = Math.min(78 / Math.max(maxX - minX, .001), 40 / Math.max(maxY - minY, .001));
  const px = (x: number) => 44 + (x - (maxX + minX) / 2) * scale;
  const py = (y: number) => 25 + (y - (maxY + minY) / 2) * scale;
  return <svg className="star-goal-shape" viewBox="0 0 88 50" role="img" aria-label={figure.name + " 모양"}>
    <g stroke="#6c8f94" strokeWidth="1.45" strokeLinecap="round">
      {lines.map(([[x1, y1], [x2, y2]], i) => <line key={i} x1={px(x1)} y1={py(y1)} x2={px(x2)} y2={py(y2)} />)}
    </g>
    <g fill="#436d73">{points.map(([x, y]) => <circle key={x + "," + y} cx={px(x)} cy={py(y)} r="1.8" />)}</g>
  </svg>;
}

const directions = {
  ArrowUp: { x: 0, y: -1, label: "위로 이동" },
  ArrowLeft: { x: -1, y: 0, label: "왼쪽으로 이동" },
  ArrowDown: { x: 0, y: 1, label: "아래로 이동" },
  ArrowRight: { x: 1, y: 0, label: "오른쪽으로 이동" },
} as const;
type Direction = keyof typeof directions;

function SkyView({ state, projector = false, onRecord, disabled = false }: Props) {
  const seed = state.race!.seed;
  const world = useMemo(() => makeStarWorld(seed), [seed]);
  const step = state.me?.starFound ?? 0;
  const goals = state.race!.targets;
  const finished = step >= goals.length;
  const target = world.targets.find(f => f.id === goals[step]);
  const found = useMemo(() => new Set(world.goals.slice(0, projector ? 0 : step)), [world, step, projector]);
  const retryAt = state.me?.starRetryAt ?? null;
  const [, tick] = useState(0);
  const lockSeconds = retryAt ? Math.max(0, Math.ceil((retryAt - contestTime(state)) / 1000)) : 0;
  const frozen = projector || finished || disabled || lockSeconds > 0 || state.phase !== "race";

  const canvas = useRef<HTMLCanvasElement>(null);
  const camera = useRef({ ...world.start });
  const pointer = useRef<{ id: number; x: number; y: number } | null>(null);
  const keys = useRef(new Set<Direction>());
  const held = useRef<{ key: Direction; at: number } | null>(null);
  const scene = useRef({ frozen, lock: lockSeconds > 0, found });
  scene.current = { frozen, lock: lockSeconds > 0, found };

  useEffect(() => {
    if (!retryAt || retryAt <= contestTime(state)) return;
    const timer = window.setInterval(() => {
      tick(i => i + 1);
      if (contestTime(state) >= retryAt) window.clearInterval(timer);
    }, 160);
    return () => window.clearInterval(timer);
  }, [retryAt, state]);

  useEffect(() => {
    if (!frozen) return;
    keys.current.clear();
    pointer.current = null;
    held.current = null;
  }, [frozen]);

  useEffect(() => {
    const dom = canvas.current;
    if (!dom) return;
    let frame = 0, lastTick = 0, lastDraw = -Infinity;
    const texture = new Image();
    let bg: HTMLImageElement | null = null;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const fit = () => {
      const box = dom.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.max(1, Math.round(box.width * dpr)), h = Math.max(1, Math.round(box.height * dpr));
      if (dom.width !== w || dom.height !== h) { dom.width = w; dom.height = h; }
      lastDraw = -Infinity;
    };
    const resize = new ResizeObserver(fit);
    resize.observe(dom); fit();
    texture.onload = () => { bg = texture; lastDraw = -Infinity; };
    texture.src = assetUrl("/stars/cosmos.webp");
    const animate = (now: number) => {
      frame = requestAnimationFrame(animate);
      if (document.hidden) { lastTick = 0; return; }
      const dt = lastTick ? Math.min(.06, (now - lastTick) / 1000) : 0;
      lastTick = now;
      let dx = 0, dy = 0;
      if (!scene.current.frozen) {
        for (const dir of keys.current) {
          dx += directions[dir].x; dy += directions[dir].y;
        }
        if (held.current) {
          dx += directions[held.current.key].x; dy += directions[held.current.key].y;
        }
        if (dx || dy) {
          const distance = dt * 1.04 / Math.hypot(dx, dy);
          panCamera(camera.current, dx * distance, dy * distance);
        }
      }
      const period = projector ? (reduced.matches ? 500 : 100) : 1000 / 30;
      if (now - lastDraw >= period) {
        paintStarMap(dom, world, camera.current, projector, scene.current.found, scene.current.lock,
          reduced.matches ? 0 : now / 1000, bg);
        lastDraw = now;
      }
    };
    frame = requestAnimationFrame(animate);
    const resetInputs = () => { keys.current.clear(); held.current = null; pointer.current = null; };
    window.addEventListener("blur", resetInputs);
    return () => {
      window.removeEventListener("blur", resetInputs);
      cancelAnimationFrame(frame); resize.disconnect(); texture.onload = null; resetInputs();
    };
  }, [projector, world]);

  function beginPan(e: PointerEvent<HTMLCanvasElement>) {
    if (frozen || !e.isPrimary || e.button !== 0) return;
    pointer.current = {id: e.pointerId, x: e.clientX, y: e.clientY};
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function movePan(e: PointerEvent<HTMLCanvasElement>) {
    if (frozen || !pointer.current || e.pointerId !== pointer.current.id) return;
    dragCamera(camera.current, e.clientX - pointer.current.x, e.clientY - pointer.current.y, e.currentTarget.getBoundingClientRect().width);
    pointer.current = {id: e.pointerId, x: e.clientX, y: e.clientY};
  }
  const endPan = () => { pointer.current = null; };
  function record() { if (!frozen && onRecord) onRecord(...normalizeAim(camera.current)); }
  function nudge(key: Direction, duration = .11) {
    if (!frozen) panCamera(camera.current, directions[key].x * duration * 1.04, directions[key].y * duration * 1.04);
  }
  function stopDirection(key: Direction) {
    if (!held.current || held.current.key !== key) return;
    const elapsed = (performance.now() - held.current.at) / 1000;
    if (elapsed < .10) nudge(key, .10 - elapsed);
    held.current = null;
  }
  if (projector) return <div className="sky-overview">
    <canvas ref={canvas} role="img" aria-label="40개 별자리 전체 지도" width="760" height="608" />
  </div>;

  return <section className="star-game" aria-label="망원경으로 별자리 찾기">
    <div className="star-goal" aria-live="polite">
      <div><span>목표 별자리</span><strong>{target?.name || "관측 완료"}</strong></div>
      {target && <TargetShape figure={target} />}
      <span className="star-score">관측 <b>{step}</b> / {goals.length}</span>
    </div>
    <canvas ref={canvas} className="star-lens" role="group" tabIndex={0} width="390" height="380"
      aria-label="망원경 시야. 화면을 밀거나 방향키로 조준한 뒤 기록하세요."
      onPointerDown={beginPan} onPointerMove={movePan} onPointerUp={endPan}
      onPointerCancel={endPan} onLostPointerCapture={endPan}
      onKeyDown={e => {
        if (frozen) return;
        if (e.key in directions) { e.preventDefault(); keys.current.add(e.key as Direction); }
        else if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); record(); }
      }}
      onKeyUp={e => { if (e.key in directions) { e.preventDefault(); keys.current.delete(e.key as Direction); } }}
      onBlur={() => keys.current.clear()}
    />
    {finished ? <p className="star-finished" role="status">별자리 10개 관측 완료{state.me?.starRank ? ` · ${state.me.starRank}위` : ""}<br />순위 발표를 기다려 주세요.</p> : <>
      <p className="star-help" aria-live="polite">{lockSeconds ? `잘못 기록했어요. 관측 제한 ${lockSeconds}초` : "별 지도를 움직여 목표를 가운데에 맞추세요."}</p>
      <div className="star-controls">
        <div className="star-directions" aria-label="망원경 방향">
          {(Object.keys(directions) as Direction[]).map(key => <button type="button" key={key} disabled={frozen}
            className={"star-dir star-dir-" + key.slice(5).toLowerCase()} aria-label={directions[key].label}
            onPointerDown={e => {
              if (frozen || !e.isPrimary || e.button !== 0) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              held.current = { key, at: performance.now() };
            }}
            onPointerUp={() => stopDirection(key)} onLostPointerCapture={() => { if (held.current?.key === key) held.current = null; }}
            onPointerCancel={() => { held.current = null; }}
            onClick={e => { if (e.detail === 0) nudge(key); }}><i aria-hidden="true" /></button>)}
        </div>
        <button className="btn star-record" type="button" disabled={frozen || !onRecord} onClick={record}>기록</button>
      </div>
    </>}
  </section>;
}

export default function StarMap(props: Props) {
  if (!props.state.race) return null;
  return <SkyView key={props.state.race.seed} {...props} />;
}
