/** Curator constants that client components can import (no file access here). */

/**
 * The judge's tier rules, as set in portfolio-curator's config.toml and
 * rules.py. Shown on the site so a reader can check each decision.
 */
export const TIER_RULES = [
  { tier: "featured", min: 8, onSite: "Its own sheet", note: "8+ out of 10, fully shipped, and a number with a source" },
  { tier: "standard", min: 6, onSite: "More projects list", note: "6 or more out of 10 (an 8 that misses the featured gate lands here)" },
  { tier: "archive", min: 4, onSite: "Older work, in the notes", note: "4 or 5 out of 10" },
  { tier: "skip", min: 0, onSite: "Not shown", note: "under 4, or excluded (forks, course exercises)" },
] as const;

export const CRITERIA: Record<string, string> = {
  real_data: "Real data",
  shipped: "Shipped",
  relevance: "Data role relevance",
  numbers_with_source: "Numbers with a source",
  recency: "Recent work",
};

/** What the Publisher did with a decision, in plain words. */
export const ACTION_LABELS: Record<string, string> = {
  create: "proposed a new entry",
  update: "proposed an update",
  keep: "left the entry as it is",
  none: "nothing to publish",
};
