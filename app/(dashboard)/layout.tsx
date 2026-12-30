import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/auth";
import AppShell from "@/components/AppShell";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const profile = await getCurrentProfile();
  const supabase = await createClient();

  const { count } = await supabase
    .from("messages")
    .select("*", { count: "exact", head: true })
    .eq("ke", profile.id)
    .eq("dibaca", false);

  return (
    <AppShell profile={profile} unreadCount={count || 0}>
      {children}
    </AppShell>
  );
}
