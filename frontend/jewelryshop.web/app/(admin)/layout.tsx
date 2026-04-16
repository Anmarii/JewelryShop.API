"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AdminSidebar } from "@/components/layout/AdminSidebar";
import { AdminTopbar } from "@/components/layout/AdminTopbar";
import { getAuthMe } from "@/features/auth/api";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [status, setStatus] = useState<"loading" | "admin" | "customer" | "anonymous">("loading");

  useEffect(() => {
    let cancelled = false;

    async function loadAuthState() {
      try {
        const me = await getAuthMe();
        if (cancelled) return;

        if (!me) {
          setStatus("anonymous");
          return;
        }

        setStatus(me.role === "Admin" ? "admin" : "customer");
      } catch {
        if (!cancelled) setStatus("anonymous");
      }
    }

    void loadAuthState();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (status === "loading") return;

    if (status === "anonymous") {
      router.replace(`/login?redirect=${encodeURIComponent(pathname)}`);
      return;
    }

    if (status === "customer") {
      router.replace("/account");
    }
  }, [status, pathname, router]);

  if (status !== "admin") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-100 p-6">
        <p className="text-sm text-zinc-600">Sprawdzanie uprawnień...</p>
      </div>
    );
  }
  return (
   <div className="grid min-h-screen grid-cols-1 bg-zinc-100 lg:grid-cols-[260px_1fr]">
      <div className="hidden lg:block">
        <AdminSidebar />
      </div>

      <div className="flex min-w-0 flex-col">
        <AdminTopbar />
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
