import { describe, it, expect } from "vitest";
import { parseWorkspaceTemplates, validateTemplates } from "./validate";
import { TemplateConfigError } from "../errors/templateError";

const FILE = "/ws/.vscode/folder-maker.json";

describe("parseWorkspaceTemplates", () => {
  it("should return templates from a valid file", () => {
    const text = JSON.stringify({
      templates: [{ name: "A", files: [{ path: "index.ts", content: "x" }] }],
    });

    expect(parseWorkspaceTemplates(text, FILE)).toEqual([
      {
        name: "A",
        description: undefined,
        files: [{ path: "index.ts", content: "x" }],
      },
    ]);
  });

  it("should return an empty array for an empty templates list", () => {
    expect(parseWorkspaceTemplates('{"templates": []}', FILE)).toEqual([]);
  });

  it("should reject invalid JSON and keep the file path", () => {
    try {
      parseWorkspaceTemplates('{"templates": [', FILE);
      expect.unreachable();
    } catch (err) {
      expect(err).toBeInstanceOf(TemplateConfigError);
      expect((err as TemplateConfigError).filePath).toBe(FILE);
      expect((err as Error).message).toContain("is not valid JSON");
    }
  });

  it("should reject an empty file", () => {
    expect(() => parseWorkspaceTemplates("", FILE)).toThrow(
      TemplateConfigError,
    );
  });

  it("should reject a file without a templates key", () => {
    expect(() => parseWorkspaceTemplates("{}", FILE)).toThrow(
      /must be an object with a "templates" array/,
    );
    expect(() => parseWorkspaceTemplates("[]", FILE)).toThrow(
      TemplateConfigError,
    );
  });
});

describe("validateTemplates", () => {
  const check = (value: unknown) => () => validateTemplates(value, "src");

  it("should reject a non-array", () => {
    expect(check({})).toThrow("src: templates must be an array");
  });

  it("should point to the invalid template", () => {
    expect(check([{ name: "A", files: [] }, { files: [] }])).toThrow(
      "src: templates[1].name must be a non-empty string",
    );
  });

  it("should reject a template without files", () => {
    expect(check([{ name: "A" }])).toThrow(
      "src: templates[0].files must be an array",
    );
  });

  it("should point to the invalid file entry", () => {
    expect(
      check([{ name: "A", files: [{ path: "a" }, { content: "x" }] }]),
    ).toThrow("src: templates[0].files[1].path must be a non-empty string");
    expect(check([{ name: "A", files: [{ path: "a", content: 1 }] }])).toThrow(
      "src: templates[0].files[0].content must be a string",
    );
    expect(check([{ name: "A", files: ["a.ts"] }])).toThrow(
      "src: templates[0].files[0] must be an object",
    );
  });

  it("should reject a non-string description", () => {
    expect(check([{ name: "A", description: 1, files: [] }])).toThrow(
      "src: templates[0].description must be a string",
    );
  });

  it("should accept templates without content or description", () => {
    expect(
      validateTemplates([{ name: "A", files: [{ path: "a" }] }], "src"),
    ).toHaveLength(1);
  });
});
