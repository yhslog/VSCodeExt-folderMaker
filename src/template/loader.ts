import * as vscode from "vscode";
import { TemplateDef } from "./types";
import { parseWorkspaceTemplates, validateTemplates } from "./validate";
import { TemplateConfigError } from "../errors/templateError";

const WORKSPACE_FILE = [".vscode", "folder-maker.json"] as const;

const BUILT_IN_TEMPLATES: TemplateDef[] = [
  {
    name: "Basic TypeScript",
    description: "Creates index.ts with a starter export",
    files: [
      {
        path: "index.ts",
        content: "export const name = '${folderName|camelCase}';\n",
      },
    ],
  },
];

/**
 * Loads the templates for a target directory.
 *
 * Returns the first non-empty source; sources are not merged:
 * 1. `.vscode/folder-maker.json` of the workspace folder that contains
 *    `targetDir` (the first workspace folder if none does)
 * 2. The `folderMaker.templates` setting
 * 3. The built-in template
 *
 * @param targetDir - Directory the new folder will be created in
 * @throws {TemplateConfigError} If a source exists but cannot be read, is not
 *   valid JSON or has the wrong shape. The next source is not used then, so
 *   a broken config never silently creates files from another template.
 */
export async function loadTemplates(
  targetDir?: string,
): Promise<TemplateDef[]> {
  const targetUri = targetDir ? vscode.Uri.file(targetDir) : undefined;

  const folder =
    (targetUri && vscode.workspace.getWorkspaceFolder(targetUri)) ??
    vscode.workspace.workspaceFolders?.[0];

  if (folder) {
    const workspaceTemplates = await loadWorkspaceTemplates(folder.uri);
    if (workspaceTemplates.length) {
      return workspaceTemplates;
    }
  }

  const setting = vscode.workspace
    .getConfiguration("folderMaker", targetUri)
    .get<unknown>("templates");
  if (setting !== undefined) {
    const settingTemplates = validateTemplates(
      setting,
      'Setting "folderMaker.templates"',
    );
    if (settingTemplates.length) {
      return settingTemplates;
    }
  }

  return BUILT_IN_TEMPLATES;
}

/**
 * Reads `.vscode/folder-maker.json` in a workspace folder
 * @returns The templates, or an empty array if the file does not exist
 */
async function loadWorkspaceTemplates(
  folderUri: vscode.Uri,
): Promise<TemplateDef[]> {
  const uri = vscode.Uri.joinPath(folderUri, ...WORKSPACE_FILE);

  let data: Uint8Array;
  try {
    data = await vscode.workspace.fs.readFile(uri);
  } catch (err) {
    if (err instanceof vscode.FileSystemError && err.code === "FileNotFound") {
      return [];
    }
    const reason = err instanceof Error ? err.message : String(err);
    throw new TemplateConfigError(
      `Cannot read ${uri.fsPath}: ${reason}`,
      uri.fsPath,
    );
  }

  return parseWorkspaceTemplates(new TextDecoder().decode(data), uri.fsPath);
}
