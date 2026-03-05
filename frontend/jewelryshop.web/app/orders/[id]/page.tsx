import OrderClient from "./orderClient";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ token?: string }>;
};

export default async function Page({ params, searchParams }: Props) {
  const { id } = await params;
  const sp = await searchParams;

  return <OrderClient orderId={id} accessToken={sp?.token} />;
}