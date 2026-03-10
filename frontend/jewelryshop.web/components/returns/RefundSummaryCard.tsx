import { formatMoney } from "@/lib/format/money";
import { Card } from "@/components/ui/card";

type Props = {
  estimatedRefundAmount: number;
  finalRefundAmount?: number | null;
  refundStatus: string;
};

export function RefundSummaryCard({ estimatedRefundAmount, finalRefundAmount, refundStatus }: Props) {
  return (
    <Card>
      <h3 className="text-base font-semibold text-white">Podsumowanie refundu</h3>
      <p className="mt-2 text-sm text-slate-300">Szacowana kwota: {formatMoney(estimatedRefundAmount)}</p>
      <p className="text-sm text-slate-300">Finalna kwota: {formatMoney(finalRefundAmount ?? 0)}</p>
      <p className="mt-1 text-xs text-slate-400">Status refundu: {refundStatus}</p>
    </Card>
  );
}
