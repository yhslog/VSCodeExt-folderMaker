import { describe, it, expect } from "vitest";
import { folderNameErrorMessage } from "./uiService";
import { FolderNameError, PathValidator } from "../utils/pathValidator";

describe("folderNameErrorMessage", () => {
  const errors: FolderNameError[] = [
    "empty",
    "traversal",
    "absolute",
    "separator",
    "invalidChars",
    "reserved",
    "tooLong",
    "leadingOrTrailingDot",
  ];

  it.each(errors)("should give a message for %s", (error) => {
    expect(folderNameErrorMessage(error)).toMatch(/\S/);
  });

  it("should give a different message for each error", () => {
    const messages = new Set(errors.map(folderNameErrorMessage));
    expect(messages.size).toBe(errors.length);
  });

  it("should include the byte limit in the too long message", () => {
    expect(folderNameErrorMessage("tooLong")).toContain(
      String(PathValidator.MAX_NAME_BYTES),
    );
  });

  it("should translate what the validator returns", () => {
    const validator = new PathValidator();
    expect(folderNameErrorMessage(validator.validateFolderName("a/b")!)).toBe(
      "Folder name cannot contain path separators (/ or \\)",
    );
  });
});
