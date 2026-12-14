# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-12-14

### Changed
- Folder names are inserted into paths and file contents exactly as typed. Previously `$`, `` ` `` and `\` in a folder name were escaped with backslashes (for example, `My`Comp` became `My\\`Comp`).
- `..` inside a template file name is kept (`a..b.ts` stays `a..b.ts`). Only whole `..` path segments are removed, as before.

### Fixed
- A folder name containing a backtick created unintended nested folders.
- A template file path that becomes empty after removing `..` segments (for example `..`) now shows a clear template error instead of a file system error.
- The target directory check no longer accepts sibling folders that start with the same name (for example `foo-2` next to `foo`), and compares paths case-insensitively on Windows.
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
