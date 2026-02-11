import { AdminSidebar } from "@/components/layout/AdminSidebar";
import { AdminTopbar } from "@/components/layout/AdminTopbar";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen grid-cols-[260px_1fr] bg-slate-950">
      <AdminSidebar />
      <div className="flex flex-col">
        <AdminTopbar />
        <main className="flex-1 px-8 py-6">{children}</main>
      </div>
    </div>
  );
}
