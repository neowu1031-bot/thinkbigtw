# Think BIG 付款 Worker

預設使用綠界全方位金流 AIO。以 /pay/* 掛在簽約網站同一網域，/sign/* 由 online-sign 負責。單一 PaymentDO 依序處理請求及 alarm。各筆訂單、交易、入帳與簽約結果分別存放於 sess、trade、ledger、bound。付款頁只接受付款方式，金額與品名皆取自訂單。

## 付款流程

- GM 以 Bearer ADMIN_TOKEN 呼叫 POST /pay/api/admin/links，JSON 例如 `{"item_name":"網站設計","amount":12000,"expires_at":"2030-01-01T18:00:00+08:00"}`。金額為含稅新臺幣整數，期限含時區。回傳 201、order_no 及 256 位元隨機連結 /pay/l/<代碼>。請私下交付連結。退款說明預設指向官網 /refund/，可用 REFUND_URL 設定。
- 合約簽署封存後，online-sign 依 src/intake.js 的 HMAC 規格呼叫 POST /pay/api/sessions。省略 provider 或指定 ecpay-aio。單次刷卡省略 period，月維護費送 `{"type":"M","frequency":1,"times":12}`。品名取 prod_desc、方案名稱或 plan。相同 record_id 重送會取回原訂單。匯款由簽約系統確認入帳。
- 在簽署成功頁載入 `<div id="tb-pay"></div><script src="/pay/embed.js" data-session="回傳的 session_id"></script>`。元件整頁跳到 checkout_url，回原頁後輪詢 GET /pay/api/sessions/<id>。保留回程查詢參數 paid=1，避免再次自動跳轉。只有 completed 顯示簽約完成。
- /pay/aio/start/<id> 以伺服器訂單產生全新交易編號、台灣時間及 SHA256 CheckMacValue，表單 POST 到綠界 Cashier/AioCheckOut/V5。報價單用 POST 選 Credit 或 ATM。合約及定期定額使用 Credit。
- /pay/aio/result/<id> 僅導回原頁。ATM 使用 ClientBackURL，/pay/aio/atm 取號通知只記錄取號結果。/pay/aio/notify 處理付款及首期，/pay/aio/period 處理續扣。驗證檢查碼、商店、訂單、金額及模擬標記後，依交易識別碼去重，才回 1|OK。續扣以 gwsr 辨識交易，另核對成功期數及週期設定。
- 成立時保存 payment_bound 並向 ONLINE_SIGN_CALLBACK_URL 送出簽章回呼。接收端應驗證 HMAC 並依 session_id、status 去重。失敗由 alarm 重試，最多 12 次，超限存 cbdead 並通知 GM。電子發票介面仍為 stub。

## 狀態

```text
signed_pending_payment → payment_in_progress → completed
                           ↓ 失敗                 ↓ 續扣
                       payment_failed         成功記帳，失敗通知
                           ↓ 重試
                       payment_in_progress
未完成且過期 → expired → 晚到款項 → refund_manual
completed → 另一筆成功 → 該筆 refund_manual，原合約維持 completed
```

五次嘗試後鎖定 30 分鐘。合約付款期限從建立 session 起算，預設 24 小時。報價單依指定期限。重複通知只記一次，另筆實收需人工核對，GM 依合約處理退款及停扣。綠界連續六次扣款失敗會自動取消，Worker 依收到的通知提醒 GM 核對。

## 管理端點

全部使用 Bearer ADMIN_TOKEN。

- 查單：開始付款後 15 分鐘、2 小時、期限前 1 分鐘各查一次，ATM 在帳號效期後再查一次。被限流或連線失敗會延後重查，連續 5 次才通知 GM。續扣查詢的回應沒有檢查碼，不會自動入帳，只在該期沒收到通知時請 GM 核對。
- GET /pay/api/admin/collections 回傳同環境綠界最近 30 天成功入帳總額（依記帳時間，含待人工退款的實收）。每次由下往上跨過 350,000 或 450,000 元時各排一封通知。上限 500,000 元。
- POST /pay/api/admin/stop/<session_id 或 20 碼交易編號> 送出 CreditCardPeriodAction Cancel，驗證回應後記錄 stopped_at。session_id 停已成立的合約；作廢後才成功或重複成立的定期扣款，用通知信內的交易編號停。回 cancel_failed 時請到綠界後台確認。終止後需另開新單。
- POST /pay/api/admin/outbox/drain 取出最多 50 封待寄信件，存檔後 POST /pay/api/admin/outbox/ack 傳入 {"ids":[...]} 才移除。須由既有寄信程式定期取件並負責寄送，GM 收件人設定 TB_NOTIFY_EMAIL。

檢查碼正確但對不上訂單的已付款通知會回 400、不入帳，並寄一封 aio_reject 給 GM。綠界每期續扣只通知一次，請每月對照綠界後台。

## 目前開放範圍

ENABLE_SIGNING、ENABLE_ATM 預設 0：只開管理端建立的付款連結＋信用卡一次付清，簽約入口回 404、ATM 由伺服器拒絕。各自實測通過後才在 wrangler.toml 改 1。只開這個範圍時，正式環境需要四把 secrets（ADMIN_TOKEN 與綠界三把），不設 ONLINE_SIGN_CALLBACK_URL；簽約開啟時再加 SIGN_LINK_SECRET 與回呼網址。退刷在綠界後台做，本系統不會得知，30 天統計仍含該筆，要手動記下。

## 測試與正式切換

1. 在 workers/payment-subscription 執行 npm test。測試使用本機記憶體與虛構憑證。預設 ECPAY_ENV=stage，ALLOW_PRODUCTION=0，ENABLE_ECPAY_EMBED=0。站內付 2.0 需明確設 ENABLE_ECPAY_EMBED=1 並指定 provider=ecpay。藍新使用 newebpay。
2. 經核准後，維運先備妥 Worker、路由、DO、PUBLIC_BASE_URL、RETURN_ORIGIN、ONLINE_SIGN_CALLBACK_URL、TB_NOTIFY_EMAIL、SIGN_LINK_SECRET、ADMIN_TOKEN 及寄信程式。正式環境的 SIGN_LINK_SECRET、ADMIN_TOKEN 需 32 字元以上，TB_NOTIFY_EMAIL 未設則不開放付款。測試環境若使用綠界公開測試商店，任何人都能偽造通知，只能接測試用簽約端；簽約端只接受 payment_bound.env 為 prod 的結果。確認簽約端已採用 AIO，完成測試環境驗收。保留既有訂單對帳資料。切換前暫停新交易，核對未結訂單及既有定期扣款。
3. NEO 本人在自己的 macOS 終端機，把正式商店的三個值分別貼入鑰匙圈。使用原有項目時改用鑰匙圈的更新功能。下列指令只適用於首次建立，逐條執行，依提示輸入，勿把值放在命令列。

```sh
security add-generic-password -a thinkbig -s thinkbig-ecpay-merchant-id -w
security add-generic-password -a thinkbig -s thinkbig-ecpay-hashkey -w
security add-generic-password -a thinkbig -s thinkbig-ecpay-hashiv -w
```

4. 在已登入 Wrangler 且設定 CLOUDFLARE_ACCOUNT_ID 的終端機，從 repo 根目錄執行 `bash scripts/push-ecpay-secrets.sh prod`（不帶參數是測試環境，讀取名稱尾碼為 -stage 的三個項目，且只接受綠界公開測試商店）。腳本檢查既有部署後，透過管線一次更新 ECPAY_MERCHANT_ID、ECPAY_HASH_KEY、ECPAY_HASH_IV。Wrangler 更新 secrets 會產生部署。
5. 順序：GitHub Actions 的 Deploy payment 選 prod 並勾 first_deploy（沒有金鑰時一律回錯誤、不收款）→ 放入 SIGN_LINK_SECRET、ADMIN_TOKEN 與第 4 步三把 → 再跑一次部署、不勾 first_deploy，確認五把齊全 → 確認 /pay/health。wrangler.toml 的 prod 環境已設 ECPAY_ENV=prod、ALLOW_PRODUCTION=1。核對通知、回呼、收款統計及寄信後再開放新交易。

官方文件 [定期定額](https://developers.ecpay.com.tw/2868/) [單次](https://developers.ecpay.com.tw/2866/) [付款通知](https://developers.ecpay.com.tw/2878/) [取號](https://developers.ecpay.com.tw/2881/) [續扣](https://developers.ecpay.com.tw/5631/) [停扣](https://developers.ecpay.com.tw/2900/) [檢查碼](https://developers.ecpay.com.tw/2902/)

官方 2902 範例摘要為 6C51C9E6888DE861FD62FB1DD17029FC742634498FD813DC43D4243B5685B840。依工作單使用虛構憑證，測試以同一組交易欄位及獨立編碼字串核對 SHA256。
