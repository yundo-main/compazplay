# Edu Task 기록

PING9 Edu의 작업 단위(Task) 기록 — 본체의 `docs/task-logs/`(T-시리즈)와 분리된 **E-시리즈**다. 한 파일에 한 Task, 형식은 `docs/task-logs/_TEMPLATE.md`를 따른다.

현재 개발 현황 스냅샷: [../status.md](../status.md)

| Task | 기록 문서 | 영역 | 담당 | 브랜치 |
|---|---|---|---|---|
| E1.1 edu-core 패키지: Lesson·Check Zod 스키마 + N1 첫 레슨 | [E1.1-edu-core-lesson-schema.md](E1.1-edu-core-lesson-schema.md) | 공통 | jarrod | main 직접 커밋 |
| E2.1 채점기: 다섯 Check 평가 — 채점기가 직접 ping을 쳐 확인 | [E2.1-grader.md](E2.1-grader.md) | 공통 | jarrod | main 직접 커밋 |
| E3.0 `packages/editor` 추출 — 편집기 화면이 본체·Edu 공용 패키지로 | [E3.0-packages-editor-extraction.md](E3.0-packages-editor-extraction.md) | 화면 / 공통 | jarrod | main 직접 커밋 |
| E3.1 레슨 플레이어 — edu/app에 EditorApp 임베드 + 채점 버튼 | [E3.1-lesson-player.md](E3.1-lesson-player.md) | 화면 | jarrod | main 직접 커밋 |
| E3.2 프로젝트 경계 정리 — 구조 문서 + import 경계 자동 검사 | [E3.2-boundary-check.md](E3.2-boundary-check.md) | 공통 / 배포 | jarrod | main 직접 커밋 |
| E3.3 Edu UI 개선 — 진도 표시·완료 플로우·마크다운·해시 라우팅 | [E3.3-edu-ui.md](E3.3-edu-ui.md) | 화면 | jarrod | main 직접 커밋 |
| E3.4 인증 페이지 + 개인 대시보드 — 가입·로그인·내 진도 화면 | [E3.4-auth-dashboard.md](E3.4-auth-dashboard.md) | 화면 | jarrod | main 직접 커밋 |
| E3.5 레슨 단계(step) 안내 + JSON 데이터화 — 코스 구조 참고 반영 | [E3.5-step-lessons-json.md](E3.5-step-lessons-json.md) | 화면 / 공통 | jarrod | main 직접 커밋 |
| E3.6 로그인 사용자의 홈 = 개인 대시보드 — `#/lessons` 라우트 분리 | [E3.6-dashboard-home.md](E3.6-dashboard-home.md) | 화면 | jarrod | main 직접 커밋 |
| E3.7 게스트 로그인 — EduSession 타입 + Supabase 없이 바로 시작 | [E3.7-guest-login.md](E3.7-guest-login.md) | 화면 / 공통 | jarrod | main 직접 커밋 |
| E4.1 로그인 기반: Supabase 클라이언트 + 이메일·비밀번호 로그인/가입 + Google 버튼 자리 | [E4.1-email-auth.md](E4.1-email-auth.md) | 화면 | jarrod | main 직접 커밋 |
| E4.2 Supabase 연결 — env 설정 + 첫 계정으로 실제 로그인 | [E4.2-supabase-env.md](E4.2-supabase-env.md) | 인증 | jarrod | main 직접 커밋 |
| E4.3 진도 DB 저장 + 로그인 화면 메인 + 로고 | [E4.3-progress-db-login-home.md](E4.3-progress-db-login-home.md) | 화면 / 인증 / 데이터 | jarrod | main 직접 커밋 |
| E4.4 소셜 로그인 준비 — Google 자격증명 입력만 남김 | [E4.4-social-login-ready.md](E4.4-social-login-ready.md) | 인증 | jarrod | main 직접 커밋 |
| E5.1 교사 대시보드 + 종이 테마 — 반·과제·막힘 분석 | [E5.1-teacher-dashboard.md](E5.1-teacher-dashboard.md) | 화면 / 데이터 / 인증 | jarrod | main 직접 커밋 |
| E6.1 레슨 콘텐츠 + 토폴로지 썸네일 + UX 계획 | [E6.1-lessons-grid-ux-plan.md](E6.1-lessons-grid-ux-plan.md) | 콘텐츠 / 화면 | jarrod | main 직접 커밋 |
| E6.2 핑구 테마 + 도트 그리드 | [E6.2-pingu-theme.md](E6.2-pingu-theme.md) | 화면 | jarrod | main 직접 커밋 |
| E6.3 designed-to-scale UX 적용 — 난이도·목표·강조박스 | [E6.3-dts-ux.md](E6.3-dts-ux.md) | 콘텐츠 / 화면 | jarrod | main 직접 커밋 |
| E6.4 features seam + edu 파일 버튼 통합 | [E6.4-file-actions-seam.md](E6.4-file-actions-seam.md) | 화면 / 코어 | jarrod | main 직접 커밋 |
| E6.5 플레이어 바·topbar 시각 통합 | [E6.5-player-bar-merge.md](E6.5-player-bar-merge.md) | 화면 | jarrod | main 직접 커밋 |
| E6.6 사이드바 핑구 레일 + 플레이어 로그아웃 | [E6.6-sidebar-rail-logout.md](E6.6-sidebar-rail-logout.md) | 화면 | jarrod | main 직접 커밋 |
| E6.7 About 제품별 내용 + 로그아웃 후 복귀 | [E6.7-about-logout.md](E6.7-about-logout.md) | 화면 / 코어 | jarrod | main 직접 커밋 |
| E6.8 3D 펭귄 + 로그인 필수 게이트 | [E6.8-penguin3d-auth-gate.md](E6.8-penguin3d-auth-gate.md) | 화면 / 인증 | jarrod | main 직접 커밋 |
| E6.9 장비 3D 썸네일 + 로그인 정보 사이드바 이동 | [E6.9-thumb3d-user-move.md](E6.9-thumb3d-user-move.md) | 화면 | jarrod | main 직접 커밋 |
| E6.10 팔레트 도구 3D 아이콘 (edu 전용 seam) | [E6.10-palette-3d-icons.md](E6.10-palette-3d-icons.md) | 화면 | jarrod | main 직접 커밋 |
| E6.11 로그인 정보 좌하단 도킹 스트립 | [E6.11-session-strip.md](E6.11-session-strip.md) | 화면 | jarrod | main 직접 커밋 |
| E6.12 GitHub OAuth 로그인 버튼 | [E6.12-github-login.md](E6.12-github-login.md) | 인증 | jarrod | main 직접 커밋 |
| E6.13 로그인 히어로 이미지 재디자인 | [E6.13-auth-hero.md](E6.13-auth-hero.md) | 화면 | jarrod | main 직접 커밋 |
| E6.14 대시보드에 탭형 레슨 목록 통합 — 전체+N1~N12 탭, 빈 단원 준비 중 | [E6.14-dashboard-tabs.md](E6.14-dashboard-tabs.md) | 화면 | jarrod | main 직접 커밋 |
| E6.15 학생 대시보드 UI 다듬기 — 역할 배지, 스트릭 주간표, 썸네일·완주 카드, 과제 D-day | [E6.15-dashboard-polish.md](E6.15-dashboard-polish.md) | 화면 | jarrod | main 직접 커밋 |
| E6.16 Edu 셸 상단바·테마를 시뮬레이터 톤으로 — sky 그라디언트 상단바, ghost 버튼, 네이비 탭 스트립 | [E6.16-topbar-sim-theme.md](E6.16-topbar-sim-theme.md) | 화면 | jarrod | main 직접 커밋 |
| E6.17 edu 셸을 사이드바 레이아웃으로 — 네이비 사이드바(메뉴·사용자), 상단바 대체, 콘텐츠 좌측 정렬 | [E6.17-sidebar-shell.md](E6.17-sidebar-shell.md) | 화면 | jarrod | main 직접 커밋 |
| E6.18 빈 단원 레슨 8개 채우기 + 엔진·채점기 버그 수정 — N4~N12, 솔루션 검증 테스트 | [E6.18-fill-empty-units.md](E6.18-fill-empty-units.md) | 코어 / 커리큘럼 | jarrod | main 직접 커밋 |
| E6.19 로드맵을 지그재그 플로우로 — 전체 탭 중앙 척선 + 좌우 교대 단원 노드 | [E6.19-roadmap-flow.md](E6.19-roadmap-flow.md) | 화면 | jarrod | main 직접 커밋 |
| E6.20 사이드바 메뉴를 대시보드 섹션 내비로 — 전체·진도·연속학습·과제·레슨 목록, `#@섹션` 앵커 | [E6.20-sidebar-section-nav.md](E6.20-sidebar-section-nav.md) | 화면 | jarrod | main 직접 커밋 |
| E6.21 진도 칩을 한 행씩 차지하는 리스트로 — 제목 열 분리, 내용 가로 배치 | [E6.21-chip-rows.md](E6.21-chip-rows.md) | 화면 | jarrod | main 직접 커밋 |
| E6.22 제목을 카드 바깥으로 완전히 분리 — edu-sec 래퍼 + eyebrow 섹션 제목, 이어서 학습·반 참가·교사 화면 포함 | [E6.22-title-above-card.md](E6.22-title-above-card.md) | 화면 | jarrod | main 직접 커밋 |
| E6.23 사이드바 메뉴를 대시보드 제목 순서로 — 이어서 학습·반 참가 추가, 게스트 메뉴 필터, 교사 메뉴 정렬 | [E6.23-sidebar-title-order.md](E6.23-sidebar-title-order.md) | 화면 | jarrod | main 직접 커밋 |
| E6.24 레슨당 채점 목표 늘리기 — 체크 37→71개, ping expect:fail 신규 체크 종류, N1·N2·N3·N6 솔루션 테스트 추가 | [E6.24-more-checks.md](E6.24-more-checks.md) | 코어 / 커리큘럼 | jarrod | main 직접 커밋 |
| E6.25 오류 찾기(디버그) 모드 — 잘못된 토폴로지 레슨 4개, mode 필드·배지, 시작 불합격 검증 솔루션 테스트 | [E6.25-debug-mode-lessons.md](E6.25-debug-mode-lessons.md) | 코어 / 커리큘럼 / 화면 | jarrod | main 직접 커밋 |
| E6.26 로드맵을 사행(serpentine) 곡선으로 — 전폭 카드 + 곡선 차선, 가장자리 교대 단원 점 + 실측 SVG 베지에 | [E6.26-curved-roadmap.md](E6.26-curved-roadmap.md) | 화면 | jarrod | main 직접 커밋 |
| E6.27 사이드바 메뉴를 독립 화면으로 — 스크롤 앵커 대신 섹션별 뷰, 단원별 진도·월간 달력·다음 레슨 보강, 교사 화면 포함 | [E6.27-section-screens.md](E6.27-section-screens.md) | 화면 | jarrod | main 직접 커밋 |
| E6.28 전체 진도+레슨 목록 병합 — 진도 현황 화면(진도·단원별 진도·로드맵), 반 참가 메뉴 맨 아래, 교사 레슨 목록 유지 | [E6.28-progress-lessons-merge.md](E6.28-progress-lessons-merge.md) | 화면 | jarrod | main 직접 커밋 |
| E6.29 이어서 학습을 진도 현황에 통합 — 메뉴 5개로 축소, 단원별 진도 행 클릭→로드맵 팝업 연동 (focusUnit) | [E6.29-resume-into-progress.md](E6.29-resume-into-progress.md) | 화면 | jarrod | main 직접 커밋 |
| E6.30 섹션 화면 개선 — 사이드바 토글 제거(항상 전체 메뉴), 이어서 학습 복구, 주간 목표·과제 그룹·완주 강조 | [E6.30-section-screen-upgrades.md](E6.30-section-screen-upgrades.md) | 화면 | jarrod | main 직접 커밋 |
| E6.31 연속 학습 → 이어서 학습 병합 + 전체 페이지 정사각형 개편 | [E6.31-streak-into-resume.md](E6.31-streak-into-resume.md) | 화면 | jarrod | main 직접 커밋 |
| E6.32 서브네팅 실습 문제 — VLSM·수퍼네팅 레슨 3개 + route 체크 mask 비교 | [E6.32-subnetting-problems.md](E6.32-subnetting-problems.md) | 콘텐츠/채점 | jarrod | main 직접 커밋 |
| E6.33 프로토콜별 실습 문제 — N2·N3·N4·N8·N9·N11·N12에 문제 레슨 7개 (방화벽·IPsec은 디버그) | [E6.33-protocol-problems.md](E6.33-protocol-problems.md) | 콘텐츠 | jarrod | main 직접 커밋 |
| E6.34 학생 사이드바를 `전체` 하나로 — 바로가기 칩으로 섹션 이동, 섹션 해시·교사 메뉴는 유지 | [E6.34-all-only-nav.md](E6.34-all-only-nav.md) | 화면 | jarrod | main 직접 커밋 |
| E6.35 학생 사이드바 제거 — 메뉴 1개면 얇은 상단 바로 교체, 교사는 사이드바 유지 | [E6.35-student-topbar.md](E6.35-student-topbar.md) | 화면 | jarrod | main 직접 커밋 |
| E6.36 알림·랭킹·설정 화면 — 학생 메뉴 4개로 사이드바 복귀, class_leaderboard RPC 추가 | [E6.36-notify-ranking-settings.md](E6.36-notify-ranking-settings.md) | 화면 / DB | jarrod | main 직접 커밋 |
| E6.37 교사 승인 플로우 — admins·approved_teachers·teacher_requests + 승인 RPC, 가입 시 교사는 승인제, 관리자 관리 화면 | [E6.37-teacher-approval.md](E6.37-teacher-approval.md) | DB / 화면 | jarrod | main 직접 커밋 |
| E6.38 학생 승인 플로우 — approved_students·student_requests + 승인 RPC, 미승인 학생 진도·반참가 DB 게이트, 승인 메뉴에 학생 목록 | [E6.38-student-approval.md](E6.38-student-approval.md) | DB / 화면 | jarrod | main 직접 커밋 |
| E6.39 반 배정제 — 관리자가 반 생성·교사 배정, 교사는 배정 반만 관리 + 반 이름 변경·학생 성취도(초기화·제거) | [E6.39-class-assignment.md](E6.39-class-assignment.md) | DB / 화면 | jarrod | main 직접 커밋 |
| E6.40 trace 채점의 ARP 폴백 — 추적 한도·ARP 캐시로 새지는 ARP 이벤트 체크를 ARP 표 증거로 보완 | [E6.40-arp-trace-fallback.md](E6.40-arp-trace-fallback.md) | 채점 | jarrod | main 직접 커밋 |
| E6.41 채점 결과 플로팅 배너 — 합격 후 다음 레슨 이동이 브리프 개폐와 무관하게 항상 표시 | [E6.41-grading-result-banner.md](E6.41-grading-result-banner.md) | 화면 | jarrod | main 직접 커밋 |
| E6.42 과제(브리프) 패널 폭 조절 — 문제 표시 사이드바 드래그 리사이즈, --edu-brief-w로 패널·마진·사용자 바 연동 | [E6.42-resizable-brief.md](E6.42-resizable-brief.md) | 화면 | jarrod | main 직접 커밋 |
| E6.43 자유 연습 모드 — #/practice에서 레슨·채점 없는 EditorApp(옛 ping9-app 화면), 대시보드 칩·교사 메뉴 진입 | [E6.43-free-practice.md](E6.43-free-practice.md) | 화면 | jarrod | main 직접 커밋 |
| E6.44 학생 사이드바 통합 + 내 반·성취도 — 칩 메뉴를 사이드바로, 반별 과제 완료·전체 성취도 카드 | [E6.44-student-nav-merge.md](E6.44-student-nav-merge.md) | 화면 | jarrod | main 직접 커밋 |
| E6.45 닉네임 안내 + 레슨 플레이어 파일 동작 차단 — 랭킹·설정에 본명 금지 안내, 문제 풀이 중 가져오기·내보내기 제거 | [E6.45-nickname-notice.md](E6.45-nickname-notice.md) | 화면 | jarrod | main 직접 커밋 |
| E6.46 1.0.0.0/8 클라우드 예약 검증 — 클라우드 비연결 인터페이스의 1.x 거부, 링크된 포트는 피어 주소만 허용 | [E6.46-cloud-reserved-ipv4.md](E6.46-cloud-reserved-ipv4.md) | 엔진 / 공통 | jarrod | main 직접 커밋 |
| E6.47 상단 바 중복 "대시보드" 버튼 제거 — 자유 연습·레슨 화면에서 돌아가기와 겹치는 링크 삭제 | [E6.47-drop-dashboard-link.md](E6.47-drop-dashboard-link.md) | 화면 | jarrod | main 직접 커밋 |
| E6.48 상단 바 아이콘 SVG 통일 — 폰트 폴백으로 크기가 달라지던 ⤓⤒⟲ 글리프를 같은 상자의 SVG로 교체 | [E6.48-topbar-svg-icons.md](E6.48-topbar-svg-icons.md) | 화면 | jarrod | main 직접 커밋 |
| E6.49 로드맵을 모험 지도로 — 걸어온 길 채색·출발/목표 깃발·완료 깃발·나침반, 제목 "모험 지도" | [E6.49-adventure-map.md](E6.49-adventure-map.md) | 화면 | jarrod | main 직접 커밋 |
| E6.50 모험 지도 — 노드를 지나는 오솔길·산/소나무/눈언덕·강+아치교·발자국/물결/깃발/구름 애니메이션 | [E6.50-map-terrain.md](E6.50-map-terrain.md) | 화면 | jarrod | main 직접 커밋 |
| E6.51 모험 지도 북극 테마 — 산→빙산·소나무→이글루 교체, 백곰 장식 추가 | [E6.51-arctic-map.md](E6.51-arctic-map.md) | 화면 | jarrod | main 직접 커밋 |
| E6.52 현재 단원 진행률 링 — 모험 지도의 현재 노드 둘레에 n/m 완료 원형 게이지 | [E6.52-current-node-ring.md](E6.52-current-node-ring.md) | 화면 | jarrod | main 직접 커밋 |
| E6.53 공지사항 — 전체/클래스별/교사 대상 탭, notices 테이블+RLS, 관리자·교사 작성 | [E6.53-notices.md](E6.53-notices.md) | 화면 / 서버 | jarrod | main 직접 커밋 |
| E6.54 학습 기록 캘린더 — 구글 캘린더식 월 그리드에 통과·재시도 표시, 날짜별 상세 | [E6.54-study-calendar.md](E6.54-study-calendar.md) | 화면 | jarrod | main 직접 커밋 |
| E6.55 교사 코드 제거 — 코드 발급제 폐지, 관리자가 사용자 메뉴·승인 메뉴에서 직접 임명 | [E6.55-drop-teacher-codes.md](E6.55-drop-teacher-codes.md) | 화면 / 서버 | jarrod | main 직접 커밋 |
| E6.56 문제별 댓글 — 레슨마다 공개 Q&A, lesson_comments 테이블+RLS, 과제 패널에 댓글 블록 | [E6.56-lesson-comments.md](E6.56-lesson-comments.md) | 화면 / 서버 | jarrod | main 직접 커밋 |
| E6.57 캘린더 축소 + 백곰 꼬리 — 학습 기록 캘린더 최대 너비·칸·글자 축소, 모험 지도 백곰에 꼬리 | [E6.57-calendar-shrink-bear-tail.md](E6.57-calendar-shrink-bear-tail.md) | 화면 | jarrod | main 직접 커밋 |
| E6.58 자유 연습 상단 바 정리 — 제목·부제 문구 제거, 돌아가기·내보내기/가져오기 아이콘 유지 | [E6.58-practice-topbar-title.md](E6.58-practice-topbar-title.md) | 화면 | jarrod | main 직접 커밋 |
| E6.59 달력 통일 + 사이드바 순서 — 옛 히트맵을 공용 캘린더로 교체, 공지사항·알림을 상단으로 | [E6.59-unify-calendar-nav-order.md](E6.59-unify-calendar-nav-order.md) | 화면 | jarrod | main 직접 커밋 |
| E6.60 자유 연습 대시보드 복귀 버튼 — 리셋 왼쪽에 버튼으로 이동, 왼쪽 텍스트 링크 제거 | [E6.60-practice-back-button.md](E6.60-practice-back-button.md) | 화면 | jarrod | main 직접 커밋 |
| E6.61 공지·댓글 표시 수정 — 조회 오류 화면 표시 + 필요 SQL 안내, 공지 카드에 날짜·시간 | [E6.61-notice-comment-display-fixes.md](E6.61-notice-comment-display-fixes.md) | 화면 | jarrod | main 직접 커밋 |
| E6.62 네트워크 계층 트랙 — OSI 7계층 이론+실습 레슨 7개(os-*), 사이드바 "계층 공부" 별도 메뉴 | [E6.62-network-layer-track.md](E6.62-network-layer-track.md) | 콘텐츠 / 화면 | jarrod | main 직접 커밋 |
| E6.63 내 반 + 반 만들기 병합 — 생성 입력을 내 반 섹션 안으로, 교사 사이드바에서 반 만들기 메뉴 제거 | [E6.63-merge-class-create.md](E6.63-merge-class-create.md) | 화면 | jarrod | main 직접 커밋 |
| E6.64 문제 검색 — 교사·관리자 사이드바에 검색 섹션, 제목·요약·단원 필터 + 바로 열기 | [E6.64-admin-problem-search.md](E6.64-admin-problem-search.md) | 화면 | jarrod | main 직접 커밋 |
| E6.65 레슨 태그 — 계층 문제에 "네트워크 모델" 태그, 문제 검색 그룹 분리·태그 검색·카드 칩 표시 | [E6.65-lesson-tags.md](E6.65-lesson-tags.md) | 콘텐츠 / 화면 | jarrod | main 직접 커밋 |
| E6.66 문제 검색 태그별 분류 — 검색 결과의 태그를 모아 자동 그룹, 미태그는 일반 | [E6.66-tag-groups.md](E6.66-tag-groups.md) | 화면 | jarrod | main 직접 커밋 |
| E6.67 레슨 목록 트랙 탭 — 최상단 일반/네트워크 모델 분리, 계층 단원 C1~C7 탭·목록 | [E6.67-lesson-list-track-tabs.md](E6.67-lesson-list-track-tabs.md) | 화면 | jarrod | main 직접 커밋 |
| E6.68 UNIT_ORDER 누출 수정 + L 표기 — os-* 단원이 일반 탭·지도에 나오던 버그 수정, C→L | [E6.68-unit-order-leak.md](E6.68-unit-order-leak.md) | 화면 | jarrod | main 직접 커밋 |
| E6.69 프로토콜 트랙 — 27개 레슨에 프로토콜 태그, 레슨 목록 세 번째 탭 + 프로토콜 공부 메뉴 | [E6.69-protocol-track.md](E6.69-protocol-track.md) | 콘텐츠 / 화면 | jarrod | main 직접 커밋 |
| E6.70 응용 프로토콜 레슨 — HTTP·SSL/TLS·FTP·SSH 실습 + DHCP 이론, p1-app 단원·태그 추가 | [E6.70-app-protocol-lessons.md](E6.70-app-protocol-lessons.md) | 콘텐츠 | jarrod | main 직접 커밋 |
| E6.71 심화 트랙 — 로드밸런싱·방화벽·VPN을 S1~S3 별도 과정으로, 일반 지도는 N1~N9 | [E6.71-advanced-track.md](E6.71-advanced-track.md) | 화면 / 콘텐츠 | jarrod | main 직접 커밋 |
| E6.72 댓글 대댓글 — parent_id 답글, 인라인 답글 폼·들여쓰기, comments-replies.sql | [E6.72-comment-replies.md](E6.72-comment-replies.md) | 서버 / 화면 | jarrod | main 직접 커밋 |
| E6.73 IP 주소 별도 과정 — IP_ORDER 레슨 목록, n5→I1 분리·N번호 당김, IP 주소 공부 메뉴 | [E6.73-ip-address-track.md](E6.73-ip-address-track.md) | 서버 / 화면 | jarrod | main 직접 커밋 |
| E6.74 레슨별 표시 반 — lesson_classes 테이블, 카드 아래 반 체크박스, 학생 목록 필터 | [E6.74-lesson-class-visibility.md](E6.74-lesson-class-visibility.md) | DB / 서버 / 화면 | jarrod | main 직접 커밋 |
| E6.75 NAT 심화 이동 + 문제 추가 — n10-nat→S4, 동적 풀·정적·풀이름 오류 레슨 3개 | [E6.75-nat-advanced-track.md](E6.75-nat-advanced-track.md) | 서버 / 화면 | jarrod | main 직접 커밋 |
| E6.76 일반 트랙 복원 + 전체 탭 — N1~N12 복귀, 심화·IP는 중복 묶음 뷰, 트랙 탭 전체 우선 | [E6.76-general-track-restore.md](E6.76-general-track-restore.md) | 화면 | jarrod | main 직접 커밋 |
| E6.77 문제 추가 — 트렁크·SVI 다운·정적 경로·DNS 레코드·LB 포트·방화벽 정책·GRE 7개 | [E6.77-more-lessons.md](E6.77-more-lessons.md) | 서버 / 화면 | jarrod | main 직접 커밋 |
| E6.78 승인 메뉴에 역할 변경 버튼 — 교사 임명 드롭다운을 전체 역할 버튼 목록으로 | [E6.78-role-buttons-in-approve.md](E6.78-role-buttons-in-approve.md) | 화면 | jarrod | main 직접 커밋 |
| E6.79 역할 버튼 안 보임 — admin_users 실패 안내 카드, 사용자 메뉴에 메시지 표시 | [E6.79-role-ui-errors.md](E6.79-role-ui-errors.md) | 서버 / 화면 | jarrod | main 직접 커밋 |
| E6.80 역할 버튼 모양 — edu-link-btn 텍스트 링크를 진짜 버튼 스타일로 | [E6.80-role-buttons-style.md](E6.80-role-buttons-style.md) | 화면 | jarrod | main 직접 커밋 |
| E6.81 링크형 액션 전부 버튼화 — edu-link-btn CSS를 작은 버튼으로 재정의 | [E6.81-link-btns-to-buttons.md](E6.81-link-btns-to-buttons.md) | 화면 | jarrod | main 직접 커밋 |
| E6.82 레슨 표시 반 관리 관리자 전용 — write 정책 is_admin, 교사에겐 선택 UI 숨김 | [E6.82-lesson-classes-admin-only.md](E6.82-lesson-classes-admin-only.md) | DB / 화면 | jarrod | main 직접 커밋 |
| E6.83 로딩 지연 — 레슨/연습의 에디터를 React.lazy로, 메인 번들 1.36MB→662KB | [E6.83-slow-loading.md](E6.83-slow-loading.md) | 화면 | jarrod | main 직접 커밋 |
| E6.84 레슨 지연 로딩 + 프리커넥트 — 레슨 JSON 별도 청크, 메인 513KB, Supabase·CDN preconnect | [E6.84-lazy-lessons-preconnect.md](E6.84-lazy-lessons-preconnect.md) | 화면 | jarrod | main 직접 커밋 |
| E6.85 반별 노출 선택 실패 표시 — 테이블 없음 안내, 토글 실패 사유 표시 | [E6.85-classpick-errors.md](E6.85-classpick-errors.md) | 화면 | jarrod | main 직접 커밋 |
| E6.86 반 클릭 → 노출 레슨 체크 + 반 관리 정리 — 반별 레슨 체크리스트(관리자), 반 설정 카드 소제목 | [E6.86-class-lesson-pick.md](E6.86-class-lesson-pick.md) | 화면 | jarrod | main 직접 커밋 |
| E6.87 노출은 레슨별로 — 반 단위 패널 철수, 레슨 카드 반 칩 토글 | [E6.87-lesson-centric-visibility.md](E6.87-lesson-centric-visibility.md) | 화면 | jarrod | main 직접 커밋 |
| E6.88 반 설정 안의 노출 레슨 체크 — 반 관리 카드에 단원별 레슨 체크 목록(관리자) | [E6.88-class-manage-lessons.md](E6.88-class-manage-lessons.md) | 화면 | jarrod | main 직접 커밋 |
| E6.89 노출 레슨 탭별 일괄 체크 — 트랙 탭의 레슨 전체를 한 번에 켜고 끔 | [E6.89-track-bulk-check.md](E6.89-track-bulk-check.md) | 화면 | jarrod | main 직접 커밋 |
| E6.90 모험 지도 길 미표시 수정 — track을 trail 계산 deps에 추가 | [E6.90-map-trail-redraw.md](E6.90-map-trail-redraw.md) | 화면 | jarrod | main 직접 커밋 |
| E6.91 커리큘럼 단계별 태깅 — 초급·중급·고급·심화 레벨, 단계별 탭·메뉴 | [E6.91-level-curriculum.md](E6.91-level-curriculum.md) | 화면 | jarrod | main 직접 커밋 |
| E6.92 진도표 번호 표기 — 열을 N1-1 형식으로, 호버에 제목·요약 | [E6.92-matrix-lesson-no.md](E6.92-matrix-lesson-no.md) | 화면 | jarrod | main 직접 커밋 |
| E6.93 진도표 툴팁 — 번호 호버 시 제목·요약 말풍선(title 대신 커스텀) | [E6.93-matrix-hover-tooltip.md](E6.93-matrix-hover-tooltip.md) | 화면 | jarrod | main 직접 커밋 |
| E6.94 문제 검색 그리드 — 검색 결과를 LessonCard 카드 그리드로 | [E6.94-problem-search-grid.md](E6.94-problem-search-grid.md) | 화면 | jarrod | main 직접 커밋 |
| E6.95 검색 난이도 탭 — 문제 검색에 전체·초급·중급·고급·심화 필터 탭 | [E6.95-search-level-tabs.md](E6.95-search-level-tabs.md) | 화면 | jarrod | main 직접 커밋 |
| E6.96 단계별 탭 정리 — 단계별 트랙의 하위 탭 줄 제거, 섹션 바로 노출 | [E6.96-levels-no-subtabs.md](E6.96-levels-no-subtabs.md) | 화면 | jarrod | main 직접 커밋 |
| E6.97 프로토콜 정리 — 심화 과정(LB·방화벽·VPN·NAT) 그룹 제외, 빈 그룹 숨김 | [E6.97-protocols-exclude-advanced.md](E6.97-protocols-exclude-advanced.md) | 화면 | jarrod | main 직접 커밋 |
| E6.98 하위 탭 통일 — 전 트랙에서 서브탭 줄 제거, 인라인 섹션으로 통일 | [E6.98-tabs-inline-sections.md](E6.98-tabs-inline-sections.md) | 화면 | jarrod | main 직접 커밋 |
| E6.99 테마 토큰 — 탭·버튼 CSS 변수화 + edu-theme 스킬 + 누락 변수 수정 | [E6.99-theme-tokens-skill.md](E6.99-theme-tokens-skill.md) | 화면 | jarrod | main 직접 커밋 |
| E6.100 이름 중복 — 이름=역할(관리자)이면 헤더·배지의 역할 표기 생략 | [E6.100-name-role-dedup.md](E6.100-name-role-dedup.md) | 화면 | jarrod | main 직접 커밋 |
| E6.101 단계별 지도 — 일반 트랙 제거, 지도 노드를 난이도별 레슨(초1·중3…)으로 | [E6.101-level-map.md](E6.101-level-map.md) | 화면 | jarrod | main 직접 커밋 |
| E6.102 일반 그리드 — 일반 탭 복원(지도 없이 단원 카드 그리드), 지도는 단계별 | [E6.102-general-grid.md](E6.102-general-grid.md) | 화면 | jarrod | main 직접 커밋 |
| E6.103 단계별 섹션 지도 — 사이드바 "단계별 학습"에도 LessonList 지도(defaultTrack) | [E6.103-levels-section-map.md](E6.103-levels-section-map.md) | 화면 | jarrod | main 직접 커밋 |
| E6.104 단계 토글+문제 — 단계별 노출 칩 토글, 과제용 레슨 5개(49→54) 추가 | [E6.104-level-toggles-and-lessons.md](E6.104-level-toggles-and-lessons.md) | 화면·콘텐츠 | jarrod | main 직접 커밋 |
| E6.105 문제 6개 — 얇은 단원 위주 실습+디버그 추가(54→60), IP중복 오류로 대체 | [E6.105-more-lessons.md](E6.105-more-lessons.md) | 콘텐츠 | jarrod | main 직접 커밋 |
| E6.106 기초 문제 6개 — 실습4+계층2 초급 레슨(60→66), ARP대상·traceroute·ICMP·포트·세주소·캡슐화 | [E6.106-basics-lessons.md](E6.106-basics-lessons.md) | 콘텐츠 | jarrod | main 직접 커밋 |
| E6.107 와일드카드 문제 3개 — ACL·NAT 맥락의 와일드카드 마스크 개념/응용/디버그(66→69) | [E6.107-wildcard-mask-lessons.md](E6.107-wildcard-mask-lessons.md) | 콘텐츠 | jarrod | main 직접 커밋 |
| E6.108 오버레이 문제 3개 — 언더레이/오버레이 개념+터널·언더레이 경로 디버그(69→72) | [E6.108-overlay-lessons.md](E6.108-overlay-lessons.md) | 콘텐츠 | jarrod | main 직접 커밋 |
| E6.109 VXLAN 엔진 — UDP/4789로 L2 프레임을 잇는 브리지, VyOS `interfaces vxlan/bridge member` 설정 | [E6.109-vxlan-engine.md](E6.109-vxlan-engine.md) | 코어 | jarrod | main 직접 커밋 |
| E6.110 VXLAN 레슨 3개 — 클라우드 토폴로지 개념·VyOS 실습·VNI 디버그(72→75) | [E6.110-vxlan-lessons.md](E6.110-vxlan-lessons.md) | 콘텐츠 | jarrod | main 직접 커밋 |
| E6.111 Cisco 문제 세트 — N13 단원 신설 + 'Cisco' 태그 그룹, IOS 레슨 3개(75→78) | [E6.111-cisco-lessons.md](E6.111-cisco-lessons.md) | 콘텐츠·화면 | jarrod | main 직접 커밋 |
| E6.112 Cisco 태그 재작업 — E6.111 되돌리고 기존 IOS 레슨 32개에 태그 부여 + Cisco 트랙·섹션 노출(78→75) | [E6.112-cisco-tag-rework.md](E6.112-cisco-tag-rework.md) | 콘텐츠 | jarrod | main 직접 커밋 |
| E6.113 썸네일 공유 렌더러 — 카드마다 WebGL 컨텍스트 만들던 것을 공유 1개로, 새로고침 지연 해소 | [E6.113-thumb-shared-renderer.md](E6.113-thumb-shared-renderer.md) | 화면 | jarrod | main 직접 커밋 |
| E6.114 대댓글 — 답글의 답글 허용, 스레드 평탄 표시 + →대상 표시 | [E6.114-comment-nested-replies.md](E6.114-comment-nested-replies.md) | 화면 | jarrod | main 직접 커밋 |
| E6.115 게스트 초급 제한 — 비초급 레슨 숨김·URL 잠금·빈 메뉴/탭 정리, 가입 유도 | [E6.115-guest-beginner-only.md](E6.115-guest-beginner-only.md) | 화면 | jarrod | main 직접 커밋 |
| E6.116 잠금 화면 셸 적용 — 유일하게 셸 없던 게스트 잠금 페이지에 사이드바·복귀 링크 | [E6.116-lock-page-shell.md](E6.116-lock-page-shell.md) | 화면 | jarrod | main 직접 커밋 |
| E6.117 승인을 사용자 메뉴로 — 관리자 학생 신청 승인을 사용자 섹션에 병합, 교사는 승인 유지 | [E6.117-approve-into-users.md](E6.117-approve-into-users.md) | 화면 | jarrod | main 직접 커밋 |
| E6.118 Q&A 게시판 — 레슨 무관 질문·답변 글 + 답글 스레드, 게스트 차단 | [E6.118-qna-board.md](E6.118-qna-board.md) | 화면·DB | jarrod | main 직접 커밋 |
| E6.119 목록 이동 버튼 통일 — 잠금 카드·Q&A 뒤로 가기를 edu-btn 버튼으로 | [E6.119-back-buttons.md](E6.119-back-buttons.md) | 화면 | jarrod | main 직접 커밋 |
| E6.120 문제 검색을 레슨 목록에 병합 — 검색 트랙 탭(제목·단원·태그 + 단계 필터, 태그 그룹), 교사 문제 검색 메뉴 제거 | [E6.120-search-in-lessons.md](E6.120-search-in-lessons.md) | 화면 | jarrod | main 직접 커밋 |
| E6.121 VTEP 장비 — VXLAN 터널 끝장비(eth0 LAN·eth1 WAN), 설정 패널 전용, UDP/4789 캡슐화 모델 | [E6.121-vtep-device.md](E6.121-vtep-device.md) | 코어·화면 | jarrod | main 직접 커밋 |
| E6.122 관리자·교사의 사용자 이름 변경 — admin_set_display_name RPC(auth 메타 + 명단·신청 사본 갱신), 사용자 목록 인라인 이름 수정 | [E6.122-admin-rename.md](E6.122-admin-rename.md) | 화면·DB | jarrod | main 직접 커밋 |
| E6.123 노출 레슨 UI 정리 — 반 설정에서 독립 섹션으로 분리, 노출 개수 칩·단계별 탭 추가, 아이템 요약 제거 | [E6.123-expose-lessons-ui.md](E6.123-expose-lessons-ui.md) | 화면 | jarrod | main 직접 커밋 |
| E6.124 반 직접 배정 — 참가 코드 없이 관리자·교사가 승인 학생을 반에 넣기, 진도표 카드의 학생 추가 드롭다운 | [E6.124-class-member-add.md](E6.124-class-member-add.md) | 화면·DB | jarrod | main 직접 커밋 |
| E6.125 사용자 목록에서 반 배정 — 사용자 행의 반 배정 드롭다운으로 즉시 배정 | [E6.125-assign-in-users.md](E6.125-assign-in-users.md) | 화면 | jarrod | main 직접 커밋 |
| E6.126 UI 정리 — 행 셀렉트·역할 버튼 색 통일, 위험 액션 confirm·빨간 표시, 리스트 로딩 스켈레톤 | [E6.126-ui-polish.md](E6.126-ui-polish.md) | 화면 | jarrod | main 직접 커밋 |
| E6.127 진법 변환기 — 2·8·10·16진수 동시 변환 + 8비트 비트 칩 토글, 학생·교사·게스트 메뉴 | [E6.127-base-converter.md](E6.127-base-converter.md) | 화면 | jarrod | main 직접 커밋 |
| E6.128 변환기 32비트 IPv4 모드 — 점 표기 입력, 옥텟 그룹 32비트 칩, 옥텟 구분 2진수 표시 | [E6.128-converter-ipv4.md](E6.128-converter-ipv4.md) | 화면 | jarrod | main 직접 커밋 |
| E6.129 안내 문구 간격·무방비 셀렉트 — edu-note 아래 마진으로 뒤 요소와의 간격 통일, 설정 목표 셀렉트 테마 적용 | [E6.129-note-spacing.md](E6.129-note-spacing.md) | 화면 | jarrod | main 직접 커밋 |
| E6.130 퀴즈 레슨 — startDocument 없는 선택지 문제 지원 + IP 클래스 구분 샘플 2개 | [E6.130-quiz-lessons.md](E6.130-quiz-lessons.md) | 화면·레슨 | jarrod | main 직접 커밋 |
| E6.131 계정 탈퇴 — 본인 삭제 RPC + 학생·교사 설정의 탈퇴 버튼, 교사 설정 섹션 신설 | [E6.131-account-withdrawal.md](E6.131-account-withdrawal.md) | DB·화면 | jarrod | main 직접 커밋 |
| E6.132 탈퇴 유예·관리자 탈퇴 — 본인 탈퇴 15일 유예+로그인 복구, 관리자 즉시 삭제, pg_cron 만료 정리 | [E6.132-withdrawal-grace-admin.md](E6.132-withdrawal-grace-admin.md) | DB·화면 | jarrod | main 직접 커밋 |
| E6.133 진도 기록 자가 치유 — 완료마다 서버 동기화, 기록 실패 콘솔 로그로 "5개 완료가 3개" 누락 방지 | [E6.133-progress-sync-heal.md](E6.133-progress-sync-heal.md) | 앱 | jarrod | main 직접 커밋 |
| E6.134 L2 스위치 CLI 보강 — description, interface range, do 접두어, show interfaces status·switchport, vlan id·list, mac 필터, default interface | [E6.134-l2-switch-cli.md](E6.134-l2-switch-cli.md) | 엔진 | jarrod | main 직접 커밋 |
| E6.135 레슨 명령 감사 + 매개변수 Tab 완성 — 170개 명령 전부 존재 확인, 포트·VLAN·선택지 자리 완성 | [E6.135-lesson-commands-param-completion.md](E6.135-lesson-commands-param-completion.md) | 엔진 | jarrod | main 직접 커밋 |
| E6.136 장비 명령 전수 감사 — 63 Command vs CLI 대조, clear 계열·show interfaces·l3switch ping·서버 useradd·기본 셸 명령 등 빠진 것 추가 | [E6.136-device-cli-audit.md](E6.136-device-cli-audit.md) | 엔진 | jarrod | main 직접 커밋 |
| E6.137 셸 아이콘 About — 대시보드·목록의 PING9 아이콘 클릭 시 "PING9에 관하여" 오픈 (에디터는 원래 동작) | [E6.137-shell-icon-about.md](E6.137-shell-icon-about.md) | 화면 | jarrod | main 직접 커밋 |
| E6.138 다음 레슨·이어서 학습 경로 통일 — 초급 완주 뒤 통과한 초급으로 역행 수정, 게스트 완주에 가입 CTA | [E6.138-level-path-next-lesson.md](E6.138-level-path-next-lesson.md) | 화면 | jarrod | main 직접 커밋 |
| E6.139 캘린더 열 깨짐 — 셀 min-width:0으로 축소 허용해 7열 균등 복구 | [E6.139-calendar-cell-shrink.md](E6.139-calendar-cell-shrink.md) | 화면 | jarrod | main 직접 커밋 |
| E6.140 학생 캘린더 열람 — 교사·관리자가 학생 상세에서 월별 통과·시도 캘린더 확인 | [E6.140-student-calendar-for-teacher.md](E6.140-student-calendar-for-teacher.md) | 화면·DB | jarrod | main 직접 커밋 |
| E6.141 노출 레슨 카드 — 정사각형 + "—" 뒤 부제 개행 | [E6.141-expose-pick-square.md](E6.141-expose-pick-square.md) | 화면 | jarrod | main 직접 커밋 |
| E6.142 About 크레딧 병합 — 데스크톱 앱·교육용 웹을 jarrod kim 한 섹션으로 | [E6.142-about-merge-credits.md](E6.142-about-merge-credits.md) | 화면 | jarrod | main 직접 커밋 |
| E6.143 테마 교체 구조 — data-theme 블록으로 새 테마 즉시 적용, applyTheme/initTheme | [E6.143-theme-override-infra.md](E6.143-theme-override-infra.md) | 화면 | jarrod | main 직접 커밋 |
| E6.144 CompaZ 테마 — 나침반 황동·녹청 팔레트 + 설정에 PING9/CompaZ 전환 버튼 | [E6.144-compaz-theme.md](E6.144-compaz-theme.md) | 화면 | jarrod | main 직접 커밋 |
| E6.145 CompaZ 브랜드 아이콘 — compaz 테마에서 사이드바·상단 바 핑구를 나침반으로 교체 | [E6.145-compaz-icon.md](E6.145-compaz-icon.md) | 화면 | jarrod | main 직접 커밋 |
| E6.146 레슨 리셋을 전체 초기화로 — 시작 토폴로지 복원, 확인 창 + 호버 툴팁, 자유 연습은 기존 유지 | [E6.146-lesson-full-reset.md](E6.146-lesson-full-reset.md) | 화면 | jarrod | main 직접 커밋 |
| E6.147 CompaZ 아이콘 전체 교체 — 에디터 브랜드·About 로고·파비콘까지 테마 연동 | [E6.147-compaz-all-icons.md](E6.147-compaz-all-icons.md) | 화면 | jarrod | main 직접 커밋 |
| E6.148 커스텀 툴팁 전 버튼 확대 — 폰트 10.5px 축소, 브랜드·내보내기·도움말·복사 등 | [E6.148-tooltips-everywhere.md](E6.148-tooltips-everywhere.md) | 화면 | jarrod | main 직접 커밋 |
| E6.149 CompaZ 종이 질감 — 도트 그리드 제거, feTurbulence 섬유 노이즈를 배경·카드에 | [E6.149-compaz-paper.md](E6.149-compaz-paper.md) | 화면 | jarrod | main 직접 커밋 |
| E6.150 CompaZ를 에디터까지 — 자유 연습·레슨의 캔버스·패널·시뮬 배경 테마 적용, idle 나침반 | [E6.150-compaz-editor.md](E6.150-compaz-editor.md) | 화면 | jarrod | main 직접 커밋 |
| E6.151 CompaZ About 창 — 양피지 대화상자·종이 결·세리프 제목 | [E6.151-compaz-about.md](E6.151-compaz-about.md) | 화면 | jarrod | main 직접 커밋 |
| E6.152 About 크레딧 재구성 — 원본/포크 프로젝트 구분, 계보·저장소 URL 정리 | [E6.152-about-fork-credits.md](E6.152-about-fork-credits.md) | 화면 | jarrod | main 직접 커밋 |
| E6.153 About 크레딧 형식 통일 — 두 섹션 같은 골격, 자유 연습은 포크 기능으로 참조 | [E6.153-about-uniform-format.md](E6.153-about-uniform-format.md) | 화면 | jarrod | main 직접 커밋 |
| E6.154 에디터 브랜드에 Edu — 자유 연습·레슨 상단 바도 "PING9 Edu" 워드마크 | [E6.154-editor-brand-edu.md](E6.154-editor-brand-edu.md) | 화면 | jarrod | main 직접 커밋 |
| E6.155 레슨 진행 자동 저장 — 서버 이어하기 + 캘린더 학습 활동 (lesson_states 테이블) | [E6.155-lesson-autosave.md](E6.155-lesson-autosave.md) | 화면, 데이터베이스 | jarrod | main 직접 커밋 |
| E6.156 레슨 카드 높이 균일 — 제목·요약 2줄 클램프로 박스 크기 통일 | [E6.156-uniform-lesson-cards.md](E6.156-uniform-lesson-cards.md) | 화면 | jarrod | main 직접 커밋 |
| E6.157 레슨 카드 메타 줄 고정 — 태그 많은 레슨도 같은 높이, 크기 완전 통일 | [E6.157-card-meta-row-clamp.md](E6.157-card-meta-row-clamp.md) | 화면 | jarrod | main 직접 커밋 |
| E6.158 레이아웃 개선 일괄 — 토폴로지 줌 맞춤·팔레트 2열·사이드바 그룹·폭 확장·반응형 | [E6.158-layout-overhaul.md](E6.158-layout-overhaul.md) | 화면 | jarrod | main 직접 커밋 |
| E6.159 DB 구조 조회 SQL — schema-inspect.sql (테이블·컬럼·RLS·함수) | [E6.159-schema-inspect-sql.md](E6.159-schema-inspect-sql.md) | 데이터베이스 | jarrod | main 직접 커밋 |
| E6.160 DB 백업 스크립트 — backup.sh (pg_dump gzip, 30일 보관) | [E6.160-db-backup-script.md](E6.160-db-backup-script.md) | 데이터베이스 | jarrod | main 직접 커밋 |
| E6.161 로그인 계정(auth) 별도 백업 — backup.sh가 auth 덤프 파일 추가 생성 | [E6.161-auth-backup.md](E6.161-auth-backup.md) | 데이터베이스 | jarrod | main 직접 커밋 |
| E6.162 백업 가이드 문서 — db/BACKUP.md (준비·백업·복원·자동화) | [E6.162-backup-guide.md](E6.162-backup-guide.md) | 데이터베이스 | jarrod | main 직접 커밋 |
| E6.163 개발 문서 업데이트 규칙 + 사이트 소스코드 구조 문서화 | [E6.163-doc-sync-rule.md](E6.163-doc-sync-rule.md) | 문서 | jarrod | main 직접 커밋 |
| E6.164 개발 문서 동기화 — DB 테이블 목록 18개로 정정 | [E6.164-doc-sync-db-tables.md](E6.164-doc-sync-db-tables.md) | 문서 | jarrod | main 직접 커밋 |
| E6.165 Notion 문서 개발 가이드화 — PING9 Edu 개발 가이드로 재구성 | [E6.165-notion-dev-guide.md](E6.165-notion-dev-guide.md) | 문서 | jarrod | main 직접 커밋 |
| E6.166 `.compazplay.com` 공용 쿠키 양방향 SSO — `@supabase/ssr` 전환 및 `#/login` 자동 통과 | [E6.166-compazplay-sso-cookie.md](E6.166-compazplay-sso-cookie.md) | 앱·인증 | jarrod | main 직접 커밋 |
