import { PortalRouteLoading } from "@/components/portal-route-loading";

export default function AdminLoading() {
  return (
    <PortalRouteLoading
      badge="CENTRAL COMMAND · ADMIN"
      title="통합 관리자 통제실을 여는 중입니다"
      description="전 권역 공개 상태, 탐험가 반 배정, 운영 로그를 불러오고 있습니다."
      hint="관리자 권한과 권역 설정을 안전하게 확인하고 있습니다."
    />
  );
}
