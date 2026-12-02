import { TIER_RULES } from "@/lib/curator-rules";

import { TIER_LABELS } from "./run-explorer";

/** What each tier means on this site and the score it takes, as set in the curator's rules. */
export default function TierLegend() {
  return (
    <ol className="tier-rules" aria-label="What each tier means">
      {TIER_RULES.map((rule) => (
        <li key={rule.tier} className={`tier-rules__item tier--${rule.tier}`}>
          <span className="tier-chip">{TIER_LABELS[rule.tier]}</span>
          <span className="tier-rules__where">{rule.onSite}</span>
          <span className="tier-rules__note">{rule.note}</span>
        </li>
      ))}
    </ol>
  );
}
