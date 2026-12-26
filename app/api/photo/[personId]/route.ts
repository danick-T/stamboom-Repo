import { canUseSite, canViewRole } from "@/lib/access";
import { auth } from "@/lib/auth";
import { roleInTree } from "@/lib/membership";
import { getPhoto, ownerOfPerson } from "@/lib/trees";
import { cleanId } from "@/lib/validate";

const notFound = () => new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });

/** A person's photo, only for those who may see the tree: its owner, linked members and the owner's friends. */
export async function GET(request: Request, ctx: RouteContext<"/api/photo/[personId]">) {
  const session = await auth.api.getSession({ headers: request.headers });
  const viewer = session?.user;
  if (!viewer || !canUseSite(viewer)) return notFound();
  const id = cleanId((await ctx.params).personId);
  if (!id) return notFound();
  const owner = await ownerOfPerson(id);
  if (!owner) return notFound();
  if (!canViewRole(await roleInTree(viewer.id, owner.treeId))) return notFound();
  const photo = await getPhoto(id);
  if (!photo) return notFound();
  return new Response(new Uint8Array(Buffer.from(photo.data, "base64")), {
    headers: {
      "Content-Type": photo.mime,
      // The address changes with every new photo (?v=…), so the browser may keep it.
      "Cache-Control": "private, max-age=86400",
      "Content-Security-Policy": "default-src 'none'",
    },
  });
}
