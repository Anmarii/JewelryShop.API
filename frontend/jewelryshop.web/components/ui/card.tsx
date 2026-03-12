import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils/cn";

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-3xl border border-border bg-card p-6 shadow-card transition-colors duration-200 hover:border-lime-500",
        className,
      )}
      {...props}
    />
  );
}