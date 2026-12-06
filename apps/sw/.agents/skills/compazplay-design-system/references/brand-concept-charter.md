# compazplay 브랜드 컨셉 헌장 & AI 생성 프롬프트 키트

> **핵심 메타포**: **“탐험가의 지도실 (Cartographer’s Study) — 빈티지 황동 나침반으로 나의 학습 항로를 탐색하는 공간”**

이 문서는 `compazplay` 메인 포털(`compazplay.com`)과 모든 하위 교육 사이트(`ping9.compazplay.com`, 향후 신규 과정 사이트)가 **페이지·사이트·작업자·AI 모델이 달라져도 일관된 브랜드 컨셉**을 유지하도록 규정하는 기준 문서입니다.

---

## 1. 브랜드 세계관 & 디자인 원칙

### 1.1 한 줄 정의
- **우리는 차가운 대시보드(ERP)나 화려한 게임 포털이 아닙니다.**
- 우리는 **“따뜻한 종이 지도와 정밀한 황동 나침반이 놓인 탐험가의 서재”**처럼, 학습자가 산만함 없이 자신의 현재 위치와 다음 목적지를 차분하게 확인하는 교육 공간입니다.

### 1.2 60 · 30 · 10 컬러 비율 법칙
| 비율 | 역할 | 라이트 (고지도 양피지) | 다크 (캔들릿 지도실) | 사용 원칙 |
| :---: | :--- | :--- | :--- | :--- |
| **60%** | 배경·표면 | `--bg` (`#F5EFE3`), `--surface` (`#FBF8F1`) | `--bg` (`#15100C`), `--surface` (`#1E1712`) | 순백(`#FFFFFF`) 대신 눈이 편안한 양피지 톤 유지 |
| **30%** | 잉크·구조 | `--fg` (`#231911`), `--border` (`#D9CBB3`) | `--fg` (`#F4EBDC`), `--border` (`#3A2E23`) | 얇은 `1px` 세피아 경계선과 명확한 본문 대비 |
| **10%** | 포인트 | `--primary` (`#9A6B2F` 황동), `--patina` (`#2D6A5E` 청동) | `--primary` (`#D19F54`), `--patina` (`#57A998`) | 황동은 주요 행동(CTA), 청동은 완료·연동·정상 상태에만 절제해 사용 |

### 1.3 하위 교육 사이트 확장 공식 — “공통 80% + 과정 개성 20%”
여러 교육 사이트로 확장할 때 모든 사이트가 똑같아 보이지 않으면서도 하나의 브랜드로 인식되게 하는 비율입니다.
- **공통 80% (브랜드 고정)**: 양피지/지도실 컬러 토큰, 디스플레이 세리프 + 본문 산세리프 폰트, 카드(`rounded-2xl`, `1px` 테두리)·버튼·배지 규격, 상단 `compazplay` 복귀 네비게이션 바
- **개성 20% (과정별 변주)**: 각 과정의 **히어로 일러스트 · 도표 스타일 · 뱃지 라벨**만 분야에 맞게 변경
  - **포털 (`compazplay.com`)**: 황동 나침반 · 전체 항해 지도
  - **Ping9 Edu (`ping9.compazplay.com`)**: 네트워크 토폴로지 · 패킷 신호 도면
  - **향후 Linux / Cloud / AI 사이트**: 터미널 설계도 · 아키텍처 청사진 · 기하학 제도 스케치

---

## 2. 절대 금지 규칙 (Anti-Patterns)

컨셉이 깨지는 주원인은 어울리지 않는 시각 요소가 섞일 때입니다. 아래 요소는 **사용 금지**합니다.

- ❌ **차가운 순백(`#FFFFFF`) + 네온 블루/퍼플 SaaS 그라데이션** (`from-blue-500 to-purple-600` 등)
- ❌ **과한 글래스모피즘(Glassmorphism) · 네온 글로우 그림자** (`shadow-cyan-500/50` 등)
- ❌ **3D 카툰/플라스틱 캐릭터 일러스트** 또는 원색 일러스트
- ❌ **하드코딩된 임의 Tailwind 색상 남발** (`bg-indigo-600`, `text-slate-900` 대신 반드시 `var(--bg)`, `var(--surface)`, `var(--primary)`, `var(--patina)` 사용)
- ❌ **이모지 과다 사용** (UI 아이콘은 반드시 `lucide-react` 단일 세트, `strokeWidth={1.75}` 통일)
- ❌ **서로 다른 톤의 말투 혼용** (행정식 `처리되었습니다/확인요망`과 과한 반말/게임체 혼용 금지)

---

## 3. UX 라이팅 (브랜드 어휘 & 말투 가이드)

