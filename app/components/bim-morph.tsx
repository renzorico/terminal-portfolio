"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Where I come from, drawn: 12,500 dots form a six-storey BIM frame, then
 * regroup into its schedule (one stack per element category, same dot per
 * element), then back. It loops only while on screen; under reduced motion
 * it shows the building and lets the buttons switch instantly.
 * Scenes: public/hero/{bim,schedule}.bin, built by scripts/build_hero_scenes.py.
 */

interface SceneMeta {
  id: string;
  count: number;
  view: [number, number, number, number];
  palette: string[];
  legend: string[];
}

interface Scene {
  meta: SceneMeta;
  x: Float32Array;
  y: Float32Array;
  colour: Uint8Array;
}

const QUANT = 65535;
const MORPH_MS = 1800;
const HOLD_MS = 2600;
const MAX_STAGGER_MS = 500;
const PADDING = 12;
const CAPTIONS = [
  "A BIM model: every wall, slab and column is an element",
  "The same model, as data: its sampled points stacked by element type",
];
/** Start loading the scenes when the drawing is this close to the screen. */
const PRELOAD_MARGIN = "600px";

async function loadScene(meta: SceneMeta): Promise<Scene> {
  const response = await fetch(`/hero/${meta.id}.bin`);
  if (!response.ok) throw new Error(`Scene ${meta.id} failed to load (${response.status})`);
  const buffer = await response.arrayBuffer();
  const coords = new Uint16Array(buffer, 0, meta.count * 2);
  const x = new Float32Array(meta.count);
  const y = new Float32Array(meta.count);
  for (let index = 0; index < meta.count; index += 1) {
    x[index] = coords[index * 2] / QUANT;
    y[index] = coords[index * 2 + 1] / QUANT;
  }
  return { meta, x, y, colour: new Uint8Array(buffer, meta.count * 4, meta.count) };
}

function ease(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
}

