import { describe, it, expect } from "vitest";
import * as fs from "fs";
import * as path from "path";

/**
 * Keeps l10n/bundle.l10n*.json in sync with the vscode.l10n.t() calls in src.
 * Runtime strings use the English text as the key (see CLAUDE.md).
 */

const root = path.resolve(__dirname, "..");

const sourceFiles = (dir: string): string[] =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory())
      return entry.name === "test" ? [] : sourceFiles(full);
    return entry.name.endsWith(".ts") && !entry.name.endsWith(".test.ts")
      ? [full]
      : [];
  });

const usedStrings = new Set(
  sourceFiles(path.join(root, "src")).flatMap((file) =>
    [
      ...fs
        .readFileSync(file, "utf8")
        // Prettier writes a string that contains `"` in single quotes.
        .matchAll(/l10n\.t\(\s*(?:"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)')/g),
    ].map(
      ([, double, single]) =>
        JSON.parse(
          double !== undefined
            ? `"${double}"`
            : `"${single!.replace(/\\'/g, "'").replace(/"/g, '\\"')}"`,
        ) as string,
    ),
  ),
);

const bundle = (name: string): Record<string, string> =>
  JSON.parse(fs.readFileSync(path.join(root, "l10n", name), "utf8"));

describe("l10n bundles", () => {
  it("should find the strings passed to l10n.t()", () => {
    expect(usedStrings.size).toBeGreaterThan(10);
  });

  it.each(["bundle.l10n.json", "bundle.l10n.ko.json"])(
    "%s should contain exactly the strings used in code",
    (name) => {
      expect(Object.keys(bundle(name)).sort()).toEqual([...usedStrings].sort());
    },
  );

  it("should keep the same placeholders in translations", () => {
    const placeholders = (s: string) => (s.match(/\{\d+\}/g) ?? []).sort();
    for (const [key, value] of Object.entries(bundle("bundle.l10n.ko.json"))) {
      expect(placeholders(value), key).toEqual(placeholders(key));
    }
  });
});
