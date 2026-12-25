import "server-only";
import type { Person } from "@/lib/types";

/**
 * Danick's family. One entry per person.
 *
 * - To add a name you learned: replace `name: null` with the name.
 * - To add a person: copy a line, give a new unique `id`, and fill in `parents`.
 * - Partners only need to be listed on one of the two people.
 * - The relation to Danick ("cousin", "aunt", ...) is computed automatically.
 *
 * gender: "m" = male, "f" = female, "u" = unknown.
 * side: "self" = Danick and Danick's brothers and sisters, "mom" = Lydie's side, "dad" = William's side.
 */
export const ROOT_ID = "danick";

export const people: Person[] = [
  // ── Danick, parents, brothers and sisters ──────────────────────────────
  { id: "danick", name: "Danick", gender: "m", side: "self", parents: ["lydie", "william"], partners: [] },
  { id: "lydie", name: "Lydie", gender: "f", side: "mom", parents: ["mbombo-sita", "amos-rene"], partners: [{ id: "william", status: "ex" }] },
  { id: "william", name: "William", gender: "m", side: "dad", parents: ["grandpa-dad", "mbombo"], partners: [{ id: "blandine", status: "current" }, { id: "william-ex", status: "ex" }] },
  { id: "blandine", name: "Blandine", gender: "f", side: "dad", parents: [], partners: [] },
  { id: "william-ex", name: null, gender: "f", side: "dad", parents: [], partners: [] },

  { id: "lydiane", name: "Lydiane", gender: "f", side: "self", parents: ["lydie", "william"], partners: [] },
  { id: "gaelle", name: "Gaëlle", gender: "f", side: "self", parents: ["lydie", "william"], partners: [] },
  { id: "dorise", name: "Dorise", gender: "f", side: "self", parents: ["william", "william-ex"], partners: [] },
  { id: "hillary", name: "Hillary", gender: "u", side: "self", parents: ["william", "blandine"], partners: [] },
  { id: "little-sister", name: null, gender: "f", side: "self", parents: ["william", "blandine"], partners: [] },
  { id: "william-jr", name: "William jr.", gender: "m", side: "self", parents: ["william", "blandine"], partners: [] },

  // ── Mom's side (Lydie) ──────────────────────────────────────────────────
  { id: "mbombo-sita", name: "Mbombo Sita", gender: "f", side: "mom", parents: [], partners: [{ id: "amos-rene", status: "current" }] },
  { id: "amos-rene", name: "Amos-rene", gender: "m", side: "mom", parents: [], partners: [] },

  { id: "berthe", prefix: "Tata", name: "Berthe", nickname: "Le Général", gender: "f", side: "mom", parents: ["mbombo-sita", "amos-rene"], partners: [], location: "Pays-Bas" },

  { id: "jeanne", prefix: "Tata", name: "Jeanne", gender: "f", side: "mom", parents: ["mbombo-sita", "amos-rene"], partners: [{ id: "roger-mom", status: "current" }], location: "Pays-Bas" },
  { id: "roger-mom", prefix: "Tonton", name: "Roger", gender: "m", side: "mom", parents: [], partners: [], location: "Pays-Bas" },

  { id: "guy", prefix: "Tonton", name: "Guy", gender: "m", side: "mom", parents: ["mbombo-sita", "amos-rene"], partners: [], location: "bled" },
  { id: "bienvenu", name: "Bienvenu", gender: "m", side: "mom", parents: ["guy"], partners: [{ id: "bienvenu-wife", status: "current" }] },
  { id: "bienvenu-wife", name: null, gender: "f", side: "mom", parents: [], partners: [] },
  { id: "raelle", name: "Raëlle", gender: "f", side: "mom", parents: ["bienvenu", "bienvenu-wife"], partners: [] },
  { id: "bienvenu-child-2", name: null, gender: "u", side: "mom", parents: ["bienvenu", "bienvenu-wife"], partners: [] },
  { id: "bienvenu-child-3", name: null, gender: "u", side: "mom", parents: ["bienvenu", "bienvenu-wife"], partners: [] },
  { id: "bienvenu-child-4", name: null, gender: "u", side: "mom", parents: ["bienvenu", "bienvenu-wife"], partners: [] },
  { id: "guy-child-2", name: null, gender: "u", side: "mom", parents: ["guy"], partners: [] },
  { id: "guy-child-3", name: null, gender: "u", side: "mom", parents: ["guy"], partners: [] },
  { id: "guy-child-4", name: null, gender: "u", side: "mom", parents: ["guy"], partners: [] },
  { id: "guy-child-5", name: null, gender: "u", side: "mom", parents: ["guy"], partners: [] },
  { id: "guy-child-6", name: null, gender: "u", side: "mom", parents: ["guy"], partners: [] },

  { id: "paul", prefix: "Tonton", name: "Paul", gender: "m", side: "mom", parents: ["mbombo-sita", "amos-rene"], partners: [{ id: "paul-wife", status: "current" }], location: "bled" },
  { id: "paul-wife", name: null, gender: "f", side: "mom", parents: [], partners: [] },
  { id: "erico", name: "Erico", gender: "m", side: "mom", parents: ["paul", "paul-wife"], partners: [], location: "France" },
  { id: "petite-mamie", name: "Petite Mamie", gender: "f", side: "mom", parents: ["paul", "paul-wife"], partners: [], location: "Belgique" },
  { id: "lydiane-2", name: "Lydiane", nickname: "Lydiane 2", gender: "f", side: "mom", parents: ["petite-mamie"], partners: [] },
  { id: "petite-mamie-child-2", name: null, gender: "u", side: "mom", parents: ["petite-mamie"], partners: [] },

  { id: "ma-so", prefix: "Ma", name: "So", gender: "f", side: "mom", parents: ["mbombo-sita", "amos-rene"], partners: [{ id: "ma-so-ex", status: "ex" }, { id: "ma-so-partner", status: "current" }], location: "bled" },
  { id: "ma-so-ex", name: null, gender: "m", side: "mom", parents: [], partners: [] },
  { id: "ma-so-partner", name: null, gender: "m", side: "mom", parents: [], partners: [] },
  { id: "marie-jo", name: "Marie Jo", gender: "f", side: "mom", parents: ["ma-so", "ma-so-ex"], partners: [] },
  { id: "nathan", name: "Nathan", gender: "m", side: "mom", parents: ["ma-so", "ma-so-ex"], partners: [] },
  { id: "ladjo", name: "Ladjo", realName: "Marthe", gender: "f", side: "mom", parents: ["ma-so", "ma-so-partner"], partners: [] },

  { id: "famie", name: "Famie", realName: "Marthe", gender: "f", side: "mom", parents: ["mbombo-sita", "amos-rene"], partners: [] },
  { id: "gracie", name: "Gracie", gender: "f", side: "mom", parents: ["famie"], partners: [] },
  { id: "aline", name: "Aline", gender: "f", side: "mom", parents: ["famie"], partners: [] },
  { id: "noemi", name: "Noemi", gender: "f", side: "mom", parents: ["famie"], partners: [] },

  // ── Dad's side (William) ────────────────────────────────────────────────
  { id: "grandpa-dad", name: null, gender: "m", side: "dad", parents: [], partners: [{ id: "mbombo", status: "current" }] },
  { id: "mbombo", name: "Mbombo", gender: "f", side: "dad", parents: [], partners: [] },

  { id: "roger-dad", prefix: "Tonton", name: "Roger", gender: "m", side: "dad", parents: ["grandpa-dad", "mbombo"], partners: [{ id: "pauline", status: "current" }] },
  { id: "pauline", prefix: "Tata", name: "Pauline", gender: "f", side: "dad", parents: [], partners: [] },
  { id: "anais", name: "Anaïs", gender: "f", side: "dad", parents: ["roger-dad", "pauline"], partners: [] },
  { id: "manuella", name: "Manuella", gender: "f", side: "dad", parents: ["roger-dad", "pauline"], partners: [] },
  { id: "aliza", name: "Aliza", gender: "f", side: "dad", parents: ["roger-dad", "pauline"], partners: [] },
  { id: "kathy", name: "Kathy", gender: "f", side: "dad", parents: ["pauline"], partners: [] },
  { id: "sophie", name: "Sophie", gender: "f", side: "dad", parents: ["kathy"], partners: [] },

  { id: "monique", prefix: "Tata", name: "Monique", gender: "f", side: "dad", parents: ["grandpa-dad", "mbombo"], partners: [] },
  { id: "grace", prefix: "Tata", name: "Grace", gender: "f", side: "dad", parents: ["monique"], partners: [{ id: "cedric", status: "current" }] },
  { id: "cedric", prefix: "Tonton", name: "Cedric", gender: "m", side: "dad", parents: [], partners: [] },
  { id: "keira", name: "Keïra", gender: "f", side: "dad", parents: ["grace", "cedric"], partners: [] },
  { id: "kalena", name: "Kalena", gender: "f", side: "dad", parents: ["grace", "cedric"], partners: [] },
  { id: "kacey", name: "Kacey", gender: "u", side: "dad", parents: ["grace", "cedric"], partners: [] },

  { id: "docta", prefix: "Papa", name: "Docta", realName: "Daniel", gender: "m", side: "dad", parents: ["grandpa-dad", "mbombo"], partners: [{ id: "marie-rose", status: "current" }], roles: ["godparent"] },
  { id: "marie-rose", prefix: "Mama", name: "Marie Rose", gender: "f", side: "dad", parents: [], partners: [] },
  { id: "enzo-mom", name: null, gender: "f", side: "dad", parents: ["marie-rose"], partners: [] },
  { id: "enzo", name: "Enzo", gender: "m", side: "dad", parents: ["enzo-mom"], partners: [] },

  { id: "angele", prefix: "Tata", name: "Angèle", gender: "f", side: "dad", parents: ["grandpa-dad", "mbombo"], partners: [{ id: "pasto", status: "current" }] },
  { id: "pasto", prefix: "Papa", name: "Pasto", gender: "m", side: "dad", parents: [], partners: [] },

  // Michelle's parents: we don't know yet which one is William's brother or sister.
  { id: "michelle-parent-1", name: null, gender: "u", side: "dad", parents: ["grandpa-dad", "mbombo"], partners: [{ id: "michelle-parent-2", status: "current" }], uncertain: true },
  { id: "michelle-parent-2", name: null, gender: "u", side: "dad", parents: [], partners: [], uncertain: true },
  { id: "michelle", name: "Michelle", gender: "f", side: "dad", parents: ["michelle-parent-1", "michelle-parent-2"], partners: [] },
  { id: "isac", name: "Isac", gender: "m", side: "dad", parents: ["michelle"], partners: [] },
];
