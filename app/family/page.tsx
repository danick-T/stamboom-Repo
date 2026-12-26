import { redirect } from "next/navigation";
import { FamilyList } from "@/components/family/FamilyList";
import { AppHeader } from "@/components/nav/AppHeader";
import { isAdmin } from "@/lib/access";
import { getLang } from "@/lib/i18n/server";
import { navCounts } from "@/lib/nav";
import { requireUser } from "@/lib/session";
import { getTreeByOwner, loadPeople } from "@/lib/trees";

/** "Family members": everyone in my own tree as a list. */
export default async function FamilyPage() {
  // Checked on the server before any family data is sent to the browser.
  const user = await requireUser();
  if (isAdmin(user)) redirect("/admin");
  const tree = await getTreeByOwner(user.id);
  if (!tree) redirect("/");
  const [lang, people, counts] = await Promise.all([getLang(), loadPeople(tree), navCounts(user.id)]);
  return (
    <>
      <AppHeader lang={lang} active="family" counts={counts} admin={false} viewerName={user.name} />
      <FamilyList lang={lang} people={people} rootId={tree.rootPersonId} />
    </>
  );
}
