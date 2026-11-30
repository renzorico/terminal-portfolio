import type { ReactNode } from "react";

/**
 * Wraps content in an architect's revision cloud. The cloud is drawn in CSS
 * (`.revision::after`, a scalloped border-image), so it ships in the server
 * HTML and needs no client-side measurement.
 */
export default function RevisionMark({ children }: { children: ReactNode }) {
  return <span className="revision">{children}</span>;
}

/** Red delta and date that accompany a revision cloud. */
export function RevisionNote({ date }: { date: string }) {
  return (
    <span className="revision__note">
      <span className="revision__delta" aria-hidden="true" />
      Revised {date}
    </span>
  );
}
