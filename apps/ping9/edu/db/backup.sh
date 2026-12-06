#!/usr/bin/env bash
# PING9 Edu DB 백업 (E6.160) — Supabase Postgres를 pg_dump로 내려받는다.
#
# 준비: 연결 문자열을 정한다. 둘 중 하나.
#   1) 환경 변수:  export SUPABASE_DB_URL='postgresql://postgres:비밀번호@db.etquisloivqtbjjdbduk.supabase.co:5432/postgres'
#   2) edu/app/.env.local에 SUPABASE_DB_URL=... 한 줄
# 연결 문자열은 Supabase 대시보드 → Project Settings → Database → Connection string에서 본다.
# 비밀번호는 프로젝트를 만들 때 정한 DB 비밀번호(anon key가 아니다).
# 직접 연결(db.<참조>.supabase.co)은 IPv6 전용이라 안 열리는 네트워크가 많다 — 그때는
# "Session pooler" 문자열(aws-0-ap-northeast-1.pooler.supabase.com:5432)을 쓴다.
#
# 사용: edu/db/backup.sh [출력 폴더]     — 기본 출력은 edu/db/backups/
# 결과: ping9-edu-YYYYMMDD-HHMMSS.sql.gz — public 스키마의 구조+데이터 전체.
#         ping9-edu-auth-YYYYMMDD-HHMMSS.sql.gz — 로그인 계정(auth 스키마) 별도 파일.
# 복원: gunzip -c 파일 | psql "$SUPABASE_DB_URL"   (새 프로젝트 등 비어 있는 DB에)

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
OUT_DIR="${1:-$SCRIPT_DIR/backups}"
ENV_LOCAL="$SCRIPT_DIR/../app/.env.local"

# 연결 문자열 찾기 — 환경 변수가 우선, 없으면 .env.local에서 읽는다
DB_URL="${SUPABASE_DB_URL:-}"
if [ -z "$DB_URL" ] && [ -f "$ENV_LOCAL" ]; then
  DB_URL="$(grep -E '^SUPABASE_DB_URL=' "$ENV_LOCAL" | tail -1 | cut -d= -f2- | tr -d '"' | tr -d "'" || true)"
fi
if [ -z "$DB_URL" ]; then
  echo "연결 문자열이 없습니다." >&2
  echo "  export SUPABASE_DB_URL='postgresql://postgres:비밀번호@db.etquisloivqtbjjdbduk.supabase.co:5432/postgres'" >&2
  echo "또는 edu/app/.env.local에 SUPABASE_DB_URL=... 를 넣으세요." >&2
  exit 1
fi

if ! command -v pg_dump >/dev/null 2>&1; then
  echo "pg_dump가 없습니다. macOS: brew install libpq && brew link --force libpq" >&2
  exit 1
fi

mkdir -p "$OUT_DIR"
STAMP="$(date +%Y%m%d-%H%M%S)"
OUT="$OUT_DIR/ping9-edu-$STAMP.sql.gz"

echo "백업 중 → $OUT"
# --no-owner --no-privileges: Supabase는 역할이 다르므로 소유자·권한 없이 두어야 다른 프로젝트에 복원할 수 있다
pg_dump "$DB_URL" \
  --schema=public \
  --no-owner \
  --no-privileges \
  --no-comments \
  | gzip -9 > "$OUT"

SIZE="$(du -h "$OUT" | cut -f1 | tr -d ' ')"
echo "완료: $OUT ($SIZE)"

# 로그인 계정(auth 스키마)은 별도 파일로 — 같은 연결 문자열을 쓰므로 추가 키는 필요 없다 (E6.161).
# auth는 Supabase 관리 영역이라 일부 내부 개체는 덤프가 안 될 수 있어, 실패해도 public 백업은 살린다
AUTH_OUT="$OUT_DIR/ping9-edu-auth-$STAMP.sql.gz"
echo "계정 백업 중 → $AUTH_OUT"
if pg_dump "$DB_URL" \
    --schema=auth \
    --no-owner \
    --no-privileges \
    --no-comments \
    | gzip -9 > "$AUTH_OUT"; then
  AUTH_SIZE="$(du -h "$AUTH_OUT" | cut -f1 | tr -d ' ')"
  echo "완료: $AUTH_OUT ($AUTH_SIZE)"
else
  rm -f "$AUTH_OUT"
  echo "⚠ 계정 백업은 실패했습니다 (public 백업은 정상). auth 스키마 읽기 권한을 확인하세요." >&2
fi

# 오래된 백업은 스크립트가 지우지 않는다 — 보관·정리는 사용자가 직접 관리한다
COUNT="$(find "$OUT_DIR" -name 'ping9-edu-*.sql.gz' | wc -l | tr -d ' ')"
echo "보관 중인 백업: ${COUNT}개"
