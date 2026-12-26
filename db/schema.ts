import { bigint, boolean, date, index, integer, pgTable, primaryKey, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";

// Tables used by Better Auth. The JS keys must match Better Auth's field names.

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  /** "active", or "blocked" by the admin. Older rows may say "pending"/"approved" (= active) or "rejected" (= blocked). */
  status: text("status").notNull().default("active"),
  /** "admin" (Danick) or "member". */
  role: text("role").notNull().default("member"),
  /** Language for emails, from the site's language switch at sign-up. */
  lang: text("lang").notNull().default("fr"),
  /**
   * Unique handle in the app (lowercase, 3–30 of a-z 0-9 _ .), set at sign-up.
   * Older accounts choose one on their next visit, so it can still be empty.
   */
  username: text("username").unique(),
  firstName: text("first_name"),
  lastName: text("last_name"),
  // Optional "about me" (never asked at sign-up). Others only ever see the age, not the date.
  birthDate: date("birth_date", { mode: "string" }),
  school: text("school"),
  city: text("city"),
  bio: text("bio"),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at").notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (t) => [index("session_user_id_idx").on(t.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at"),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [index("account_user_id_idx").on(t.userId)],
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [index("verification_identifier_idx").on(t.identifier)],
);

export const rateLimit = pgTable("rate_limit", {
  id: text("id").primaryKey(),
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
});

// ── Family trees ──────────────────────────────────────────────────────────

/** One tree per user. The root person is the user themself. */
export const tree = pgTable("tree", {
  id: text("id").primaryKey(),
  ownerId: text("owner_id")
    .notNull()
    .unique()
    .references(() => user.id, { onDelete: "cascade" }),
  rootPersonId: text("root_person_id").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const person = pgTable(
  "person",
  {
    id: text("id").primaryKey(),
    treeId: text("tree_id")
      .notNull()
      .references(() => tree.id, { onDelete: "cascade" }),
    /** null = name not known yet. */
    name: text("name"),
    prefix: text("prefix"),
    nickname: text("nickname"),
    realName: text("real_name"),
    /** "m", "f" or "u". */
    gender: text("gender").notNull().default("u"),
    location: text("location"),
    description: text("description"),
    /** Extra roles, e.g. ["godparent"]. */
    roles: text("roles").array().notNull().default([]),
    uncertain: boolean("uncertain").notNull().default(false),
    /** Has passed away (shown with a white dove). */
    deceased: boolean("deceased").notNull().default(false),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [index("person_tree_id_idx").on(t.treeId)],
);

/** Kept apart from `person` so loading a tree stays light. */
export const personPhoto = pgTable("person_photo", {
  personId: text("person_id")
    .primaryKey()
    .references(() => person.id, { onDelete: "cascade" }),
  mime: text("mime").notNull(),
  /** Base64 of a small (max 480 px) image. */
  data: text("data").notNull(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const parentLink = pgTable(
  "parent_link",
  {
    parentId: text("parent_id")
      .notNull()
      .references(() => person.id, { onDelete: "cascade" }),
    childId: text("child_id")
      .notNull()
      .references(() => person.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.parentId, t.childId] }), index("parent_link_child_idx").on(t.childId)],
);

/** A couple. `aId` < `bId`, so each pair is stored once. */
export const partnership = pgTable(
  "partnership",
  {
    aId: text("a_id")
      .notNull()
      .references(() => person.id, { onDelete: "cascade" }),
    bId: text("b_id")
      .notNull()
      .references(() => person.id, { onDelete: "cascade" }),
    /** "current" or "ex". */
    status: text("status").notNull().default("current"),
  },
  (t) => [primaryKey({ columns: [t.aId, t.bId] }), index("partnership_b_idx").on(t.bId)],
);

/** A friend request; once accepted, both can see each other's tree. */
export const friendship = pgTable(
  "friendship",
  {
    id: text("id").primaryKey(),
    requesterId: text("requester_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    addresseeId: text("addressee_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    /** "pending" or "accepted". A declined request is deleted. */
    status: text("status").notNull().default("pending"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("friendship_pair_idx").on(t.requesterId, t.addresseeId),
    index("friendship_addressee_idx").on(t.addresseeId),
  ],
);

/** An account's own profile picture (small, like person photos). */
export const profilePhoto = pgTable("profile_photo", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  mime: text("mime").notNull(),
  data: text("data").notNull(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

/**
 * An account linked to a person in someone's tree. The account sees the tree;
 * "editor" may also change it. The owner is linked to the root without a row.
 */
export const treeMember = pgTable(
  "tree_member",
  {
    id: text("id").primaryKey(),
    treeId: text("tree_id")
      .notNull()
      .references(() => tree.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    personId: text("person_id")
      .notNull()
      .references(() => person.id, { onDelete: "cascade" }),
    /** "viewer" or "editor". */
    role: text("role").notNull().default("viewer"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("tree_member_tree_user_idx").on(t.treeId, t.userId),
    uniqueIndex("tree_member_person_idx").on(t.personId),
    index("tree_member_user_idx").on(t.userId),
  ],
);

/**
 * An open invitation to become a person in a tree: a link (only the hash of
 * its secret is stored) or an invite to one account. Deleted once used,
 * declined or revoked. At most one per person.
 */
export const treeInvite = pgTable(
  "tree_invite",
  {
    id: text("id").primaryKey(),
    treeId: text("tree_id")
      .notNull()
      .references(() => tree.id, { onDelete: "cascade" }),
    personId: text("person_id")
      .notNull()
      .references(() => person.id, { onDelete: "cascade" }),
    createdBy: text("created_by")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    /** "link" or "user". */
    kind: text("kind").notNull(),
    tokenHash: text("token_hash").unique(),
    inviteeId: text("invitee_id").references(() => user.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("tree_invite_person_idx").on(t.personId), index("tree_invite_invitee_idx").on(t.inviteeId)],
);
