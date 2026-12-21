#!/bin/bash
# 僅供 NEO 本人在 macOS 終端機執行；不要 source 或開啟 shell trace。
set +x
set -euo pipefail
ulimit -c 0
trap 'printf "%s\n" "設定失敗；請確認鑰匙圈、Wrangler 登入與 Worker 權限後重試。" >&2' ERR

repo_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$repo_dir/workers/payment-subscription"
command -v security >/dev/null
command -v wrangler >/dev/null

# 禁止 debug 日誌落地：/dev/null 不是目錄，任何 .log 建立都會失敗。
export WRANGLER_LOG=none
export WRANGLER_LOG_PATH=/dev/null/ecpay-secrets.log
export WRANGLER_LOG_SANITIZE=true
export WRANGLER_SEND_METRICS=false
export WRANGLER_SEND_ERROR_REPORTS=false
unset CLOUDFLARE_ENV

services=(thinkbig-ecpay-merchant-id thinkbig-ecpay-hashkey thinkbig-ecpay-hashiv)
secrets=(ECPAY_MERCHANT_ID ECPAY_HASH_KEY ECPAY_HASH_IV)
# 先確認三筆項目存在；不取出或輸出密碼。
for service in "${services[@]}"; do
  security find-generic-password -a thinkbig -s "$service" >/dev/null 2>&1
done
for i in 0 1 2; do
  security find-generic-password -a thinkbig -s "${services[$i]}" -w 2>/dev/null |
    wrangler secret put "${secrets[$i]}" --config wrangler.toml --name thinkbig-payment-subscription --env "" >/dev/null 2>&1
done
printf '%s\n' '三把已設定'
