import * as vscode from "vscode";
import * as path from "path";
import { TemplateConfigError } from "../errors/templateError";
import { TemplateDef } from "../template/types";
import { FolderNameError, PathValidator } from "../utils/pathValidator";

/**
 * Conflict resolution choice
 */
export type ConflictResolution =
  | { action: "overwrite"; applyToAll: false }
  | { action: "skip"; applyToAll: false }
  | { action: "overwrite"; applyToAll: true }
  | { action: "skip"; applyToAll: true }
  | { action: "cancel" };

/**
 * Template selection item for QuickPick
 */
export interface TemplateQuickPickItem extends vscode.QuickPickItem {
  template: TemplateDef;
}

/**
 * Translated message for each folder name validation error.
 * A `Record` so that adding a code without a message fails to compile.
 */
const folderNameErrorMessages: Record<FolderNameError, () => string> = {
  empty: () => vscode.l10n.t("Folder name cannot be empty"),
  traversal: () => vscode.l10n.t('Folder name cannot contain ".."'),
  absolute: () => vscode.l10n.t("Folder name cannot be an absolute path"),
  separator: () =>
    vscode.l10n.t("Folder name cannot contain path separators (/ or \\)"),
  invalidChars: () =>
    vscode.l10n.t('Folder name contains invalid characters: < > : " | ? *'),
  reserved: () => vscode.l10n.t("This is a reserved system folder name"),
  tooLong: () =>
    vscode.l10n.t(
      "Folder name is too long (max {0} bytes)",
      PathValidator.MAX_NAME_BYTES,
    ),
  leadingOrTrailingDot: () =>
    vscode.l10n.t("Folder name cannot start or end with a dot"),
};

export const folderNameErrorMessage = (error: FolderNameError): string =>
  folderNameErrorMessages[error]();

/**
 * UIService - Abstraction over VS Code UI interactions
 *
 * This interface separates UI concerns from business logic.
 * Makes command logic testable by mocking UI interactions.
 */
export interface IUIService {
  /**
   * Asks where to create the new folder
   * @param defaultPath - Folder to preselect
   * @returns Absolute path, or undefined if cancelled
   */
  pickTargetFolder(defaultPath?: string): Promise<string | undefined>;
  promptForFolderName(): Promise<string | undefined>;
  selectTemplate(templates: TemplateDef[]): Promise<TemplateDef | undefined>;
  promptForConflictResolution(
    filePath: string,
    fileSize: number,
  ): Promise<ConflictResolution>;
  /** @param createdFiles - Paths relative to the new folder */
  showSuccess(createdFiles: string[]): Promise<void>;
  showError(error: Error): Promise<void>;
  showWarning(message: string): Promise<void>;
}

/**
 * VS Code implementation of UIService
 */
export class VSCodeUIService implements IUIService {
  constructor(
    private readonly pathValidator: PathValidator,
    private readonly outputChannel: vscode.OutputChannel,
  ) {}

  /**
   * Shows a folder picker for the target directory
   */
  async pickTargetFolder(defaultPath?: string): Promise<string | undefined> {
    const picked = await vscode.window.showOpenDialog({
      canSelectFiles: false,
      canSelectFolders: true,
      canSelectMany: false,
      defaultUri: defaultPath ? vscode.Uri.file(defaultPath) : undefined,
      openLabel: vscode.l10n.t("Create Here"),
      title: vscode.l10n.t("Select the folder to create the new folder in"),
    });

    return picked?.[0]?.fsPath;
  }

  /**
   * Prompts user for a new folder name with validation
   */
  async promptForFolderName(): Promise<string | undefined> {
    const folderName = await vscode.window.showInputBox({
      prompt: vscode.l10n.t("Enter new folder name"),
      placeHolder: vscode.l10n.t("e.g., UserProfile"),
      validateInput: (value: string) => {
        const error = this.pathValidator.validateFolderName(value);
        return error && folderNameErrorMessage(error);
      },
    });

    return folderName?.trim();
  }

  /**
   * Shows template selection QuickPick
   */
  async selectTemplate(
    templates: TemplateDef[],
  ): Promise<TemplateDef | undefined> {
    const items: TemplateQuickPickItem[] = templates.map((template) => ({
      label: `$(file-directory) ${template.name}`,
      description: template.description,
      detail: vscode.l10n.t("{0} file(s)", template.files.length),
      template,
    }));

    const picked = await vscode.window.showQuickPick(items, {
      placeHolder: vscode.l10n.t("Select a template"),
      matchOnDescription: true,
      matchOnDetail: true,
    });

    return picked?.template;
  }

