import { StorefrontFooter } from "@/components/layout/StorefrontFooter";
import { StorefrontHeader } from "@/components/layout/StorefrontHeader";

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-screen flex-col bg-storefront-glow">
      <StorefrontHeader />
      <main className="w-full flex-1 px-0 py-6 md:py-8">{children}</main>
      <StorefrontFooter />
    </div>
  );
}