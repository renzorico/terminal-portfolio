import type { ReactNode } from "react";

/** One labelled cell of a drawing title block. */
export function TitleCell({
  label,
  children,
  className,
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`title-block__cell${className ? ` ${className}` : ""}`}>
      <span className="label">{label}</span>
      {children}
    </div>
  );
}

export function TitleValue({ children }: { children: ReactNode }) {
  return <span className="title-block__value">{children}</span>;
}

export function TitlePair({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={`title-block__pair${className ? ` ${className}` : ""}`}>{children}</div>;
}

export function TitleBlock({ children, label }: { children: ReactNode; label: string }) {
  return (
    <div className="title-block" role="group" aria-label={label}>
      {children}
    </div>
  );
}

/** Large sheet number cell that closes every title block. */
export function SheetNumberCell({ number }: { number: string }) {
  return (
    <TitleCell label="Sheet">
      <span className="title-block__number">{number}</span>
    </TitleCell>
  );
}
