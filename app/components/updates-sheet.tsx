import type { CSSProperties, ReactNode } from "react";

import { CURATOR_REPO, type CuratorEval, type CuratorRun } from "@/lib/curator";
import { PENS } from "@/lib/drawing";
import { formatDate, type Sheet } from "@/lib/sheets";

import ConfusionExplorer from "./confusion-explorer";
import RunExplorer, { type PublicDecision } from "./run-explorer";
import TierLegend from "./tier-legend";
import { SheetNumberCell, TitleBlock, TitleCell, TitleValue } from "./title-block";

/**
 * How this site updates itself: the Portfolio curator project, in three
 * one-screen sheets read only from the files it commits. A-002 is the agent
 * graph, A-003 the last run's decisions (explorable), A-004 the evals against
 * my hand labels (explorable).
 */

const HOW_SHEET = "A-002";
const RUN_SHEET = "A-003";
const EVAL_SHEET = "A-004";
const PERCENT = new Intl.NumberFormat("en-GB", { style: "percent", maximumFractionDigits: 0 });

/** The graph in order. `tool` names what runs the step when no model does. */
const NODES: { node: string; name: string; role: string; tool: string }[] = [
  { node: "scout", name: "Scout", role: "Finds the repos I pushed this week.", tool: "GitHub API" },
  { node: "analyst", name: "Analyst", role: "Reads each README and lists facts, each with its quote.", tool: "Local model" },
  { node: "judge", name: "Judge", role: "Scores five criteria out of 10, then fixed rules pick the tier.", tool: "Local model" },
  { node: "writer", name: "Writer", role: "Drafts the project entry inside the site's length limits.", tool: "Local model" },
  { node: "fact_checker", name: "Fact-checker", role: "Rejects any claim it can't find in the source.", tool: "Local model" },
  { node: "publisher", name: "Publisher", role: "Builds the site and opens a pull request.", tool: "npm build + GitHub" },
];

/** What always predicting the most common hand label would score: the floor any judge has to beat. */
function majorityBaseline(evaluation: CuratorEval): { tier: string; share: number } | null {
  const counts = new Map<string, number>();
  for (const row of evaluation.rows) counts.set(row.expected, (counts.get(row.expected) ?? 0) + 1);
  const top = [...counts.entries()].sort((first, second) => second[1] - first[1])[0];
  return top && evaluation.rows.length > 0 ? { tier: top[0], share: top[1] / evaluation.rows.length } : null;
}

function ratio(value: number | null): string {
  return value === null ? "n/a" : PERCENT.format(value);
}

function minutes(seconds: number): string {
  return seconds < 90 ? `${Math.round(seconds)} s` : `${Math.round(seconds / 60)} min`;
}

function Pipeline({ run }: { run: CuratorRun }) {
  return (
    <div className="graph">
      <ol className="graph__agents" aria-label="The agents, in order">
        {NODES.map(({ node, name, role, tool }, index) => {
          const stats = run.nodes.find((item) => item.node === node);
          return (
            <li key={node} className="agent" style={{ "--step": index } as CSSProperties}>
              <span className="agent__index">{String(index + 1).padStart(2, "0")}</span>
              <span className="agent__name">{name}</span>
              <span className="agent__role">{role}</span>
              <span className="agent__uses">{stats?.model ?? tool}</span>
              {stats && (
                <span className="agent__stats">
                  {minutes(stats.seconds)}
                  {stats.calls > 0 && ` · ${stats.calls} calls`}
                </span>
              )}
              {node === "fact_checker" && <span className="agent__loop">Can send a draft back to the writer once</span>}
            </li>
          );
        })}
      </ol>
      <div className="graph__human" style={{ "--step": NODES.length } as CSSProperties}>
        <span className="agent__index">07</span>
        <span className="agent__name">Me</span>
        <span className="agent__role">I read the pull request and merge it. Nothing goes live without that.</span>
      </div>
    </div>
  );
}

function SheetFrame({
  id,
  title,
  number,
  side,
  children,
}: {
  id: string;
  title: string;
  number: string;
  side: ReactNode;
  children: ReactNode;
}) {
  return (
    <section
      className="sheet sheet--pen updates"
      id={id}
      aria-labelledby={`${id}-title`}
      style={{ "--pen": PENS.teal } as CSSProperties}
    >
      <div className="sheet__inner">
        <div className="sheet__field">
          <div className="project__header">
            <h2 className="project__title" id={`${id}-title`}>
              {title}
            </h2>
          </div>
          {children}
        </div>
        <aside className="sheet__side" aria-label={`${title}: details`}>
          <TitleBlock label={`${title} title block`}>
            {side}
            <SheetNumberCell number={number} />
          </TitleBlock>
        </aside>
      </div>
    </section>
  );
}

const PRIVATE_REPO = "private repo";
const PLACEMENT: Record<string, string> = { featured: "its own sheet", standard: "More projects", archive: "Older work" };

/** Public decisions only, each with the project's current place on the site. Private names never leave the server. */
function publicDecisions(run: CuratorRun, sheets: Sheet[]): PublicDecision[] {
  return run.decisions
    .filter((decision) => decision.repo !== PRIVATE_REPO)
    .map((decision) => {
      const name = decision.repo.split("/").pop()?.toLowerCase();
      const sheet = sheets.find(({ project }) => project.links.repo?.toLowerCase().endsWith(`/${name}`));
      return { ...decision, placement: sheet ? PLACEMENT[sheet.project.tier] : null };
    });
}

