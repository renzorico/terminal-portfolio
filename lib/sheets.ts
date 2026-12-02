import type { Project, ProjectCategory } from "./project-schema";

/**
 * Drawing-set vocabulary: maps content entries onto sheets, disciplines and
 * revision marks. Pure functions so the page stays a thin renderer.
 */

/** Discipline codes, as on an architectural drawing index. */
/** Discipline codes and colours. Each colour is one of the pens, so it reads on paper at 5:1 or more. */
export const DISCIPLINES: Record<ProjectCategory, { code: string; label: string; color: string }> = {
  "ai-systems": { code: "AI", label: "AI systems", color: "#0b6a75" },
  ml: { code: "ML", label: "Machine learning", color: "#1b5fa6" },
  analysis: { code: "AN", label: "Analysis", color: "#8f5800" },
  "data-engineering": { code: "DE", label: "Data engineering", color: "#3a3fae" },
  product: { code: "PR", label: "Product", color: "#a3216e" },
};

export const STATUS_LABELS: Record<Project["status"], string> = {
  live: "Live",
  maintained: "Maintained",
  archived: "Archived",
};

/** An entry counts as a fresh revision for this many days after its update. */
const REVISION_WINDOW_DAYS = 14;
const MS_PER_DAY = 86_400_000;

const SERIES_BY_TIER: Record<Project["tier"], number> = {
  featured: 100,
  standard: 200,
  archive: 900,
};

export interface Sheet {
  project: Project;
  /** Display number, e.g. "A-101". Reflects current order; anchors use the slug. */
  number: string;
  /** "Worked on this week" and similar, or null when the entry is older than the revision window. */
  recency: string | null;
}

/** Plain words for a recent update: a visitor reads "worked on this week", not a revision date. */
export function recencyLabel(updatedAt: string, today: Date): string | null {
  const ageDays = (today.getTime() - new Date(`${updatedAt}T00:00:00Z`).getTime()) / MS_PER_DAY;
  if (ageDays < 0 || ageDays > REVISION_WINDOW_DAYS) return null;
  return ageDays <= 7 ? "Worked on this week" : "Worked on last week";
}

/** Projects arrive sorted by tier then order (see lib/content.ts). */
export function toSheets(projects: Project[], today: Date): Sheet[] {
  const countByTier: Record<Project["tier"], number> = { featured: 0, standard: 0, archive: 0 };
  return projects.map((project) => {
    countByTier[project.tier] += 1;
    return {
      project,
      number: `A-${SERIES_BY_TIER[project.tier] + countByTier[project.tier]}`,
      recency: recencyLabel(project.updatedAt, today),
    };
  });
}

export function formatDate(isoDate: string): string {
  return new Date(`${isoDate}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}
