import type { HTMLAttributes } from "react";

export function Panel({
  className = "",
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`bg-surface border-3 border-ink rounded shadow-hard ${className}`}
      {...props}
    />
  );
}
