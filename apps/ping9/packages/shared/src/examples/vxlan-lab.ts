import { PORT_NAMES } from "../document";
import type { RouterDevice, TopologyDocument } from "../document";

export const VXLAN_LAB = {
  pcA: "00000000-0000-4000-8000-000000001601",
  r1: "00000000-0000-4000-8000-000000001602",
  cloud: "00000000-0000-4000-8000-000000001603",
  r2: "00000000-0000-4000-8000-000000001604",
  pcB: "00000000-0000-4000-8000-000000001605",
} as const;
const [GI0, GI1] = PORT_NAMES.router;
const LAN = "255.255.255.0";
const WAN = "255.255.255.252";
const router = (id: string, name: string, x: number, config: RouterDevice["config"]): RouterDevice => ({
  id, name, kind: "router", position: { x, y: 240 }, config,
});

/** 두 PC가 인터넷 구름을 사이에 두고도 같은 192.168.50.0/24에 있다. VXLAN 없이는 L2가 안 닿는다.
 *  R1/R2의 LAN 포트에는 IP가 없다 — VXLAN 브리지의 localPort다 (E6.109). */
export const vxlanUnderlayDocument: TopologyDocument = {
  schemaVersion: 1,
  devices: [
    { id: VXLAN_LAB.pcA, name: "PC_A", kind: "pc", position: { x: 120, y: 240 }, config: { ip: "192.168.50.10", mask: LAN, gateway: "192.168.50.1" } },
    router(VXLAN_LAB.r1, "R1", 320, {
      cliStyle: "vyos",
      interfaces: { [GI0]: { adminUp: true }, [GI1]: { adminUp: true, ip: "1.0.0.2", mask: WAN } },
      staticRoutes: [{ network: "1.0.0.4", mask: WAN, nextHop: "1.0.0.1" }],
    }),
    { id: VXLAN_LAB.cloud, name: "INTERNET", kind: "cloud", position: { x: 520, y: 240 }, config: {} },
    router(VXLAN_LAB.r2, "R2", 720, {
      cliStyle: "vyos",
      interfaces: { [GI0]: { adminUp: true, ip: "1.0.0.6", mask: WAN }, [GI1]: { adminUp: true } },
      staticRoutes: [{ network: "1.0.0.0", mask: WAN, nextHop: "1.0.0.5" }],
    }),
    { id: VXLAN_LAB.pcB, name: "PC_B", kind: "pc", position: { x: 920, y: 240 }, config: { ip: "192.168.50.20", mask: LAN, gateway: "192.168.50.1" } },
  ],
  links: [
    { id: "00000000-0000-4000-8000-000000001611", ends: [{ deviceId: VXLAN_LAB.pcA, port: "Ethernet0" }, { deviceId: VXLAN_LAB.r1, port: GI0 }] },
    { id: "00000000-0000-4000-8000-000000001612", ends: [{ deviceId: VXLAN_LAB.r1, port: GI1 }, { deviceId: VXLAN_LAB.cloud, port: "Port0" }] },
    { id: "00000000-0000-4000-8000-000000001613", ends: [{ deviceId: VXLAN_LAB.cloud, port: "Port1" }, { deviceId: VXLAN_LAB.r2, port: GI0 }] },
    { id: "00000000-0000-4000-8000-000000001614", ends: [{ deviceId: VXLAN_LAB.r2, port: GI1 }, { deviceId: VXLAN_LAB.pcB, port: "Ethernet0" }] },
  ],
};

export const vxlanLabDocument: TopologyDocument = { ...vxlanUnderlayDocument, devices: vxlanUnderlayDocument.devices.map(device => {
  if (device.kind !== "router") return device;
  const left = device.id === VXLAN_LAB.r1;
  return { ...device, config: { ...device.config,
    vxlans: { Vxlan0: { adminUp: true, vni: 100, localPort: left ? GI0 : GI1,
      source: left ? GI1 : GI0, destination: left ? "1.0.0.6" : "1.0.0.2" } },
  } };
}) };
