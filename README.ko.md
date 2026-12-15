# Folder Maker

> 변수 치환을 지원하는 템플릿으로 폴더와 파일을 만듭니다.

**언어:** [English](README.md) | [한국어](README.ko.md)

[![License](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

## 주요 기능

- **템플릿으로 생성**: 폴더를 우클릭하면 템플릿에 따라 새 폴더와 파일을 만듭니다
- **변수 치환**: 경로와 파일 내용에 폴더 이름을 넣고, 이름 표기법(camelCase, kebab-case, PascalCase)도 바꿉니다
- **워크스페이스와 전역 템플릿**: 프로젝트별 템플릿이나, 설정에 저장해 여러 프로젝트에서 함께 쓰는 템플릿
- **안전한 경로**: 폴더 이름이나 템플릿 경로로 대상 폴더 밖에 파일을 만들 수 없습니다
- **영어와 한국어** 화면 지원

## 요구 사항

VS Code 1.87 이상

## 설치

- [VS Code 마켓플레이스](https://marketplace.visualstudio.com/items?itemName=yhslog.folder-maker)에서 설치하거나, 확장 보기에서 "Folder Maker"를 검색합니다.
- 또는 [GitHub Releases](https://github.com/yhslog/VSCodeExt-folderMaker/releases)에서 `.vsix`를 내려받아 설치합니다.

  ```bash
  code --install-extension folder-maker-<version>.vsix
  ```

## 사용 방법

**탐색기에서**
1. 탐색기에서 폴더를 우클릭합니다.
2. "폴더 템플릿으로 생성"을 선택합니다.
3. 새 폴더 이름을 입력합니다.
4. 템플릿을 선택합니다.

우클릭한 폴더 안에 새 폴더와 파일이 만들어집니다.

**명령 팔레트에서**
1. `Ctrl+Shift+P`(macOS는 `Cmd+Shift+P`)를 누릅니다.
2. "폴더 템플릿으로 생성"을 실행합니다.
3. 먼저 폴더 선택 창이 열립니다. 열려 있는 파일의 폴더(없으면 워크스페이스 루트)에서 시작합니다. 그다음 위와 같이 이름을 입력하고 템플릿을 선택합니다.

**폴더 이름 규칙**

`..`, `/`, `\`와 `< > : " | ? *` 문자는 쓸 수 없고, `CON` 같은 Windows 예약 이름도 쓸 수 없습니다. 점(.)으로 시작하거나 끝날 수 없으며, 최대 255바이트입니다.

**같은 이름의 파일이 있을 때**

파일마다 덮어쓰기, 건너뛰기, 모두 덮어쓰기, 모두 건너뛰기, 취소 중에서 고릅니다. 취소하면 그 전에 만든 파일은 그대로 남고, 출력(Output) 패널의 "Folder Maker"에 목록이 표시됩니다.

**키보드 단축키 (선택)**

VS Code나 다른 확장의 단축키를 가리지 않도록 기본 단축키는 없습니다. 직접 지정하려면:
1. 바로 가기 키 설정을 엽니다(`Ctrl+K Ctrl+S`, macOS는 `Cmd+K Cmd+S`).
2. "폴더 템플릿으로 생성"을 검색합니다.
3. 두 번 클릭하고 원하는 키를 누릅니다. 이미 쓰이는 키라면 VS Code가 같은 키를 쓰는 명령 수를 보여 줍니다.

또는 `keybindings.json`에 추가합니다(`ctrl+shift+alt+n`은 예시입니다).

```json
{
  "key": "ctrl+shift+alt+n",
  "command": "folderMaker.createFromTemplate"
}
```

## 템플릿 설정

### 워크스페이스 템플릿 (권장)

프로젝트에 `.vscode/folder-maker.json` 파일을 만듭니다. 입력하는 동안 VS Code가 필드를 제안하고 검사합니다.

```json
{
  "templates": [
    {
      "name": "React Component",
      "description": "테스트 포함 TypeScript React 컴포넌트",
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
          "content": "import { ${folderName|pascalCase} } from '../${folderName|pascalCase}'\n\ndescribe('${folderName|pascalCase}', () => {\n  it('renders', () => {\n    // 테스트 작성\n  })\n})\n"
        }
      ]
    }
  ]
}
```

| 필드 | 필수 | 설명 |
|---|---|---|
| `name` | 예 | 템플릿 목록에 표시되는 이름 |
| `description` | 아니요 | 이름 옆에 표시되는 설명 |
| `files[].path` | 예 | 새 폴더 안의 경로. 하위 폴더는 `/`로 구분합니다. 변수를 쓸 수 있습니다 |
| `files[].content` | 아니요 | 파일 내용. 변수를 쓸 수 있습니다. 생략하면 빈 파일이 만들어집니다 |

### 전역 템플릿

같은 형식의 `templates` 배열을 VS Code 설정(`settings.json`)의 `folderMaker.templates`에 넣습니다.

```json
{
  "folderMaker.templates": [
    {
      "name": "Utility",
      "description": "함수와 테스트",
      "files": [
        { "path": "index.ts", "content": "export * from './${folderName|camelCase}'\n" },
        { "path": "${folderName|camelCase}.ts", "content": "export function ${folderName|camelCase}() {}\n" }
      ]
    }
  ]
}
```

### 어떤 템플릿이 쓰이는지

한 곳의 템플릿만 쓰며, 여러 곳의 템플릿을 **합치지 않습니다**.
1. 대상 폴더가 속한 워크스페이스 폴더의 `.vscode/folder-maker.json` (멀티 루트 워크스페이스에서는 폴더마다 따로 둘 수 있습니다)
2. 없으면 설정의 `folderMaker.templates`
3. 그것도 없으면 `index.ts`를 만드는 기본 템플릿 "Basic TypeScript"

파일이 없거나 `templates` 배열이 비어 있으면 다음 순서로 넘어갑니다. 파일이 올바른 JSON이 아니거나 형식이 틀리면 "파일 열기" 버튼과 함께 오류를 표시하고, 아무것도 만들지 않습니다.

## 변수 치환

변수는 `${folderName}` 하나입니다. `|` 뒤에 변환 방식을 붙입니다.

| 문법 | `UserProfile` | `user-profile` | `user profile` |
|---|---|---|---|
| `${folderName}` | `UserProfile` | `user-profile` | `user profile` |
| `${folderName\|camelCase}` | `userProfile` | `userProfile` | `userProfile` |
| `${folderName\|kebabCase}` | `user-profile` | `user-profile` | `user-profile` |
| `${folderName\|pascalCase}` | `UserProfile` | `UserProfile` | `UserProfile` |

- 새 폴더 자체는 항상 입력한 이름 그대로 만들어집니다.
- 모르는 변수는 그대로 남고, 모르는 변환 방식은 무시됩니다.
- 이름은 글자 그대로 들어갑니다. `${other}` 같은 폴더 이름도 다시 치환되지 않습니다.

## 보안

- **폴더 이름**에 `..`, 경로 구분자, 절대 경로가 있으면 거부합니다.
- **템플릿 경로**의 `..` 구간은 제거하고, 그래도 새 폴더 밖을 가리키는 경로는 거부합니다.
- **설정 오류**가 있으면 다른 템플릿을 대신 쓰지 않고 작업을 멈춥니다.
- **리소스 제한**: 템플릿당 파일 최대 100개, 파일당 10MB, 합계 100MB

## 문서

- [CHANGELOG](CHANGELOG.md): 변경 이력
- [LICENSE](LICENSE): MIT 라이선스

## 개발

Node.js 24가 필요합니다(`.nvmrc` 참고).

```bash
nvm use
npm install
```

VS Code에서 `F5`를 누르면 확장 개발 호스트가 실행됩니다. 변경 사항을 받은 뒤에는 `F5`를 누르기 전에 `npm run compile`을 실행하세요.

```bash
npm run verify          # 컴파일, lint, 포맷 검사, 타입 검사, 테스트 (CI와 같음)
npm run test:run        # 테스트만 실행
npm run test:coverage   # 커버리지 리포트
npm run package         # .vsix 만들기
```

구조와 작성 규칙은 [CLAUDE.md](CLAUDE.md), 배포 방법은 [RELEASING.md](RELEASING.md)를 참고하세요.

## 기여

기여를 환영합니다. 먼저 [CLAUDE.md](CLAUDE.md)를 읽어 주세요.

## 라이선스

[MIT](LICENSE) © 2025 yhslog

## 감사의 말

[Claude Code](https://claude.com/claude-code)로 만들었습니다.
