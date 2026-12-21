# payment-subscription：線上合約同頁付款（綠界站內付 2.0 定期定額，藍新彈窗備案）

狀態：草稿，**尚未部署，不收真錢**。綠界預設接測試環境 `ecpg-stage`；藍新預設接 `ccore`。要接正式環境必須另外設定 `ALLOW_PRODUCTION=1`。

規則依據：NEO 12/16 規定，合約頁要在同一頁完成付款。**甲方簽署＋首期授權成功，才算簽約完成**。只簽沒付的狀態是「待付款」：不寄成立通知，也不能開工。設計報告：`~/think-big/ops-docs/online-contract-same-page-payment-20261216.md`。

## 架構

- 部署時用 route 把這個 Worker 掛在與 online-sign 相同網域的 `/pay/*`（online-sign 在 `/sign/*`）。兩邊同源，合約頁可以直接嵌入 `/pay/embed.js`，不需要處理 CORS。
- 所有狀態放在單一 Durable Object `PaymentDO`，具強一致性與交易保證。24 小時到期作廢與回呼重送都由 DO alarm 觸發。
- 簽約本身由 online-sign 負責（Ed25519、時間戳、雜湊鏈）。這個 Worker **不改動 online-sign 的封存紀錄**，付款結果另外寫成一筆 `payment_bound` 附加紀錄，用 `sign_receipt` 指回原本的封存紀錄，並附上 `bound_sha256`。

## 流程（綠界，主方案）

1. online-sign 封存完成時呼叫 `POST /pay/api/sessions`（帶 HMAC），狀態變成 `signed_pending_payment`，24 小時內有效。欄位見 `src/intake.js` 檔頭。
2. 合約頁在同一頁放 `<div id="tb-pay"></div><script src="/pay/embed.js" data-session="…">`。
3. 元件呼叫 `POST /pay/api/sessions/<id>/ecpay/token`，伺服器端向綠界 `GetTokenbyTrade`（PaymentUIType=0 定期定額）取得 Token，元件再用綠界官方 JS SDK 在頁面內顯示刷卡表單。
4. 客戶按「確認授權」，元件呼叫 `getPayToken`，再打 `POST …/ecpay/pay`，伺服器端向綠界 `CreatePayment`。需要 3D 驗證時，**整頁**轉到銀行頁面（官方文件寫明 3D 驗證網址不可放在 iframe 裡開）。
5. 綠界把結果打到 ReturnURL（伺服器對伺服器）。伺服器解密後依序核對商店代號、訂單、金額，全部通過才轉成 `completed`。接著寫入 payment_bound、記帳一筆、呼叫發票 stub、寄出扣款通知，並帶 HMAC 回呼 online-sign（online-sign 收到後才寄雙方 PDF）。
6. 瀏覽器端經 OrderResultURL 回到同一頁（`?paid=1`），頁面輪詢伺服器狀態，顯示「簽約完成」。
7. 第 2 期之後的扣款結果送到 PeriodReturnURL，每期記帳一筆。綠界文件寫明這個通知只送一次、不會重送，所以要靠排程對帳（見下一版）。

藍新備案：元件改為開彈窗，經 `/pay/newebpay/start` 轉到藍新付款頁（NPA-B05）。授權完成後，彈窗用 `postMessage` 通知原頁並自行關閉；如果彈窗被瀏覽器擋掉，就整頁轉過去，結束後回到同一頁。

## 狀態機

```
signed_pending_payment ─token／彈窗─▶ payment_in_progress ─驗證過的成功─▶ completed
payment_in_progress ─失敗─▶ payment_failed ─同頁重試（換新交易編號）─▶ payment_in_progress
  連續 5 次失敗 → 鎖 30 分鐘
未完成且超過 24 小時 ─▶ expired（回呼 online-sign）
expired 之後才收到成功 ─▶ 綠界：停止定期定額（CreditCardPeriodAction Cancel）＋放棄授權（DoAction N），失敗則改退款（R）→ refund_done
                        藍新：終止委託（B051）＋首期改人工刷退 → refund_manual（寄信通知 GM）
已 completed 又收到另一筆不同交易的成功 → 那一筆自動停止扣款並退款
```

