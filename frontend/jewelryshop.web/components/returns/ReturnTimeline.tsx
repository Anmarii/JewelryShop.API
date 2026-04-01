import { formatDate } from "@/lib/format/date";
import type { ReturnRequestEventDto } from "@/features/returns/types";

type Props = {
  events: ReturnRequestEventDto[];
};

export function ReturnTimeline({ events }: Props) {
  if (events.length === 0) {
    return <p className="text-sm text-slate-400">Brak historii zdarzeń.</p>;
  }

  return (
    <ol className="space-y-3">
      {events.map((event) => (
        <li key={event.id} className="rounded-xl border border-slate-800 bg-slate-900/50 p-3">
          <p className="text-sm text-white">{event.message}</p>
          <p className="mt-1 text-xs text-slate-400">
            {event.type} · {formatDate(event.createdAt)}{event.actor ? ` · ${event.actor}` : ""}
          </p>
        </li>
      ))}
    </ol>
  );
}
