type Props = {
  message: string;
};

export function CartAlert({ message }: Props) {
  return <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-800">{message}</div>;
}
