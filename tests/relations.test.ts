import { describe, expect, it } from "vitest";
import { people, ROOT_ID } from "./fixtures/danick-family";
import { buildEdges, buildFamily, computeRelations, findPath } from "@/lib/family";
import { dictionaries, relationSentence } from "@/lib/i18n";

const family = buildFamily(people, ROOT_ID);
const relations = computeRelations(family);
const keys = (id: string) => relations.get(id)!.map((r) => r.key);

// The table "How the relations work" in README.md.
const expected: Record<string, string[]> = {
  danick: ["self"],
  lydie: ["parent"],
  william: ["parent"],
  lydiane: ["sibling"],
  gaelle: ["sibling"],
  dorise: ["sibling"],
  hillary: ["sibling"],
  "little-sister": ["sibling"],
  "william-jr": ["sibling"],
  blandine: ["stepparent"],
  "mbombo-sita": ["grandparent"],
  "amos-rene": ["grandparent"],
  "grandpa-dad": ["grandparent"],
  mbombo: ["grandparent"],
  berthe: ["auntUncle"],
  jeanne: ["auntUncle"],
  "roger-mom": ["auntUncle"],
  "roger-dad": ["auntUncle"],
  pauline: ["auntUncle"],
  "ma-so-ex": ["auntUncle"],
  "marie-rose": ["auntUncle"],
  pasto: ["auntUncle"],
  docta: ["godparent", "auntUncle"],
  aline: ["cousin"],
  kathy: ["cousin"],
  "enzo-mom": ["cousin"],
  grace: ["cousin"],
  ladjo: ["cousin"],
  bienvenu: ["cousin"],
  michelle: ["cousin"],
  cedric: ["cousinPartner"],
  "bienvenu-wife": ["cousinPartner"],
  raelle: ["cousinChild"],
  "lydiane-2": ["cousinChild"],
  enzo: ["cousinChild"],
  isac: ["cousinChild"],
  sophie: ["cousinChild"],
  keira: ["cousinChild"],
};

describe("relations to Danick", () => {
  for (const [id, rel] of Object.entries(expected)) {
    it(`${id} → ${rel.join(" + ")}`, () => expect(keys(id)).toEqual(rel));
  }

  it("never says half-brother or half-sister", () => {
    for (const lang of Object.values(dictionaries)) {
      expect(JSON.stringify(lang.relation).toLowerCase()).not.toMatch(/half|demi|halfbroer|halfzus|fratellastr|sorellastr/);
    }
  });
});

describe("sentences", () => {
  const sentence = (lang: keyof typeof dictionaries, id: string, name: string) => {
    const p = family.byId.get(id)!;
    return relationSentence(dictionaries[lang], name, relations.get(id)!, p.gender, "Danick");
  };

  it("French", () => {
    expect(sentence("fr", "aline", "Aline")).toBe("Aline est la cousine de Danick.");
    expect(sentence("fr", "docta", "Papa Docta")).toBe("Papa Docta est le parrain et l'oncle de Danick.");
    expect(sentence("fr", "cedric", "Tonton Cedric")).toBe("Tonton Cedric est le compagnon d'une cousine de Danick.");
    expect(sentence("fr", "lydiane-2", "Lydiane")).toBe("Lydiane est la fille d'une cousine de Danick.");
  });

  it("Dutch", () => {
    expect(sentence("nl", "aline", "Aline")).toBe("Aline is de nicht van Danick.");
    expect(sentence("nl", "erico", "Erico")).toBe("Erico is de neef van Danick.");
  });

  it("English", () => {
    expect(sentence("en", "aline", "Aline")).toBe("Aline is Danick's cousin.");
    expect(sentence("en", "enzo", "Enzo")).toBe("Enzo is Danick's cousin's son.");
  });

  it("Italian", () => {
    expect(sentence("it", "aline", "Aline")).toBe("Aline è la cugina di Danick.");
  });
});

describe("path to Danick", () => {
  const { edges } = buildEdges(family);

  it("goes from Aline through Famie, the grandparents and Lydie", () => {
    const path = findPath(edges, "aline", ROOT_ID);
    const people = path.nodes.filter((n) => !n.startsWith("u:"));
    expect(people[0]).toBe("aline");
    expect(people).toContain("famie");
    expect(people).toContain("lydie");
    expect(people.at(-1)).toBe(ROOT_ID);
  });

  it("reaches every person", () => {
    for (const p of family.people) {
      expect(findPath(edges, p.id, ROOT_ID).nodes.length, p.id).toBeGreaterThan(0);
    }
  });
});
