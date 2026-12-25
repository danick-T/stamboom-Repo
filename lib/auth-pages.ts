import "server-only";
import { redirect } from "next/navigation";
import { getUser } from "./session";

/** Auth pages: someone already signed in goes straight on. */
export async function redirectIfSignedIn() {
  if (await getUser()) redirect("/");
}
