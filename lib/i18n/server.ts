import "server-only";
import { cookies } from "next/headers";
import { dictionaries, LANG_COOKIE, toLang } from ".";

export async function getLang() {
  return toLang((await cookies()).get(LANG_COOKIE)?.value);
}

export async function getDict() {
  return dictionaries[await getLang()];
}
