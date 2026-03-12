import { Card } from "@/components/ui/card";

export default function AccountMessagesPage() {
  return (
    <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
      <h1 className="text-3xl font-bold text-zinc-900">Wiadomości</h1>
      <p className="mt-2 text-zinc-600">Tutaj pojawi się centrum wiadomości związanych z Twoim kontem i zamówieniami.</p>
    </Card>
  );
}