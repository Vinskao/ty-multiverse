#!/usr/bin/env bash
# Tests for scripts/smoke_check.sh with a fake curl. Run: bash scripts/test_smoke_check.sh
set -u
HERE="$(cd "$(dirname "$0")" && pwd)"; SMOKE="$HERE/smoke_check.sh"
TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
fails=0
make_curl() {  # make_curl "<codes>" "<body>"
  cat > "$TMP/curl" <<EOF3
#!/bin/sh
n=\$(cat '$TMP/n' 2>/dev/null || echo 0); n=\$((n+1)); echo \$n > '$TMP/n'
codes="$1"; i=1; code=\$(echo \$codes | awk '{print \$1}')
for c in \$codes; do [ \$i -eq \$n ] && code=\$c; i=\$((i+1)); done
out=""; while [ \$# -gt 0 ]; do case "\$1" in -o) out="\$2"; shift;; esac; shift; done
printf '%s' '$2' > "\$out"
printf '%s' "\$code"
EOF3
  chmod +x "$TMP/curl"; rm -f "$TMP/n"
}
run() { PATH="$TMP:$PATH" ATTEMPTS="${ATTEMPTS:-3}" WAIT=0 sh "$SMOKE" "$@" >/dev/null 2>&1; echo $?; }
check() { if [ "$2" = "$3" ]; then echo "ok   $1"; else echo "FAIL $1 (got $2, want $3)"; fails=$((fails+1)); fi; }

make_curl "200" '[{"armyId":1}]';            check "passes on expected status and body" "$(run POST http://x/p 200 armyId)" 0
make_curl "200" 'oops';                       check "fails when the body lacks the text" "$(run POST http://x/p 200 armyId)" 1
make_curl "503 503 503" '';                   check "fails when status never matches" "$(run GET http://x/h 200)" 1
make_curl "503 200" '{"status":"UP"}';        check "retries and passes after a transient failure" "$(run GET http://x/h 200 UP)" 0
make_curl "401" '';                           check "can expect a non-200 status" "$(run GET http://x/auth 401)" 0
make_curl "200" 'x'; check "missing arguments is a usage error" "$(PATH="$TMP:$PATH" sh "$SMOKE" >/dev/null 2>&1; echo $?)" 2
[ $fails -eq 0 ] && echo "all passed" || { echo "$fails failed"; exit 1; }
