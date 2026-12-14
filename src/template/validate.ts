import { TemplateConfigError } from "../errors/templateError";
import { TemplateDef, TemplateFile } from "./types";

/**
 * Pure validation of template configuration. No VS Code dependency.
 */

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * Parses the text of `.vscode/folder-maker.json`
 *
 * @param text - File content
 * @param filePath - Absolute path of the file, used in error messages
 * @returns The templates; an empty array if the file defines none
 * @throws {TemplateConfigError} If the text is not valid JSON or has the wrong shape
 */
export function parseWorkspaceTemplates(
  text: string,
  filePath: string,
): TemplateDef[] {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    throw new TemplateConfigError(
      `${filePath} is not valid JSON: ${reason}`,
      filePath,
    );
  }

  if (!isObject(json) || !("templates" in json)) {
    throw new TemplateConfigError(
      `${filePath} must be an object with a "templates" array`,
      filePath,
    );
  }

  return validateTemplates(json.templates, filePath, filePath);
}

/**
 * Checks that a value is a valid template array
 *
 * @param value - Parsed value (from the workspace file or the settings)
 * @param source - Where the value came from, used in error messages
 * @param filePath - Path of the source file, if the source is a file
 * @returns The value typed as templates
 * @throws {TemplateConfigError} If any template or file entry is invalid
 */
export function validateTemplates(
  value: unknown,
  source: string,
  filePath?: string,
): TemplateDef[] {
  const fail = (where: string, problem: string): never => {
    throw new TemplateConfigError(`${source}: ${where} ${problem}`, filePath);
  };

  if (!Array.isArray(value)) {
    fail("templates", "must be an array");
  }

  return (value as unknown[]).map((template, i) => {
    const at = `templates[${i}]`;
    if (!isObject(template)) {
      return fail(at, "must be an object");
    }
    if (typeof template.name !== "string" || template.name.trim() === "") {
      fail(`${at}.name`, "must be a non-empty string");
    }
    if (
      template.description !== undefined &&
      typeof template.description !== "string"
    ) {
      fail(`${at}.description`, "must be a string");
    }
    if (!Array.isArray(template.files)) {
      fail(`${at}.files`, "must be an array");
    }

    (template.files as unknown[]).forEach((file, j) => {
      const fileAt = `${at}.files[${j}]`;
      if (!isObject(file)) {
        fail(fileAt, "must be an object");
        return;
      }
      if (typeof file.path !== "string" || file.path.trim() === "") {
        fail(`${fileAt}.path`, "must be a non-empty string");
      }
      if (file.content !== undefined && typeof file.content !== "string") {
        fail(`${fileAt}.content`, "must be a string");
      }
    });

    return {
      name: template.name as string,
      description: template.description as string | undefined,
      files: template.files as TemplateFile[],
    };
  });
}
