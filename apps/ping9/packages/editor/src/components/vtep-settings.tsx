// VTEP 설정 패널 (E6.121) — 터널 전용 장비라 CLI가 없고 이 폼이 유일한 설정 경로다.
// 고칠 때마다 통째로 `vtep/set`을 dispatch한다 (AD-3). eth0은 L2 통과 포트라 칸이 없다 —
// 언더레이는 eth1의 ip/mask + gateway, 터널은 VNI·상대 주소·켜짐이다.
import type { Command, DispatchResult, VtepDevice } from "@ping9/shared";

function setVtep(deviceId: string, config: VtepDevice["config"]): Command {
  return { type: "vtep/set", deviceId, config };
}

export function VtepSettings({ device, onDispatch }: {
  readonly device: VtepDevice;
  readonly onDispatch: (command: Command) => DispatchResult;
}) {
  const config = device.config;
  const change = (patch: Partial<VtepDevice["config"]>) =>
    onDispatch(setVtep(device.id, { ...config, ...patch }));

  const field = (label: string, name: keyof Pick<VtepDevice["config"], "ip" | "mask" | "gateway" | "remote">,
    placeholder: string) => (
    <label className="if-row" key={name}>
      <span className="ip">{label}</span>
      <input defaultValue={config[name] ?? ""} placeholder={placeholder} aria-label={label}
        onBlur={(event) => {
          const value = event.target.value.trim();
          if (value !== (config[name] ?? "")) change({ [name]: value === "" ? undefined : value });
        }} />
    </label>
  );

  return (
    <>
      <h4>VTEP 설정</h4>
      {field("eth1 주소", "ip", "1.0.0.2")}
      {field("eth1 마스크", "mask", "255.255.255.252")}
      {field("기본 경로", "gateway", "1.0.0.1")}
      {field("상대 VTEP (remote)", "remote", "1.0.0.6")}
      <label className="if-row">
        <span className="ip">VNI</span>
        <input type="number" min={1} max={16777215} defaultValue={config.vni ?? ""} placeholder="100" aria-label="VNI"
          onBlur={(event) => {
            const value = event.target.value.trim();
            const vni = value === "" ? undefined : Number(value);
            if (vni !== config.vni) change({ vni });
          }} />
      </label>
      <label className="if-row">
        <input type="checkbox" checked={config.adminUp !== false} aria-label="터널 켜짐"
          onChange={(event) => change({ adminUp: event.target.checked })} />
        <span className="ip">터널 켜짐</span>
      </label>
      <div className="sub">eth0의 LAN 프레임 ↔ UDP/4789 → remote · 클라우드에 붙이면 eth1엔 /30의 .+2 주소</div>
    </>
  );
}
