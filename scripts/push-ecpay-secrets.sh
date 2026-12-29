#!/bin/bash
# 僅供 NEO 本人在 macOS 終端機執行；不要 source 或開啟 shell trace。
set +x
set -euo pipefail
ulimit -c 0
trap 'printf "%s\n" "設定失敗；請確認鑰匙圈三個值（商店代號為數字，兩把金鑰各 16 碼）、Wrangler 登入與 Worker 權限後重試。" >&2' ERR

target="${1-stage}"
[[ $# -le 1 && ( "$target" == stage || "$target" == prod ) ]] || exit 1
account_id="${CLOUDFLARE_ACCOUNT_ID:-}"
if [[ -z "${account_id//[[:space:]]/}" ]]; then
  printf '%s\n' '請先 export CLOUDFLARE_ACCOUNT_ID=...' >&2
  exit 1
fi
export CLOUDFLARE_ACCOUNT_ID

repo_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$repo_dir/workers/payment-subscription"
command -v security >/dev/null

# 禁止 debug 日誌落地：/dev/null 不是目錄，任何 .log 建立都會失敗。
export WRANGLER_LOG=none
export WRANGLER_LOG_PATH=/dev/null/ecpay-secrets.log
export WRANGLER_LOG_SANITIZE=true
export WRANGLER_SEND_METRICS=false
export WRANGLER_SEND_ERROR_REPORTS=false
unset CLOUDFLARE_ENV

if command -v wrangler >/dev/null 2>&1; then
  wrangler_cmd=(wrangler)
elif command -v npx >/dev/null 2>&1 && npx --no-install wrangler --version >/dev/null 2>&1; then
  wrangler_cmd=(npx --no-install wrangler)
else
  printf '%s\n' '找不到 Wrangler；請安裝 wrangler 或確認 npx --no-install wrangler 可用。' >&2
  exit 1
fi

# 僅讀取部署資訊；確認既有 Worker 後才允許任何鑰匙圈操作。
# 這一步要看得到結果，所以只有它用 WRANGLER_LOG=log（只有版本資訊，沒有值）。
# 部分 CLI 回報不存在時仍可能成功結束，亦拒絕空白或無部署的結果。
if ! deployments="$(WRANGLER_LOG=log "${wrangler_cmd[@]}" deployments list --config wrangler.toml --env "$target" 2>&1)"; then
  printf '%s\n' 'Worker 還沒部署，先部署再設金鑰' >&2
  exit 1
fi
if [[ -z "${deployments//[[:space:]]/}" ]] ||
  printf '%s\n' "$deployments" | LC_ALL=C grep -Eiq 'not[[:space:]]+found|does[[:space:]]+not[[:space:]]+exist|no[[:space:]]+deployments|不存在'; then
  printf '%s\n' 'Worker 還沒部署，先部署再設金鑰' >&2
  exit 1
fi
unset deployments

services=(thinkbig-ecpay-merchant-id thinkbig-ecpay-hashkey thinkbig-ecpay-hashiv)
if [[ "$target" == stage ]]; then
  services=("${services[@]/%/-stage}")
fi
secrets=(ECPAY_MERCHANT_ID ECPAY_HASH_KEY ECPAY_HASH_IV)
# 先確認三筆項目存在；不取出或輸出密碼。
for service in "${services[@]}"; do
  security find-generic-password -a thinkbig -s "$service" >/dev/null 2>&1
done
# 以同一批次更新三個綁定，避免新舊商店設定混用。
command -v python3 >/dev/null
{
  for i in 0 1 2; do
    security find-generic-password -a thinkbig -s "${services[$i]}" -w 2>/dev/null
  done
} | python3 -c '
import json, re, sys
values = sys.stdin.read().splitlines()
if len(values) != 3 or any(not value.strip() for value in values):
    sys.exit(1)
# 貼錯、截斷、貼反或貼到綠界公開測試商店時，在送出前就停止（不印出內容）。
if not re.fullmatch(r"[0-9]{5,10}", values[0]) or any(not re.fullmatch(r"[A-Za-z0-9]{16}", v) for v in values[1:]):
    sys.exit(1)
if values[1] == values[2] or (sys.argv[1] == "stage") != (values[0] in {"2000132", "2000214", "3002599", "3002607", "3003008"}):
    sys.exit(1)
print(json.dumps(dict(zip(sys.argv[2:], values))))
' "$target" "${secrets[@]}" | "${wrangler_cmd[@]}" secret bulk --config wrangler.toml --env "$target" >/dev/null 2>&1
printf '%s\n' '三把已設定'
