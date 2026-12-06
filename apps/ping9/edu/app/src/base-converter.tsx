// 진법 변환기 (E6.127) — 진수별 한 행씩, 어느 칸에 넣어도 나머지가 바로 갱신된다.
// 서브네팅 실습용으로 8비트 비트 칩을 함께 둔다 — 비트를 누르면 모든 칸이 갱신된다.
// 고급 모드는 32비트 IPv4 주소 — 점 표기 칸과 32비트 칩을 다룬다 (E6.128).
import { useState } from "react";

type Field = 2 | 8 | 10 | 16 | "ip";
const NUM_FIELDS: readonly Field[] = [2, 8, 10, 16];
const IP_FIELDS: readonly Field[] = ["ip", 10, 16, 2];
const FIELD_LABEL: Record<string, string> = { ip: "IPv4", 2: "2진수", 8: "8진수", 10: "10진수", 16: "16진수" };
const FIELD_HINT: Record<string, string> = { ip: "예: 192.168.0.1", 2: "예: 11000000", 8: "예: 300", 10: "예: 192", 16: "예: 0xc0" };
const FIELD_LEN: Record<string, number> = { ip: 15, 2: 35, 8: 12, 10: 10, 16: 10 };
const DIGITS: Record<number, RegExp> = { 2: /^[01]+$/, 8: /^[0-7]+$/, 10: /^\d+$/, 16: /^[0-9a-fA-F]+$/ };
const BIT_WEIGHTS = [128, 64, 32, 16, 8, 4, 2, 1] as const;

const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const nibble = (digit: string) => parseInt(digit, 16).toString(2).padStart(4, "0");

const parseIpv4 = (text: string): number | null => {
  const parts = text.trim().split(".");
  if (parts.length !== 4) return null;
  const octets = parts.map((part) => /^\d{1,3}$/.test(part) ? Number(part) : -1);
  if (octets.some((o) => o < 0 || o > 255)) return null;
  return (octets[0]! * 16777216) + (octets[1]! * 65536) + (octets[2]! * 256) + octets[3]!;
};

const toIpv4 = (value: number): string =>
  [Math.floor(value / 16777216), Math.floor(value / 65536) % 256, Math.floor(value / 256) % 256, value % 256].join(".");

const parseField = (field: Field, text: string): number | null => {
  const trimmed = text.trim();
  if (trimmed === "") return null;
  if (field === "ip") return parseIpv4(trimmed);
  const digits = field === 2 ? trimmed.replace(/\s+/g, "")
    : field === 16 ? trimmed.replace(/^0[xX]/, "") : trimmed;
  if (digits === "") return null;
  if (!DIGITS[field]!.test(digits)) return null;
  const parsed = Number.parseInt(digits, field);
  return parsed <= 0xffffffff ? parsed : null;
};

const formatField = (value: number, field: Field, grouped: boolean): string => {
  if (field === "ip") return toIpv4(value);
  if (field === 2 && grouped) return value.toString(2).padStart(32, "0").replace(/(.{8})/g, "$1 ").trim();
  return field === 16 ? `0x${value.toString(16)}` : value.toString(field);
};

const Bit = ({ on, weight, label, onToggle }: { readonly on: boolean; readonly weight: number; readonly label?: number; readonly onToggle: (w: number) => void }) => (
  <button type="button" className={`edu-bit${on ? " on" : ""}`} aria-pressed={on}
    title={`${weight} 자리`} onClick={() => onToggle(weight)}>
    <b>{on ? 1 : 0}</b>
    <small>{label ?? weight}</small>
  </button>
);

