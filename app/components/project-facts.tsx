import { DISCIPLINES, STATUS_LABELS, formatDate, type Sheet } from "@/lib/sheets";

import { SheetNumberCell, TitleBlock, TitleCell, TitlePair, TitleValue } from "./title-block";

function hostLabel(url: string): string {
  return new URL(url).hostname.replace(/^www\./, "");
}

/** Measurements with their sources, as a schedule. Renders nothing without metrics. */
function MeasurementSchedule({ sheet }: { sheet: Sheet }) {
  const { metrics } = sheet.project;
  if (metrics.length === 0) return null;

  return (
    <table className="schedule-table">
      <caption className="label">Measurements</caption>
      <tbody>
        {metrics.map((metric) => (
          <tr key={metric.label}>
            <td>
              <span className="schedule-table__value">{metric.value}</span>
              <span className="schedule-table__label">{metric.label}</span>
              <span className="schedule-table__source">Source: {metric.source}</span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Title block for one project: discipline, status, role, stack, links, measurements. */
export default function ProjectFacts({ sheet }: { sheet: Sheet }) {
  const { project } = sheet;
  const { live, repo } = project.links;

  return (
    <TitleBlock label={`${project.title} details`}>
      <TitleCell label="Open">
        <span className="title-block__links">
          {live && (
            <a href={live} target="_blank" rel="noopener noreferrer">
              Live: {hostLabel(live)}
            </a>
          )}
          {repo && (
            <a href={repo} target="_blank" rel="noopener noreferrer">
              Source code
            </a>
          )}
        </span>
      </TitleCell>
      <MeasurementSchedule sheet={sheet} />
      <TitleCell label="Role">
        <TitleValue>{project.role}</TitleValue>
      </TitleCell>
      <TitleCell label="Stack">
        <ul className="stack-list title-block__value">
          {project.stack.map((tool) => (
            <li key={tool}>{tool}</li>
          ))}
        </ul>
      </TitleCell>
      <TitlePair>
        <TitleCell label="Discipline">
          <TitleValue>{DISCIPLINES[project.category].label}</TitleValue>
        </TitleCell>
        <TitleCell label="Status">
          <TitleValue>{STATUS_LABELS[project.status]}</TitleValue>
        </TitleCell>
      </TitlePair>
      <TitlePair>
        <TitleCell label="Updated">
          <TitleValue>{formatDate(project.updatedAt)}</TitleValue>
        </TitleCell>
        <TitleCell label="Drawn by">
          <TitleValue>{project.source === "agent" ? "Curator agent" : "R. Rico"}</TitleValue>
        </TitleCell>
      </TitlePair>
      <SheetNumberCell number={sheet.number} />
    </TitleBlock>
  );
}
