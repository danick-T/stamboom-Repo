import { TreeApp } from "@/components/tree/TreeApp";
import { Welcome } from "@/components/tree/Welcome";
import { redirect } from "next/navigation";
import { canOwnTree, isAdmin } from "@/lib/access";
import { getLang } from "@/lib/i18n/server";
import { navCounts } from "@/lib/nav";
import { requireUser } from "@/lib/session";
import { getTreeByOwner, loadPeople } from "@/lib/trees";
import { cleanId } from "@/lib/validate";

export default async function Home({ searchParams }: PageProps<"/">) {
  // Checked on the server before any family data is sent to the browser.
  const user = await requireUser();
  // Admins manage accounts and have no tree.
  if (!canOwnTree(user)) redirect("/admin");
  const lang = await getLang();
  const tree = await getTreeByOwner(user.id);
  if (!tree) return <Welcome lang={lang} defaultName={user.name.split(" ")[0] ?? ""} />;
  const [people, counts, query] = await Promise.all([loadPeople(tree), navCounts(user.id), searchParams]);
  // ?focus=<personId> (from the family list): start on that person, if they are in this tree.
  const wanted = cleanId(query.focus);
  const startId = wanted && people.some((p) => p.id === wanted) ? wanted : undefined;
  return <TreeApp lang={lang} people={people} rootId={tree.rootPersonId} startId={startId} admin={isAdmin(user)} role="owner" counts={counts} viewerName={user.name} />;
}
