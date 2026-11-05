import React from "react";
import { cn } from "../lib/format";

export function Card({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-3xl border border-sage-200/70 bg-white p-5 shadow-[0_3px_18px_-10px_rgba(38,59,50,0.15)] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100",
        className,
      )}
    >
      {children}
    </div>
  );
}
