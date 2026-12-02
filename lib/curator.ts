import fs from "node:fs";
import path from "node:path";

import { z } from "zod";

/**
 * Reads what the curator agent (renzorico/portfolio-curator) commits with each
 * weekly pull request: a run log per run in content/runs/, and the latest
 * evaluation against hand labels in content/evals/latest.json. Only the fields
 * the site shows are validated; the files carry more. A broken file fails the
 * build, like a broken project entry.
 */

const RUNS_DIR = path.join(process.cwd(), "content", "runs");
const EVALS_FILE = path.join(process.cwd(), "content", "evals", "latest.json");

export const CURATOR_REPO = "https://github.com/renzorico/portfolio-curator";

/** Ratios are 0-1, or null when undefined (a tier nobody predicted, an empty label set). */
const RatioSchema = z.number().nullable();

const NodeSchema = z.object({
  node: z.string(),
  model: z.string().nullable(),
  seconds: z.number(),
  calls: z.number(),
  promptTokens: z.number(),
  completionTokens: z.number(),
});

const DecisionSchema = z.object({
  repo: z.string(),
  tier: z.string(),
  action: z.string(),
  total: z.number(),
  reason: z.string(),
});

const RunSchema = z.object({
  schemaVersion: z.literal(1),
  runDate: z.string(),
  durationSeconds: z.number(),
  reposSeen: z.array(z.object({ repo: z.string(), private: z.boolean() })),
  decisions: z.array(DecisionSchema),
  rejectedClaims: z.array(z.object({ repo: z.string(), reason: z.string() })),
  nodes: z.array(NodeSchema),
  totals: z.object({ promptTokens: z.number(), completionTokens: z.number(), modelCalls: z.number() }),
  entriesWritten: z.array(z.string()),
  // Null while the curator's own build check has not run yet.
  build: z.object({ ok: z.boolean() }).nullable(),
  errors: z.number(),
});

const TierScoreSchema = z.object({
  precision: RatioSchema,
  recall: RatioSchema,
  support: z.number(),
  predicted: z.number(),
});

const EvalSchema = z.object({
  schemaVersion: z.literal(1),
  evaluatedAt: z.string(),
  labelSet: z.object({ labelled: z.number(), scored: z.number() }),
  models: z.record(z.string(), z.string()),
  tiers: z.object({
    accuracy: RatioSchema,
    withinOneTier: RatioSchema,
    perTier: z.record(z.string(), TierScoreSchema),
    confusion: z.object({ labels: z.array(z.string()), matrix: z.array(z.array(z.number())) }),
  }),
  claims: z.object({
    analystItems: z.number(),
    analystRejected: z.number(),
    unsupportedClaimRate: RatioSchema,
    rejectedByReason: z.record(z.string(), z.number()),
  }),
  timing: z.object({ reposRun: z.number(), secondsPerRepo: z.number().nullable() }),
});

export type CuratorRun = z.infer<typeof RunSchema>;
export type CuratorEval = z.infer<typeof EvalSchema>;

function readJson<T>(file: string, schema: z.ZodType<T>): T {
  const parsed = schema.safeParse(JSON.parse(fs.readFileSync(file, "utf8")));
  if (!parsed.success) {
    throw new Error(`Invalid curator file ${path.relative(process.cwd(), file)}: ${parsed.error.message}`);
  }
  return parsed.data;
}

/** All run logs, newest first. Empty before the first run. */
export function getRuns(): CuratorRun[] {
  if (!fs.existsSync(RUNS_DIR)) return [];
  return fs
    .readdirSync(RUNS_DIR)
    .filter((file) => file.endsWith(".json"))
    .map((file) => readJson(path.join(RUNS_DIR, file), RunSchema))
    .sort((first, second) => second.runDate.localeCompare(first.runDate));
}

/** The latest evaluation, or null before the first one. */
export function getLatestEval(): CuratorEval | null {
  return fs.existsSync(EVALS_FILE) ? readJson(EVALS_FILE, EvalSchema) : null;
}
