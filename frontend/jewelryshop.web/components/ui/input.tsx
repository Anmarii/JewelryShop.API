import type { InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils/cn";

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        [
          "w-full rounded-2xl border border-input bg-card px-4 py-2 text-sm text-foreground",
          "placeholder:text-muted-foreground/80",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
          "ring-offset-background",
        ].join(" "),
        className,
      )}
      {...props}
    />
  );
}