export default function BimMorph() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [scenes, setScenes] = useState<Scene[]>([]);
  const [stage, setStage] = useState(0);
  const [failed, setFailed] = useState(false);
  const manualRef = useRef<(target: number) => void>(() => undefined);

  const [near, setNear] = useState(false);
  const [announce, setAnnounce] = useState(false);

  // Fetch the ~120 KB of scene data only when the drawing gets near the screen.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setNear(true);
          observer.disconnect();
        }
      },
      { rootMargin: PRELOAD_MARGIN },
    );
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!near) return;
    let cancelled = false;
    fetch("/hero/manifest.json")
      .then((response) => {
        if (!response.ok) throw new Error(`Manifest failed to load (${response.status})`);
        return response.json() as Promise<{ scenes: SceneMeta[] }>;
      })
      .then((manifest) => Promise.all(["bim", "schedule"].map((id) => {
        const meta = manifest.scenes.find((scene) => scene.id === id);
        if (!meta) throw new Error(`Scene ${id} missing from manifest`);
        return loadScene(meta);
      })))
      .then((loaded) => {
        if (!cancelled) setScenes(loaded);
      })
      .catch((error: unknown) => {
        console.error(error);
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [near]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context || scenes.length < 2) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const count = scenes[0].meta.count;
    const delay = Float32Array.from({ length: count }, () => Math.random() * MAX_STAGGER_MS);
    let width = 0;
    let height = 0;
    let frame = 0;
    let visible = false;
    let from = 0;
    let to = 0;
    let start = -Infinity;
    let nextSwitch = 0;
    let timer = 0;

    // Where each scene's points land in the canvas, recomputed on resize.
    const placed = scenes.map(() => ({ x: new Float32Array(count), y: new Float32Array(count) }));
    function place() {
      const ratio = window.devicePixelRatio || 1;
      const box = canvas!.getBoundingClientRect();
      width = box.width;
      height = box.height;
      canvas!.width = Math.round(width * ratio);
      canvas!.height = Math.round(height * ratio);
      context!.setTransform(ratio, 0, 0, ratio, 0, 0);
      scenes.forEach((scene, sceneIndex) => {
        const [x0, y0, x1, y1] = scene.meta.view;
        const scale = Math.min((width - PADDING * 2) / (x1 - x0), (height - PADDING * 2) / (y1 - y0));
        const offsetX = (width - (x1 - x0) * scale) / 2 - x0 * scale;
        const offsetY = (height - (y1 - y0) * scale) / 2 - y0 * scale;
        for (let index = 0; index < count; index += 1) {
          placed[sceneIndex].x[index] = offsetX + scene.x[index] * scale;
          placed[sceneIndex].y[index] = offsetY + scene.y[index] * scale;
        }
      });
    }

    function draw(now: number) {
      if (!reduced && visible && now >= nextSwitch && now - start > MORPH_MS + MAX_STAGGER_MS) {
        from = to;
        to = 1 - to;
        start = now;
        nextSwitch = now + MORPH_MS + MAX_STAGGER_MS + HOLD_MS;
        setStage(to);
      }
      context!.clearRect(0, 0, width, height);
      const palette = scenes[0].meta.palette;
      const size = width < 400 ? 1.4 : 1.8;
      for (let colour = 0; colour < palette.length; colour += 1) {
        context!.fillStyle = palette[colour];
        for (let index = 0; index < count; index += 1) {
          if (scenes[0].colour[index] !== colour) continue;
          const progress = ease(Math.min(Math.max((now - start - delay[index]) / MORPH_MS, 0), 1));
          const x = placed[from].x[index] + (placed[to].x[index] - placed[from].x[index]) * progress;
          const y = placed[from].y[index] + (placed[to].y[index] - placed[from].y[index]) * progress;
          context!.fillRect(x - size / 2, y - size / 2, size, size);
        }
      }
      // Redraw only while dots move; between morphs, sleep until the next switch.
      const moving = now - start < MORPH_MS + MAX_STAGGER_MS;
      frame = visible && moving ? requestAnimationFrame(draw) : 0;
      if (visible && !moving && !reduced) {
        window.clearTimeout(timer);
        timer = window.setTimeout(() => {
          frame = requestAnimationFrame(draw);
        }, Math.max(0, nextSwitch - now));
      }
    }

    // One scheduler: a click clears any pending timer and frame before starting its own morph.
    manualRef.current = (target: number) => {
      if (target === to) return;
      window.clearTimeout(timer);
      cancelAnimationFrame(frame);
      from = to;
      to = target;
      start = reduced ? -Infinity : performance.now();
      nextSwitch = performance.now() + MORPH_MS + MAX_STAGGER_MS + HOLD_MS * 2;
      setStage(target);
      frame = requestAnimationFrame(draw);
    };

    place();
    const resize = new ResizeObserver(() => {
      place();
      if (!frame) frame = requestAnimationFrame(draw);
    });
    resize.observe(canvas);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible) window.clearTimeout(timer);
      if (visible && !frame) {
        nextSwitch = performance.now() + HOLD_MS;
        frame = requestAnimationFrame(draw);
      }
    });
    observer.observe(canvas);
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      resize.disconnect();
      observer.disconnect();
    };
  }, [scenes]);

  return (
    <figure className="morph">
      <canvas ref={canvasRef} className="morph__canvas" role="img" aria-label={CAPTIONS[stage]} />
      {failed && <p className="morph__fallback">This drawing could not load.</p>}
      <figcaption className="morph__caption">
        {/* Announced only after a visitor switches, so autoplay doesn't keep talking to screen readers. */}
        <span className="morph__text" aria-live={announce ? "polite" : "off"}>
          {CAPTIONS[stage]}
        </span>
        <span className="morph__switch">
          {["Building", "Data"].map((label, index) => (
            <button
              key={label}
              type="button"
              aria-pressed={stage === index}
              onClick={() => {
                setAnnounce(true);
                manualRef.current(index);
              }}
            >
              {label}
            </button>
          ))}
        </span>
      </figcaption>
    </figure>
  );
}
