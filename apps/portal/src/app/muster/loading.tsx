import { PortalRouteLoading } from "@/components/portal-route-loading";

export default function MusterLoading() {
  return (
    <PortalRouteLoading
      badge="ASTROLABE MUSTER HALL"
      title="아스트롤라베 집결소로 입장하는 중입니다"
      description="탐험가 명단, 실시간 출항 현황, 반별 집결 정보를 정리하고 있습니다."
      hint="집결소 기록부를 펼치고 있습니다."
    />
  );
}
