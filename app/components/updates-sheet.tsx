import type { CSSProperties } from "react";

import { CURATOR_REPO, type CuratorEval, type CuratorRun } from "@/lib/curator";
import { PENS } from "@/lib/drawing";
import { formatDate } from "@/lib/sheets";

import { SheetNumberCell, TitleBlock, TitleCell, TitleValue } from "./title-block";

export const UPDATES_SHEET_NUMBER = "A-002";

/** What each node of the curator graph does, in one line. Order is the graph's order. */
const NODE_ROLES: { node: string; name: string; role: string }[] = [
  { node: "scout", name: "Scout", role: "Lists the repos I pushed this week. GitHub API, no model." },
  { node: "analyst", name: "Analyst", role: "Pulls facts from each README. Every claim has to quote its line." },
  { node: "judge", name: "Judge", role: "Scores five criteria out of 10 and picks a tier." },
  { node: "writer", name: "Writer", role: "Writes the project entry, inside the site's length caps." },
  { node: "fact_checker", name: "Fact-checker", role: "Rejects anything it can't find in the source and sends drafts back." },
  { node: "publisher", name: "Publisher", role: "Builds the site and opens a pull request." },
];

const SCORE_MAX = 10;
const PERCENT = new Intl.NumberFormat("en-GB", { style: "percent", maximumFractionDigits: 1 });
const TIER_ORDER = ["featured", "standard", "archive", "skip"];

/** A 0-1 ratio as a percentage, or "n/a" when the curator could not define it. */
function ratio(value: number | null): string {
  return value === null ? "n/a" : PERCENT.format(value);
}

function minutes(seconds: number): string {
  return seconds < 90 ? `${Math.round(seconds)} s` : `${Math.round(seconds / 60)} min`;
}

