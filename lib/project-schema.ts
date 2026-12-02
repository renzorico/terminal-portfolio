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


const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** Section anchors the page already uses; a project slug may not take one. */
const RESERVED_SLUGS = new Set(["about", "updates", "results", "evals", "schedule", "notes", "main", "index", "contact"]);

/** A real calendar date in YYYY-MM-DD (rejects 2026-02-31). */
const CalendarDate = z
  .string()
  .regex(ISO_DATE_PATTERN, "must be YYYY-MM-DD")
  .refine((value) => {
    const date = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }, "must be a real calendar date");

const WebUrl = z
  .string()
  .url()
  .refine((value) => value.startsWith("https://"), "must be an https:// link");

const MetricSchema = z.object({
  label: z.string().min(1).max(110),
  value: z.string().min(1).max(24),
  /** Where the number comes from (README section, eval file, dashboard). Required so claims stay auditable. */
  source: z.string().min(1).max(160),
});

export const ProjectSchema = z
  .object({
    slug: z
      .string()
      .regex(SLUG_PATTERN, "slug must be kebab-case")
      .refine((slug) => !RESERVED_SLUGS.has(slug), "slug is reserved for a page section"),
    title: z.string().min(1).max(60),
    tier: z.enum(PROJECT_TIERS),
    category: z.enum(PROJECT_CATEGORIES),
    /** Sort key within a tier; lower comes first. */
    order: z.number().int().nonnegative(),
    // Length caps keep every sheet scannable in seconds; the curator agent has to write to them too.
    summary: z.string().min(1).max(120),
    role: z.string().min(1).max(90),
    /**
     * The project's own story in two or three short sections, each with a
     * heading that fits this project (not a fixed Problem/Approach/Result form).
     */
    story: z
      .array(
        z
          .object({
            heading: z.string().min(1).max(40),
            text: z.string().min(1).max(220),
          })
          .strict(),
      )
      .min(2)
      .max(3),
    /** One number that carries the project, shown large. Must come with its source, like any metric. */
    headline: MetricSchema.optional(),
    metrics: z.array(MetricSchema).max(4).default([]),
    /** Sheet personality. Optional: missing entries fall back to a default per category. */
    drawing: z
      .object({
        pen: z.enum(DRAWING_PENS),
      })
      .strict()
      .optional(),
    stack: z.array(z.string().min(1)).min(1).max(8),
    links: z
      .object({
        live: WebUrl.optional(),
        repo: WebUrl.optional(),
      })
      .refine((links) => links.live ?? links.repo, "at least one link is required"),
    status: z.enum(PROJECT_STATUSES),
    updatedAt: CalendarDate,
    source: z.enum(ENTRY_SOURCES),
  })
  .strict();

export type Project = z.infer<typeof ProjectSchema>;
export type ProjectTier = (typeof PROJECT_TIERS)[number];
export type ProjectCategory = (typeof PROJECT_CATEGORIES)[number];
export type DrawingPen = (typeof DRAWING_PENS)[number];
