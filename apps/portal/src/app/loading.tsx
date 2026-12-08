import { PortalRouteLoading } from "@/components/portal-route-loading";

export default function PortalLoading() {
  return (
    <PortalRouteLoading
      badge="ASTROLABE CITADEL"
      title="아스트롤라베 환성 해도를 펼치는 중입니다"
      description="비나리아 대양의 대륙과 학습 항로, 탐험가 기록을 불러오고 있습니다."
      hint="황동 나침반이 현재 위치를 맞추고 있습니다."
    />
  );
}
