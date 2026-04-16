"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

import { AccountSidebar } from "@/components/layout/AccountSidebar";
import { AccountCustomerHeader } from "@/components/layout/AccountCustomerHeader";
import { getMeProfile } from "@/features/account/api";
import { ApiError } from "@/lib/api/client";
import { getAuthChangedEventName } from "@/features/auth/api";

type AreaAuthRole = "anonymous" | "customer" | "admin";

function mapProfileRole(role: string | null | undefined): AreaAuthRole {
  if (role === "Admin") return "admin";
  if (role === "Customer") return "customer";
  return "anonymous";
}

export default function AccountAreaLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  const [authRole, setAuthRole] = useState<AreaAuthRole | null>(null);

  const isAuthPage = useMemo(
    () => pathname === "/account/login" || pathname === "/account/register",
    [pathname],
  );

  useEffect(() => {
    let cancelled = false;

    async function syncAuthState() {
      try {
        const profile = await getMeProfile();
        if (cancelled) return;

        setAuthRole(mapProfileRole(profile.role));
      } catch (e: unknown) {
        if (cancelled) return;

        if (e instanceof ApiError && e.status === 401) {
          setAuthRole("anonymous");
          return;
        }

        setAuthRole("anonymous");
      }
    }

    void syncAuthState();

    const authEvent = getAuthChangedEventName();
    const onAuthChange = () => {
      void syncAuthState();
    };

    window.addEventListener(authEvent, onAuthChange);
    window.addEventListener("storage", onAuthChange);

    return () => {
      cancelled = true;
      window.removeEventListener(authEvent, onAuthChange);
      window.removeEventListener("storage", onAuthChange);
    };
  }, [pathname]);

  useEffect(() => {
    if (authRole === null) return;

    if (authRole === "admin" && pathname.startsWith("/account")) {
      router.replace("/admin");
      return;
    }

    if (authRole === "anonymous" && !isAuthPage) {
      router.replace(`/account/login?redirect=${encodeURIComponent(pathname)}`);
    }
  }, [authRole, pathname, router, isAuthPage]);

  if (isAuthPage) {
    return <div className="w-full px-4 py-8 md:px-6">{children}</div>;
  }

  if (authRole === null) {
    return (
      <div className="w-full px-4 py-8 md:px-6">
        <div className="rounded-3xl border border-border bg-white p-6 shadow-card">
          <p className="text-sm text-muted-foreground">Ładowanie konta...</p>
        </div>
      </div>
    );
  }

  if (authRole !== "customer") {
    return (
      <div className="w-full px-4 py-8 md:px-6">
        <div className="rounded-3xl border border-border bg-white p-6 shadow-card">
          <p className="text-sm text-muted-foreground">Przekierowywanie...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full px-4 py-8 md:px-6">
      <AccountCustomerHeader />
      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        <AccountSidebar />
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}