  /**
   * Prompts user for conflict resolution when file already exists
   */
  async promptForConflictResolution(
    filePath: string,
    fileSize: number,
  ): Promise<ConflictResolution> {
    const choices = [
      {
        label: `$(replace) ${vscode.l10n.t("Overwrite")}`,
        value: "overwrite",
        detail: vscode.l10n.t(
          "Replace existing file ({0})",
          this.formatBytes(fileSize),
        ),
      },
      {
        label: `$(close) ${vscode.l10n.t("Skip")}`,
        value: "skip",
        detail: vscode.l10n.t("Keep existing file unchanged"),
      },
      {
        label: `$(replace-all) ${vscode.l10n.t("Overwrite All")}`,
        value: "overwriteAll",
        detail: vscode.l10n.t("Replace all remaining conflicts"),
      },
      {
        label: `$(close-all) ${vscode.l10n.t("Skip All")}`,
        value: "skipAll",
        detail: vscode.l10n.t("Keep all existing files"),
      },
      {
        label: `$(circle-slash) ${vscode.l10n.t("Cancel")}`,
        value: "cancel",
        detail: vscode.l10n.t("Stop operation"),
        alwaysShow: true,
      },
    ];

    const choice = await vscode.window.showQuickPick(choices, {
      placeHolder: `⚠️  ${vscode.l10n.t("{0} already exists", filePath)}`,
      title: vscode.l10n.t("File Conflict"),
      ignoreFocusOut: true,
    });

    if (!choice || choice.value === "cancel") {
      return { action: "cancel" };
    }

    switch (choice.value) {
      case "overwrite":
        return { action: "overwrite", applyToAll: false };
      case "skip":
        return { action: "skip", applyToAll: false };
      case "overwriteAll":
        return { action: "overwrite", applyToAll: true };
      case "skipAll":
        return { action: "skip", applyToAll: true };
      default:
        return { action: "cancel" };
    }
  }

  /**
   * Shows success message with created files
   */
  async showSuccess(createdFiles: string[]): Promise<void> {
    if (createdFiles.length === 0) {
      vscode.window.showInformationMessage(
        vscode.l10n.t("No files were created."),
      );
      return;
    }

    // Log all created files to output channel
    this.outputChannel.appendLine("\n✅ Created files:");
    createdFiles.forEach((file) => {
      this.outputChannel.appendLine(`   - ${file}`);
    });
    this.outputChannel.show(true);

    // Show notification with file count
    const fileList = createdFiles
      .slice(0, 5)
      .map((f) => path.basename(f))
      .join(", ");
    const more =
      createdFiles.length > 5 ? ` (+${createdFiles.length - 5} more)` : "";

    vscode.window.showInformationMessage(
      vscode.l10n.t(
        "The following files have been created: {0}",
        `${fileList}${more}`,
      ),
    );
  }

  /**
   * Shows an error message. Details are logged by the caller.
   */
  async showError(error: Error): Promise<void> {
    const showOutput = vscode.l10n.t("Show Output");
    const openFile = vscode.l10n.t("Open File");
    const filePath =
      error instanceof TemplateConfigError ? error.filePath : undefined;
    const actions = filePath ? [openFile, showOutput] : [showOutput];

    const action = await vscode.window.showErrorMessage(
      vscode.l10n.t("Creation failed: {0}", error.message),
      ...actions,
    );

    if (action === openFile && filePath) {
      await vscode.window.showTextDocument(vscode.Uri.file(filePath));
    } else if (action === showOutput) {
      this.outputChannel.show();
    }
  }

  /**
   * Shows warning message
   */
  async showWarning(message: string): Promise<void> {
    vscode.window.showWarningMessage(message);
  }

  /**
   * Formats bytes for human-readable display
   */
  private formatBytes(bytes: number): string {
    const units = ["B", "KB", "MB", "GB"];
    let size = bytes;
    let unitIndex = 0;

    while (size >= 1024 && unitIndex < units.length - 1) {
      size /= 1024;
      unitIndex++;
    }

    return `${size.toFixed(1)} ${units[unitIndex]}`;
  }
}
