import type { Gender, Lang, Relation } from "../types";
import { LANGS } from "../types";
import { en } from "./en";
import { fr } from "./fr";
import { it } from "./it";
import { nl } from "./nl";
import type { Dictionary } from "./types";

export const dictionaries: Record<Lang, Dictionary> = { fr, nl, en, it };
export const DEFAULT_LANG: Lang = "fr";
export const LANG_COOKIE = "lang";
export const LANG_NAMES: Record<Lang, string> = { fr: "Français", nl: "Nederlands", en: "English", it: "Italiano" };

export function toLang(value: string | undefined | null): Lang {
  return LANGS.includes(value as Lang) ? (value as Lang) : DEFAULT_LANG;
}

const gi = (g: Gender) => (g === "m" ? 0 : g === "f" ? 1 : 2);

/** "Cousine" — the label on a card (first relation only). */
export function shortLabel(d: Dictionary, rels: Relation[], gender: Gender): string {
  return rels.map((r) => d.relation[r.key].short[gi(gender)]).join(" · ");
}

/** "la fille d'une cousine" — one relation as it appears in a sentence. */
export function phrase(d: Dictionary, rel: Relation, gender: Gender): string {
  const words = d.relation[rel.key];
  const main = words.phrase[gi(gender)];
  if (!words.via || !rel.via) return main;
  const via = words.via(rel.via);
  return words.viaBefore ? `${via} ${main}` : `${main} ${via}`;
}

/** "Aline est la cousine de Danick." */
export function relationSentence(d: Dictionary, name: string, rels: Relation[], gender: Gender, rootName: string): string {
  if (rels.some((r) => r.key === "self")) return d.selfSentence(rootName);
  return d.sentence(name, rels.map((r) => phrase(d, r, gender)), rootName);
}
