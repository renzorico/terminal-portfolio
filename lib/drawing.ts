import type { DrawingPen, Project, ProjectCategory } from "./project-schema";

/**
 * Sheet personalities: each featured sheet is drawn with one colored pen.
 * Every pen keeps at least 5:1 contrast on the paper (#fbfbf9), so it can
 * color numbers and small figures. None sits near revision red, which stays
 * reserved for revision marks.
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

const DEFAULT_PEN: Record<ProjectCategory, DrawingPen> = {
  "ai-systems": "teal",
  ml: "blue",
  analysis: "ochre",
  "data-engineering": "indigo",
  product: "magenta",
};

/** The entry's pen colour, or its category's default when it has none. */
export function penColor(project: Project): string {
  return PENS[project.drawing?.pen ?? DEFAULT_PEN[project.category]];
}
