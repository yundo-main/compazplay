// 브라우저 내 Pyodide(WebAssembly) 기반 Python 3 실행기.
// 최초 실행 시점에만 CDN에서 런타임을 지연 로드하며, 실행마다 독립 네임스페이스에서 stdout/stderr를 수집한다.

export const PYODIDE_VERSION = "0.27.5";
const PYODIDE_INDEX_URL = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;
const PYODIDE_SCRIPT_URL = `${PYODIDE_INDEX_URL}pyodide.js`;

interface PyodideInstance {
  runPythonAsync: (code: string) => Promise<unknown>;
  globals: {
    set: (key: string, value: unknown) => void;
    delete: (key: string) => void;
  };
}

declare global {
  interface Window {
    loadPyodide?: (config: { indexURL: string }) => Promise<PyodideInstance>;
  }
}

export interface PythonRunResult {
  readonly ok: boolean;
  readonly stdout: string;
  readonly stderr: string;
  readonly error: string | null;
  readonly durationMs: number;
}

let pyodidePromise: Promise<PyodideInstance> | null = null;

function loadPyodideScript(): Promise<void> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("브라우저 환경에서만 Python 런타임을 실행할 수 있습니다."));
  }
  if (typeof window.loadPyodide === "function") {
    return Promise.resolve();
  }

  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[data-pyodide-src="${PYODIDE_SCRIPT_URL}"]`,
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener(
        "error",
        () => reject(new Error("Pyodide 스크립트를 불러오지 못했습니다. 네트워크 연결을 확인해 주세요.")),
        { once: true },
      );
      return;
    }

    const script = document.createElement("script");
    script.src = PYODIDE_SCRIPT_URL;
    script.async = true;
    script.dataset.pyodideSrc = PYODIDE_SCRIPT_URL;
    script.onload = () => resolve();
    script.onerror = () =>
      reject(new Error("Pyodide 스크립트를 불러오지 못했습니다. 네트워크 연결을 확인해 주세요."));
    document.head.appendChild(script);
  });
}

export async function ensurePyodide(): Promise<PyodideInstance> {
  if (!pyodidePromise) {
    pyodidePromise = (async () => {
      await loadPyodideScript();
      if (typeof window.loadPyodide !== "function") {
        throw new Error("Pyodide 초기화 함수(loadPyodide)를 찾을 수 없습니다.");
      }
      return window.loadPyodide({ indexURL: PYODIDE_INDEX_URL });
    })().catch((err) => {
      pyodidePromise = null;
      throw err;
    });
  }
  return pyodidePromise;
}

export function isPyodideLoaded(): boolean {
  return pyodidePromise !== null;
}

const HARNESS_PYTHON = `
import io, json, sys, traceback

_stdout_buf = io.StringIO()
_stderr_buf = io.StringIO()
_old_out, _old_err = sys.stdout, sys.stderr
sys.stdout, sys.stderr = _stdout_buf, _stderr_buf

_ns = {"__name__": "__main__"}
_err_text = None

try:
    exec(compile(_compaz_user_code, "<pythonia>", "exec"), _ns, _ns)
except BaseException:
    _err_text = traceback.format_exc()
finally:
    sys.stdout, sys.stderr = _old_out, _old_err

json.dumps({
    "ok": _err_text is None,
    "stdout": _stdout_buf.getvalue(),
    "stderr": _stderr_buf.getvalue(),
    "error": _err_text,
})
`;

/**
 * 사용자 Python 코드를 격리된 네임스페이스에서 실행하고 stdout/stderr/에러를 반환한다.
 */
export async function runPythonCode(code: string): Promise<PythonRunResult> {
  const startedAt = typeof performance !== "undefined" ? performance.now() : Date.now();
  try {
    const pyodide = await ensurePyodide();
    pyodide.globals.set("_compaz_user_code", code);
    try {
      const rawJson = await pyodide.runPythonAsync(HARNESS_PYTHON);
      const parsed = JSON.parse(String(rawJson)) as {
        ok: boolean;
        stdout: string;
        stderr: string;
        error: string | null;
      };
      const elapsed = Math.round(
        (typeof performance !== "undefined" ? performance.now() : Date.now()) - startedAt,
      );
      return {
        ok: Boolean(parsed.ok),
        stdout: parsed.stdout ?? "",
        stderr: parsed.stderr ?? "",
        error: parsed.error ?? null,
        durationMs: elapsed,
      };
    } finally {
      try {
        pyodide.globals.delete("_compaz_user_code");
      } catch {
        // ignore cleanup error
      }
    }
  } catch (err) {
    const elapsed = Math.round(
      (typeof performance !== "undefined" ? performance.now() : Date.now()) - startedAt,
    );
    const message = err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      stdout: "",
      stderr: "",
      error: message,
      durationMs: elapsed,
    };
  }
}