export function BaseConverter() {
  const [ipv4Mode, setIpv4Mode] = useState(false);
  const [field, setField] = useState<Field>(10);
  const [text, setText] = useState("192");
  const [value, setValue] = useState<number | null>(192);

  const fields = ipv4Mode ? IP_FIELDS : NUM_FIELDS;
  // 16진수 풀이 — 각 자리의 10진수 값과 4비트 니블, 자릿값 전개 (IPv4는 8자리, 숫자는 짝수 자리)
  const hexStr = value === null ? "" : value.toString(16).padStart(ipv4Mode ? 8 : value.toString(16).length + (value.toString(16).length % 2), "0");
  const hexExpand = hexStr.length <= 4
    ? hexStr.split("").map((d, i) => `${parseInt(d, 16)}×16${SUP[hexStr.length - 1 - i]}`).join(" + ")
    : null;
  const bad = field !== null && text.trim() !== "" && parseField(field, text) === null;

  const edit = (next: Field, raw: string) => {
    setField(next);
    setText(raw);
    const parsed = parseField(next, raw);
    if (parsed !== null) setValue(parsed);
    else if (raw.trim() === "") setValue(null);
  };

  // 부호 없는 32비트 XOR — 2^31 자리에서 ^가 음수가 되는 걸 >>> 0로 되돌린다
  const toggleBit = (weight: number) => {
    const next = ((value ?? 0) ^ weight) >>> 0;
    setValue(next);
    setText(formatField(next, field, ipv4Mode));
  };

  return (
    <div className="edu-sec">
      <b className="edu-eyebrow">진법 변환기</b>
      <section className="edu-card">
        <p className="edu-note">어느 칸에나 값을 넣으면 나머지 칸이 바로 바뀌어요 — 비트 칩을 눌러 이진수도 만져 볼 수 있어요</p>
        <div className="edu-tabs edu-track-tabs" role="tablist">
          {([["num", "숫자 · 최대 8비트"], ["ipv4", "IPv4 · 32비트"]] as const).map(([key, label]) => (
            <button key={key} type="button" role="tab" aria-selected={ipv4Mode === (key === "ipv4")}
              className={`edu-tab edu-tab-track${ipv4Mode === (key === "ipv4") ? " on" : ""}`}
              onClick={() => {
                const ip = key === "ipv4";
                setIpv4Mode(ip);
                setField(ip ? "ip" : 10);
                setText(ip ? "192.168.0.1" : "192");
                setValue(ip ? 3232235521 : 192);
              }}>
              {label}
            </button>
          ))}
        </div>
        <ul className="edu-conv edu-conv-rows">
          {fields.map((f) => {
            const active = field === f;
            return (
              <li key={String(f)} className={`${active ? "on" : ""}${active && bad ? " err" : ""}`}>
                <span className="edu-conv-base">{FIELD_LABEL[f]}</span>
                <input value={active ? text : (value === null ? "" : formatField(value, f, ipv4Mode))}
                  inputMode="text" spellCheck={false} maxLength={FIELD_LEN[f]}
                  placeholder={FIELD_HINT[f]} aria-label={FIELD_LABEL[f]}
                  onFocus={() => { if (!active) { setField(f); setText(value === null ? "" : formatField(value, f, ipv4Mode)); } }}
                  onChange={(event) => edit(f, event.target.value)} />
                {active && <span className="edu-chip-sub">입력</span>}
              </li>
            );
          })}
        </ul>
        {bad && <p className="edu-note edu-note-err">{FIELD_LABEL[field]} 값이 올바르지 않아요</p>}
        {value !== null && (
          <div className="edu-hex-break" role="note" aria-label="16진수 자릿값 풀이">
            <span className="edu-hex-cap">16진수 읽기</span>
            {hexStr.split("").map((d, i) => (
              <span key={i} className="edu-hex-digit">
                <b>{d}</b><small>= {parseInt(d, 16)}</small><code>{nibble(d)}</code>
              </span>
            ))}
            {hexExpand !== null && <span className="edu-hex-sum">{hexExpand} = {value}</span>}
          </div>
        )}
        {value !== null && (ipv4Mode ? (
          <div className="edu-bits edu-bits-32" role="group" aria-label="32비트 이진수">
            {[3, 2, 1, 0].map((octet) => (
              <div key={octet} className="edu-bit-octet edu-bit-octet-xs">
                <div className="edu-bit-row-xs">
                  {BIT_WEIGHTS.map((w) => {
                    const weight = w * (256 ** octet);
                    return <Bit key={w} on={(value & weight) !== 0} weight={weight} onToggle={toggleBit} />;
                  })}
                </div>
                <small className="edu-bit-octnum">{Math.floor(value / (256 ** octet)) % 256}</small>
              </div>
            ))}
          </div>
        ) : value <= 255 && (
          <div className="edu-bits" role="group" aria-label="8비트 이진수">
            {BIT_WEIGHTS.map((w) => <Bit key={w} on={(value & w) !== 0} weight={w} onToggle={toggleBit} />)}
          </div>
        ))}
      </section>
    </div>
  );
}
