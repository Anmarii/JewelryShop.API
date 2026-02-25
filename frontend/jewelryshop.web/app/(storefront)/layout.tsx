import { StorefrontFooter } from "@/components/layout/StorefrontFooter";
import { StorefrontHeader } from "@/components/layout/StorefrontHeader";

export default function StorefrontLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-screen flex-col">
      {/* Ambient: delikatny rainforest background dla całego storefront */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-amazon-hero" />
        <div className="absolute inset-0 bg-leaf-pattern bg-repeat opacity-35 [background-size:240px_240px]" />
        <div className="absolute inset-0 bg-rain-sheen opacity-25 animate-rain-drift" />
        <div className="absolute -inset-24 bg-white/30 blur-3xl animate-mist-pulse" />
      </div>

      <StorefrontHeader />
      <main className="flex-1">{children}</main>
      <StorefrontFooter />
    </div>
  );
}