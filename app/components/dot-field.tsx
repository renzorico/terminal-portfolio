"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Dots that rearrange themselves into real data from the projects (a BIM
 * model, trees, listings, places, laws, countries, listening time). Scenes
 * are built by scripts/build_hero_scenes.py into public/hero/.
 *
 * Two variants:
 * - "hero" (cover): 12,500 dots cycle through every scene. The canvas covers
 *   the whole hero, the cover's words included, so dots stream across the
 *   sheet; each scene settles in the frame box on the right.
 * - "sheet" (a project sheet): one scene. Its dots wait scattered and pull
 *   into the drawing when the sheet scrolls into view.
 *
 * Canvas 2D, no dependencies. The loop only runs while something moves (a
 * transition or the cursor pushing dots), and autoplay only advances while
 * the hero is on screen and the tab is visible. Under reduced motion scenes
 * switch instantly, nothing autoplays and the cursor does not push dots.
 */

interface SceneMeta {
  id: string;
  title: string;
  caption: string;
  unit: string;
  source: string;
  anchor: string;
  count: number;
  aspect: number;
  /** Part of the scene box to fit to the frame, [x0, y0, x1, y1]; points outside it still draw. */
  view: [number, number, number, number];
  palette: string[];
  legend: string[];
}

interface Scene extends SceneMeta {
  /** Positions as fractions of the scene box: x in [0, extentX], y in [0, extentY]. */
  xs: Float32Array;
  ys: Float32Array;
  colours: Uint8Array;
}

interface Manifest {
  particles: number;
  scenes: SceneMeta[];
}

const QUANT = 65535;
const TRANSITION_MS = 2200;
const MAX_STAGGER_MS = 700;
const AUTOPLAY_MS = 6500;
const PUSH_RADIUS = 90;
/** Share of the gap to its pushed (or resting) offset a dot closes each frame. */
const PUSH_EASE = 0.18;
const PADDING = 20;

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
}

async function loadScene(meta: SceneMeta): Promise<Scene> {
  const response = await fetch(`/hero/${meta.id}.bin`);
  if (!response.ok) throw new Error(`Hero scene ${meta.id} failed to load (${response.status})`);
  const buffer = await response.arrayBuffer();
  const coords = new Uint16Array(buffer, 0, meta.count * 2);
  const colours = new Uint8Array(buffer, meta.count * 4, meta.count);
  const xs = new Float32Array(meta.count);
  const ys = new Float32Array(meta.count);
  for (let index = 0; index < meta.count; index += 1) {
    xs[index] = coords[index * 2] / QUANT;
    ys[index] = coords[index * 2 + 1] / QUANT;
  }
  return { ...meta, xs, ys, colours };
}

interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Where scene point `index` lands inside `box` (canvas CSS pixels). */
function placer(scene: Scene, box: Box) {
  const [x0, y0, x1, y1] = scene.view;
  const extentX = x1 - x0 || 1;
  const extentY = y1 - y0 || 1;
  const scale = Math.min((box.width - PADDING * 2) / extentX, (box.height - PADDING * 2) / extentY);
  const offsetX = box.left + (box.width - extentX * scale) / 2 - x0 * scale;
  const offsetY = box.top + (box.height - extentY * scale) / 2 - y0 * scale;
  return (index: number): [number, number] => [offsetX + scene.xs[index] * scale, offsetY + scene.ys[index] * scale];
}

