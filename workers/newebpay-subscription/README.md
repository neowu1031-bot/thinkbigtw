# newebpay-subscription：藍新信用卡定期定額（測試版）

狀態：draft，**未部署、不收真錢**。目前只連藍新測試環境 `ccore.newebpay.com`。要連正式網址，必須同時設定 `NEWEBPAY_PERIOD_URL=https://core.newebpay.com/MPG/period` 和 `ALLOW_PRODUCTION=1`，其他網址一律回 503。

簽約由既有的 **online-sign**（`~/think-big/products/online-sign`，Worker `thinkbigtw-sign`）負責，本 Worker 只處理扣款，不碰 online-sign 的程式。

## 流程

1. online-sign 完成 stage=consent 的簽署並封存（`engine.finish` 寫入 KV、讀回驗證成功）之後，以伺服器對伺服器方式呼叫 `POST /subscriptions/create`，帶 HMAC 簽章。
2. 本 Worker 回傳一次性 `pay_url`（7 天有效）。online-sign 把它放在簽署完成頁或副本信裡。
3. 客戶開啟 `pay_url`（`GET /pay/start?t=`），系統建立委託單（NPA-B05，Version 1.5），自動送出表單到藍新定期定額頁。
4. 藍新回呼：首期授權完成後，瀏覽器 POST 到 `/newebpay/return`；之後每期授權結果幕後 POST 到 `/newebpay/notify`。兩者都帶加密的 `Period` 欄位。
5. 收到回呼先解密，再做三層核對：商店代號、訂單存在、金額相符。全部通過才記帳一筆（`ledger:<TradeNo>`，同一筆只記一次），接著呼叫光貿發票 stub，並寄扣款通知。扣款失敗寄失敗通知；訂單對不上的存進 `orphan:` 等對帳。

## online-sign 要傳的欄位（介面合約）

完整規格寫在 `src/intake.js` 檔頭。欄位名稱沿用 online-sign 紀錄的欄位：

| 欄位 | 說明 |
|---|---|
| `record_id` | 封存紀錄 id；當冪等鍵，同一筆重送會換發新 pay_url，舊的立即失效 |
| `receipt`、`contract_sha256` | 封存收據與契約雜湊，存證用 |
| `stage` | 只接受 `consent` |
| `order_no` | online-sign 的訂單編號，對帳用（藍新的 MerOrderNo 由本 Worker 另外產生） |
| `plan`、`amount` | 每期含稅金額，新臺幣整數。如果 `PLANS_JSON` 裡有這個 plan，金額必須相同 |
| `period` | `{type: D/W/M/Y, point, times: 1–99, start_type: 1/2/3（預設 2＝立即扣第一期）}` |
| `signer_email` | 藍新付款人 Email，也是扣款通知的收件人 |
| `prod_desc` | 選填，顯示在藍新付款頁的品名 |

簽章方式：`x-tb-timestamp`（Unix 秒，誤差 ±300 秒）、`x-tb-signature = hex(HMAC-SHA256(SIGN_LINK_SECRET, timestamp + "." + rawBody))`。online-sign 端可以直接照抄 `signIntake()`。

## 驗簽說明

藍新**定期定額 API 沒有 TradeSha（SHA256）欄位**，只有 MPG 單次付款才有。手冊 4.2 的驗證方式是：能用 HashKey/IV 做 AES-256-CBC 解密，PKCS7 填充正確，而且解出來是 JSON。本 Worker 在這之上加了三層業務核對（見流程第 5 步）。

## 測試

```bash
cd workers/newebpay-subscription && npm test     # node --test，零依賴，不連網
```

- `test/newebpay.test.js`：用手冊公開範例金鑰做 KAT。請求加密結果與手冊逐 byte 相同，手冊的 Period 範例也解得開。另外測了竄改密文、換金鑰、格式錯誤。
- `test/flow.test.js`：涵蓋 intake 簽章（錯金鑰、逾時、竄改、未設定）、欄位驗證、重送冪等、完整扣款流程、重複通知、扣款失敗、金額不符、商店不符、偽造回呼、孤兒單、正式網址守門，並確認 log 裡沒有金鑰、token、email、卡號。
- 本機 workerd（選用）：測試值放在 `.dev.vars`（不進 git），執行 `wrangler dev --local --ip 127.0.0.1 --port 8789`。

## 還沒做的藍新測試環境實測

需要先到 `cwww.newebpay.com` 註冊測試商店並開通「信用卡定期定額」（註冊事項，要找 NEO）。拿到測試商店後，設定 secrets 和可從外部連入的 `PUBLIC_BASE_URL`，再用測試卡跑一次。

## 第三方套件（給 AEGIS D4）

- 執行期與測試：**沒有用任何第三方套件**。只用 Web Crypto（AES-CBC、HMAC、SHA-256）和 `node:test`。
- 建置用 `wrangler`，是 repo 已有的 4.160.1，沒有新裝。

## 寫死了什麼

| 項目 | 類別 | 原因 |
|---|---|---|
| 藍新測試／正式兩個網址 | 身分白名單 | 防止設定被改成任意網址、把付款流程導到別處 |
| API Version 1.5 | 身分 | 手冊規格版本 |
| intake 時間誤差 300 秒、pay_url 7 天 | 規則 | 安全參數 |
| 扣款日、期數、金額 | 不寫死 | 由 online-sign 逐筆傳入 |
| 對外網址 | 不寫死 | 讀 `PUBLIC_BASE_URL` |

## 藍新手冊查證結果（回填 LEX 第 6 條之 1）

- 依《信用卡定期定額技術串接手冊》NDNP-1.0.4 第 6 章常見問題：**某一期扣款失敗，藍新不會重扣該期**，會繼續扣之後的期數。每張委託每一期只能授權一次。因此「失敗後再請款」要另外處理：用 MPG 單次刷卡或請客戶匯款，不能寫成「藍新自動重扣」。
- 每月扣款日如果當月沒有這一天，會在月底扣款（手冊 4.3.1）。
- 退款期限不在這本手冊裡，要查藍新的「信用卡請退款」手冊或商店後台說明。第三方資料寫「請款日起 90 天」，尚未查證，暫時不要寫進合約。

## 已知限制與下一版

- KV 是最終一致：如果藍新 notify 比建單更早送到另一個節點，該筆會被存成 `orphan:`。上正式環境前，order 和 ledger 要改放 D1 或 Durable Object，並排程和藍新後台對帳。
- 寄信：本 Worker 不直接寄信，只寫入 `outbox:` 佇列，由 TB 本機透過 AI@ 既有管道寄出。消化佇列的程式還沒寫。
- 委託暫停、終止、改金額（NPA-B051、NPA-B052）尚未實作。
- 光貿發票目前是 stub（`src/invoice.js`），介面已經固定。
- online-sign 端要加的呼叫程式不在本 PR 範圍（依 GM 指示不修改 online-sign）。

## 工具描述自評

- 做什麼、依據哪份文件：藍新定期定額 NDNP-1.0.4，寫在各檔檔頭。
- 什麼時候用、什麼時候不用：月費定期扣款用這個。單次付款改用 MPG，或用綠界 PR #852。簽約一律走 online-sign。
- 參數範例：寫在 `intake.js` 檔頭和測試檔裡。
- 失敗時回什麼：intake 回 401、422（附 errors）、409；notify 回純文字代碼，包括 OK、DUPLICATE、AUTH_FAILED、AMOUNT_MISMATCH、ORDER_NOT_FOUND，以及 400 的 DECRYPT_FAILED、MERCHANT_MISMATCH。
