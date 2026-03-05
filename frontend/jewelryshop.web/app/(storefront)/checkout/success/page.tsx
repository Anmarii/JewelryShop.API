import SuccessClient from "./successClient";

export const dynamic = "force-dynamic";

type SP = {
  orderId?: string;
  token?: string;
  session_id?: string;
};

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<SP>;
}) {
  const sp = await searchParams;
  const orderId = sp?.orderId;

  if (!orderId) {
    return (
      <section className="mx-auto w-full max-w-4xl px-6 py-12">
        <div className="rounded-3xl border border-slate-800 bg-slate-900/60 p-6">
          <h1 className="text-xl font-semibold text-white">Brak orderId</h1>
          <p className="mt-2 text-sm text-slate-300">Nie mogę sprawdzić statusu płatności.</p>
        </div>
      </section>
    );
  }

  return <SuccessClient orderId={orderId} accessToken={sp?.token} />;
}