export default function UpdatesSheet({
  runs,
  evaluation,
  sheets,
}: {
  runs: CuratorRun[];
  evaluation: CuratorEval | null;
  sheets: Sheet[];
}) {
  const latest = runs[0];
  const decisions = latest ? publicDecisions(latest, sheets) : [];
  const hidden = latest ? latest.decisions.length - decisions.length : 0;
  const evalRows = evaluation ? evaluation.rows.filter((row) => row.repo !== PRIVATE_REPO) : [];
  const models = latest ? [...new Set(latest.nodes.flatMap((node) => (node.model ? [node.model] : [])))] : [];
  const featured = evaluation?.tiers.perTier.featured;
  const baseline = evaluation ? majorityBaseline(evaluation) : null;
  const found =
    featured && featured.recall !== null && featured.support > 0 ? Math.round(featured.recall * featured.support) : null;

  return (
    <>
      <SheetFrame
        id="updates"
        title="How this site updates itself"
        number={HOW_SHEET}
        side={
          <>
            <TitleCell label="Project">
              <TitleValue>
                Portfolio curator.{" "}
                <a href={CURATOR_REPO} target="_blank" rel="noopener noreferrer">
                  Read the code
                </a>
              </TitleValue>
            </TitleCell>
            <TitleCell label="When">
              <TitleValue>Scheduled every Monday at 09:00, on my laptop.</TitleValue>
            </TitleCell>
            {models.length > 0 && (
              <TitleCell label="Local models">
                <ul className="stack-list title-block__value">
                  {models.map((model) => (
                    <li key={model}>{model}</li>
                  ))}
                </ul>
              </TitleCell>
            )}
            <TitleCell label="Built with">
              <ul className="stack-list title-block__value">
                {["LangGraph", "Ollama", "pydantic", "Phoenix tracing", "launchd"].map((tool) => (
                  <li key={tool}>{tool}</li>
                ))}
              </ul>
            </TitleCell>
            <TitleCell label="Cost">
              <TitleValue>No API bill: every model runs locally.</TitleValue>
            </TitleCell>
          </>
        }
      >
        <p className="updates__lede">
          This page is kept up to date by one of my projects, the Portfolio curator: six agents that read my GitHub every
          week, decide what&apos;s worth showing and write it up. The next two sheets show their last run and how often
          they agree with me.
        </p>
        {latest ? (
          <Pipeline run={latest} />
        ) : (
          <p className="updates__note">The first run hasn&apos;t landed yet. This sheet fills itself in when it does.</p>
        )}
      </SheetFrame>

      {latest && (
        <SheetFrame
          id="results"
          title="Last run: what the agents decided"
          number={RUN_SHEET}
          side={
            <>
              <TitleCell label="What the tiers mean">
                <TierLegend />
              </TitleCell>
              <TitleCell label="Run">
                <TitleValue>
                  {formatDate(latest.runDate)}, {minutes(latest.durationSeconds)}. {latest.reposSeen.length} repos seen,{" "}
                  {latest.rejectedClaims.length} claims rejected.
                </TitleValue>
              </TitleCell>
              <TitleCell label="Cost">
                <TitleValue>
                  {latest.totals.modelCalls} model calls,{" "}
                  {(latest.totals.promptTokens + latest.totals.completionTokens).toLocaleString("en-GB")} tokens, local.
                </TitleValue>
              </TitleCell>
              <TitleCell label="Written">
                <TitleValue>
                  {latest.entriesWritten.length === 0
                    ? "No new entries this run. Earlier runs' entries reached the site through pull requests I merged."
                    : `${latest.entriesWritten.length} entries proposed in the pull request.`}
                </TitleValue>
              </TitleCell>
              <TitleCell label="Build">
                <TitleValue>
                  {latest.build === null ? "Not run" : latest.build.ok ? "Passed" : "Failed"}, {latest.errors} errors.
                </TitleValue>
              </TitleCell>
            </>
          }
        >
          <RunExplorer decisions={decisions} hidden={hidden} />
        </SheetFrame>
      )}

      {evaluation && (
        <SheetFrame
          id="evals"
          title="Do the agents agree with me?"
          number={EVAL_SHEET}
          side={
            <>
              <TitleCell label="Evaluated">
                <TitleValue>{formatDate(evaluation.evaluatedAt.slice(0, 10))}</TitleValue>
              </TitleCell>
              <TitleCell label="How it's measured">
                <TitleValue>
                  I labelled {evaluation.labelSet.labelled}{" "}of my repos by hand with the tier I&apos;d give them. Every
                  week the agents score the same repos without seeing my labels.
                </TitleValue>
              </TitleCell>
            </>
          }
        >
          <dl className="evals__numbers">
            {found !== null && featured && (
              <div>
                <dt>Repos I&apos;d feature that they also featured</dt>
                <dd>
                  {found} of {featured.support}
                </dd>
              </div>
            )}
            <div>
              <dt>Same tier as me</dt>
              <dd>{ratio(evaluation.tiers.accuracy)}</dd>
              {baseline && (
                <p className="evals__baseline">
                  Always guessing &ldquo;{baseline.tier}&rdquo; would score {ratio(baseline.share)}: most of my repos
                  are skips, so this number flatters.
                </p>
              )}
            </div>
            <div>
              <dt>Analyst claims the fact-checker rejected</dt>
              <dd>
                {evaluation.claims.analystRejected} of {evaluation.claims.analystItems}
              </dd>
            </div>
          </dl>
          <ConfusionExplorer labels={evaluation.tiers.confusion.labels} rows={evalRows} />
        </SheetFrame>
      )}
    </>
  );
}
