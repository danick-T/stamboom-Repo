import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { LogoutButton } from "@/components/auth/forms";
import { canViewTree } from "@/lib/access";
import { dictionaries } from "@/lib/i18n";
import { getLang } from "@/lib/i18n/server";
import { getUser } from "@/lib/session";

export default async function PendingPage() {
  const user = await getUser();
  if (!user) redirect("/login");
  if (canViewTree(user)) redirect("/");
  const lang = await getLang();
  const d = dictionaries[lang];
  const rejected = user.status === "rejected";
  return (
    <AuthShell d={d} lang={lang} title={rejected ? d.ui.rejectedTitle : d.ui.pendingTitle}>
      <p className="text-sm leading-relaxed">{rejected ? d.ui.rejectedBody : d.ui.pendingBody}</p>
      <p className="mt-4 text-xs text-muted">{user.email}</p>
      <LogoutButton
        label={d.ui.logout}
        className="mt-5 w-full rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-semibold hover:bg-paper"
      />
    </AuthShell>
  );
}
