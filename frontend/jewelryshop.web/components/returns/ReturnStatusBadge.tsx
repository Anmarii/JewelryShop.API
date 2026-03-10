import { cn } from "@/lib/utils/cn";

type Props = {
  status: string;
};

const toneMap: Record<string, string> = {
  Requested: "bg-sky-500/20 text-sky-200 border-sky-400/30",
  Approved: "bg-emerald-500/20 text-emerald-200 border-emerald-400/30",
  Rejected: "bg-rose-500/20 text-rose-200 border-rose-400/30",
  InTransit: "bg-amber-500/20 text-amber-200 border-amber-400/30",
  Received: "bg-indigo-500/20 text-indigo-200 border-indigo-400/30",
  Inspected: "bg-violet-500/20 text-violet-200 border-violet-400/30",
  Completed: "bg-emerald-500/20 text-emerald-200 border-emerald-400/30",
  Cancelled: "bg-slate-600/40 text-slate-200 border-slate-500/40",
};

export function ReturnStatusBadge({ status }: Props) {
  return (
    <span className={cn("inline-flex rounded-full border px-2.5 py-1 text-xs font-medium", toneMap[status] ?? toneMap.Requested)}>
      {status}
    </span>
  );
}
