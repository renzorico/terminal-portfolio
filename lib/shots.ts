import fs from "node:fs";
import path from "node:path";

import { z } from "zod";

/**
 * Screenshots of live projects and the sheet colours derived from them
 * (scripts/capture_shots.py writes both). A sheet whose project has no entry
 * keeps the paper theme.
 */

const THEMES_FILE = path.join(process.cwd(), "content", "shots.json");
const SHOTS_DIR = path.join(process.cwd(), "public", "shots");
const HEX = /^#[0-9a-f]{6}$/i;

const ThemeSchema = z.object({
  ground: z.string().regex(HEX),
  ink: z.string().regex(HEX),
  accent: z.string().regex(HEX),
  /** Optional CSS object-position for the crop, when the interesting part of the capture is not at the top. */
  focus: z.string().regex(/^\d{1,3}% \d{1,3}%$/).optional(),
  /** Optional zoom into the capture around `focus`, to show the work rather than the site's own title. */
  zoom: z.number().min(1).max(3).optional(),
  /** Keys tuned by hand that scripts/capture_shots.py must not overwrite. */
  keep: z.array(z.enum(["accent"])).optional(),
});

export type SheetTheme = z.infer<typeof ThemeSchema>;

export interface ProjectShot {
  src: string;
  theme: SheetTheme;
}

/** Read on each call (it is a static page, so in production that is once per build) so edits show in dev. */
function readThemes(): Record<string, SheetTheme> {
  return fs.existsSync(THEMES_FILE)
    ? z.record(z.string(), ThemeSchema).parse(JSON.parse(fs.readFileSync(THEMES_FILE, "utf8")))
    : {};
}

/** The project's screenshot and colours, or null when it has no capture. */
export function getShot(slug: string): ProjectShot | null {
  const theme = readThemes()[slug];
  if (!theme || !fs.existsSync(path.join(SHOTS_DIR, `${slug}.webp`))) return null;
  return { src: `/shots/${slug}.webp`, theme };
}

function channel(hex: string, start: number): number {
  const value = parseInt(hex.slice(start, start + 2), 16) / 255;
  return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  return 0.2126 * channel(hex, 1) + 0.7152 * channel(hex, 3) + 0.0722 * channel(hex, 5);
}

export function contrastRatio(first: string, second: string): number {
  const [light, dark] = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
}

function saturation(hex: string): number {
  const values = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));
  const max = Math.max(...values);
  return max === 0 ? 0 : (max - Math.min(...values)) / max;
}

/** The accent to draw with: the extracted one when it is vivid and readable, otherwise the fallback pen. */
export function usableAccent(theme: SheetTheme, fallback: string): string {
  if (saturation(theme.accent) >= 0.35 && contrastRatio(theme.accent, theme.ground) >= 3) return theme.accent;
  return contrastRatio(fallback, theme.ground) >= 3 ? fallback : theme.ink;
}
