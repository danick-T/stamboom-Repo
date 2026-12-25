import { TreeApp } from "@/components/tree/TreeApp";
import { people, ROOT_ID } from "@/data/family";
import { isAdmin } from "@/lib/access";
import { getLang } from "@/lib/i18n/server";
import { requireApprovedUser } from "@/lib/session";

export default async function Home() {
  // Checked on the server before any family data is sent to the browser.
  const user = await requireApprovedUser();
  const lang = await getLang();
  return <TreeApp lang={lang} people={people} rootId={ROOT_ID} admin={isAdmin(user)} />;
}
