// VTEP 설정 (E6.121) — 설정 패널이 보내는 통째 교체 명령.
// 주소·VNI·상대 주소·켜짐 칸을 한 번에 바꾼다. 검증은 validateDocument가 한다.
import { errorInfo, isVtepDevice } from "@ping9/shared";

import { findDevice } from "../topology";
import type { CommandHandler } from "../reducer";

export const setVtep: CommandHandler<"vtep/set"> = (document, command) => {
  const device = findDevice(document, command.deviceId);
  if (device === undefined) {
    return { ok: false, error: errorInfo("DEVICE_NOT_FOUND", { deviceId: command.deviceId }) };
  }
  if (!isVtepDevice(device)) {
    return { ok: false, error: errorInfo("DEVICE_KIND_MISMATCH", {
      deviceId: command.deviceId, expected: "vtep", actual: device.kind,
    }) };
  }
  return {
    ok: true,
    document: {
      ...document,
      devices: document.devices.map((candidate) =>
        candidate.id === device.id ? { ...device, config: command.config } : candidate),
    },
    notices: [],
  };
};
