# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Folder Maker** is a VS Code extension that creates folders and files from predefined templates with variable substitution. Users can right-click on any folder in the Explorer and select "Create from folder template" to scaffold new structures.

Templates support:
- Variable substitution: `${folderName}` (the only variable) with case transformations (`|camelCase`, `|kebabCase`, `|pascalCase`)
- Multiple file creation with nested directories
- Custom templates via workspace config (`.vscode/folder-maker.json`) or global settings

The extension is **published on the VS Code Marketplace** (publisher `yhslog`). Treat user-visible behavior changes as releases (see [Release Rules](#release-rules)).

## Constraints

These are deliberate decisions. Do not change them without asking.

- **Minimum VS Code version is 1.87** (`engines.vscode`). VS Code 1.87 runs on Electron 27 / **Node 18**.
  - `@types/vscode` is pinned to `~1.87.0`. A newer version lets code compile against VS Code APIs that 1.87 users do not have.
  - `@types/node` is on 22 because vitest 5 requires it, so the types alone do not stop Node 18-incompatible code. The ESLint rule `n/no-unsupported-features/node-builtins` (version `>=18.17.0`, in `eslint.config.mjs`) does: it reports Node APIs newer than 18.17.
- **Development Node is 24** (`.nvmrc`). vitest 5 needs Node 22.12 or later. This is unrelated to the Node the extension runs on; do not add `engines.node`.
- **TypeScript stays on 5.x** until typescript-eslint supports TypeScript 7 (its peer range is `<6.1.0`).
- **No runtime dependencies.** `dependencies` in `package.json` must stay empty; everything is a devDependency. The packaged `.vsix` contains only this repository's code, which keeps third-party vulnerabilities out of the shipped extension.
- **No default keybinding.** `Cmd+Alt+F` hid the built-in Replace on macOS; any key can collide with VS Code or other extensions. Users assign their own (see README).
- **Pure business logic stays free of `vscode` imports** (see [Architecture](#architecture)).

## Commands

### Development
```bash
npm install              # Install dependencies (also installs lefthook git hooks)
npm run compile          # Compile TypeScript once (output: dist/)
npm run watch            # Watch mode for development
npm run clean            # Remove dist/
```

### Testing
```bash
npm test                 # Run tests in watch mode (vitest)
npm run test:run         # Run tests once
npm run test:ui          # Open Vitest UI
npm run test:coverage    # Generate coverage report
npm run typecheck        # Type-check tests and mocks
```

### Code Quality
```bash
npm run lint             # Lint and auto-fix
npm run lint:check       # Check without fixing
npm run format           # Format with Prettier
npm run format:check     # Check formatting
npm run verify           # compile + lint:check + format:check + typecheck + test:run (what CI runs)
npm run package          # Build the .vsix (vsce)
```

A lefthook **pre-commit hook** (`lefthook.yml`) runs `format:check`, `lint:check`, `typecheck` and `test:run`. A commit fails if any of them fails. It does not compile; CI (`npm run verify`) does.

`@vscode/vsce` is **not** a devDependency: its latest release (4.1.1) pulls a vulnerable `minimatch`. The `vsce` script runs it with `npx` at a pinned version; change the version there only.

### Dependency updates

Dependabot (`.github/dependabot.yml`) opens monthly, grouped PRs for npm and GitHub Actions, after a 7-day cooldown. Its `ignore` list holds back the versions pinned in [Constraints](#constraints); change both together. It does not see the `vsce` version in the `npx` script: check that one by hand.

### Debugging
Press `F5` in VS Code to launch the Extension Development Host. The launch config runs `npm: watch` first and loads `dist/`.

## Architecture

### Core Design Pattern: Dependency Injection

The codebase follows a **pure business logic + adapter** pattern to maximize testability:

1. **Pure Services**: no VS Code API dependencies
   - `src/services/templateProcessor.ts`: plans file operations (what to create, where, with what content)
   - `src/services/variableSubstitution.ts`: handles `${variable|transformation}` replacement
   - `src/utils/pathValidator.ts`: folder name validation and path sanitization

2. **Adapter Layer** (`src/services/`): wraps VS Code APIs behind interfaces
   - `FileSystemService` (`IFileSystemService`): wraps `vscode.workspace.fs`
   - `UIService` (`IUIService`): wraps `showQuickPick`, `showInputBox` and messages

3. **Command Layer** (`src/commands/`):
   - `CreateFromTemplateCommand`: orchestrates services and handles the user flow

`src/template/loader.ts` (template loading) imports `vscode` directly.

### Path Security

Path safety is checked in three places:

1. **Input validation** (`PathValidator.validateFolderName()`): the input box rejects empty names, `..`, absolute paths, path separators, invalid characters, Windows reserved names, names over 255 bytes, and leading/trailing dots or spaces.
2. **Path sanitization** (`PathValidator.sanitizePath()`): applied to each template file path after substitution. It splits on `/` and `\`, and drops empty, `.` and `..` segments. Dots inside a name (`a..b.ts`) are kept. If nothing is left, `planFileOperations()` **throws `TemplateValidationError`**.
3. **Boundary check** (`PathValidator.isSafe()`): uses `path.relative()` to confirm the resolved path is the target root or inside it (a sibling such as `/w/foobar` does not pass for root `/w/foo`; Windows compares case-insensitively). If not, `planFileOperations()` **throws `PathSecurityError`**.

So traversal segments in template paths are *dropped silently*, and the other two cases throw. `PathValidator` takes an optional `path` implementation (`path.win32` / `path.posix`) so Windows behavior can be tested on any OS.

Tests: `templateProcessor.test.ts` → `describe("security - path validation")` and `describe("path handling regressions")`; `pathValidator.test.ts` → `describe("sanitizePath")`, `describe("isSafe")`.

### Template Loading Strategy

`src/template/loader.ts` returns the **first non-empty** source; sources are not merged:
1. **Workspace**: `.vscode/folder-maker.json` of the workspace folder that **contains the target directory** (the first workspace folder if none does)
2. **Global**: VS Code setting `folderMaker.templates`
3. **Built-in**: a single "Basic TypeScript" template

A missing file or an empty `templates` array falls through to the next source. A file that cannot be read, is not valid JSON or has the wrong shape (checked by the pure `src/template/validate.ts`) **throws `TemplateConfigError` and stops** instead of falling back, so a broken config never creates files from another template. The error message offers "Open File".

### Command Flow

1. Target folder: the right-clicked folder, or (Command Palette / a user-assigned keybinding) a folder picker that preselects the active file's folder or the first workspace folder
2. Load templates (before any prompt, so config errors surface first)
3. Folder name → template pick → plan → write with conflict prompts
4. Cancelling mid-way **keeps** files already written (an overwrite cannot be undone anyway) and lists them in the Output panel.

### Variable Substitution Implementation

`VariableSubstitution.apply()` uses a regex to find `${varName|transform}` patterns and:
1. Inserts values **literally**, with no escaping. The output is only written to files and never evaluated, and `String.replace()` does not rescan inserted text, so a value like `${other}` is not expanded again.
2. Applies case transformations via `src/utils/case.ts` (kebab, camel, pascal); unknown transformations are ignored
3. Leaves unknown variables unchanged

Tests: `variableSubstitution.test.ts` → `describe("literal values")`.

## File Structure

```
src/
├── commands/           # VS Code command implementations
├── services/           # Pure business logic + VS Code adapters (FileSystemService, UIService)
├── utils/              # Case conversion, path validation, output channel
├── template/           # Template loading and type definitions
├── errors/             # Custom error types
└── test/mocks/         # Mock implementations of the adapter interfaces
```

## Testing Guidelines

### What runs

- Vitest runs every `src/**/*.test.ts`. `vitest.config.mts` aliases `vscode` to `src/test/vscode.ts`, a minimal stub, so modules that import `vscode` (commands, loader) load in plain Node.
  - Keep the stub small. Prefer injecting through `IUIService`, `IFileSystemService` or the `TemplateLoader` constructor argument over adding behavior to it.
  - Tests that need to change stub state import `../test/vscode` directly; it is the same module instance as `vscode`.
- `npm run typecheck` (`tsconfig.test.json`) type-checks tests and mocks; `tsc -p .` (compile) excludes them. The pre-commit hook runs typecheck; CI runs both.
- ESLint still ignores test files.
- The real VS Code UI (dialogs, l10n bundle loading) is only exercised with F5.

### Writing Tests

1. **For pure business logic**: test the class directly
   ```typescript
   const processor = new TemplateProcessor(pathValidator, variableSubstitution)
   const operations = processor.planFileOperations({...})
   ```

2. **For code behind adapter interfaces**: use the mocks from `src/test/mocks/`
   ```typescript
   const mockFS = new MockFileSystemService()
   const mockUI = new MockUIService()
   const command = new CreateFromTemplateCommand(
     processor, mockFS, mockUI, mockOutput as unknown as vscode.OutputChannel,
     async () => [template], // template loader
   )
   ```

3. **Avoid template literals in test templates**: use plain strings
   ```typescript
   // BAD - JavaScript evaluates ${folderName}
   const template = `export class ${folderName|pascalCase}`

   // GOOD - literal string
   const template = 'export class ${folderName|pascalCase}'
   ```

4. **Refer to tests by `describe` name, not line numbers**: line numbers go stale.

## Configuration Files

- `.vscode/folder-maker.json`: workspace template definitions (user-facing, also used as this repo's sample)
- `schemas/templates.schema.json`: JSON schema for `.vscode/folder-maker.json` (wired via `jsonValidation` in `package.json`)
- `package.json`: extension manifest with commands, menus and the `folderMaker.templates` setting

## Resource Limits

`TemplateProcessor` rejects templates that exceed these limits (throws `TemplateValidationError`):
- Max 100 files per template
- Max 10MB per file
- Max 100MB total template size

Sizes are measured on the template content before substitution. Limits can be customized via the constructor; see `templateProcessor.test.ts` → `describe("custom resource limits")`.

## Localization

There are two separate mechanisms:

| Strings | Files | Used by |
|---|---|---|
| Manifest strings (command titles, setting descriptions) | `package.nls.json`, `package.nls.ko.json` | `%key%` references in `package.json` |
| Runtime strings in code | `l10n/bundle.l10n.json`, `l10n/bundle.l10n.ko.json` | `vscode.l10n.t("key")` |

Runtime strings follow the VS Code convention: **pass the English text itself** to `vscode.l10n.t("Enter new folder name")`, not a key. `bundle.l10n.json` maps each English string to itself, and `bundle.l10n.ko.json` maps it to Korean. Use `{0}`, `{1}` for arguments.

Every user-visible string goes through `l10n.t()`. Output panel log lines and error messages that point to config locations stay in English.

Pure modules cannot call `l10n.t()`. They return a code instead, and the adapter translates it: `PathValidator.validateFolderName()` returns a `FolderNameError`, and `folderNameErrorMessage()` in `uiService.ts` maps each code to a message.

When adding a user-visible string, add it to both bundles. `src/l10n.test.ts` fails if a bundle is missing a string used in code, has an unused one, or a translation drops a `{0}` placeholder.

## Release Rules

- Any change in user-visible behavior (created paths, file content, messages, settings) needs a `CHANGELOG.md` entry (Keep a Changelog format) and a version bump in `package.json` (Semantic Versioning).
- `.vscodeignore` controls what goes into the `.vsix`. When adding top-level files, check whether they must be excluded.
- Publishing is done by the manual **Publish** GitHub Actions workflow (`.github/workflows/publish.yml`) with Marketplace Trusted Publishing (`vsce publish --oidc`), never from a local machine or this session. The steps for the maintainer are in `RELEASING.md`; keep it in sync when changing the workflows.
- The Publish workflow requires a `## [<version>]` section in `CHANGELOG.md` and fails if the tag `v<version>` exists.
