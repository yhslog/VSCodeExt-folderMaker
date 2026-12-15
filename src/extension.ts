import * as vscode from "vscode";
import { createFromTemplateCommand } from "./commands/createFromTemplate";
import { outputChannelManager } from "./utils/outputChannel";

export function activate(context: vscode.ExtensionContext) {
  // Explorer context command: Create from folder template
  context.subscriptions.push(
    vscode.commands.registerCommand(
      "folderMaker.createFromTemplate",
      createFromTemplateCommand,
    ),
  );
}

export function deactivate() {
  // Clean up output channel to prevent resource leak
  outputChannelManager.dispose();
}
