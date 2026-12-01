import type { DrawingMotif, DrawingPen, Project, ProjectCategory } from "./project-schema";

/**
 * Sheet personalities: each featured sheet is drawn with one colored pen.
 * Every pen keeps at least 5:1 contrast on the paper (#fbfbf9), so it can
 * color numbers and small keynote figures. None sits near revision red,
 * which stays reserved for revision marks.
 */
export const PENS: Record<DrawingPen, string> = {
  ochre: "#8f5800",
  olive: "#56701a",
  green: "#17704a",
  teal: "#0b6a75",
  blue: "#1b5fa6",
  indigo: "#3a3fae",
  violet: "#6d3bb8",
  magenta: "#a3216e",
};

/** Caption for each motif, as it appears in the detail title. */
export const MOTIF_TITLES: Record<DrawingMotif, string> = {
  distribution: "Distribution",
  "commit-graph": "Commit history",
  "dot-map": "Dot map",
  diff: "Before and after",
  "block-plan": "Block plan",
  corpus: "Text corpus",
  ballot: "Ballot",
  timeline: "Timeline",
  buffer: "Text buffer",
};

const DEFAULT_DRAWING: Record<ProjectCategory, { pen: DrawingPen; motif: DrawingMotif }> = {
  "ai-systems": { pen: "teal", motif: "diff" },
  ml: { pen: "blue", motif: "corpus" },
  analysis: { pen: "ochre", motif: "distribution" },
  "data-engineering": { pen: "indigo", motif: "commit-graph" },
  product: { pen: "magenta", motif: "ballot" },
};

export interface ResolvedDrawing {
  pen: DrawingPen;
  color: string;
  motif: DrawingMotif;
  title: string;
}

/** The entry's own drawing, or the category default when it has none. */
export function resolveDrawing(project: Project): ResolvedDrawing {
  const { pen, motif } = project.drawing ?? DEFAULT_DRAWING[project.category];
  return { pen, color: PENS[pen], motif, title: MOTIF_TITLES[motif] };
}
