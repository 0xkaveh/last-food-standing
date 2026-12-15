"use client";

import { geoArea, geoNaturalEarth1, geoPath, type GeoPermissibleObjects } from "d3-geo";
import type { Feature, FeatureCollection, MultiPolygon, Polygon } from "geojson";
import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import atlas from "world-atlas/countries-50m.json";
import { numericToAlpha } from "@/lib/country-ids";
import { countryMenus, type CountryMenu } from "@/lib/map-foods";
import type { FoodDTO, YouDTO } from "@/lib/types";

const VB_W = 1000;
const VB_H = 520;
const MIN_K = 1;
const MAX_K = 36;
const PIN_ZOOM = 2.6;

type WorldProps = { name?: string };
type MapCountry = {
  code: string;
  name: string;
  d: string;
  centroid: [number, number];
  bounds: [[number, number], [number, number]];
};
type View = { k: number; x: number; y: number };
type VoteState = Pick<YouDTO, "kickId" | "saveId" | "guessId">;

const EMPTY: View = { k: 1, x: 0, y: 0 };

const prepared = prepareMap();

export function WorldMap({
  foods,
  you,
  homeCode,
  onOpen,
}: {
  foods: FoodDTO[];
  you: VoteState;
  homeCode: string | null;
  onOpen: (sheet: { kind: "kick" | "save" | "guess"; foodId: string }) => void;
}) {
  const menus = useMemo(() => countryMenus(foods), [foods]);
  const svgRef = useRef<SVGSVGElement>(null);
  const viewRef = useRef<View>(EMPTY);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const drag = useRef<{ k: number; x: number; y: number; ox: number; oy: number; cx: number; cy: number; moved: boolean } | null>(null);
  const pinch = useRef<{ dist: number; midX: number; midY: number; k: number; x: number; y: number } | null>(null);
  const frame = useRef<number | null>(null);
  const pressedCode = useRef("");
  const [view, setView] = useState<View>(EMPTY);
  const [selected, setSelected] = useState<string | null>(null);
  const [cssWidth, setCssWidth] = useState(900);
  const [dragging, setDragging] = useState(false);

  function commit(next: View) {
    const clamped = clampView(next);
    viewRef.current = clamped;
    setView(clamped);
  }

  function stopMotion() {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
  }

  function flyTo(target: View) {
    stopMotion();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const from = viewRef.current;
    const to = clampView(target);
    if (reduce) {
      commit(to);
      return;
    }
    const started = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - started) / 460);
      const eased = 1 - (1 - t) ** 3;
      commit({
        k: from.k + (to.k - from.k) * eased,
        x: from.x + (to.x - from.x) * eased,
        y: from.y + (to.y - from.y) * eased,
      });
      if (t < 1) frame.current = requestAnimationFrame(tick);
      else frame.current = null;
    };
    frame.current = requestAnimationFrame(tick);
  }

  function zoomAt(vbX: number, vbY: number, nextK: number, smooth: boolean) {
    const current = viewRef.current;
    const k = clamp(nextK, MIN_K, MAX_K);
    const worldX = (vbX - current.x) / current.k;
    const worldY = (vbY - current.y) / current.k;
    const next = { k, x: vbX - k * worldX, y: vbY - k * worldY };
    if (smooth) flyTo(next);
    else {
      stopMotion();
      commit(next);
    }
  }

  function focusCountry(code: string) {
    const country = prepared.byCode.get(code);
    if (!country) return;
    setSelected(code);
    const [[x0, y0], [x1, y1]] = country.bounds;
    const width = Math.max(18, x1 - x0);
    const height = Math.max(18, y1 - y0);
    let k = Math.min(VB_W / (width * 1.55), VB_H / (height * 1.55));
    k = clamp(Math.max(k, 3.1), MIN_K, MAX_K);
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2;
    flyTo({ k, x: VB_W / 2 - k * cx, y: VB_H / 2 - k * cy });
  }

  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const point = clientToViewBox(el, event.clientX, event.clientY);
      const factor = Math.exp(-event.deltaY * 0.0016);
      zoomAt(point.x, point.y, viewRef.current.k * factor, false);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    const observer = new ResizeObserver(() => setCssWidth(el.clientWidth || 900));
    observer.observe(el);
    return () => {
      el.removeEventListener("wheel", onWheel);
      observer.disconnect();
      stopMotion();
    };
    // zoomAt reads the latest view through a ref.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function beginPinch() {
    const pts = [...pointers.current.values()];
    if (pts.length < 2) return null;
    const [a, b] = pts;
    const current = viewRef.current;
    return {
      dist: Math.hypot(a.x - b.x, a.y - b.y) || 1,
      midX: (a.x + b.x) / 2,
      midY: (a.y + b.y) / 2,
      k: current.k,
      x: current.x,
      y: current.y,
    };
  }

  function onPointerDown(event: ReactPointerEvent<SVGSVGElement>) {
    const el = svgRef.current;
    if (!el) return;
    stopMotion();
    pressedCode.current = codeFromTarget(event.target);
    el.setPointerCapture(event.pointerId);
    const point = clientToViewBox(el, event.clientX, event.clientY);
    pointers.current.set(event.pointerId, point);
    if (pointers.current.size >= 2) {
      pinch.current = beginPinch();
      drag.current = null;
      return;
    }
    const current = viewRef.current;
    drag.current = { ...current, ox: point.x, oy: point.y, cx: event.clientX, cy: event.clientY, moved: false };
  }

  function onPointerMove(event: ReactPointerEvent<SVGSVGElement>) {
    if (!pointers.current.has(event.pointerId)) return;
    const el = svgRef.current;
    if (!el) return;
    pointers.current.set(event.pointerId, clientToViewBox(el, event.clientX, event.clientY));
    if (pointers.current.size >= 2 && pinch.current) {
      const [a, b] = [...pointers.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      const midX = (a.x + b.x) / 2;
      const midY = (a.y + b.y) / 2;
      const start = pinch.current;
      const nextK = clamp(start.k * (dist / start.dist), MIN_K, MAX_K);
      const worldX = (start.midX - start.x) / start.k;
      const worldY = (start.midY - start.y) / start.k;
      setDragging(true);
      commit({ k: nextK, x: midX - nextK * worldX, y: midY - nextK * worldY });
      return;
    }
    const start = drag.current;
    if (!start) return;
    if (Math.hypot(event.clientX - start.cx, event.clientY - start.cy) < 5) return;
    start.moved = true;
    if (start.k <= 1.01) return;
    const point = pointers.current.get(event.pointerId);
    if (!point) return;
    setDragging(true);
    commit({ k: start.k, x: start.x + point.x - start.ox, y: start.y + point.y - start.oy });
  }

  function onPointerUp(event: ReactPointerEvent<SVGSVGElement>) {
    const start = drag.current;
    pointers.current.delete(event.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
    if (pointers.current.size === 0) {
      drag.current = null;
      setDragging(false);
      if (start && !start.moved && Math.hypot(event.clientX - start.cx, event.clientY - start.cy) < 6) {
        const code = pressedCode.current;
        if (code) focusCountry(code);
        else setSelected(null);
      }
      pressedCode.current = "";
    }
  }

  const menu = selected ? menus.get(selected) : undefined;
  const selectedCountry = selected ? prepared.byCode.get(selected) : undefined;
  const px = VB_W / Math.max(280, cssWidth);

  return (
    <>
      <svg
        ref={svgRef}
        className={`map-svg${dragging ? " dragging" : ""}`}
        viewBox={`0 0 ${VB_W} ${VB_H}`}
        role="img"
        aria-label="World map. Zoom in or choose a country to see its dishes."
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <defs>
          <radialGradient id="lfs-ocean" cx="50%" cy="46%" r="68%">
            <stop offset="0%" stopColor="#4a221c" />
            <stop offset="58%" stopColor="#1a0b09" />
            <stop offset="100%" stopColor="#100604" />
          </radialGradient>
        </defs>
        <rect width={VB_W} height={VB_H} fill="#100604" />
        <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
          <path d={prepared.sphere} fill="url(#lfs-ocean)" />
          {prepared.countries.map((country) => {
            if (!country.code) return null;
            const [[x0, y0], [x1, y1]] = country.bounds;
            const width = x1 - x0;
            const height = y1 - y0;
            if (width >= 6 || height >= 6) return null;
            const fingertip = (12 * px) / view.k;
            return (
              <circle
                key={`hit-${country.code}`}
                data-code={country.code}
                cx={country.centroid[0]}
                cy={country.centroid[1]}
                r={Math.max(fingertip, Math.max(width, height) * 0.9)}
                fill="transparent"
                className="map-hit"
              />
            );
          })}
          {prepared.countries.map((country, index) => {
            const countryMenu = country.code ? menus.get(country.code) : undefined;
            const on = selected === country.code;
            return (
              <path
                key={`${country.code}-${country.name}-${index}`}
                d={country.d}
                className={`map-land${countryMenu ? " has-food" : ""}${on ? " selected" : ""}${homeCode && homeCode === country.code ? " home" : ""}`}
                fill={landFill(countryMenu)}
                data-code={country.code || undefined}
                data-testid={country.code ? `map-country-${country.code}` : undefined}
                vectorEffect="non-scaling-stroke"
              >
                <title>{countryMenu ? `${country.name} · ${countryMenu.foods.filter((item) => item.food.alive).length} still standing` : country.name}</title>
              </path>
            );
          })}
          {prepared.countries.map((country) => {
            if (!country.code) return null;
            const countryMenu = menus.get(country.code);
            if (!countryMenu) return null;
            const alive = countryMenu.foods.filter((item) => item.food.alive);
            if (alive.length === 0) return null;
            const [[x0], [x1]] = country.bounds;
            const wide = (x1 - x0) * view.k >= 78;
            if (selected !== country.code && (view.k < PIN_ZOOM || !wide)) return null;
            const limit = selected === country.code || wide ? Math.min(alive.length, 8) : Math.min(alive.length, 4);
            const shown = alive.slice(0, limit);
            const extra = alive.length - shown.length;
            const gap = 24 * px;
            const spots = layout(shown.length + (extra > 0 ? 1 : 0), gap);
            return (
              <g key={`pins-${country.code}`} data-code={country.code} transform={`translate(${country.centroid[0]} ${country.centroid[1]}) scale(${1 / view.k})`} className="map-pins">
                {shown.map((item, index) => (
                  <text key={item.food.id} x={spots[index].x} y={spots[index].y} fontSize={22 * px} textAnchor="middle" dominantBaseline="central">
                    {item.food.emoji}
                    <title>{`${item.food.name} · ${item.place}`}</title>
                  </text>
                ))}
                {extra > 0 && (
                  <text x={spots[shown.length].x} y={spots[shown.length].y} className="map-more" fontSize={12 * px} textAnchor="middle" dominantBaseline="central">
                    +{extra}
                  </text>
                )}
              </g>
            );
          })}
        </g>
      </svg>

      <div className="map-zoom">
        <button type="button" aria-label="Zoom in" data-testid="map-zoom-in" onClick={() => zoomAt(VB_W / 2, VB_H / 2, view.k * 1.6, true)}>
          +
        </button>
        <button type="button" aria-label="Zoom out" data-testid="map-zoom-out" onClick={() => zoomAt(VB_W / 2, VB_H / 2, view.k / 1.6, true)}>
          −
        </button>
        <button type="button" aria-label="Show the whole world" data-testid="map-reset" onClick={() => { setSelected(null); flyTo(EMPTY); }}>
          ⌂
        </button>
      </div>

      {view.k < 1.7 && !selected && <p className="map-hint">Zoom in, or tap a country, to see its dishes</p>}

      {selected && selectedCountry && (
        <CountryPanel
          countryName={menu?.name || selectedCountry.name}
          flag={menu?.flag || ""}
          menu={menu}
          you={you}
          home={homeCode === selected}
          onOpen={onOpen}
          onClose={() => setSelected(null)}
        />
      )}
    </>
  );
}

function CountryPanel({
  countryName,
  flag,
  menu,
  you,
  home,
  onOpen,
  onClose,
}: {
  countryName: string;
  flag: string;
  menu: CountryMenu | undefined;
  you: VoteState;
  home: boolean;
  onOpen: (sheet: { kind: "kick" | "save" | "guess"; foodId: string }) => void;
  onClose: () => void;
}) {
  const foods = menu?.foods ?? [];
  const alive = foods.filter((item) => item.food.alive).length;
  const gone = foods.length - alive;
  const summary = foods.length === 0
    ? "No dish from here is on the menu."
    : alive && gone
      ? `${alive} still standing · ${gone} gone`
      : alive
        ? `${alive} still standing`
        : `All ${gone} gone`;
  return (
    <aside className="map-panel" data-testid="map-panel">
      <div className="map-panel-head">
        <div>
          <p className="kicker">{home ? "Your country" : "On the menu"}</p>
          <h3>
            {flag} {countryName}
          </h3>
          <p>{summary}</p>
        </div>
        <button type="button" className="map-close" onClick={onClose} aria-label="Close country">
          ×
        </button>
      </div>
      <div className="map-foods">
        {foods.map((item) => {
          const food = item.food;
          const showPlace = item.place !== countryName;
          return (
            <div key={food.id} className={`map-food${food.alive ? "" : " gone"}`} data-testid={`map-food-${food.id}`}>
              <div className="map-food-emoji" aria-hidden>
                {food.emoji}
              </div>
              <div>
                <strong>{food.name}</strong>
                <span>
                  {showPlace ? item.place : food.alive ? "Still standing" : `Left on day ${food.eliminatedDay}`}
                  {food.contested ? ` ${food.origins.map((origin) => origin.flag).join("")}` : ""}
                  {!food.alive && showPlace ? ` · left on day ${food.eliminatedDay}` : ""}
                </span>
              </div>
              {food.alive && (
                <div className="map-actions">
                  <button type="button" className="btn kick" disabled={Boolean(you.kickId)} onClick={() => onOpen({ kind: "kick", foodId: food.id })}>
                    {you.kickId === food.id ? "Your kick" : "Kick"}
                  </button>
                  <button type="button" className="btn save" disabled={Boolean(you.saveId) || you.kickId === food.id} onClick={() => onOpen({ kind: "save", foodId: food.id })}>
                    {you.saveId === food.id ? "Your save" : "Save"}
                  </button>
                  <button type="button" className="btn guess" disabled={Boolean(you.guessId)} onClick={() => onOpen({ kind: "guess", foodId: food.id })}>
                    {you.guessId === food.id ? "Your guess" : "Guess"}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </aside>
  );
}

function prepareMap(): { sphere: string; countries: MapCountry[]; byCode: Map<string, MapCountry> } {
  const topology = atlas as unknown as Topology<{ countries: GeometryCollection<WorldProps> }>;
  const collection = feature(topology, topology.objects.countries) as unknown as FeatureCollection<Polygon | MultiPolygon, WorldProps>;
  const projection = geoNaturalEarth1();
  const path = geoPath(projection);
  projection.fitExtent(
    [
      [8, 8],
      [VB_W - 8, VB_H - 8],
    ],
    { type: "Sphere" },
  );
  const sphere = path({ type: "Sphere" } as GeoPermissibleObjects) || "";
  const countries: MapCountry[] = [];
  for (const shape of collection.features) {
    const drawn = path(shape);
    if (!drawn) continue;
    const id = shape.id == null ? "" : String(Number(shape.id));
    const code = numericToAlpha[id] || "";
    const named = shape.properties?.name || "Unknown";
    const anchor = largestPolygon(shape);
    const centroid = pointOr(path.centroid(anchor) as [number, number], path.centroid(shape) as [number, number]);
    const bounds = path.bounds(anchor) as [[number, number], [number, number]];
    countries.push({
      code,
      name: named,
      d: drawn,
      centroid,
      bounds,
    });
  }
  return { sphere, countries, byCode: new Map(countries.filter((country) => country.code).map((country) => [country.code, country])) };
}

function largestPolygon(shape: Feature<Polygon | MultiPolygon, WorldProps>): GeoPermissibleObjects {
  const geometry = shape.geometry;
  if (!geometry || geometry.type === "Polygon") return shape;
  let best = geometry.coordinates[0];
  let bestArea = -1;
  for (const polygon of geometry.coordinates) {
    const area = geoArea({ type: "Polygon", coordinates: polygon });
    if (area > bestArea) {
      bestArea = area;
      best = polygon;
    }
  }
  return { type: "Polygon", coordinates: best };
}

function landFill(menu: CountryMenu | undefined): string {
  if (!menu) return "#5c342c";
  const alive = menu.foods.filter((item) => item.food.alive).length;
  if (alive === 0) return "#3a221c";
  return mix("#c4492c", "#ffc14d", Math.min(1, (alive - 1) / 5));
}

function mix(from: string, to: string, t: number): string {
  const channel = (hex: string, offset: number) => Number.parseInt(hex.slice(offset, offset + 2), 16);
  const parts = [1, 3, 5].map((offset) => Math.round(channel(from, offset) + (channel(to, offset) - channel(from, offset)) * t));
  return `#${parts.map((part) => part.toString(16).padStart(2, "0")).join("")}`;
}

function layout(count: number, gap: number): { x: number; y: number }[] {
  const cols = count <= 1 ? 1 : count <= 4 ? 2 : count <= 6 ? 3 : 4;
  const rows = Math.ceil(count / cols);
  const spots: { x: number; y: number }[] = [];
  for (let index = 0; index < count; index += 1) {
    const row = Math.floor(index / cols);
    const rowCount = row === rows - 1 ? count - row * cols : cols;
    const col = index % cols;
    spots.push({ x: (col - (rowCount - 1) / 2) * gap, y: (row - (rows - 1) / 2) * gap });
  }
  return spots;
}

function clampView(view: View): View {
  const k = clamp(view.k, MIN_K, MAX_K);
  if (k <= 1.001) return EMPTY;
  const minX = VB_W * 0.2 - k * VB_W;
  const maxX = VB_W * 0.8;
  const minY = VB_H * 0.2 - k * VB_H;
  const maxY = VB_H * 0.8;
  return { k, x: clamp(view.x, minX, maxX), y: clamp(view.y, minY, maxY) };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function pointOr(point: [number, number], fallback: [number, number]): [number, number] {
  return point.every(Number.isFinite) ? point : fallback;
}

function clientToViewBox(el: SVGSVGElement, clientX: number, clientY: number): { x: number; y: number } {
  const rect = el.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / Math.max(1, rect.width)) * VB_W,
    y: ((clientY - rect.top) / Math.max(1, rect.height)) * VB_H,
  };
}

function codeFromTarget(target: EventTarget | null): string {
  if (!(target instanceof Element)) return "";
  return target.closest("[data-code]")?.getAttribute("data-code") || "";
}
