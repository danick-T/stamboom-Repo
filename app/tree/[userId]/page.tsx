import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { TreeApp } from "@/components/tree/TreeApp";
import { canViewTree, isAdmin } from "@/lib/access";
import { countIncoming } from "@/lib/friends";
import { dictionaries } from "@/lib/i18n";
import { getLang } from "@/lib/i18n/server";
import { requireUser } from "@/lib/session";
import { areFriends, getTreeByOwner, loadPeople } from "@/lib/trees";
import { cleanId } from "@/lib/validate";

/** A friend's tree, to look at only. */
export default async function FriendTree({ params }: PageProps<"/tree/[userId]">) {
  const user = await requireUser();
  const ownerId = cleanId((await params).userId);
  if (!ownerId) notFound();
  if (ownerId === user.id) redirect("/");
  if (!canViewTree(user.id, ownerId, await areFriends(user.id, ownerId))) notFound();
  const lang = await getLang();
  const tree = await getTreeByOwner(ownerId);
  if (!tree) {
    const d = dictionaries[lang];
    return (
      <AuthShell d={d} lang={lang} title={d.ui.friends}>
        <p className="text-sm">{d.ui.noTreeYet}</p>
        <Link href="/friends" className="mt-4 block text-sm text-muted underline">
          ← {d.ui.friends}
        </Link>
      </AuthShell>
    );
  }
  const [people, requests] = await Promise.all([loadPeople(tree), countIncoming(user.id)]);
  return <TreeApp lang={lang} people={people} rootId={tree.rootPersonId} admin={isAdmin(user)} editable={false} requests={requests} />;
}
