#!/usr/bin/env bash
# Tests for scripts/rollback_previous.sh with a fake kubectl. Run: bash scripts/test_rollback_previous.sh
set -u
HERE="$(cd "$(dirname "$0")" && pwd)"; SCRIPT="$HERE/rollback_previous.sh"
TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT; fails=0
fake() {  # fake <current-image> <rollout-exit-code>
  mkdir -p "$TMP/bin"; : > "$TMP/log"
  cat > "$TMP/bin/kubectl" <<EOF2
#!/bin/sh
echo "\$@" >> "$TMP/log"
case "\$1" in get) printf '%s' "$1" ;; rollout) exit $2 ;; esac
EOF2
  chmod +x "$TMP/bin/kubectl"
}
run() { (cd "$TMP" && PATH="$TMP/bin:$PATH" sh "$SCRIPT" "$@" >"$TMP/out" 2>&1; echo $?); }
check() { if [ "$2" = "$3" ]; then echo "ok   $1"; else echo "FAIL $1 (got $2, want $3)"; fails=$((fails+1)); fi; }

rm -f "$TMP"/.previous-image-*; fake "reg/app:old" 0
check "record succeeds" "$(run record app app default)" 0
check "record saves the running image" "$(cat "$TMP/.previous-image-app")" "reg/app:old"
check "restore succeeds" "$(run restore app app default)" 0
check "restore sets the old image" "$(grep -c 'set image deployment/app app=reg/app:old -n default' "$TMP/log")" 1
check "restore waits for the rollout" "$(grep -c 'rollout status deployment/app -n default' "$TMP/log")" 1
rm -f "$TMP"/.previous-image-*; fake "" 0; run record app app default >/dev/null
check "restore with nothing recorded fails" "$(run restore app app default)" 1
check "...and does not touch the cluster" "$(grep -c 'set image' "$TMP/log")" 0
rm -f "$TMP"/.previous-image-*; fake "reg/app:old" 1; run record app app default >/dev/null
check "restore fails when the old image does not come up" "$(run restore app app default)" 1
[ $fails -eq 0 ] && echo "all passed" || { echo "$fails failed"; exit 1; }