function repoName(repo: string): string {
  return repo.replace(/^renzorico\//, "");
}

/** The graph, left to right, with this run's model, time and calls on each node. */
function Pipeline({ run }: { run: CuratorRun }) {
  return (
    <ol className="pipeline" aria-label="The curator's agent graph, in order">
      {NODE_ROLES.map(({ node, name, role }) => {
        const stats = run.nodes.find((item) => item.node === node);
        return (
          <li key={node} className={`pipeline__node${node === "fact_checker" ? " pipeline__node--loop" : ""}`}>
            <span className="pipeline__name">{name}</span>
            <span className="pipeline__model">{stats?.model ?? "no model"}</span>
            <span className="pipeline__role">{role}</span>
            {stats && (
              <span className="pipeline__stats">
                {minutes(stats.seconds)}
                {stats.calls > 0 && ` · ${stats.calls} calls`}
              </span>
            )}
          </li>
        );
      })}
      <li className="pipeline__node pipeline__node--human">
        <span className="pipeline__name">Me</span>
        <span className="pipeline__model">a human</span>
        <span className="pipeline__role">Reviews the pull request and merges it. Nothing goes live without that.</span>
      </li>
    </ol>
  );
}

/** Ten dots, the judge's total filled in. */
function ScoreDots({ total }: { total: number }) {
  return (
    <span className="score" role="img" aria-label={`${total} out of ${SCORE_MAX}`}>
      {Array.from({ length: SCORE_MAX }, (_, index) => (
        <span key={index} className={index < total ? "score__dot score__dot--on" : "score__dot"} />
      ))}
    </span>
  );
}

function Decisions({ run }: { run: CuratorRun }) {
  return (
    <table className="decisions">
      <caption className="label">Decisions, run of {formatDate(run.runDate)}</caption>
      <thead>
        <tr>
          <th scope="col" className="label">Repo</th>
          <th scope="col" className="label">Score</th>
          <th scope="col" className="label">Tier</th>
          <th scope="col" className="label decisions__reason">Why</th>
        </tr>
      </thead>
      <tbody>
        {run.decisions.map((decision, index) => (
          <tr key={`${decision.repo}-${index}`}>
            <td className="decisions__repo">{repoName(decision.repo)}</td>
            <td>
              <ScoreDots total={decision.total} />
            </td>
            <td>
              {decision.tier}
              {decision.action === "create" && <span className="decisions__new"> new</span>}
            </td>
            <td className="decisions__reason">{decision.reason}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Confusion matrix as dots: one dot per hand-labelled repo, in the cell of (my label, the agent's tier). */
function ConfusionDots({ evaluation }: { evaluation: CuratorEval }) {
  const { labels, matrix } = evaluation.tiers.confusion;
  return (
    <table className="confusion">
      <caption className="label">My label (rows) vs the agents&apos; tier (columns)</caption>
      <thead>
        <tr>
          <td />
          {labels.map((label) => (
            <th key={label} scope="col" className="label">
              {label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {matrix.map((row, rowIndex) => (
          <tr key={labels[rowIndex]}>
            <th scope="row" className="label">
              {labels[rowIndex]}
            </th>
            {row.map((count, columnIndex) => (
              <td
                key={labels[columnIndex]}
                className={rowIndex === columnIndex ? "confusion__cell confusion__cell--hit" : "confusion__cell"}
                aria-label={`${count} repos`}
              >
                {Array.from({ length: count }, (_, index) => (
                  <span key={index} className="confusion__dot" />
                ))}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Evals({ evaluation }: { evaluation: CuratorEval }) {
  const featured = evaluation.tiers.perTier.featured;
  const found =
    featured && featured.recall !== null && featured.support > 0 ? Math.round(featured.recall * featured.support) : null;
  return (
    <div className="evals">
      <h3 className="updates__subtitle">Is it any good? Measured against {evaluation.labelSet.labelled} repos I labelled by hand</h3>
      <dl className="evals__numbers">
        <div>
          <dt>Exact tier</dt>
          <dd>{ratio(evaluation.tiers.accuracy)}</dd>
        </div>
        <div>
          <dt>Within one tier</dt>
          <dd>{ratio(evaluation.tiers.withinOneTier)}</dd>
        </div>
        <div>
          <dt>Claims the fact-checker threw out</dt>
          <dd>{ratio(evaluation.claims.unsupportedClaimRate)}</dd>
        </div>
      </dl>
      {found !== null && featured && (
        <p className="updates__note">
          The number to watch: it found {found} of the {featured.support} repos I&apos;d feature. Every week it is
          scored again against the same hand labels, so this page shows whether the judge is getting better.
        </p>
      )}
      <ConfusionDots evaluation={evaluation} />
      <table className="tier-scores">
        <thead>
          <tr>
            <td />
            <th scope="col" className="label">Precision</th>
            <th scope="col" className="label">Recall</th>
          </tr>
        </thead>
        <tbody>
          {TIER_ORDER.filter((tier) => evaluation.tiers.perTier[tier]).map((tier) => (
            <tr key={tier}>
              <th scope="row">{tier}</th>
              <td>{ratio(evaluation.tiers.perTier[tier].precision)}</td>
              <td>{ratio(evaluation.tiers.perTier[tier].recall)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** How this site updates itself: the agent graph, its latest run and its evals, all read from files it commits. */
export default function UpdatesSheet({ runs, evaluation }: { runs: CuratorRun[]; evaluation: CuratorEval | null }) {
  const latest = runs[0];
  const models = evaluation ? [...new Set(Object.values(evaluation.models))] : [];

  return (
    <section
      className="sheet sheet--pen updates"
      id="updates"
      aria-labelledby="updates-title"
      style={{ "--pen": PENS.teal } as CSSProperties}
    >
      <div className="sheet__inner">
        <div className="sheet__field">
          <div className="project__header">
            <h2 className="project__title" id="updates-title">
              How this site updates itself
            </h2>
          </div>
          <p className="updates__lede">
            Every Monday at 09:00 a team of AI agents on my laptop reads my GitHub, decides what&apos;s worth showing, writes it
            up and opens a pull request. I review it and merge. Everything below comes from the files they commit.
          </p>

          {latest ? (
            <>
              <Pipeline run={latest} />
              <p className="updates__loop">The fact-checker can send a rejected draft back to the writer once. If it still fails, it&apos;s dropped.</p>
              <h3 className="updates__subtitle">
                Last run: {latest.reposSeen.length} repos, {latest.decisions.length} decisions,{" "}
                {latest.rejectedClaims.length} claims rejected, {minutes(latest.durationSeconds)}
              </h3>
              <Decisions run={latest} />
            </>
          ) : (
            <p className="updates__note">The first run hasn&apos;t landed yet. This sheet fills itself in when it does.</p>
          )}

          {evaluation && <Evals evaluation={evaluation} />}
        </div>

        <aside className="sheet__side" aria-label="How it runs">
          <TitleBlock label="Curator title block">
            <TitleCell label="Code">
              <span className="title-block__links">
                <a href={CURATOR_REPO} target="_blank" rel="noopener noreferrer">
                  Read the code
                </a>
              </span>
            </TitleCell>
            <TitleCell label="Runs on">
              <TitleValue>My laptop, local models through Ollama. No API bill.</TitleValue>
            </TitleCell>
            {models.length > 0 && (
              <TitleCell label="Models">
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
            {latest && (
              <TitleCell label="Last run">
                <TitleValue>
                  {formatDate(latest.runDate)}. {latest.totals.modelCalls} model calls,{" "}
                  {(latest.totals.promptTokens + latest.totals.completionTokens).toLocaleString("en-GB")} tokens,{" "}
                  {latest.errors} errors. Build {latest.build === null ? "not run" : latest.build.ok ? "passed" : "failed"}.
                </TitleValue>
              </TitleCell>
            )}
            <TitleCell label="Human in the loop">
              <TitleValue>Every change is a pull request that I merge.</TitleValue>
            </TitleCell>
            <SheetNumberCell number={UPDATES_SHEET_NUMBER} />
          </TitleBlock>
        </aside>
      </div>
    </section>
  );
}
