import type { Project } from "@/lib/project-schema";

const KEYNOTE_FIELDS = [
  { key: "problem", term: "Problem" },
  { key: "data", term: "Data" },
  { key: "approach", term: "Approach" },
  { key: "challenge", term: "Hardest part" },
  { key: "result", term: "Result" },
] as const satisfies ReadonlyArray<{ key: keyof Project; term: string }>;

/** Problem-to-result case study as numbered drawing keynotes. */
export default function Keynotes({ project }: { project: Project }) {
  return (
    <ol className="keynotes">
      {KEYNOTE_FIELDS.map(({ key, term }) => (
        <li key={key} className={`keynote${key === "result" ? " keynote--result" : ""}`}>
          <span className="keynote__term">{term}</span>
          <p className="keynote__text">{project[key]}</p>
        </li>
      ))}
    </ol>
  );
}
