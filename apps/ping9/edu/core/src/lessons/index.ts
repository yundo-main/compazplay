// 커리큘럼 — 레슨은 JSON 데이터다. 코드(TS)가 아닌 데이터로 두는 이유:
// 콘텐츠가 코드와 분리돼 나중에 교사 편집·다국어 로케일 디렉터리로 늘릴 수 있다 (참고: step-through 코스 구조).
// defineLesson이 로드 시점에 스키마·토폴로지·check를 검증한다.

import { defineLesson } from "../lesson";
import type { Lesson } from "../lesson";
import n1FirstPing from "./n1-first-ping.json";
import n1DebugWrongIp from "./n1-debug-wrong-ip.json";
import n1ClassfulMasks from "./n1-classful-masks.json";
import n2ArpNeighbor from "./n2-arp-neighbor.json";
import n3VlanTeams from "./n3-vlan-teams.json";
import n4SviOffice from "./n4-svi-office.json";
import n8DnsRecords from "./n8-dns-records.json";
import n9LbWeighted from "./n9-lb-weighted.json";
import n11DebugFirewallWeb from "./n11-debug-firewall-web.json";
import n12DebugIpsecMismatch from "./n12-debug-ipsec-mismatch.json";
// 네트워크 계층 트랙 (E6.61) — N-트랙과 별개의 이론+실습 과정
import osLayersWhy from "./os-layers-why.json";
import osPhysical from "./os-physical.json";
import osDatalink from "./os-datalink.json";
import osNetwork from "./os-network.json";
import osTransport from "./os-transport.json";
import osUpper from "./os-upper.json";
import osEncap from "./os-encap.json";
// 응용 프로토콜 레슨 (E6.70) — 프로토콜 트랙에서 태그로 묶인다
import pAppHttp from "./p-app-http.json";
import pAppHttps from "./p-app-https.json";
import pAppFtp from "./p-app-ftp.json";
import pAppSsh from "./p-app-ssh.json";
import pAppDhcp from "./p-app-dhcp.json";
import n2ArpWatch from "./n2-arp-watch.json";
import n3VlanSplit from "./n3-vlan-split.json";
import n4IntervlanRouting from "./n4-intervlan-routing.json";
import n5SubnetSplit from "./n5-subnet-split.json";
import n5SubnetQuad from "./n5-subnet-quad.json";
import n5VlsmLans from "./n5-vlsm-lans.json";
import n5SupernetSummary from "./n5-supernet-summary.json";
import n6RouterGateway from "./n6-router-gateway.json";
import n6DebugGateway from "./n6-debug-gateway.json";
import n7RipShare from "./n7-rip-share.json";
import n7DebugRipSilent from "./n7-debug-rip-silent.json";
import n8DnsServer from "./n8-dns-server.json";
import n9LbBalance from "./n9-lb-balance.json";
import n10NatOutside from "./n10-nat-outside.json";
import n10DebugNatSwapped from "./n10-debug-nat-swapped.json";
import n10NatPool from "./n10-nat-pool.json";
import n10NatStatic from "./n10-nat-static.json";
import n10DebugNatPool from "./n10-debug-nat-pool.json";
import n3VlanTrunk from "./n3-vlan-trunk.json";
import n4DebugSviDown from "./n4-debug-svi-down.json";
import n6StaticRoute from "./n6-static-route.json";
import n8DebugDnsRecord from "./n8-debug-dns-record.json";
import n9DebugLbPort from "./n9-debug-lb-port.json";
import n11DebugFirewallPolicy from "./n11-debug-firewall-policy.json";
import n12VpnGre from "./n12-vpn-gre.json";
import n11FirewallRules from "./n11-firewall-rules.json";
import n12IpsecTunnel from "./n12-ipsec-tunnel.json";
// 과제용 추가 문제 (E6.104) — 단계별 실습·오류 찾기
import n1PingRelay from "./n1-ping-relay.json";
import n3DebugTrunkAccess from "./n3-debug-trunk-access.json";
import n4DebugPortVlan from "./n4-debug-port-vlan.json";
import n6DebugReturnRoute from "./n6-debug-return-route.json";
import n12DebugGreDest from "./n12-debug-gre-dest.json";
// 과제용 추가 문제 2차 (E6.105)
import n2ArpThree from "./n2-arp-three.json";
import n5DebugSameSubnet from "./n5-debug-same-subnet.json";
import n5DebugDupIp from "./n5-debug-dup-ip.json";
import n6StaticThree from "./n6-static-three.json";
import n8DebugHttpOff from "./n8-debug-http-off.json";
import n8DnsByname from "./n8-dns-byname.json";
// 네트워크 기초 문제 (E6.106)
import osNetworkGatewayArp from "./os-network-gateway-arp.json";
import osNetworkTraceroute from "./os-network-traceroute.json";
import n1EchoReply from "./n1-echo-reply.json";
import pAppPorts from "./p-app-ports.json";
import osLayersThreeAddrs from "./os-layers-three-addrs.json";
import osLayersPeer from "./os-layers-peer.json";
// 와일드카드 마스크 (E6.107)
import n10WildcardMask from "./n10-wildcard-mask.json";
import n10AclTwoNets from "./n10-acl-two-nets.json";
import n10DebugAclMask from "./n10-debug-acl-mask.json";
// 오버레이 네트워크 (E6.108)
import n12OverlayMap from "./n12-overlay-map.json";
import n12DebugTunnelRoute from "./n12-debug-tunnel-route.json";
import n12DebugUnderlayRoute from "./n12-debug-underlay-route.json";
import n12VxlanConcept from "./n12-vxlan-concept.json";
import n12VxlanBridge from "./n12-vxlan-bridge.json";
import n12DebugVxlanVni from "./n12-debug-vxlan-vni.json";
// 시뮬레이터 없는 퀴즈 레슨 (E6.130) — 선택지 문제, 클래스풀 구분
import q1IpclassBasics from "./q1-ipclass-basics.json";
import q1IpclassAdvanced from "./q1-ipclass-advanced.json";

