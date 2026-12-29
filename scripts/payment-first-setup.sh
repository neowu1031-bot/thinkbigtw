#!/bin/bash
# NEO 本人執行一次。先設定 CLOUDFLARE_ACCOUNT_ID 與 PAYMENT_ADMIN_FILE。只開私人連結刷卡，所以不需要 SIGN_LINK_SECRET。
set +x
set -euo pipefail
umask 077
ulimit -c 0
exec 2>/dev/null
step=初始化
trap 'printf "%s 失敗\n" "$step"' ERR
export WRANGLER_LOG=none
export WRANGLER_LOG_PATH=/dev/null/ecpay-secrets.log
export WRANGLER_LOG_SANITIZE=true
export WRANGLER_SEND_METRICS=false
export WRANGLER_SEND_ERROR_REPORTS=false
unset CLOUDFLARE_ENV
cd "$(dirname "$0")/../workers/payment-subscription"
step=正式付款設定
/usr/bin/python3 -I - <<'PY'
import fcntl
import json
import os
from pathlib import Path
import re
import secrets
import shutil
import stat
import subprocess

def check(condition):
    if not condition:
        raise RuntimeError()

def setup():
    check(re.fullmatch(r"[0-9a-f]{27}cbfd4", os.environ["CLOUDFLARE_ACCOUNT_ID"]))
    cli = ["wrangler"] if shutil.which("wrangler") else ["npx", "--no-install", "wrangler"]

    def invoke(*args, data=b""):
        # WRANGLER_LOG=none 連查詢結果都不輸出；只讀的 list 改 log（只有版本與名稱，沒有值），輸出由這裡接走。
        env = dict(os.environ, WRANGLER_LOG="log") if "list" in args else None
        return subprocess.run(cli + list(args) + ["--config", "wrangler.toml", "--env", "prod"],
                              input=data, capture_output=True, check=True, env=env).stdout

    deployments = invoke("deployments", "list", "--name", "thinkbig-payment-prod")
    check(re.search(rb"(?i)\b[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\b", deployments))
    print("正式 Worker 確認成功", flush=True)
    path = Path(os.environ["PAYMENT_ADMIN_FILE"])
    check(path.is_absolute() and path.name)
    path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    directory = os.open(path.parent, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW)
    info = os.fstat(directory)
    check(info.st_uid == os.getuid() and stat.S_IMODE(info.st_mode) == 0o700)
    fcntl.flock(directory, fcntl.LOCK_EX | fcntl.LOCK_NB)
    remote = json.loads(invoke("secret", "list", "--format", "json"))
    check(isinstance(remote, list))
    present = "ADMIN_TOKEN" in {entry["name"] for entry in remote}
    # 先寫本機檔再上傳：上傳失敗時重跑會用同一把，不會只剩遠端有。
    try:
        fd = os.open(path.name, os.O_RDONLY | os.O_NONBLOCK | os.O_NOFOLLOW, dir_fd=directory)
    except FileNotFoundError:
        check(not present)
        flags = os.O_CREAT | os.O_EXCL | os.O_WRONLY | os.O_NOFOLLOW
        with os.fdopen(os.open(path.name, flags, 0o600, dir_fd=directory), "wb") as file:
            file.write(secrets.token_hex(32).encode() + b"\n")
            file.flush()
            os.fsync(file.fileno())
        os.fsync(directory)
        fd = os.open(path.name, os.O_RDONLY | os.O_NONBLOCK | os.O_NOFOLLOW, dir_fd=directory)
    with os.fdopen(fd, "rb") as file:
        info = os.fstat(fd)
        check(stat.S_ISREG(info.st_mode) and info.st_uid == os.getuid()
              and stat.S_IMODE(info.st_mode) == 0o600)
        raw = file.read(4097)
    check(re.fullmatch(rb"[0-9a-f]{64}\n?", raw))
    if not present:
        invoke("secret", "bulk", data=json.dumps(dict(ADMIN_TOKEN=raw.decode().strip())).encode())
        print("管理權杖上傳成功", flush=True)
    print("本機權杖檔確認成功", flush=True)

setup()
PY
step=綠界設定
/bin/bash ../../scripts/push-ecpay-secrets.sh prod >/dev/null
printf '%s 成功\n' "$step"
