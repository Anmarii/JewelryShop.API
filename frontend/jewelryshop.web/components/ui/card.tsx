import type { HTMLAttributes } from "react";

import { cn } from "@/lib/utils/cn";

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-3xl border border-slate-800 bg-slate-900/60 p-6 shadow-card backdrop-blur",
        className,
      )}
      {...props}
    />
  );
}