import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
// Same module instance that `vscode` resolves to in tests (see vitest.config.mts)
import * as vscodeStub from "../test/vscode";
import { loadTemplates } from "./loader";
import { TemplateConfigError } from "../errors/templateError";

const folder = (fsPath: string, index = 0) => ({
  uri: vscodeStub.Uri.file(fsPath),
  name: fsPath,
  index,
});

const json = (value: unknown) =>
  new TextEncoder().encode(JSON.stringify(value));

describe("loadTemplates", () => {
  let files: Map<string, Uint8Array>;
  let setting: unknown;

  beforeEach(() => {
    files = new Map();
    setting = undefined;
    vi.spyOn(vscodeStub.workspace.fs, "readFile").mockImplementation(
      async (uri) => {
        const data = files.get(uri.fsPath);
        if (!data) throw vscodeStub.FileSystemError.FileNotFound(uri);
        return data;
      },
    );
    vi.spyOn(vscodeStub.workspace, "getConfiguration").mockReturnValue({
      get: <T>() => setting as T,
    });
    vscodeStub.workspace.workspaceFolders = [folder("/ws1"), folder("/ws2", 1)];
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vscodeStub.workspace.workspaceFolders = undefined;
  });

  it("should fall back to the built-in template when nothing is configured", async () => {
    const templates = await loadTemplates("/ws1/src");
    expect(templates.map((t) => t.name)).toEqual(["Basic TypeScript"]);
  });

  it("should use the setting when there is no workspace file", async () => {
    setting = [{ name: "From setting", files: [] }];
    const templates = await loadTemplates("/ws1/src");
    expect(templates.map((t) => t.name)).toEqual(["From setting"]);
  });

  it("should read the file of the workspace folder containing the target", async () => {
    files.set(
      "/ws1/.vscode/folder-maker.json",
      json({ templates: [{ name: "WS1", files: [] }] }),
    );
    files.set(
      "/ws2/.vscode/folder-maker.json",
      json({ templates: [{ name: "WS2", files: [] }] }),
    );
    vi.spyOn(vscodeStub.workspace, "getWorkspaceFolder").mockImplementation(
      (uri) =>
        vscodeStub.workspace.workspaceFolders?.find((f) =>
          uri.fsPath.startsWith(f.uri.fsPath + "/"),
        ),
    );

    const templates = await loadTemplates("/ws2/src");
    expect(templates.map((t) => t.name)).toEqual(["WS2"]);
  });

  it("should throw instead of falling back when the workspace file is broken", async () => {
    files.set(
      "/ws1/.vscode/folder-maker.json",
      new TextEncoder().encode("{ broken"),
    );
    setting = [{ name: "From setting", files: [] }];

    await expect(loadTemplates("/ws1")).rejects.toMatchObject({
      name: "TemplateConfigError",
      filePath: "/ws1/.vscode/folder-maker.json",
    });
  });

  it("should throw when the setting has the wrong shape", async () => {
    setting = [{ name: "No files" }];
    await expect(loadTemplates("/ws1")).rejects.toBeInstanceOf(
      TemplateConfigError,
    );
  });

  it("should treat read errors other than 'not found' as config errors", async () => {
    vi.mocked(vscodeStub.workspace.fs.readFile).mockRejectedValue(
      new vscodeStub.FileSystemError("denied", "NoPermissions"),
    );
    await expect(loadTemplates("/ws1")).rejects.toThrow(/Cannot read/);
  });
});
