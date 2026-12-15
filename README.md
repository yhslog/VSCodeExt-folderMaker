# Folder Maker

> Create folders and files from templates with variable substitution.

**Languages:** [English](README.md) | [한국어](README.ko.md)

[![License](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

## Features

- **Template-based scaffolding**: right-click a folder and create a new folder with files from a template
- **Variable substitution**: the folder name in paths and file contents, with case conversion (camelCase, kebab-case, PascalCase)
- **Workspace and global templates**: per-project templates, or shared ones in your settings
- **Safe paths**: folder names and template paths cannot escape the target folder
- **English and Korean** user interface

## Requirements

VS Code 1.87 or later.

## Installation

- Install from the [VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=yhslog.folder-maker), or search for "Folder Maker" in the Extensions view.
- Or download a `.vsix` from [GitHub Releases](https://github.com/yhslog/VSCodeExt-folderMaker/releases) and install it:

  ```bash
  code --install-extension folder-maker-<version>.vsix
  ```

## Usage

**From the Explorer**
1. Right-click a folder in the Explorer.
2. Select "Create from folder template".
3. Enter the new folder name.
4. Choose a template.

The new folder and its files are created inside the folder you right-clicked.

**From the Command Palette**
1. Press `Ctrl+Shift+P` (`Cmd+Shift+P` on macOS).
2. Run "Create from folder template".
3. A folder picker opens first. It starts at the folder of the active file (or the workspace root). Then enter the name and choose a template as above.

**Folder names**

The name cannot contain `..`, `/` or `\`, the characters `< > : " | ? *`, or be a reserved Windows name such as `CON`. It cannot start or end with a dot, and is limited to 255 bytes.

**When a file already exists**

You choose Overwrite, Skip, Overwrite All, Skip All or Cancel for each existing file. If you cancel, the files created before cancelling are kept, and the Output panel ("Folder Maker") lists them.

**Keyboard shortcut (optional)**

There is no default shortcut, so the extension does not take keys from VS Code or other extensions. To add your own:
1. Open Keyboard Shortcuts (`Ctrl+K Ctrl+S`, or `Cmd+K Cmd+S` on macOS).
2. Search for "Create from folder template".
3. Double-click it and press the keys you want. If the keys are already used, VS Code shows how many other commands use them.

Or add it to `keybindings.json` (`ctrl+shift+alt+n` is only an example):

```json
{
  "key": "ctrl+shift+alt+n",
  "command": "folderMaker.createFromTemplate"
}
```

## Template Configuration

### Workspace Templates (Recommended)

Create `.vscode/folder-maker.json` in your project. VS Code suggests and checks the fields as you type.

```json
{
  "templates": [
    {
      "name": "React Component",
      "description": "TypeScript React component with test",
      "files": [
        {
          "path": "index.tsx",
          "content": "export { ${folderName|pascalCase} } from './${folderName|pascalCase}'\n"
        },
        {
          "path": "${folderName|pascalCase}.tsx",
          "content": "export const ${folderName|pascalCase} = () => {\n  return <div>${folderName}</div>\n}\n"
        },
        {
          "path": "__tests__/${folderName|pascalCase}.test.tsx",
          "content": "import { ${folderName|pascalCase} } from '../${folderName|pascalCase}'\n\ndescribe('${folderName|pascalCase}', () => {\n  it('renders', () => {\n    // test here\n  })\n})\n"
        }
      ]
    }
  ]
}
```

| Field | Required | Description |
|---|---|---|
| `name` | Yes | Shown in the template list |
| `description` | No | Shown next to the name |
| `files[].path` | Yes | Path inside the new folder. Use `/` for subfolders. Variables are allowed |
| `files[].content` | No | File content. Variables are allowed. Omit it for an empty file |

### Global Templates

Add the same `templates` array to your VS Code settings (`settings.json`) as `folderMaker.templates`:

```json
{
  "folderMaker.templates": [
    {
      "name": "Utility",
      "description": "A function with its test",
      "files": [
        { "path": "index.ts", "content": "export * from './${folderName|camelCase}'\n" },
        { "path": "${folderName|camelCase}.ts", "content": "export function ${folderName|camelCase}() {}\n" }
      ]
    }
  ]
}
```

### Which templates are used

Only one source is used. The templates are **not merged**.
1. `.vscode/folder-maker.json` of the workspace folder that contains the target folder (in a multi-root workspace, each folder can have its own)
2. Otherwise, `folderMaker.templates` in your settings
3. Otherwise, a built-in "Basic TypeScript" template that creates `index.ts`

A missing file or an empty `templates` array moves on to the next source. A file that is not valid JSON or has the wrong shape shows an error with an "Open File" button, and nothing is created.

## Variable Substitution

`${folderName}` is the only variable. Add a conversion after `|`:

| Syntax | `UserProfile` | `user-profile` | `user profile` |
|---|---|---|---|
| `${folderName}` | `UserProfile` | `user-profile` | `user profile` |
| `${folderName\|camelCase}` | `userProfile` | `userProfile` | `userProfile` |
| `${folderName\|kebabCase}` | `user-profile` | `user-profile` | `user-profile` |
| `${folderName\|pascalCase}` | `UserProfile` | `UserProfile` | `UserProfile` |

- The folder itself is always created with the name exactly as typed.
- Unknown variables are left as they are, and unknown conversions are ignored.
- The name is inserted literally: a folder name such as `${other}` is not expanded again.

## Security

- **Folder names** containing `..`, path separators or an absolute path are rejected.
- **Template paths**: `..` segments are removed, and a path that would still end up outside the new folder is rejected.
- **Config errors** stop the command instead of silently using another template.
- **Resource limits**: at most 100 files per template, 10MB per file and 100MB in total.

## Documentation

- [CHANGELOG](CHANGELOG.md): version history
- [LICENSE](LICENSE): MIT License

## Development

Requires Node.js 24 (see `.nvmrc`).

```bash
nvm use
npm install
```

Press `F5` in VS Code to launch the Extension Development Host. After pulling changes, run `npm run compile` before pressing `F5`.

```bash
npm run verify          # compile, lint, format check, type check and tests (what CI runs)
npm run test:run        # tests only
npm run test:coverage   # coverage report
npm run package         # build the .vsix
```

Read [CLAUDE.md](CLAUDE.md) for the architecture and conventions, and [RELEASING.md](RELEASING.md) for how to publish a release.

## Contributing

Contributions are welcome. Please read [CLAUDE.md](CLAUDE.md) first.

## License

[MIT](LICENSE) © 2025 yhslog

## Acknowledgments

Built with [Claude Code](https://claude.com/claude-code)
