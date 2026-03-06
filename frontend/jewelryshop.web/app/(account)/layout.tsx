import { StorefrontFooter } from "@/components/layout/StorefrontFooter";
import { StorefrontHeader } from "@/components/layout/StorefrontHeader";

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-screen flex-col bg-storefront-glow">
      <StorefrontHeader />
      <main className="mx-auto flex w-full max-w-6xl flex-1 items-start justify-center px-6 py-12 md:py-16">
        <div className="w-full max-w-xl">{children}</div>
      </main>
      <StorefrontFooter />
    </div>
  );
}