| 일반 표현 | compazplay 권장 표현 | 비고 |
| :--- | :--- | :--- |
| 커리큘럼 / 코스 목록 | **학습 항로 / 로드맵** | 나침반 메타포 자연스럽게 유지 |
| 다음 과제 / 할 일 | **다음 학습 단계** | 명확하고 실용적인 한국어 우선 |
| 연동됨 / 정상 | **통합 인증 연동 / 운영 중 / 실습 통과** | `--patina` 청동 배지와 함께 사용 |
| 에러 / 막힘 | **질문·막힘 / 점검 필요** | 차분하고 돕는 태도 |
| CTA 문구 | **로그인하고 포털 열기 / 로드맵 이어가기 / 바로가기** | 행동 중심의 간결한 동사형 |

- **말투**: 정중하고 차분한 `~합니다 / ~해 보세요` 체로 통일합니다.

---

## 4. 표준 UI 컴포넌트 마크업 스니펫 (AI 코드 생성 기준)

새 화면이나 하위 사이트를 구현할 때 아래 패턴을 기본 골격으로 사용합니다.

### 표준 카드 (Card)
```tsx
<section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
  <h2 className="font-display text-lg font-bold tracking-tight text-[var(--fg)]">
    섹션 제목
  </h2>
  <p className="mt-1 text-xs text-[var(--fg-muted)]">보조 안내 문구</p>
</section>
```

### 표준 버튼 3종 (Primary / Patina / Outline)
```tsx
{/* 주요 행동 (황동 골드) */}
<button className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--primary)] px-4 py-2 text-xs font-semibold text-[var(--primary-fg)] transition hover:bg-[var(--primary-hover)]">
  저장하기
</button>

{/* 완료·배정·연동 (청동 파티나) */}
<button className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--patina)] px-4 py-2 text-xs font-semibold text-white transition hover:opacity-90">
  연동 실행
</button>

{/* 보조 행동 (테두리) */}
<button className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-medium text-[var(--fg)] transition hover:border-[var(--primary)]">
  취소
</button>
```

### 표준 상태 배지 (Badge)
```tsx
{/* 완료 / 운영 중 / 자동 연동 */}
<span className="inline-flex items-center gap-1 rounded-full bg-[var(--patina)]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[var(--patina)]">
  운영 중
</span>

{/* 지연 / 경고 */}
<span className="inline-flex items-center gap-1 rounded-full bg-[var(--danger)]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[var(--danger)]">
  마감 지연
</span>
```

---

## 5. AI 공용 프롬프트 템플릿 (복사해서 바로 사용)

### 5.1 새 페이지 / 신규 교육 사이트 UI 생성용 프롬프트
```text
[브랜드 컨셉 고정 지시]
- 브랜드: compazplay ("탐험가의 지도실 — 빈티지 황동 나침반과 따뜻한 양피지")
- 컬러 토큰만 사용: --bg(#F5EFE3), --surface(#FBF8F1), --surface-subtle(#EDE4D3), --fg(#231911), --fg-muted(#695744), --border(#D9CBB3), --primary(#9A6B2F 앤티크 황동), --patina(#2D6A5E 청동 그린). 다크모드 대응 필수.
- 금지: 순백(#FFFFFF) 바탕, 네온 블루/퍼플 그라데이션, 글래스모피즘, 3D 카툰, 임의 Tailwind 색상 하드코딩, 이모지 남발.
- 타이포: 제목은 font-display(세리프), 본문은 Pretendard 산세리프, 수치/날짜는 font-mono 또는 tabular-nums.
- 아이콘: lucide-react 통일.
- 공통 80%(양피지/황동/카드/헤더) + 과정 개성 20%(이 과정의 도표·배너 영역) 비율을 지켜주세요.

[이번에 만들 화면]
- (여기에 만들 페이지/기능 설명 입력)
```

### 5.2 배너 · 썸네일 · 과정 일러스트 이미지 생성용 프롬프트
```text
[SUBJECT: 여기에 과정 주제 영문 입력 — 예: vintage brass network topology diagram and copper cables on an old map],
editorial photography and cartographic blueprint aesthetic,
warm antique parchment paper background (#F5EFE3),
aged antique brass metallic accents (#9A6B2F),
subtle muted patina verdigris green highlights (#2D6A5E),
fine sepia ink technical linework, soft natural atelier window lighting,
shallow depth of field, high craft museum-grade texture,
clean composition with negative space for typography,
--no neon lights, --no futuristic cyberpunk, --no 3D cartoon, --no plastic glossy look, --no text watermark
```

---

## 6. Golden Reference (기준 화면)
새 작업 전 아래 기준 화면의 밀도·여백·색감 대비를 점검합니다.
- **로그인 기준 화면**: `/login` (좌측 다크 에스프레소 스크림 + 황동 나침반 히어로, 우측 `.cartographic-grid` 양피지 폼)
- **대시보드 기준 화면**: `/` (나침반 프레임 히어로 + "나의 학습 항로" 요약 카드 + 교육 사이트 카드 그리드)
