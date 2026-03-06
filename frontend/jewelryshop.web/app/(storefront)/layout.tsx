import { StorefrontFooter } from "@/components/layout/StorefrontFooter";
import { StorefrontHeader } from "@/components/layout/StorefrontHeader";

export default function StorefrontLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-screen flex-col bg-storefront-glow">
      <StorefrontHeader />
      <main className="flex-1">{children}</main>
      <StorefrontFooter />
    </div>
  );
}