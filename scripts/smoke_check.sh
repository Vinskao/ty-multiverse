#!/bin/sh
# Post-deploy smoke check: one read-only HTTP request that must answer with the expected status
# (and, optionally, a body containing the given text). Retries, because a fresh pod needs a moment.
#   smoke_check.sh METHOD URL EXPECTED_STATUS [BODY_TEXT]      env: ATTEMPTS (default 8), WAIT seconds (default 15)
# Exit: 0 ok, 1 check failed, 2 usage error / no HTTP client.
method="${1:-}"; url="${2:-}"; want="${3:-}"; text="${4:-}"
[ -n "$method" ] && [ -n "$url" ] && [ -n "$want" ] || { echo "usage: $0 METHOD URL EXPECTED_STATUS [BODY_TEXT]" >&2; exit 2; }
attempts="${ATTEMPTS:-8}"; wait="${WAIT:-15}"
command -v curl >/dev/null 2>&1 || { echo "curl is not installed in this container" >&2; exit 2; }
body="$(mktemp)"; trap 'rm -f "$body"' EXIT
i=1
while [ "$i" -le "$attempts" ]; do
  code="$(curl -s -m 30 -X "$method" -o "$body" -w '%{http_code}' "$url" 2>/dev/null || true)"
  if [ "$code" = "$want" ] && { [ -z "$text" ] || grep -qF -- "$text" "$body"; }; then
    echo "ok   $method $url -> $code"; exit 0
  fi
  echo "try $i/$attempts: $method $url -> HTTP ${code:-none}, expected $want${text:+ containing '$text'}"
  [ "$i" -lt "$attempts" ] && sleep "$wait"
  i=$((i+1))
done
echo "FAIL $method $url" >&2
exit 1