## 驗章說明

綠界站內付 2.0 的所有 API 和通知，都使用 AES-128-CBC 加密的 `Data`（先 URL encode，PKCS7 填充，再轉 Base64），**沒有 CheckMacValue**。CheckMacValue 屬於全方位金流（AIO），不適用於站內付 2.0；以上是 2026-12-16 依一般特店現行官方文件逐頁核對的結果，文件頁碼見 `src/providers/ecpay.js` 檔頭。完整性的判斷是：能用 HashKey／HashIV 解密、PKCS7 填充正確、內容是合法 JSON；之後再做三層業務核對。另外，`SimulatePaid=1`（後台模擬付款）不會改變任何狀態。

## 測試

```bash
cd workers/payment-subscription && npm test     # node --test，零依賴，不連網
```

- `test/ecpay.test.js`：
  - 綠界官方 AES 範例 KAT（加密、解密逐字相同）
  - GetTokenbyTrade 欄位
  - 同頁完整流程：3D → ReturnURL → completed → OrderResultURL 303 回到同一頁 → 第 2 期扣款、第 3 期失敗
  - 失敗後重試；鎖定
  - 24 小時作廢
  - 作廢後才收到成功 → 自動退款
  - 三層核對與偽造（錯金鑰、商店不符、查無訂單、金額不符、模擬付款）
  - intake 驗證、閘道守門、回呼重送、embed.js、log 不洩漏
- `test/newebpay-popup.test.js`、`test/newebpay.test.js`：藍新彈窗流程，以及手冊 KAT
- 本機實跑（只綁 127.0.0.1）：`node tools/mock-ecpay-server.mjs`（模擬綠界，127.0.0.1:8790）＋ `wrangler dev --local --ip 127.0.0.1 --port 8789`（測試值放在 `.dev.vars`，不進 git）。示範頁為 `/pay/demo/contract?s=<id>`，需設定 `ALLOW_DEMO=1`。

## 切正式環境步驟

1. NEO 先確認綠界正式商店已開通「站內付 2.0＋信用卡定期定額」。用 macOS「鑰匙圈存取」建立三筆一般密碼，帳號都填 `thinkbig`：名稱分別為 `thinkbig-ecpay-merchant-id`、`thinkbig-ecpay-hashkey`、`thinkbig-ecpay-hashiv`，密碼欄依序放正式 MerchantID、HashKey、HashIV。不要把值貼到聊天、程式碼、`.dev.vars` 或 repo。
2. 確認終端機已安裝並登入既有的 Wrangler；腳本優先使用 `wrangler`，沒有全域指令時改用 `npx --no-install wrangler`，兩者都不可用便中止，不自動下載。TB 主帳號是 **Neowu1031@gmail.com's Account**，account id 為 `4d3c709d4de5d593fcc69a89c39cbfd4`（非機密）。執行前必須先設定 `export CLOUDFLARE_ACCOUNT_ID=4d3c709d4de5d593fcc69a89c39cbfd4`，未設定便顯示「請先 export CLOUDFLARE_ACCOUNT_ID=...」並中止。目標 Worker `thinkbig-payment-subscription` 必須已經部署：腳本在任何鑰匙圈操作前先執行 `wrangler deployments list --name thinkbig-payment-subscription`（或對應的 npx 指令）；檢查失敗、回報不存在或沒有部署時，顯示「Worker 還沒部署，先部署再設金鑰」並中止，不碰鑰匙圈，避免 `secret put` 自動建立空 Worker。由 NEO 本人在 repo 根目錄執行 `bash scripts/push-ecpay-secrets.sh`。腳本將鑰匙圈內容直接經管線送到三個同名 Worker secrets：`ECPAY_MERCHANT_ID`、`ECPAY_HASH_KEY`、`ECPAY_HASH_IV`；不印值、不寫檔，全部成功才顯示「三把已設定」。失敗會停止，前面成功的項目不會回復，可排除問題後重跑。`secret put` 會更新遠端 Worker secrets，請在核准的切換時段執行；本次交付不執行此腳本。
3. 準備切換時，把此目錄 `wrangler.toml` 的 `ECPAY_ENV` 改成 `"prod"`、`ALLOW_PRODUCTION` 改成 `"1"`，補好 `PUBLIC_BASE_URL`、online-sign 回呼網址與既有必要 secrets。三個綠界值只能放 Worker secrets，不能放 `[vars]`。程式在 prod 缺任一值（含空白）會立即報錯，不會改用測試商店或預設值。目前檔案仍維持 stage，沒有切換或部署。
4. 先跑本目錄的 `npm test`；部署與正式刷卡驗收另經 NEO 核准後執行。本次僅提交程式，沒有 merge、部署或調整 PR draft。公開測試商店及其金鑰只用於 `ECPAY_ENV=stage`；本機 mock 改用虛構憑證（見 `test/harness.js`），不連綠界。

