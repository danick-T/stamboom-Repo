import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { canSeeProfile, canUseSite } from "@/lib/access";
import { auth } from "@/lib/auth";
import { sharesTree } from "@/lib/membership";
import { areFriends } from "@/lib/trees";
import { cleanId } from "@/lib/validate";

const notFound = () => new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });

/** Someone's profile picture: for themselves, their friends and people who share a tree with them. */
export async function GET(request: Request, ctx: RouteContext<"/api/avatar/[userId]">) {
  const session = await auth.api.getSession({ headers: request.headers });
  const viewer = session?.user;
  if (!viewer || !canUseSite(viewer)) return notFound();
  const target = cleanId((await ctx.params).userId);
  if (!target) return notFound();
  if (viewer.id !== target) {
    const friends = await areFriends(viewer.id, target);
    const sharedTree = !friends && (await sharesTree(viewer.id, target));
    if (!canSeeProfile(viewer.id, target, { friends, sharedTree })) return notFound();
  }
  const [photo] = await db
    .select({ mime: schema.profilePhoto.mime, data: schema.profilePhoto.data })
    .from(schema.profilePhoto)
    .where(eq(schema.profilePhoto.userId, target))
    .limit(1);
  if (!photo) return notFound();
  return new Response(new Uint8Array(Buffer.from(photo.data, "base64")), {
    headers: {
      "Content-Type": photo.mime,
      // The address changes with every new picture (?v=…), so the browser may keep it.
      "Cache-Control": "private, max-age=86400",
      "Content-Security-Policy": "default-src 'none'",
    },
  });
}
