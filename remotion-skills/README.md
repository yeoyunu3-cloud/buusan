# Remotion 스킬 모음 (v4.0.542)

`remotion-main.zip`의 `packages/skills/skills/`에서 꺼낸 공개 스킬 13개.
Remotion으로 영상을 만드는 사람(= 사용자)을 위한 스킬이다.

- `skills/<이름>/` : 스킬 폴더 원본 (SKILL.md + 참고 문서)
- `zips/<이름>.zip` : 스킬별 압축본 (claude.ai 스킬 업로드용)

## 설치

Claude Code 전역 설치 (모든 프로젝트에서 사용):

```bash
cp -R ~/부우산/remotion-skills/skills/* ~/.claude/skills/
```

프로젝트에만 설치:

```bash
mkdir -p .claude/skills && cp -R ~/부우산/remotion-skills/skills/* .claude/skills/
```

13개를 **한꺼번에** 설치하는 것을 권장한다. 스킬끼리 `../remotion-best-practices/SKILL.md` 같은 상대 경로로 서로를 참조하기 때문이다.
`remotion-best-practices.zip`은 나머지 12개가 모두 안에 들어 있는 자체완결형이라, claude.ai에 하나만 올린다면 이것을 올리면 된다.

## 스킬별 사용 시점

| 스킬 | 언제 쓰나 | 예시 요청 |
|---|---|---|
| **remotion-best-practices** | 시작점(라우터). Remotion 관련 작업이면 무엇이든 먼저 이것. 상황에 맞는 하위 스킬로 안내한다. | "Remotion으로 뭐 좀 하려는데" |
| **remotion-create** | 새 영상/컴포지션을 만들 때. 프로젝트가 없으면 스캐폴딩(`npx create-video`)부터. Tailwind, 영상 레이아웃 가이드 포함. | "인트로 영상 하나 만들어줘" |
| **remotion-markup** | 영상의 React 코드(마크업)를 쓸 때. 애니메이션, 타이밍, 시퀀스, 전환, 폰트, 이미지/GIF/Lottie, 오디오·효과음·보이스오버, 3D, 모션블러, 텍스트 하이라이트, 배경 제거(matting), FFmpeg 등 가장 큰 스킬. | "글자가 하나씩 튀어나오게", "장면 전환 넣어줘", "배경음 깔아줘" |
| **remotion-interactivity** | 컴포지션을 새로 쓰거나 구조를 바꿀 때. Studio에서 레이어·타이밍·스타일을 직접 선택/이동/편집할 수 있게 코드 구조를 잡는다. | "Studio에서 내가 직접 수정할 수 있게 짜줘" |
| **remotion-studio** | 미리보기(Studio) 실행·옵션. `npx remotion studio`, 특정 컴포지션 URL 열기, CLI 플래그. | "미리보기 띄워줘" |
| **remotion-render** | 최종 MP4 등으로 내보낼 때만. 명시적으로 "렌더/Export/MP4 줘"라고 할 때. 투명 배경 영상 포함. | "MP4로 뽑아줘", "투명 배경 webm으로" |
| **remotion-captions** | 자막 작업. 음성→자막 전사(transcribe), SRT 가져오기, 자막 표시·애니메이션(틱톡 스타일 등). | "영상에 자막 자동으로 달아줘" |
| **remotion-maps** | 지도 애니메이션. 정적 지도, 경로·마커 애니메이션, 지리 설명 영상, Mapbox/MapLibre/MapTiler, GeoJSON, Cesium 3D 플라이오버. | "서울→부산 이동 경로 애니메이션" |
| **remotion-multimedia** | 브라우저에서 미디어 파일 다루기(Mediabunny). 오디오 길이, 영상 길이·해상도 읽기, 트리밍·크롭. | "이 mp4 길이에 맞춰 컴포지션 길이 정해줘" |
| **remotion-saas** | Remotion을 앱에 넣을 때. `<Player>` 임베드, Lambda/Vercel/Cloudflare/Express 서버 렌더, 클라이언트 렌더, SaaS 템플릿 선택. | "사용자가 폼 입력하면 영상 만들어주는 웹앱" |
| **remotion-docs** | 최신 Remotion 공식 문서를 검색·읽을 때. API 사용법이 불확실할 때. | "`<OffthreadVideo>` 옵션 뭐 있어?" |
| **remotion-upgrade** | Remotion 및 관련 패키지(Mediabunny, 설치된 스킬 포함) 버전 업그레이드. | "Remotion 최신 버전으로 올려줘" |
| **remotion-license** | 라이선스·약관·FAQ·구매 문의. 회사(직원 4명 이상)에서 쓰면 유료 라이선스가 필요할 수 있으니 확인용. | "회사에서 써도 무료야?" |

## 일반적인 작업 흐름

1. `remotion-best-practices` → `remotion-create` (프로젝트/컴포지션 생성)
2. `remotion-studio` (미리보기 먼저 띄워두고 보면서 작업)
3. `remotion-markup` + `remotion-interactivity` (내용·애니메이션 작성)
4. 필요 시 `remotion-captions` / `remotion-maps` / `remotion-multimedia`
5. 완성되면 `remotion-render` (명시적으로 요청할 때만)

## 포함하지 않은 것

- `.agents/skills/` (약 68개): Remotion 저장소 **메인테이너용** 내부 스킬 (릴리스, PR, 이슈 관리, FFmpeg 업데이트 등). Remotion 자체를 개발할 때만 쓸모 있어서 제외.
- `packages/codex-plugin/skills/`: 위 13개 중 12개의 Codex용 복사본. 내용 중복이라 제외.