正式網址於 2026-12-21 依綠界官方文件核對：

- [GetTokenbyTrade](https://developers.ecpay.com.tw/22752/)：`https://ecpg.ecpay.com.tw/Merchant/GetTokenbyTrade`
- [CreatePayment](https://developers.ecpay.com.tw/22762/)：`https://ecpg.ecpay.com.tw/Merchant/CreatePayment`
- [停止定期定額](https://developers.ecpay.com.tw/32512/)：`https://ecpayment.ecpay.com.tw/1.0.0/Cashier/CreditCardPeriodAction`
- [請款／退款](https://developers.ecpay.com.tw/22797/)：`https://ecpayment.ecpay.com.tw/1.0.0/Credit/DoAction`（官方註明 stage 不支援真實授權的請款／退款）
- [前端 SDK](https://developers.ecpay.com.tw/22708/)：`https://ecpg.ecpay.com.tw/Scripts/sdk-1.0.0.js`

## 第三方套件（AEGIS D4）

- Worker 執行期與測試：**零依賴**（只用 Web Crypto 與 `node:test`）
- 合約頁瀏覽器端會載入：綠界官方 JS SDK（`ecpg[-stage].ecpay.com.tw/Scripts/sdk-1.0.0.js`），以及 jQuery 3.5.1（`code.jquery.com`，綠界範例的相依套件）。上線前要和綠界官方範例程式（ECPayPaymentGatewayKit_Web）核對相依清單，jQuery 加上 SRI 雜湊，或改成自家託管
- 建置：沿用 repo 既有的 `wrangler` 4.160.1

## 寫死了什麼

| 項目 | 類別 | 為什麼 |
|---|---|---|
| 綠界 stage／prod 主機、藍新 ccore／core 網址 | 身分（白名單） | 防止設定被改去別的網址；mock 只接受 `http://127.0.0.1:<port>`，而且要另外開開關 |
| 重試 5 次、鎖 30 分鐘、回呼最多 12 次 | 規則 | 安全／穩定參數 |
| 付款期限 | 不寫死 | `PAYMENT_WINDOW_HOURS`（預設 24） |
| 金額、週期、期數 | 不寫死 | online-sign 每筆傳入 |

## 還缺

- 綠界正式特店審核中（3–5 個工作天），審核通過後要另外申請開通「站內付 2.0＋信用卡定期定額」
- online-sign 端要補的程式（另案）：封存時呼叫 `/pay/api/sessions`；頁面嵌入元件並調整 CSP；接收 `/sign/api/payment-result` 回呼（驗 HMAC、把 payment_bound 接到雜湊鏈）；只有收到 `completed` 才寄雙方 PDF
- 藍新首期刷退的 API：不在定期定額手冊裡，目前改走人工
- 對帳排程：PeriodReturnURL 不會重送，要用「查詢定期定額訂單」API 每日對帳
- 光貿發票仍是 stub
