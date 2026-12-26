import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { TreeApp } from "@/components/tree/TreeApp";
import { canViewRole, isAdmin } from "@/lib/access";
import { countIncoming } from "@/lib/friends";
import { dictionaries } from "@/lib/i18n";
import { getLang } from "@/lib/i18n/server";
import { roleInTreeOf } from "@/lib/membership";
import { requireUser } from "@/lib/session";
import { getTreeByOwner, loadPeople } from "@/lib/trees";
import { cleanId } from "@/lib/validate";

/** Someone else's tree: a friend's (to look at) or one you are linked in (to look at, or to edit as an editor). */
export default async function FriendTree({ params }: PageProps<"/tree/[userId]">) {
  const user = await requireUser();
  const ownerId = cleanId((await params).userId);
  if (!ownerId) notFound();
  if (ownerId === user.id) redirect("/");
  const { role } = await roleInTreeOf(user.id, ownerId);
  if (!role || !canViewRole(role)) notFound();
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
  // A linked member starts in the middle of the tree, as themselves.
  const me = people.find((p) => p.account?.userId === user.id);
  return (
    <TreeApp
      lang={lang}
      people={people}
      rootId={tree.rootPersonId}
      startId={me?.id}
      admin={isAdmin(user)}
      role={role}
      requests={requests}
      viewerName={user.name}
    />
  );
}
