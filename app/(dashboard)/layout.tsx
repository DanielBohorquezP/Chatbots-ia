import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { DashboardSidebarContent } from "@/components/dashboard-sidebar";
import { MobileNav } from "@/components/mobile-nav";
import { UserMenu } from "@/components/user-menu";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("nombre, email")
    .eq("id", user.id)
    .single();

  const nombre = profile?.nombre ?? user.email ?? "Usuario";
  const email = profile?.email ?? user.email ?? "";

  return (
    <div className="flex min-h-dvh bg-muted/40">
      <aside className="hidden w-64 shrink-0 border-r border-border bg-sidebar md:flex">
        <DashboardSidebarContent />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-border bg-background px-4 md:px-6">
          <div className="flex items-center gap-3">
            <MobileNav />
          </div>
          <UserMenu nombre={nombre} email={email} />
        </header>

        <main className="flex-1 px-4 py-6 md:px-8 md:py-8">{children}</main>
      </div>
    </div>
  );
}
