<p align="center">
  <img src="public/brand/logo-icon.png" width="112" height="112" alt="Custom Case Studio logo" />
</p>

# Custom Case Studio — 3D 휴대폰 케이스 디자이너

[![CI](https://github.com/ferdyanhandoko/customcase-mobile/actions/workflows/ci.yml/badge.svg)](https://github.com/ferdyanhandoko/customcase-mobile/actions/workflows/ci.yml)

**라이브 데모:** [custom3dcase.vercel.app](https://custom3dcase.vercel.app/)

[English](README.md) · [Bahasa Indonesia](README.id.md) · [中文（简体）](README.zh.md) · [日本語](README.ja.md) · **한국어** · [Español](README.es.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Português](README.pt.md) · [Русский](README.ru.md)

3D 모델 위에서 커스텀 휴대폰 케이스를 디자인하는 웹 앱: 케이스 뒷면에 패턴을
그리고, 이미지/텍스트를 추가하고, 휴대폰 모델과 케이스 재질을 선택한 뒤 디자인
또는 3D 렌더를 다운로드합니다.

Next.js 16, React 19, TypeScript, Tailwind CSS 4,
Three.js / @react-three/fiber / @react-three/drei로 구축되었습니다.

## 미리보기

![애니메이션 데모: Custom Case Studio에서 네온 선셋 휴대폰 케이스 디자인하기](docs/assets/preview.gif)

[고화질 데모 영상 보기 (MP4, 9.2초)](docs/assets/preview.mp4)

### 스크린샷

**데스크톱 에디터 — 다크 테마**

![3D 휴대폰 케이스에 커스텀 네온 선셋 디자인을 표시한 데스크톱 에디터](docs/assets/desktop-editor.png)

**데스크톱 에디터 — 라이트 테마**

![동일한 커스텀 휴대폰 케이스 디자인을 라이트 테마로 표시한 데스크톱 에디터](docs/assets/desktop-editor-light.png)

**모바일 에디터**

<p align="center">
  <img src="docs/assets/mobile-editor.png" alt="하단 내비게이션과 3D 케이스 미리보기를 갖춘 반응형 모바일 에디터" width="320" />
</p>

## 인터페이스

- **상황별 온보딩 튜토리얼**: 처음에는 3D 작업 공간을 스포트라이트로 한 번만 안내하고, 이후 도구 선택·레이어 추가·내보내기 열기 등 새로운 기능을 발견할 때 짧은 팁이 단계적으로 나타납니다. 팁은 선택한 UI 언어를 따르며 표시 여부는 `localStorage`에 저장됩니다.

에디터 레이아웃은 Adobe Photoshop 패턴을 따릅니다:

- **상단 툴바** (`src/components/PaintToolbar.tsx`): 모든 그리기 도구(이동,
  브러시, 스프레이, 손가락, 흐리기, 지우개, 영역 채우기, 스포이드, 선, 사각형,
  타원), 대칭, 도형 모드, 브러시 크기, 불투명도, 레이어/이미지/텍스트 추가 버튼.
- **페인팅 레이어** (`src/components/LayerPanel.tsx`, `src/lib/paint-engine.ts`):
  툴바나 레이어 패널에서 Photoshop 스타일 페인팅 레이어를 원하는 만큼 추가할 수
  있습니다. 각 페인팅 레이어는 자체 래스터 캔버스를 가지므로 브러시, 지우개,
  채우기, 도형, 대칭은 선택한 페인팅 레이어에만 적용되고 레이어 순서가
  이미지·텍스트와의 합성 순서를 결정합니다. 페인팅 레이어는 선택, 이름 변경,
  순서 변경, 복제, 숨기기, 잠금, 삭제가 가능하며(마지막 레이어는 삭제 불가),
  선택한 페인팅 레이어가 숨겨지거나 잠기면 메시지와 함께 그리기가 차단됩니다.
- **3D 케이스에서 직접 이미지 & 텍스트 편집** (`src/components/TransformGizmo.tsx`,
  `src/components/PainterOverlay.tsx`, `src/lib/layer-transform.ts`): **이미지**
  (또는 **텍스트** / 스티커)를 누르면 레이어가 케이스 위에 바로 나타나고
  **이동 (V)** 도구가 자동으로 활성화됩니다. 3D 케이스 표면에서: 이미지를
  드래그하여 이동, 모서리 핸들을 드래그하여 크기 조정(이미지 비율 고정), 상단
  핸들을 드래그하여 회전. 변경 사항은 2D 레이어 & 인쇄 영역 패널에 즉시
  동기화되고 실행 취소/다시 실행 기록에 저장되며, 기즈모는 3D 렌더 PNG에
  내보내지지 않습니다.
- **캔버스 커서** (`src/lib/tool-cursors.ts`): 3D 뷰포트의 커서가 활성 도구
  아이콘(작업 끝점에 핫스팟)으로 바뀝니다—브러시, 스프레이, 손가락, 흐리기,
  지우개, 영역 채우기, 스포이드, 이동 도구. 도형 도구(선, 사각형, 타원)는
  **십자선** 커서를 사용합니다. 툴바 선택과 키보드 단축키 V/B/S/U/K/E/F/I/L/R/O
  모두에 적용됩니다. 카메라를 회전하는 동안(오른쪽 클릭 / Shift+드래그) 커서가
  `grabbing`으로 바뀌었다가 놓으면 돌아옵니다.
- **스프레이·손가락·흐리기** (`spray`, `smudge`, `blur`): 스프레이는 부드러운 물감
  점을 흩뿌립니다(브러시가 클수록 더 촘촘). 손가락은 기존 색을 드래그 방향으로
  끌어 늘이고, 흐리기는 브러시 아래 픽셀을 부드럽게 합니다. 대칭, 불투명도, 브러시
  크기, 카메라 컷아웃 마스크를 따르며 활성 페인팅 레이어에 그립니다(숨김/잠금 시
  메시지로 차단). 실행 취소/다시 실행과 Esc 취소를 지원합니다.
- **도형 도구** (`line`, `rect`, `ellipse`): 도형은 중앙에 자동으로 배치되지
  않습니다. 사용자가 케이스 표면의 시작점에서 드래그하여 배치하고 크기를
  정하며, 실시간 미리보기와 커서를 따라가는 **mm** 크기 표시가 있습니다.
  **Shift**를 누르면 정사각형 / 원 또는 45° 배수 선으로 고정, **Esc**로 취소.
  드래그 없이 클릭하면 도형이 생성되지 않고 기록도 추가되지 않습니다.
- **왼쪽 사이드바**: 휴대폰 모델 선택, 케이스 재질, 본체 색상, 스티커, 프로젝트.
- **오른쪽 사이드바**: **레이어** 패널, **색상** 패널, 그다음 2D 인쇄 영역 +
  보기 컨트롤.
- **색상 패널** (`src/components/ColorPanel.tsx`): 채도/밝기 사각형과 드래그 가능한
  색조 슬라이더가 있는 HSV 색상 선택기, HEX & RGB 입력, 빠른 팔레트, 최근 색상,
  **사용자 정의 색상 은행**(`localStorage`에 저장)으로 브러시 색상 또는 케이스
  본체 색상에 적용 가능.
- **태블릿 (768–1279px)**: 왼쪽 & 오른쪽 패널은 헤더의 서랍 버튼으로 엽니다.
  **모바일 (<768px)**: 상단 툴바는 그대로 표시되며(가로 스크롤 가능), 패널은 하단
  내비게이션(케이스, 색상, 레이어, 스티커, 보기)으로 접근합니다.

## 언어

- 언어 선택기는 **헤더**의 드롭다운(세그먼트 버튼 아님)입니다.
- 기본 언어: **English**. 사용자의 선택은 `localStorage`(`ccs.locale`)에 저장되고
  `<html lang>` 속성이 활성 언어를 따릅니다.
- 지원 언어(10개): English, Bahasa Indonesia, 中文（简体）, 日本語, 한국어,
  Español, Français, Deutsch, Português, Русский.
- English/Indonesian 사전은 `src/lib/i18n/dict-common.ts`, `dict-tools.ts`,
  `dict-panels.ts`, `dict-scene.ts`에 있습니다. 다른 언어 사전은
  `src/lib/i18n/locales/*.ts`에 있으며 `Record<TranslationKey, string>` 타입이라
  컴파일 시 모든 키의 완전성이 보장됩니다. 언어 목록은
  `src/lib/i18n/languages.ts`에서 설정됩니다.

## 실행

```bash
npm install
npm run dev
```

[http://localhost:3000](http://localhost:3000)을 엽니다.

## 3D 케이스 모델

케이스 지오메트리는 밀리미터 단위로 절차적으로 생성되며(`src/lib/outline.ts`,
`src/lib/case-spec.ts`, `src/lib/case-geometry.ts`), 장면 단위로 스케일됩니다
(`1 unit = 35 mm`). 케이스 형태는 실제 보호 케이스를 따릅니다: 측벽 + 둥근 모서리,
카메라 컷아웃이 있는 후면 플레이트, 전면 스크린 립, 카메라 가드 립, 버튼 돌출부,
하단의 USB-C 및 스피커 개구부, 그리고 왜곡되지 않는 5:12 비율의 인쇄 패널.

케이스 내부의 카메라 모듈, 스크린 유리, 휴대폰 본체는 형태와 치수의 참조로
사용됩니다(단순한 빈 케이스가 아님). 휴대폰 치수는 다음 공개 자료를 참조합니다:

| 앱 모델              | 참조                              | 치수 (mm)             | 출처                                                                        |
| -------------------- | --------------------------------- | --------------------- | --------------------------------------------------------------------------- |
| iPhone 15 Pro        | Apple iPhone 15 Pro               | 70.6 × 146.61 × 8.25  | Apple Accessory Design Guidelines(치수 도면, Xem Studio 경유 인용)          |
| iPhone 15 Pro Max    | Apple iPhone 15 Pro Max           | 76.73 × 159.86 × 8.25 | 동일                                                                        |
| iPhone 15            | Apple iPhone 15                   | 71.63 × 147.64 × 7.81 | 동일                                                                        |
| Galaxy S24 Ultra     | Samsung Galaxy S24 Ultra          | 79.0 × 162.3 × 8.6    | Samsung 공식 사양; 모서리 반경 ≈ 6 mm; 카메라 레이아웃은 공식 렌더에서 측정 |
| Pixel 8 Pro          | Google Pixel 8 Pro                | 76.5 × 162.6 × 8.8    | Google Store 사양; 바이저 & 렌즈는 공식 렌더에서 측정                       |
| Galaxy Z Fold5       | Samsung Galaxy Z Fold5(접힌 상태) | 67.1 × 154.9 × 13.4   | Samsung 공식 사양; 카메라 레이아웃은 공식 렌더에서 추정                     |
| Xiaomi 14            | Xiaomi 14                         | 71.5 × 152.8 × 8.2    | Xiaomi 공식 사양; 카메라 레이아웃은 공식 렌더에서 추정                      |
| Xiaomi 14 Ultra      | Xiaomi 14 Ultra                   | 75.3 × 161.4 × 9.2    | Xiaomi 공식 사양; 카메라 레이아웃은 공식 렌더에서 추정                      |
| Redmi Note 13 Pro 5G | Redmi Note 13 Pro 5G              | 74.24 × 161.15 × 7.98 | Xiaomi 공식 사양; 카메라 레이아웃은 공식 렌더에서 추정                      |
| Galaxy S24           | Samsung Galaxy S24                | 70.6 × 147.0 × 7.6    | Samsung 공식 사양; 카메라 레이아웃은 공식 렌더에서 추정                     |
| Galaxy A55           | Samsung Galaxy A55                | 77.4 × 161.1 × 8.2    | Samsung 공식 사양; 카메라 레이아웃은 공식 렌더에서 추정                     |

참고: 공식 치수 도면에 공개되지 않은 카메라 위치(Pixel 8 Pro, Galaxy Z Fold5, Xiaomi 14, Xiaomi 14 Ultra, Redmi Note 13 Pro 5G, Galaxy S24, Galaxy A55,
S24 Ultra 레이아웃 일부)는 공식 렌더에서 측정한 추정치이며 제조사 공식 수치가
아닙니다.

## 스크립트

```bash
npm run dev    # 개발 서버
npm run build  # 프로덕션 빌드
npm run start  # 빌드 결과 실행
npm run lint   # eslint
npm run typecheck # 타입 검사 (Next.js 라우트 타입 먼저 생성)
```

## 기여하기

기여를 환영합니다! 설정, 코딩 규칙, 번역 규칙 및 Pull Request 체크리스트는 [`CONTRIBUTING.md`](CONTRIBUTING.md)를 참고하세요.

## 라이선스

이 프로젝트는 [Apache License 2.0](LICENSE)에 따라 라이선스가 부여됩니다. 전문은
[`LICENSE`](LICENSE) 파일을 참조하세요.

Copyright © 2026 ferdyanhandoko.

### 면책 조항

This project is an independent open-source tool and is not affiliated with, endorsed by, or sponsored by Apple Inc. or any other device manufacturers. Device names (e.g., iPhone 15) are used solely to indicate case compatibility.
