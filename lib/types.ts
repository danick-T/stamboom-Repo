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
  /** Has passed away (shown with a white dove). */
  deceased?: boolean;
  /** A few lines about this person. */
  description?: string;
  /**
   * Address of the photo, when there is one. For a person linked to an account
   * this is the account's profile picture (or nothing → initials).
   */
  photo?: string;
  /** For a linked person: the photo the tree's owner chose (kept for after an unlink). */
  ownPhoto?: string;
  /** The account linked to this person (a tree member, or the owner on the root). */
  account?: PersonAccount;
};

/** Profile of the account linked to a person, as others may see it (age, never the birth date). */
export type PersonAccount = {
  userId: string;
  username: string | null;
  /** First and last name of the account. */
  fullName: string;
  age?: number;
  school?: string;
  city?: string;
  bio?: string;
  /** "owner" for the tree's owner on the root person; otherwise the member's rights. */
  role: "owner" | "viewer" | "editor";
};

export type RelationKey =
  | "self"
  | "parent"
  | "sibling"
  | "stepsibling"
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

/** How a new person is added, seen from the person it is added to. */
export type AddKind =
  | "parent"
  | "partner"
  | "child"
  | "sibling"
  | "grandparent"
  | "auntUncle"
  | "cousin"
  | "cousinChild";

export type PersonDraft = {
  name: string | null;
  gender: Gender;
  prefix?: string;
  nickname?: string;
  realName?: string;
  location?: string;
  description?: string;
  deceased?: boolean;
};

export type AddRequest = {
  kind: AddKind;
  /** Person it is added to (parent/partner/child/sibling). Default: the root. */
  targetId?: string;
  /** Mom's or dad's side, for a grandparent or an aunt/uncle. */
  side?: "mom" | "dad";
  /** The aunt/uncle (for a cousin) or the cousin (for a cousin's child). */
  viaId?: string;
  /** For a child: the other parent, if known. For a half-sibling: their other parent, if known. */
  otherParentId?: string | null;
  /** For a sibling: the one parent they share (a half-sibling). Default: both parents. */
  shareParent?: string;
  /** For a partner. */
  partnerStatus?: "current" | "ex";
  person: PersonDraft;
};

export type Lang = "fr" | "nl" | "en" | "it";
export const LANGS: Lang[] = ["fr", "nl", "en", "it"];
