import { z } from "zod";

/**
 * Single source of truth for a portfolio project entry.
 *
 * Shared by the site (renders entries) and the curator agent (writes entries),
 * so anything the agent produces is validated against the same contract the
 * site relies on. Layout is not part of the schema: the agent decides content
 * and tier, the site decides look. The one exception is `drawing`, which picks
 * a pen and a motif from fixed sets defined in lib/drawing.ts. The agent can
 * choose a sheet's personality but never invent colors or markup.
 */

export const PROJECT_TIERS = ["featured", "standard", "archive"] as const;

export const PROJECT_CATEGORIES = [
  "ai-systems",
  "ml",
  "analysis",
  "data-engineering",
  "product",
] as const;

export const PROJECT_STATUSES = ["live", "maintained", "archived"] as const;

export const ENTRY_SOURCES = ["manual", "agent"] as const;

/** Pen colors for a sheet's drawing. Values live in lib/drawing.ts. */
export const DRAWING_PENS = [
  "ochre",
  "olive",
  "green",
  "teal",
  "blue",
  "indigo",
  "violet",
  "magenta",
] as const;

/** Schematic drawings a sheet can carry. Each is authored SVG in app/components/sheet-drawing.tsx. */
export const DRAWING_MOTIFS = [
  "distribution",
  "commit-graph",
  "dot-map",
  "diff",
  "block-plan",
  "corpus",
  "ballot",
  "timeline",
  "buffer",
] as const;

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export const CHART_KINDS = ["columns", "bars", "line"] as const;

/**
 * A real chart for a sheet, drawn from the project's own published data.
 * Every chart names its source, like every metric. `highlight` labels are
 * drawn in full pen and annotated with their value; `note` is the caveat line.
 */
const ChartSchema = z
  .object({
    kind: z.enum(CHART_KINDS),
    title: z.string().min(1).max(90),
    unit: z.string().min(1).max(24).optional(),
    source: z.string().min(1),
    note: z.string().min(1).max(200).optional(),
    highlight: z.array(z.string().min(1)).max(4).default([]),
    points: z
      .array(z.object({ label: z.string().min(1), value: z.number().finite() }).strict())
      .min(3)
      .max(120),
  })
  .strict();

const MetricSchema = z.object({
  label: z.string().min(1),
  value: z.string().min(1),
  /** Where the number comes from (README section, eval file, dashboard). Required so claims stay auditable. */
  source: z.string().min(1),
});

export const ProjectSchema = z
  .object({
    slug: z.string().regex(SLUG_PATTERN, "slug must be kebab-case"),
    title: z.string().min(1),
    tier: z.enum(PROJECT_TIERS),
    category: z.enum(PROJECT_CATEGORIES),
    /** Sort key within a tier; lower comes first. */
    order: z.number().int().nonnegative(),
    summary: z.string().min(1).max(160),
    role: z.string().min(1),
    problem: z.string().min(1),
    data: z.string().min(1),
    approach: z.string().min(1),
    challenge: z.string().min(1),
    result: z.string().min(1),
    metrics: z.array(MetricSchema).default([]),
    /** Real-data chart; replaces the schematic drawing when present. */
    chart: ChartSchema.optional(),
    /** Sheet personality. Optional: missing entries fall back to a default per category. */
    drawing: z
      .object({
        pen: z.enum(DRAWING_PENS),
        motif: z.enum(DRAWING_MOTIFS),
      })
      .strict()
      .optional(),
    stack: z.array(z.string().min(1)).min(1).max(8),
    links: z
      .object({
        live: z.string().url().optional(),
        repo: z.string().url().optional(),
      })
      .refine((links) => links.live ?? links.repo, "at least one link is required"),
    status: z.enum(PROJECT_STATUSES),
    updatedAt: z.string().regex(ISO_DATE_PATTERN, "updatedAt must be YYYY-MM-DD"),
    source: z.enum(ENTRY_SOURCES),
  })
  .strict();

export type Project = z.infer<typeof ProjectSchema>;
export type ProjectTier = (typeof PROJECT_TIERS)[number];
export type ProjectCategory = (typeof PROJECT_CATEGORIES)[number];
export type DrawingPen = (typeof DRAWING_PENS)[number];
export type DrawingMotif = (typeof DRAWING_MOTIFS)[number];
export type ProjectChart = z.infer<typeof ChartSchema>;
