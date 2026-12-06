import { createSimulator } from "@ping9/engine";
import { renderToString } from "react-dom/server";
import { describe, expect, test } from "vitest";
import { Inspector } from "./inspector";
import { Palette } from "./palette";

const ID = "00000000-0000-4000-8000-000000000300";
const noop = () => {};

describe("VTEP 장비", () => {
  test("배치·설정·인스펙터 렌더", () => {
    const sim = createSimulator();
    expect(sim.dispatch({ type: "device/add", id: ID, kind: "vtep", position: { x: 320, y: 200 } }).ok).toBe(true);
    const set = sim.dispatch({ type: "vtep/set", deviceId: ID, config: { ip: "1.0.0.2", mask: "255.255.255.252", gateway: "1.0.0.1", vni: 100, remote: "1.0.0.6" } });
    expect(set.ok).toBe(true);
    const snap = sim.getSnapshot();
    const view = snap.views[ID];
    expect(view?.kind).toBe("vtep");
    const html = renderToString(<Inspector snapshot={snap} deviceId={ID} onOpenTerminal={noop}
      onDispatch={() => ({ ok: true, notices: [] })} />).replaceAll("<!-- -->", "");
    expect(html).toContain("VTEP");
    expect(html).toContain("eth1 주소");
    expect(html).toContain("VXLAN");
    const pal = renderToString(<Palette deviceCount={0} onConnect={noop} />);
    expect(pal).toContain('aria-label="VTEP 추가"');
  });
});