/** 커리큘럼 순서의 모든 레슨 — unit, order 순으로 정렬돼 있다고 가정한다 */
export const LESSONS: readonly Lesson[] = [
  defineLesson(n1FirstPing),
  defineLesson(n1DebugWrongIp),
  defineLesson(n1ClassfulMasks),
  defineLesson(n2ArpWatch),
  defineLesson(n2ArpNeighbor),
  defineLesson(n3VlanSplit),
  defineLesson(n3VlanTeams),
  defineLesson(n3VlanTrunk),
  defineLesson(n3DebugTrunkAccess),
  defineLesson(n4IntervlanRouting),
  defineLesson(n4SviOffice),
  defineLesson(n5SubnetSplit),
  defineLesson(n5SubnetQuad),
  defineLesson(n5VlsmLans),
  defineLesson(n5SupernetSummary),
  defineLesson(n6RouterGateway),
  defineLesson(n6DebugGateway),
  defineLesson(n7RipShare),
  defineLesson(n7DebugRipSilent),
  defineLesson(n8DnsServer),
  defineLesson(n8DnsRecords),
  defineLesson(n9LbBalance),
  defineLesson(n9LbWeighted),
  defineLesson(n10NatOutside),
  defineLesson(n10DebugNatSwapped),
  defineLesson(n10NatPool),
  defineLesson(n10NatStatic),
  defineLesson(n10DebugNatPool),
  defineLesson(n11FirewallRules),
  defineLesson(n11DebugFirewallWeb),
  defineLesson(n12IpsecTunnel),
  defineLesson(n12DebugIpsecMismatch),
  defineLesson(osLayersWhy),
  defineLesson(osPhysical),
  defineLesson(osDatalink),
  defineLesson(osNetwork),
  defineLesson(osTransport),
  defineLesson(osUpper),
  defineLesson(osEncap),
  defineLesson(pAppHttp),
  defineLesson(pAppHttps),
  defineLesson(pAppFtp),
  defineLesson(pAppSsh),
  defineLesson(pAppDhcp),
  defineLesson(n1PingRelay),
  defineLesson(n4DebugSviDown),
  defineLesson(n4DebugPortVlan),
  defineLesson(n6StaticRoute),
  defineLesson(n6DebugReturnRoute),
  defineLesson(n8DebugDnsRecord),
  defineLesson(n9DebugLbPort),
  defineLesson(n11DebugFirewallPolicy),
  defineLesson(n12VpnGre),
  defineLesson(n12DebugGreDest),
  defineLesson(n2ArpThree),
  defineLesson(n5DebugSameSubnet),
  defineLesson(n5DebugDupIp),
  defineLesson(n6StaticThree),
  defineLesson(n8DebugHttpOff),
  defineLesson(n8DnsByname),
  defineLesson(osNetworkGatewayArp),
  defineLesson(osNetworkTraceroute),
  defineLesson(n1EchoReply),
  defineLesson(pAppPorts),
  defineLesson(osLayersThreeAddrs),
  defineLesson(osLayersPeer),
  defineLesson(n10WildcardMask),
  defineLesson(n10AclTwoNets),
  defineLesson(n10DebugAclMask),
  defineLesson(n12OverlayMap),
  defineLesson(n12DebugTunnelRoute),
  defineLesson(n12DebugUnderlayRoute),
  defineLesson(n12VxlanConcept),
  defineLesson(n12VxlanBridge),
  defineLesson(n12DebugVxlanVni),
  defineLesson(q1IpclassBasics),
  defineLesson(q1IpclassAdvanced),
];
