import { describe, expect, it } from "vitest";
import { dictionaries } from "@/lib/i18n";
import type { RelationKey } from "@/lib/types";

const keys: RelationKey[] = [
  "self", "parent", "sibling", "stepsibling", "stepparent", "grandparent", "auntUncle",
  "cousin", "cousinPartner", "cousinChild", "godparent", "relative",
];

describe("translations", () => {
  for (const [lang, d] of Object.entries(dictionaries)) {
    it(`${lang} has every relation for every gender`, () => {
      for (const key of keys) {
        const words = d.relation[key];
        expect(words, `${lang}.${key}`).toBeDefined();
        for (const i of [0, 1, 2]) {
          expect(words.short[i], `${lang}.${key}.short[${i}]`).toBeTruthy();
          if (key !== "self") expect(words.phrase[i], `${lang}.${key}.phrase[${i}]`).toBeTruthy();
        }
      }
    });

    it(`${lang} has every UI text`, () => {
      for (const [k, v] of Object.entries(d.ui)) expect(v, `${lang}.ui.${k}`).toBeTruthy();
      for (const [k, v] of Object.entries(dictionaries.fr.ui)) expect(typeof (d.ui as Record<string, unknown>)[k], k).toBe(typeof v);
    });
  }
});
