# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-12-15

### Changed
- Running the command from the Command Palette (or a shortcut you assign) opens a folder picker instead of always creating the folder in the workspace root. The folder of the active file is preselected.
- In a multi-root workspace, templates are read from `.vscode/folder-maker.json` of the workspace folder that contains the target, not always the first one.
- An invalid `.vscode/folder-maker.json` (unreadable, invalid JSON or wrong shape) or `folderMaker.templates` setting now shows an error with an "Open File" button and stops. Previously it was ignored silently and another template source was used.
- Cancelling after some files were written keeps them and lists them in the Output panel.
- The conflict dialog, progress title, folder name validation messages and other messages are translated into Korean.
- The Output channel is renamed from "Y Folder Template" to "Folder Maker".
- Folder names are inserted into paths and file contents exactly as typed. Previously `$`, `` ` `` and `\` in a folder name were escaped with backslashes (for example, `My`Comp` became `My\\`Comp`).
- `..` inside a template file name is kept (`a..b.ts` stays `a..b.ts`). Only whole `..` path segments are removed, as before.

### Removed
- The default keyboard shortcut (`Ctrl+Alt+F` / `Cmd+Alt+F`). On macOS, `Cmd+Alt+F` hid the built-in Replace in editors and Find in the Explorer list. You can assign your own shortcut; see the README.

### Fixed
- A folder name containing a backtick created unintended nested folders.
- A template file path that becomes empty after removing `..` segments (for example `..`) now shows a clear template error instead of a file system error.
- The target directory check no longer accepts sibling folders that start with the same name (for example `foo-2` next to `foo`), and compares paths case-insensitively on Windows.
- Removed the leftover "Folder Maker: Hello World" command.
- File names in the success message are shown correctly on Windows.
- Prompts and messages showed translation keys such as `prompt.enterFolderName` instead of text. Korean translations are now loaded.

## [0.0.2] - 2025-11-24
### Fixed
- Fixed typo in CHANGELOG.md 2025-01-24 -> 2025-11-24
- Updated README files

## [0.0.1] - 2025-11-24

### Added
- Template-based folder and file creation
- Smart variable substitution (`${folderName|camelCase|kebabCase|pascalCase}`)
- Workspace template priority (`.vscode/folder-maker.json`)
- Global template configuration (`settings.json`)
- Conflict resolution UI (Overwrite/Skip/Apply to All)
- Progress indicator
- Keyboard shortcut support (Ctrl+Alt+F / Cmd+Alt+F)
- Explorer context menu integration
- Internationalization (English, Korean)
- JSON schema validation for templates

### Security
- Path traversal attack prevention
- Template literal injection protection
- Resource limits (max 100 files, 10MB per file, 100MB total)
- Multi-layer path sanitization and validation

[0.0.1]: https://github.com/yhslog/VSCodeExt-folderMaker/releases/tag/v0.0.1
