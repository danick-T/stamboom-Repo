export type Gender = "m" | "f" | "u";
export type Side = "self" | "mom" | "dad";

export type Partner = { id: string; status: "current" | "ex" };

export type Person = {
  /** Unique, never changes. Used for links. */
  id: string;
  /** First name. `null` = name not known yet (shown as a placeholder). */
  name: string | null;
  /** How Danick addresses them: "Tata", "Tonton", "Papa", "Mama", "Ma". */
  prefix?: string;
  /** Extra nickname, e.g. "Le Général". */
  nickname?: string;
  /** Real name when `name` is a nickname, e.g. Papa Docta → "Daniel". */
  realName?: string;
  gender: Gender;
  side: Side;
  parents: string[];
  partners: Partner[];
  location?: string;
  /** Roles added by hand, on top of the computed relation. */
  roles?: "godparent"[];
  /** Place in the tree still to be confirmed. */
  uncertain?: boolean;
};

export type RelationKey =
  | "self"
  | "parent"
  | "sibling"
  | "stepparent"
  | "grandparent"
  | "auntUncle"
  | "cousin"
  | "cousinPartner"
  | "cousinChild"
  | "godparent"
  | "relative";

export type Relation = {
  key: RelationKey;
  /** Gender of the connecting cousin, for "cousin's partner" / "cousin's child". */
  via?: Gender;
};

export type Lang = "fr" | "nl" | "en" | "it";
export const LANGS: Lang[] = ["fr", "nl", "en", "it"];
