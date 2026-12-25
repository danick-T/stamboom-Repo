import { AuthShell } from "@/components/auth/AuthShell";
import { ProfileForm } from "@/components/auth/ProfileForm";
import { dictionaries } from "@/lib/i18n";
import { getLang } from "@/lib/i18n/server";
import { splitName } from "@/lib/profile";
import { requireAccount } from "@/lib/session";

export default async function ProfilePage() {
  const me = await requireAccount();
  const lang = await getLang();
  const d = dictionaries[lang];
  const guess = splitName(me.name);
  const first = me.firstName ?? guess.first;
  const last = me.lastName ?? guess.last;
  return (
    <AuthShell d={d} lang={lang} title={me.username ? d.ui.profileTitle : d.ui.profileChoose}>
      <ProfileForm lang={lang} initial={{ username: me.username ?? "", firstName: first, lastName: last }} first={!me.username} />
    </AuthShell>
  );
}
