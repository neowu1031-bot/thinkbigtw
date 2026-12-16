# newebpay-subscription：線上簽約＋藍新信用卡定期定額（測試版）

狀態：draft，**未部署、不收真錢**。只連藍新測試環境 `ccore.newebpay.com`；正式網址要同時設 `NEWEBPAY_PERIOD_URL=https://core.newebpay.com/MPG/period` 和 `ALLOW_PRODUCTION=1` 才會放行，其他網址一律 503。

## 這個 Worker 做什麼

1. **合約頁**（`GET /contract?plan=<plan>`）：顯示合約全文（目前是佔位版，LEX 交正式條款後替換 `src/contract.js` 的 `CONTRACT_TEXT`／`CONTRACT_VERSION`）。要先捲到底，並且先勾 CBK7「同意以電子方式締約」，表單才會開。B2B 必須填職稱，並勾選「為代表人或經代表人授權」聲明。
2. **簽署**（`POST /contract/sign` → `POST /contract/verify`）：用 Email OTP 驗證，紀錄存在 KV `sign:<id>`。紀錄內容：合約版本、全文 SHA-256、每個確認項的勾選時間（甲方裝置時間和伺服器時間）、IP、UA、OTP 驗證結果（只存雜湊值、嘗試次數、驗證時間）、稽核事件。
3. **乙方加章**：NEO 在 TB 本機用工商憑證幫 PDF 加章，加完回填 `POST /admin/party-b-signed {signId, pdfSha256}`。系統收到後寄出「簽署完成＋付款連結」。
4. **信用卡定期定額**（`GET /pay/start?sign=<id>`）：建立委託（NPA-B05，Version 1.5），金額由伺服器端的 `PLANS_JSON` 決定，客戶端改不了。
5. **回呼**（`POST /newebpay/return`、`POST /newebpay/notify`）：先解密 Period，再核對商店代號、訂單是否存在、金額是否相符。扣款成功記帳一筆（`ledger:<TradeNo>`，同一筆不重複記），然後呼叫發票 stub，並寄扣款通知。扣款失敗寄失敗通知。對不上的訂單存進 `orphan:` 等對帳。
6. **簽署證明頁**（`GET /contract/audit/<signId>`，需要 Bearer `ADMIN_TOKEN`）。

## 驗簽說明（重要）

藍新**定期定額 API 沒有 TradeSha（SHA256）欄位**（MPG 單次付款才有）。手冊 4.2 的驗證方式是：用商店的 HashKey/IV 做 AES-256-CBC 解密，PKCS7 填充要正確，解出來要是合法 JSON。本程式在這之上再加三層業務核對：`MerchantID` 要相符、`MerchantOrderNo` 必須是我們建立的訂單、金額要等於方案金額。三層都過才記帳。

## 測試方式

```bash
cd workers/newebpay-subscription
npm test            # = node --test test/*.test.js，零依賴，不連網
```

- `test/newebpay.test.js`：用手冊公開範例金鑰做 KAT（請求加密結果和手冊範例逐 byte 相同；手冊的 Period 範例解得出來），另外測竄改密文、換金鑰、格式錯誤。
- `test/flow.test.js`：在同一個行程內跑完整流程，KV 用記憶體假物件，模擬藍新回呼。涵蓋首期、重複通知、第 2 期、扣款失敗、金額不符、商店不符、偽造、不存在的訂單、乙方先加章、OTP 錯 5 次鎖住、正式網址守門，並確認 log 裡沒有金鑰、OTP、email、卡號。
- 本機 workerd（選用）：`.dev.vars` 放測試值（不進 git），執行 `wrangler dev --local --ip 127.0.0.1 --port 8789`。

## 藍新測試環境實測（還沒做，缺測試商店）

需要有人到 `cwww.newebpay.com` 註冊測試會員和測試商店，開通「信用卡定期定額」，拿到 MerchantID/HashKey/HashIV（屬於註冊事項，要找 NEO）。拿到之後：

1. `wrangler secret put` 三把金鑰，`PUBLIC_BASE_URL` 設成可以從外部連進來的測試網址（藍新要能打到 NotifyURL）
2. 用藍新測試卡號 `4000-2211-1111-1111` 走一次流程，對照 `ledger:` 和 `event:`

## 第三方套件（AEGIS D4）

- **執行期：無**。只用 Web Crypto（AES-CBC、SHA-256）和 Workers 內建 API
- **測試：無**。用 Node 內建的 `node:test`
- 建置／本機開發：`wrangler`（Cloudflare 官方，沿用 repo 現有的 4.160.1，沒有新裝）

## 寫死了什麼（三分法）

| 項目 | 類別 | 為什麼 |
|---|---|---|
| 藍新測試／正式網址兩個常數 | 身分（白名單） | 防止設定被改成任意網址、把卡號資料送去別的地方；只能二選一 |
| API Version 1.5 | 身分 | 手冊規格版本，改版要重新驗證 |
| OTP 10 分鐘、最多 5 次 | 規則 | 安全參數；要改就改常數，不是日期 |
| 佔位合約與 CBK 文字 | 暫時內容 | LEX 12/18 交正式版後替換 |
| 日期、扣款日 | 不寫死 | 扣款日從 `PLANS_JSON.periodPoint` 讀；沒設就用建立當天的日期 |
| 路徑 | 不寫死 | 對外網址從 `PUBLIC_BASE_URL` 讀 |

## 已知限制／下一版

- KV 是最終一致：notify 如果比建單早送到另一個節點，會被存成 `orphan:`。上正式前建議把 order／ledger 改放 D1 或 Durable Object。另外藍新手冊沒有寫 notify 會重送，要靠 `orphan:` 和藍新後台對帳
- PDF 產出與乙方工商憑證加章：在 TB 本機做（Worker 沒有中文字型），目前只留介面（`signing.js` 的 `pdfRenderer`／`partyBSigner`）
- 寄信：Worker 不直接寄，只寫進 `outbox:` 佇列（TTL 1 天），由 TB 本機用 `send_report_html.py`（AI@thinkbigtw.com）寄出。消化佇列的本機程式還沒寫
- B2C 簡訊 OTP、甲方工商憑證簽章（選項 C）：只留介面
- `/contract/sign` 還沒有速率限制，上線前要加 Cloudflare Rate Limiting 規則
- 委託的暫停、終止、改金額（NPA-B051／B052）：還沒做
- 光貿發票：`src/invoice.js` 是 stub，介面已經固定

## 工具描述自評

- 做什麼、資料來源：藍新定期定額 NDNP-1.0.4 手冊（已寫在檔頭）
- 什麼時候用、什麼時候不用：月費定期扣款用這個；單次付款改用 MPG 或綠界 PR #852
- 參數範例：寫在檔頭與測試裡
- 失敗時回什麼：notify 回純文字代碼，有 OK、DUPLICATE、AUTH_FAILED、AMOUNT_MISMATCH、ORDER_NOT_FOUND，以及 400 的 DECRYPT_FAILED、MERCHANT_MISMATCH
