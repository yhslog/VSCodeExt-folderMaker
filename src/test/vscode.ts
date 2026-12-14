/**
 * Minimal stand-in for the `vscode` module, used only by Vitest.
 *
 * `vitest.config.mts` aliases `vscode` to this file, so modules that import
 * `vscode` (commands, adapters) can be loaded in plain Node. It implements
 * just what that code touches at import time and in tests. Anything a test
 * depends on should be injected through the service interfaces instead of
 * being added here.
 */

import * as path from "path";

export class Uri {
  private constructor(
    public readonly scheme: string,
    public readonly fsPath: string,
  ) {}

  static file(fsPath: string): Uri {
    return new Uri("file", fsPath);
  }

  static joinPath(base: Uri, ...segments: string[]): Uri {
    return new Uri(base.scheme, path.join(base.fsPath, ...segments));
  }

  toString(): string {
    return `${this.scheme}://${this.fsPath}`;
  }
}

export class FileSystemError extends Error {
  constructor(
    message?: string,
    public readonly code: string = "Unknown",
  ) {
    super(message);
    this.name = "FileSystemError";
  }

  static FileNotFound(target?: Uri | string): FileSystemError {
    return new FileSystemError(String(target ?? ""), "FileNotFound");
  }
}

export enum ProgressLocation {
  SourceControl = 1,
  Window = 10,
  Notification = 15,
}

interface WorkspaceFolder {
  uri: Uri;
  name: string;
  index: number;
}

/** Tests may replace these to simulate a workspace. */
export const workspace = {
  workspaceFolders: undefined as WorkspaceFolder[] | undefined,
  getWorkspaceFolder(_uri: Uri): WorkspaceFolder | undefined {
    return undefined;
  },
  getConfiguration(_section?: string) {
    return { get: <T>(_key: string): T | undefined => undefined };
  },
  fs: {
    async readFile(uri: Uri): Promise<Uint8Array> {
      throw FileSystemError.FileNotFound(uri);
    },
  },
};

export const window = {
  activeTextEditor: undefined as { document: { uri: Uri } } | undefined,
  async withProgress<R>(
    _options: unknown,
    task: (
      progress: { report(value: unknown): void },
      token: { isCancellationRequested: boolean },
    ) => Promise<R>,
  ): Promise<R> {
    return task({ report: () => {} }, { isCancellationRequested: false });
  },
};

/** Formats `{0}`-style placeholders like `vscode.l10n.t` without a bundle. */
export const l10n = {
  t(message: string, ...args: unknown[]): string {
    return message.replace(/\{(\d+)\}/g, (match, index: string) =>
      args[Number(index)] === undefined ? match : String(args[Number(index)]),
    );
  },
};