export default function DotField({
  children,
  sceneIds,
  variant = "hero",
}: {
  children?: ReactNode;
  /** Scenes to load, in order; all of them when left out. */
  sceneIds?: string[];
  variant?: "hero" | "sheet";
}) {
  const isHero = variant === "hero";
  const revealedRef = useRef(isHero);
  const wrapRef = useRef<HTMLElement | null>(null);
  const frameRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [scenes, setScenes] = useState<Scene[]>([]);
  const [active, setActive] = useState(0);
  const [failed, setFailed] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  /** The frame loop calls itself through this ref, so `draw` never closes over a stale copy. */
  const drawRef = useRef<() => void>(() => undefined);

  // Particle state lives in refs: it changes every frame and never re-renders React.
  const engine = useRef({
    particles: 0,
    x: new Float32Array(0),
    y: new Float32Array(0),
    fromX: new Float32Array(0),
    fromY: new Float32Array(0),
    toX: new Float32Array(0),
    toY: new Float32Array(0),
    pushX: new Float32Array(0),
    pushY: new Float32Array(0),
    delay: new Float32Array(0),
    fromColour: new Int16Array(0),
    toColour: new Int16Array(0),
    colourTable: [] as string[],
    start: 0,
    pointer: null as [number, number] | null,
    raf: 0,
    width: 0,
    height: 0,
    frame: { left: 0, top: 0, width: 0, height: 0 } as Box,
    reducedMotion: false,
    visible: true,
  });

  useEffect(() => {
    let cancelled = false;
    fetch("/hero/manifest.json")
      .then((response) => {
        if (!response.ok) throw new Error(`Hero manifest failed to load (${response.status})`);
        return response.json() as Promise<Manifest>;
      })
      .then(async (manifest) => {
        const wanted = sceneIds
          ? sceneIds.flatMap((id) => manifest.scenes.filter((scene) => scene.id === id))
          : manifest.scenes;
        if (wanted.length === 0) throw new Error(`No dot scene matches ${sceneIds?.join(", ")}`);
        const loaded = await Promise.all(wanted.map(loadScene));
        if (cancelled) return;
        const state = engine.current;
        const total = isHero ? manifest.particles : Math.max(...loaded.map((scene) => scene.count));
        state.particles = total;
        for (const key of ["x", "y", "fromX", "fromY", "toX", "toY", "pushX", "pushY", "delay"] as const) {
          state[key] = new Float32Array(total);
        }
        state.fromColour = new Int16Array(total).fill(-1);
        state.toColour = new Int16Array(total).fill(-1);
        state.colourTable = [...new Set(loaded.flatMap((scene) => scene.palette))];
        for (let index = 0; index < total; index += 1) state.delay[index] = Math.random() * MAX_STAGGER_MS;
        setScenes(loaded);
      })
      .catch((error: unknown) => {
        console.error(error);
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [isHero, sceneIds]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    const state = engine.current;
    const now = performance.now();
    const elapsed = state.reducedMotion ? Infinity : now - state.start;
    const ratio = window.devicePixelRatio || 1;
    const size = (state.width < 640 ? 1.7 : 2.1) * ratio;
    let moving = elapsed < TRANSITION_MS + MAX_STAGGER_MS;
    const buckets: number[][] = state.colourTable.map(() => []);

    for (let index = 0; index < state.particles; index += 1) {
      const progress = easeInOutCubic(Math.min(Math.max((elapsed - state.delay[index]) / TRANSITION_MS, 0), 1));
      let x = state.fromX[index] + (state.toX[index] - state.fromX[index]) * progress;
      let y = state.fromY[index] + (state.toY[index] - state.fromY[index]) * progress;

      // The cursor clears a round hole: dots inside it ease out to its rim, then drift back when it moves on.
      let wantX = 0;
      let wantY = 0;
      if (state.pointer && !state.reducedMotion) {
        const dx = x - state.pointer[0];
        const dy = y - state.pointer[1];
        const distance = Math.hypot(dx, dy);
        if (distance < PUSH_RADIUS && distance > 0.01) {
          wantX = (dx / distance) * (PUSH_RADIUS - distance);
          wantY = (dy / distance) * (PUSH_RADIUS - distance);
        }
      }
      state.pushX[index] += (wantX - state.pushX[index]) * PUSH_EASE;
      state.pushY[index] += (wantY - state.pushY[index]) * PUSH_EASE;
      if (Math.abs(state.pushX[index]) + Math.abs(state.pushY[index]) > 0.05) moving = true;
      x += state.pushX[index];
      y += state.pushY[index];
      state.x[index] = x;
      state.y[index] = y;

      const colour = progress < 0.5 ? state.fromColour[index] : state.toColour[index];
      if (colour >= 0) buckets[colour].push(index);
    }

    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
    buckets.forEach((indexes, colour) => {
      if (indexes.length === 0) return;
      context.fillStyle = state.colourTable[colour];
      for (const index of indexes) {
        context.fillRect(state.x[index] * ratio - size / 2, state.y[index] * ratio - size / 2, size, size);
      }
    });

    state.raf = moving || state.pointer ? requestAnimationFrame(() => drawRef.current()) : 0;
  }, []);

  useEffect(() => {
    drawRef.current = draw;
  }, [draw]);

  const wake = useCallback(() => {
    const state = engine.current;
    if (!state.raf) state.raf = requestAnimationFrame(() => drawRef.current());
  }, []);

  /** Send every particle from where it is now to its place in `scene`. */
  const goTo = useCallback(
    (scene: Scene, instant = false) => {
      const state = engine.current;
      if (!state.particles || !state.width) return;
      const place = placer(scene, state.frame);
      for (let index = 0; index < state.particles; index += 1) {
        state.fromX[index] = state.x[index];
        state.fromY[index] = state.y[index];
        state.fromColour[index] = state.toColour[index];
        const shown = index < scene.count;
        // Spare particles fly to a shown dot's place and vanish there, so nothing pops out of nowhere.
        const [x, y] = place(shown ? index : index % scene.count);
        state.toX[index] = x;
        state.toY[index] = y;
        state.toColour[index] = shown ? state.colourTable.indexOf(scene.palette[scene.colours[index]]) : -1;
      }
      state.start = instant ? -Infinity : performance.now();
      wake();
    },
    [wake],
  );

  // Size the canvas to its box, in device pixels; re-place the current scene on resize.
  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    const frame = frameRef.current;
    if (!wrap || !canvas || !frame || scenes.length === 0) return;
    const state = engine.current;
    state.reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setReducedMotion(state.reducedMotion);
    const resize = () => {
      const ratio = window.devicePixelRatio || 1;
      const box = wrap.getBoundingClientRect();
      const target = frame.getBoundingClientRect();
      const { width, height } = box;
      const first = state.width === 0;
      state.width = width;
      state.height = height;
      state.frame = { left: target.left - box.left, top: target.top - box.top, width: target.width, height: target.height };
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      if (first) {
        // Start scattered across the canvas. A sheet shows its dots scattered, in
        // their colours, until it is revealed; the hero draws its first scene now.
        const scene = scenes[0];
        for (let index = 0; index < state.particles; index += 1) {
          state.x[index] = Math.random() * width;
          state.y[index] = Math.random() * height;
          if (!isHero) {
            state.toX[index] = state.x[index];
            state.toY[index] = state.y[index];
            state.toColour[index] =
              index < scene.count ? state.colourTable.indexOf(scene.palette[scene.colours[index]]) : -1;
          }
        }
        if (!isHero) {
          state.start = -Infinity;
          wake();
        }
      }
      if (revealedRef.current) goTo(scenes[active], !first);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(wrap);
    return () => observer.disconnect();
    // Re-running on `active` changes would restart transitions; the scene effect below handles those.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scenes, goTo]);

  // Move to the active scene whenever it changes.
  useEffect(() => {
    if (scenes.length > 0 && engine.current.width && revealedRef.current) goTo(scenes[active]);
  }, [active, scenes, goTo]);

  // A sheet's dots pull into their drawing once the drawing is well into view.
  useEffect(() => {
    if (isHero || scenes.length === 0) return;
    const wrap = wrapRef.current;
    if (!wrap) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        revealedRef.current = true;
        goTo(scenes[0], engine.current.reducedMotion);
        observer.disconnect();
      },
      { threshold: 0.35 },
    );
    observer.observe(wrap);
    return () => observer.disconnect();
  }, [isHero, scenes, goTo]);

  // Autoplay while on screen, the tab is visible and the visitor has not taken over.
  useEffect(() => {
    if (!isHero || scenes.length < 2 || !playing || engine.current.reducedMotion) return;
    const wrap = wrapRef.current;
    const state = engine.current;
    const observer = new IntersectionObserver(([entry]) => {
      state.visible = entry.isIntersecting;
    });
    if (wrap) observer.observe(wrap);
    const timer = window.setInterval(() => {
      if (state.visible && document.visibilityState === "visible" && !state.pointer) {
        setActive((current) => (current + 1) % scenes.length);
      }
    }, AUTOPLAY_MS);
    return () => {
      window.clearInterval(timer);
      observer.disconnect();
    };
  }, [isHero, scenes, playing]);

  useEffect(() => () => cancelAnimationFrame(engine.current.raf), []);

  const scene = scenes[active];
  const pointerHandlers = {
    onPointerMove: (event: React.PointerEvent<HTMLElement>) => {
      if (event.pointerType !== "mouse") return;
      const box = event.currentTarget.getBoundingClientRect();
      engine.current.pointer = [event.clientX - box.left, event.clientY - box.top];
      wake();
    },
    onPointerLeave: () => {
      engine.current.pointer = null;
    },
  };

  if (!isHero) {
    return (
      <figure className="dots">
        <div
          ref={(element) => {
            wrapRef.current = element;
            frameRef.current = element;
          }}
          className="dots__stage"
          {...pointerHandlers}
        >
          <canvas ref={canvasRef} className="hero__canvas" aria-hidden="true" />
          {failed && <p className="hero__fallback">This drawing could not load.</p>}
        </div>
        {scene && (
          <figcaption className="dots__caption">
            <span className="dots__unit">{scene.unit}</span>
            <span className="dots__text">{scene.caption}</span>
            <ul className="hero__legend">
              {scene.legend.map((label, index) => (
                <li key={label}>
                  <span className="hero__swatch" style={{ background: scene.palette[index] }} aria-hidden="true" />
                  {label}
                </li>
              ))}
            </ul>
            <span className="hero__source">Data: {scene.source}</span>
          </figcaption>
        )}
      </figure>
    );
  }

  return (
    <figure
      ref={wrapRef}
      className="hero"
      aria-label="Real data from the projects, drawn as dots"
      {...pointerHandlers}
    >
      <canvas ref={canvasRef} className="hero__canvas" aria-hidden="true" />
      <div className="hero__words">{children}</div>
      <div ref={(element) => { frameRef.current = element; }} className="hero__frame">
        {failed && <p className="hero__fallback">The data drawing could not load. The projects below have it all.</p>}
      </div>

      <div className="hero__panel">
        <div className="hero__scenes" role="tablist" aria-label="Data scenes">
          {scenes.map((item, index) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={index === active}
              className="hero__scene"
              onClick={() => {
                setPlaying(false);
                setActive(index);
              }}
            >
              <span className="hero__scene-number">{String(index + 1).padStart(2, "0")}</span>
              <span className="hero__scene-title">{item.title}</span>
              {index === active && playing && !reducedMotion && (
                <span key={active} className="hero__progress" style={{ animationDuration: `${AUTOPLAY_MS}ms` }} />
              )}
            </button>
          ))}
        </div>

        {scene && (
          <figcaption className="hero__caption" aria-live="polite">
            <p className="hero__unit">{scene.unit}</p>
            <p className="hero__text">{scene.caption}</p>
            <ul className="hero__legend">
              {scene.legend.map((label, index) => (
                <li key={label}>
                  <span className="hero__swatch" style={{ background: scene.palette[index] }} aria-hidden="true" />
                  {label}
                </li>
              ))}
            </ul>
            <p className="hero__source">
              Data: {scene.source}
              {scene.anchor !== "#about" && (
                <>
                  {" · "}
                  <a href={scene.anchor}>See the project</a>
                </>
              )}
            </p>
          </figcaption>
        )}
      </div>
    </figure>
  );
}
