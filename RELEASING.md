# 배포 절차

Folder Maker를 VS Code Marketplace에 게시하는 방법입니다. 게시는 GitHub Actions가 하고, 사람은 **버전과 CHANGELOG를 정하고 워크플로를 실행**합니다.

| 워크플로 | 실행 | 하는 일 |
|---|---|---|
| CI (`ci.yml`) | push, PR 때 자동 | compile, lint, format, typecheck, test, 패키징 확인 |
| Package (`package.yml`) | 수동 | `.vsix`를 만들어 실행 결과(artifact)로 올림. 게시하지 않음 |
| Publish (`publish.yml`) | 수동 | 검사 → 패키징 → Marketplace 게시 → `v<버전>` 태그와 GitHub Release 생성 |

수동 워크플로는 저장소의 **Actions** 탭 → 왼쪽 목록에서 워크플로 선택 → **Run workflow**로 실행합니다. `main`에 머지된 워크플로만 이 버튼이 나타납니다.

## 최초 1회: Marketplace Trusted Publishing 설정

Azure DevOps의 글로벌 PAT가 2026-12-01에 폐지되어, 게시 인증은 **Trusted Publishing(OIDC)** 으로 합니다. 토큰을 만들거나 GitHub Secrets에 저장할 필요가 없습니다.

1. [Marketplace 게시자 관리 페이지](https://marketplace.visualstudio.com/manage/publishers/yhslog)에 로그인합니다.
2. 게시자 `yhslog`의 Trusted Publishing(신뢰할 수 있는 게시) 설정에서 GitHub 저장소를 추가합니다.
   - 저장소: `yhslog/VSCodeExt-folderMaker`
   - 워크플로 파일: `publish.yml`
3. 화면의 항목 이름이나 environment 입력란이 위와 다르면 [공식 문서](https://code.visualstudio.com/api/working-with-extensions/publishing-extension)를 따르세요.

> 이 문서를 쓸 때 관리 페이지 화면은 확인하지 못했습니다. 실제 설정을 마친 뒤 위 2번을 실제 화면에 맞게 고쳐 주세요.

## 매 배포

### 1. 버전 정하기

[Semantic Versioning](https://semver.org/lang/ko/)을 따릅니다. 1.0.0 전에는 다음처럼 씁니다.

- 동작이 바뀌면(만들어지는 경로·내용, 메시지, 설정): 마이너 (`0.1.0` → `0.2.0`)
- 버그만 고치면: 패치 (`0.1.0` → `0.1.1`)

### 2. 버전과 CHANGELOG 갱신 (PR로)

```bash
npm version 0.2.0 --no-git-tag-version
```

`CHANGELOG.md` 맨 위에 섹션을 추가합니다. 제목 형식이 정확해야 Publish가 통과합니다.

```markdown
## [0.2.0] - 2027-01-10

### Changed
- ...

### Fixed
- ...
```

- 날짜는 **실제 게시하는 날**로 적습니다.
- 이 섹션의 본문이 GitHub Release 노트로 그대로 쓰입니다.

PR을 만들고 CI가 통과하면 `main`에 머지합니다.

### 3. (선택) 설치해서 확인하기

1. Actions → **Package** → Run workflow (`main`)
2. 실행이 끝나면 화면 아래 Artifacts에서 `folder-maker-<버전>.vsix`를 내려받습니다(zip으로 받아지면 압축을 풉니다).
3. 설치합니다.

```bash
code --install-extension folder-maker-0.2.0.vsix
```

### 4. dry run

Actions → **Publish** → Run workflow → `main` 선택, **dry_run 체크된 상태 그대로** 실행합니다.

게시 직전까지 모든 단계를 실행합니다. 실패하면 아래 "문제 해결"을 보세요.

### 5. 게시

같은 화면에서 **dry_run 체크를 해제**하고 실행합니다.

끝나면 확인합니다.
- [Marketplace 페이지](https://marketplace.visualstudio.com/items?itemName=yhslog.folder-maker)의 버전 (반영까지 몇 분 걸릴 수 있음)
- 저장소의 Releases에 `v<버전>`과 `.vsix`

## 문제 해결

| 오류 | 원인과 해결 |
|---|---|
| `Run this workflow on the main branch` | Run workflow에서 브랜치를 `main`으로 선택하세요. |
| `Tag v… already exists` | 이미 이 버전을 게시했습니다. 1~2단계로 버전을 올리세요. |
| `CHANGELOG.md has no '## […]' section` | CHANGELOG 제목이 `## [0.2.0] - 날짜` 형식인지 확인하세요. |
| 게시 단계에서 인증 오류 | Trusted Publishing 설정의 저장소·워크플로 파일 이름을 확인하세요. 워크플로 파일 이름을 바꿨다면 설정도 바꿔야 합니다. |
| 게시 단계에서 "already exists" | Marketplace에 같은 버전이 있습니다(예: 수동으로 게시한 버전). 버전을 올리세요. |
| 게시는 됐는데 태그·Release 단계 실패 | Marketplace에는 이미 올라갔습니다. **다시 실행하지 말고** 태그와 Release를 직접 만드세요. |

마지막 경우의 명령(저장소 폴더에서, `main` 최신 상태로):

```bash
git tag v0.2.0
```

```bash
git push origin v0.2.0
```

```bash
gh release create v0.2.0 folder-maker-0.2.0.vsix --title v0.2.0 --notes-file notes.md
```

`.vsix`는 실패한 실행의 Artifacts에서 받고, `notes.md`에는 CHANGELOG의 해당 섹션 본문을 넣습니다.
