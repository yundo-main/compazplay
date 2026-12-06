// 자유 연습 모드 — 레슨·채점 없이 온전한 편집기(옛 ping9-app 화면)를 연다 (E6.43)
// simulator 싱글턴의 현재 토폴로지를 그대로 쓴다 — 레슨에서 오면 그 맵을 이어 변형할 수 있다

import { EditorApp, IconExport, IconImport, type MenuActions } from "@ping9/editor";
import { useRef } from "react";
import compazUrl from "./assets/compaz-icon.png";
import { PORTAL_URL } from "./auth";

export function FreePractice() {
  // 모바일에선 조작이 어려워 안내를 띄운다 — 배너는 900px 이하에서만 보인다 (E6.158)
  const actions = useRef<MenuActions | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  return (
    <div className="edu-player">
      <div className="edu-player-body brief-closed">
        <div className="edu-player-sim">
          <p className="edu-mobile-note">자유 연습은 PC 화면에서 하기 좋아요 — 화면이 좁으면 조작이 어려울 수 있어요</p>
          {/* simulator 싱글턴의 현재 문서를 그대로 쓴다 — 첫 진입은 EMPTY_DOCUMENT, 레슨에서 오면 그 맵을 이어 변형 가능 */}
          <EditorApp
            features={{ fileActions: false, crumb: false }}
            aboutDesc="PING9 Edu — 네트워크 단계별 학습사이트"
            onActions={(menuActions) => { actions.current = menuActions; }}
            topbarEnd={
                <div className="edu-tb">
                  <button type="button" className="edu-tb-btn has-tip" onClick={() => actions.current?.exportTopology()}><IconExport /> 내보내기<i className="tb-tip" role="tooltip">토폴로지를 JSON 파일로 저장합니다</i></button>
                  <button type="button" className="edu-tb-btn has-tip" onClick={() => fileInput.current?.click()}><IconImport /> 가져오기<i className="tb-tip" role="tooltip">저장한 토폴로지 JSON을 불러옵니다</i></button>
                  <a className="edu-tb-btn" href="#/dashboard">← 대시보드</a>
                  <a
                    className="edu-portal-pill has-tip"
                    href={PORTAL_URL}
                    aria-label="compazplay 포털로 돌아가기"
                    title="compazplay 포털로 돌아가기"
                  >
                    <img src={compazUrl} alt="" />
                    <span className="edu-portal-realm">남극 Ping9 기지</span>
                    <i className="tb-tip" role="tooltip">compazplay 메인 포털로 돌아가기</i>
                  </a>
                  <input ref={fileInput} type="file" accept=".json,application/json" hidden aria-label="가져올 파일"
                    onChange={(event) => {
                      const file = event.currentTarget.files?.[0];
                      event.currentTarget.value = "";
                      if (file !== undefined) void actions.current?.importTopology(file);
                    }} />
                </div>
            } />
        </div>
      </div>
    </div>
  );
}
