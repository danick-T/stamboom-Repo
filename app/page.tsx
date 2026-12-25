import { TreeApp } from "@/components/tree/TreeApp";
import { Welcome } from "@/components/tree/Welcome";
import { isAdmin } from "@/lib/access";
import { countIncoming } from "@/lib/friends";
import { getLang } from "@/lib/i18n/server";
import { requireUser } from "@/lib/session";
import { getTreeByOwner, loadPeople } from "@/lib/trees";

export default async function Home() {
  // Checked on the server before any family data is sent to the browser.
  const user = await requireUser();
  const lang = await getLang();
  const tree = await getTreeByOwner(user.id);
  if (!tree) return <Welcome lang={lang} defaultName={user.name.split(" ")[0] ?? ""} />;
  const [people, requests] = await Promise.all([loadPeople(tree), countIncoming(user.id)]);
  return <TreeApp lang={lang} people={people} rootId={tree.rootPersonId} admin={isAdmin(user)} editable requests={requests} />;
}
