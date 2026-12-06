---
name: edu-theme
description: PING9 Edu의 UI 테마 토큰 규칙. 탭·버튼·배지 등 색상을 새로 입히거나 CSS를 추가·수정할 때 사용. 색을 직접 hex로 쓰지 말고 index.css :root의 변수를 쓴다.
---

# Edu 테마 규칙

모든 색은 `edu/app/src/index.css`의 `:root` 변수로만 지정한다. 컴포넌트·CSS에
hex/rgba를 새로 박지 않는다 — 톤을 바꿀 땐 변수 값 하나만 고친다.

## 팔레트 변수

| 변수 | 용도 |
|---|---|
| `--paper` `--card` `--sheet` | 배지 위의 배경 계열 (밝은 아이스 블루) |
| `--line` `--line-strong` | 기본·강조 테두리 |
| `--ink` `--muted` | 본문·보조 글자. `--ink`는 탭 스트립 배경으로도 씀 |
| `--cyan` `--green-2` | 강조(액센트) — 완료 체크·강조 버튼 |
| `--green-3` | 성공=진짜 초록 (완료 테두리·체크 배지) |
| `--sky-900/700/500` `--ice-200` | 사이드바·상단바 그라디언트, 강조 링 |
| `--beak` | 펭귄 부리색(앰버) — 공지 교사 태그·지도 골 깃발·캘린더 오늘 |
| `--navy` `--navy-60` | 지도 장식·깃발 기둥·나침반 글자 |
| `--red` `--amber` `--orange` | 오류·경고·warn 노티스 |

주의: `--green`과 `--violet`은 이름과 다른 색(각각 cyan·연파랑)을 담고 있다 —
새 코드에서는 쓰지 말고 `--green-3`·`--cyan`을 쓴다.

## 탭 토큰 (`.edu-tabs` / `.edu-tab`)

네이비 스트립 위의 필 탭. 상태별 변수:

- `--tab-strip` 스트립 배경 / `--tab-ink` 기본 글자 / `--tab-ink-dim` 빈 탭
- `--tab-hover-ink` 호버 / `--tab-on-bg`+`--tab-on-ink` 선택됨 / `--tab-done` 완료 ✓

## 버튼 토큰

- `.edu-btn` (기본): `--btn-bg` `--btn-line` `--btn-ink`, 호버는 `--btn-hover-*`
- `.edu-btn-pop` (강조/제출): `--btn-pop-bg` `--btn-pop-hover` `--btn-pop-ink` + `--pop-shadow`
- `.edu-link-btn` (작은 액션): 기본 버튼과 같은 토큰 — 밑줄 텍스트가 아니라 버튼이다
- `.edu-ghost` (어두운 배경 위): `--btn-ghost-*`

## 규칙

- 새 UI 요소는 가장 가까운 기존 클래스를 재사용하고, 없으면 변수 기반으로 만든다
- "완료/성공"은 `--green-3` 계열, "강조/정보"는 `--cyan` 계열로 구분한다
- 지도·SVG 장식은 `--navy`·`--beak`을 쓴다 (정의 안 된 변수를 쓰면 SVG fill이 검정으로 깨진다)

## 테마 추가 (E6.143)

다른 테마 정보가 오면 `edu/app/src/themes.css`에 블록 하나를 추가한다 — 같은 변수들을
덮어쓰면 된다:

```css
[data-theme="이름"] {
  --paper: ...; --card: ...; --ink: ...; /* 필요한 변수만 */
}
```

- 적용: `theme.ts`의 `applyTheme("이름")`이 `<html data-theme>`를 박고 localStorage에 저장.
  기본으로 돌릴 땐 `applyTheme("default")`. 저장값은 `initTheme()`이 시작 시 입힌다.
- `:root`의 기본 팔레트는 고치지 않는다 — 새 테마는 항상 오버라이드 블록으로.
