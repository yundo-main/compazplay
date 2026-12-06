# 청사진 군도 (Blueprint Isles) — compazplay 포털 지도 등록 안내

이 디렉터리는 `compazplay-sw` (`https://github.com/yundo-main/compazplay-sw`) 정적 사이트를 **`compazplay.com` 메인 포털 지도**에 연결하기 위한 등록 SQL과 지도 메타데이터를 담고 있습니다.

## 1. Vercel 정적 배포 및 도메인 연결
1. Vercel에서 `yundo-main/compazplay-sw` 저장소를 연결합니다.
   - **Framework Preset**: `Other` (빌드 없는 순수 정적 HTML 사이트)
   - **Build Command**: 비움 / **Output Directory**: `.` (기본값)
2. Git 로컬 작성자 규약 확인 (`compazplay-deploy-ops` 기준):
   ```bash
   git config user.name "yundo-main"
   git config user.email "cloud4u.ai@gmail.com"
   ```
3. Vercel 프로젝트 `Settings → Domains`에서 서브도메인 `sw.compazplay.com`을 연결합니다.
4. `assets/compazplay-sso.js`가 4개 HTML 페이지에 모두 포함되어 있어, `sw.compazplay.com` 접속 시 `compazplay.com`의 Google 통합 인증 쿠키(`.compazplay.com`)를 자동 검증합니다.

## 2. compazplay 포털(`portal_sites`) 등록
다음 두 방법 중 하나를 선택합니다.

- **방법 A (권장 · 관리자 콘솔)**: `https://compazplay.com/admin`에서 새 사이트 추가
  - `slug`: `sw` (`/go/sw` 자동 활성화)
  - 이름: `청사진 군도 (SW 공학)`
  - URL: `https://sw.compazplay.com`
  - `visibility`: `authenticated` (로그인 회원 전용)
  - `auth_mode`: `supabase_sso`
- **방법 B (SQL 직접 실행)**: [register-blueprint-isles.sql](./register-blueprint-isles.sql) 내용을 Supabase(`sqyamqlvrhignebhtazb`) SQL Editor에서 실행합니다 (`sw` · `linux` 동시 등록).

## 3. 포털 항해 지도에 군도 핀/카드 반영
`compazplay-portal`의 메인 지도 컴포넌트에 청사진 군도를 추가할 때 [map-metadata.json](./map-metadata.json)의 좌표(`36°08'N 127°22'E`), 섹터(`SE-01`), 3개 활성 섬 및 3개 확장 예정 섬 정보를 그대로 참조할 수 있습니다.
