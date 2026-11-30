import type { Project, ProjectCategory } from "./project-schema";

/**
 * Drawing-set vocabulary: maps content entries onto sheets, disciplines and
 * revision marks. Pure functions so the page stays a thin renderer.
 */

/** Discipline codes, as on an architectural drawing index. */
export const DISCIPLINES: Record<ProjectCategory, { code: string; label: string }> = {
  "ai-systems": { code: "AI", label: "AI systems" },
  ml: { code: "ML", label: "Machine learning" },
  analysis: { code: "AN", label: "Analysis" },
  "data-engineering": { code: "DE", label: "Data engineering" },
  product: { code: "PR", label: "Product" },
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
  isRevised: boolean;
}

export function isRecentlyRevised(updatedAt: string, today: Date): boolean {
  const ageDays = (today.getTime() - new Date(`${updatedAt}T00:00:00Z`).getTime()) / MS_PER_DAY;
  return ageDays >= 0 && ageDays <= REVISION_WINDOW_DAYS;
}

/** Projects arrive sorted by tier then order (see lib/content.ts). */
export function toSheets(projects: Project[], today: Date): Sheet[] {
  const countByTier: Record<Project["tier"], number> = { featured: 0, standard: 0, archive: 0 };
  return projects.map((project) => {
    countByTier[project.tier] += 1;
    return {
      project,
      number: `A-${SERIES_BY_TIER[project.tier] + countByTier[project.tier]}`,
      isRevised: isRecentlyRevised(project.updatedAt, today),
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
