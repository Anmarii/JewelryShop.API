import { AccountSidebar } from "@/components/layout/AccountSidebar";

export default function AccountAreaLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="w-full px-4 py-8 md:px-6">
      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        <AccountSidebar />
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}