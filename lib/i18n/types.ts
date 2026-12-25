import type { RelationKey } from "../types";

/** Index order for gendered words: [male, female, unknown]. */
export type Gendered = [string, string, string];

export type RelationWords = {
  /** Label on a card: "Cousine". */
  short: Gendered;
  /** Used in a sentence: "la cousine" (fr), "de nicht" (nl). */
  phrase: Gendered;
  /** Adds the connecting cousin: "d'une cousine". Gets that cousin's gender. */
  via?: (gender: string) => string;
  /** Put `via` before the phrase ("cousin's partner") instead of after. */
  viaBefore?: boolean;
};

export type Dictionary = {
  relation: Record<RelationKey, RelationWords>;
  sentence: (name: string, phrases: string[], root: string) => string;
  selfSentence: (root: string) => string;
  ui: {
    appName: string;
    tagline: string;
    unknownName: string;
    unknownHint: string;
    someone: string;
    uncertain: string;
    search: string;
    noResults: string;
    filterAll: string;
    filterMom: string;
    filterDad: string;
    center: string;
    close: string;
    parents: string;
    partners: string;
    children: string;
    alsoKnownAs: string;
    realName: string;
    location: string;
    language: string;
    logout: string;
    admin: string;
    login: string;
    register: string;
    email: string;
    password: string;
    newPassword: string;
    yourName: string;
    continueWithGoogle: string;
    googleSoon: string;
    or: string;
    noAccount: string;
    haveAccount: string;
    forgotPassword: string;
    sendResetLink: string;
    resetSent: string;
    setNewPassword: string;
    passwordChanged: string;
    passwordHint: string;
    checkEmailTitle: string;
    checkEmailBody: string;
    emailVerified: string;
    pendingTitle: string;
    pendingBody: string;
    rejectedTitle: string;
    rejectedBody: string;
    errorGeneric: string;
    errorCredentials: string;
    errorNotVerified: string;
    errorTooMany: string;
    adminTitle: string;
    adminPending: string;
    adminApproved: string;
    adminRejected: string;
    approve: string;
    reject: string;
    revoke: string;
    nobody: string;
    backToTree: string;
    signedUpOn: string;
  };
  email: {
    verifySubject: string;
    verifyBody: string;
    verifyButton: string;
    resetSubject: string;
    resetBody: string;
    resetButton: string;
    approvedSubject: string;
    approvedBody: string;
    approvedButton: string;
    newRequestSubject: string;
    newRequestBody: (who: string) => string;
    newRequestButton: string;
  };
};
