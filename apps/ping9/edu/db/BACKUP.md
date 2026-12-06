# PING9 Edu 백업 가이드

Supabase Postgres의 데이터를 내려받아 파일로 보관하는 방법 정리.

## 1. 무엇이 백업되나

`edu/db/backup.sh`를 실행하면 `edu/db/backups/`에 두 파일이 생긴다:

| 파일 | 내용 | 쓰임새 |
|---|---|---|
| `ping9-edu-YYYYMMDD-HHMMSS.sql.gz` | public 스키마 — 전체 테이블 구조 + 데이터 + RLS 정책 + 함수 | 진짜 복원용. 비어 있는 DB에 그대로 넣을 수 있다 |
| `ping9-edu-auth-YYYYMMDD-HHMMSS.sql.gz` | auth 스키마 — 로그인 계정(이메일, 암호화된 비밀번호 해시) | 참고용. 다른 프로젝트에 그대로 복원은 어렵다 |

- 오래된 파일을 스크립트가 지우지 않는다 — **보관·정리는 직접** 한다
- `edu/db/backups/`는 gitignore 대상이다. 실사용자 데이터라 커밋되지 않는다
- auth 덤프가 실패해도 public 백업은 정상 저장되고 경고만 나온다

## 2. 한 번만 할 준비 — 연결 문자열

백업에는 anon key가 아니라 **DB 비밀번호**가 들어간 연결 문자열이 필요하다.
비밀번호는 Supabase 프로젝트를 만들 때 정한 것이다.

1. Supabase 대시보드 → Project Settings → Database → Connection string
2. **"Session pooler"** 문자열을 복사한다 — 직접 연결(`db.xxx.supabase.co`)은
   IPv6 전용이라 IPv4 네트워크에서는 열리지 않는 경우가 많다
3. `[YOUR-PASSWORD]` 자리에 DB 비밀번호를 넣어 둘 중 한 곳에 둔다:
   - `edu/app/.env.local`에 한 줄: `SUPABASE_DB_URL=postgresql://postgres.etquisloivqtbjjdbduk:비밀번호@aws-0-ap-northeast-1.pooler.supabase.com:5432/postgres`
   - 또는 셸 환경 변수: `export SUPABASE_DB_URL='...'` (환경 변수가 `.env.local`보다 우선)

비밀번호를 잊었다면 대시보드 → Database → Settings에서 재설정할 수 있다
(기존 연결에는 영향 없음 — 풀러 경유라 클라이언트는 anon key를 쓴다).

## 3. 백업하기

```bash
edu/db/backup.sh                  # edu/db/backups/에 저장
edu/db/backup.sh ~/Documents/백업  # 다른 폴더에 저장하려면 인자로
```

실행하면 차례로 public → auth 순으로 덤프하고 파일 크기를 알려 준다.

```text
백업 중 → edu/db/backups/ping9-edu-20261204-103000.sql.gz
완료: edu/db/backups/ping9-edu-20261204-103000.sql.gz (128K)
계정 백업 중 → edu/db/backups/ping9-edu-auth-20261204-103000.sql.gz
완료: edu/db/backups/ping9-edu-auth-20261204-103000.sql.gz (24K)
보관 중인 백업: 2개
```

### 자주 나는 오류

| 오류 | 원인과 해결 |
|---|---|
| `연결 문자열이 없습니다` | SUPABASE_DB_URL이 없음 — 2절대로 |
| `could not translate host name` / 연결 시간 초과 | 직접 연결 호스트를 쓰고 IPv4 네트워크 — Session pooler 문자열로 바꾼다 |
| `password authentication failed` | DB 비밀번호가 틀림 — 대시보드에서 재설정 |
| `pg_dump가 없습니다` | `brew install libpq && brew link --force libpq` (macOS) |
| `server version mismatch` | pg_dump가 서버보다 오래됨 — postgres 클라이언트를 새 버전으로 |

## 4. 복원하기

비어 있는 DB(새 Supabase 프로젝트 등)에:

```bash
gunzip -c edu/db/backups/ping9-edu-XXXXXX.sql.gz | psql "$SUPABASE_DB_URL"
```

주의:

- 복원은 public 스키마 파일만 한다. auth 파일은 Supabase 내부 역할 차이로
  그대로 넣을 수 없다 — 계정 복구가 필요하면 Supabase 지원에 문의하거나
  사용자 재가입 안내가 현실적이다
- 같은 프로젝트에 덮어쓰려면 기존 테이블이 남아 충돌한다. 먼저
  `drop schema public cascade; create schema public;` 를 실행하거나 새 프로젝트를 쓴다
  — **이건 되돌릴 수 없으니 실행 전에 지금 상태를 백업한다**

## 5. 구조만 확인하고 싶을 때

`edu/db/schema-inspect.sql`을 Supabase SQL Editor에 붙여넣고 실행하면
테이블·컬럼·제약·RLS 정책·함수 구조를 결과 탭으로 볼 수 있다 (읽기 전용).

## 6. 정기 백업을 자동화하려면

macOS launchd나 cron에 등록하면 된다. 예 — 매일 새벽 3시:

```cron
0 3 * * * /path/to/PING9-edu/edu/db/backup.sh >> /tmp/ping9-backup.log 2>&1
```

연결 문자열은 `.env.local`에 두면 cron 환경에서도 읽힌다.
