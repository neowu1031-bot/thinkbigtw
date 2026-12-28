# 街道資料檔格式 / Street data format

地圖資料 © OpenStreetMap 貢獻者，依 ODbL 1.0 提供，見 [LICENSE.txt](LICENSE.txt)。可自由下載、使用與改作，條件依 ODbL。
Map data © OpenStreetMap contributors, ODbL 1.0.

| 範圍 area | 抓取時間 fetched | OSM 資料時間 | 緯度, 經度（南西 – 北東） | 分塊數 |
|---|---|---|---|---|
| full | 2026-12-25T16:53:48.008Z | 2026-12-25T16:52:51Z | 25.0245, 121.505 – 25.05, 121.57 | 599 |

## 不屬於 OpenStreetMap 的部分 / Not from OpenStreetMap
- `index.json` 的 `stations`（公共自行車站點名稱與位置）與由它推出的車柱位置 `sl`：臺北市政府交通局「YouBike2.0臺北市公共自行車即時資訊」，政府資料開放授權條款第 1 版 https://data.gov.tw/license 。
- 分塊欄位 `t`（樹）：市府逐株資料與 OSM 混合，整份檔案依 ODbL 提供，市府資料部分另須標示：臺北市政府工務局公園路燈工程管理處「臺北市行道樹及公園樹木分布圖」（2026），政府資料開放授權條款第 1 版 https://data.gov.tw/dataset/128274 。
- `index.json` 的 `parks`：大安森林公園的入口與設施點位，整理自 OSM。高度、深度不在檔案裡，由網頁推估。
- 即時車數不在檔案裡，網頁當場向市府讀取。

## 下載整份 / Download everything
1. 下載 `<area>/index.json`，`chunks` 每筆是 `[i, j, 位元組]`。
2. 逐一下載 `<area>/c_<i>_<j>.bin`。每個檔是 gzip 壓縮的 JSON：`gunzip -c c_0_0.bin > c_0_0.json`。
3. 下載 `<area>/facades.json` 與 `<area>/plaza.json`。

## 座標 / Coordinates
單位公尺，x 向東、z 向南。原點 `origin`（緯度 lat、經度 lon）、比例 `kx`、`kz` 都在 index.json：
`經度 = lon + x / kx`，`緯度 = lat - z / kz`。分塊 (i, j) 的西北角是 (200i, 200j)。
**線與環**：一維整數陣列 `[x0, z0, dx, dz, …]`，單位公分；第一組相對分塊西北角，之後相對前一點。**點**：前兩格是相對分塊西北角的公分。角度單位千分之一弧度，由東往南為正。環的第一個是外框，其餘是洞。

## index.json 其他欄位
`big`：大片綠地 `[種類, 環]`，公尺，全區座標（OSM）。`parks`：公園設施（公尺）。`blocked`：中心線穿過房子的路段 `[i, j, 第幾條路, 線段編號…]`，由本站計算。
`peaks.js`：遠山山峰 `[緯度, 經度, 高度]`（OSM，ODbL）。

## facades.json
逐棟外觀設定與補高資料，以 OSM id 對應房子，整份檔案依 ODbL 1.0 提供。逐棟的樓層與用途部分取自 OSM，顏色、開間與其餘外觀為推測，沒有對照照片。`_roofs`：`height` 是由 OSM 樓層換算的補高（公尺），`hang` 是由 OSM 輪廓比對出、不需補高的編號，`down` 是推測的底部高度（公尺）。

Facade settings and height fixes, matched to buildings by OSM id. The whole file is available under the ODbL 1.0. Some floor counts and building uses come from OSM; colours, bay widths and other details are guesses, not checked against photos. In `_roofs`, `height` is a height fix in metres calculated from OSM floor data, `hang` lists ids matched from OSM outlines that need no fix, and `down` is a guessed base height in metres.

## plaza.json
大片綠地裡的廣場鋪面 `paved`（每筆是環的陣列，公尺，全區座標）與地標範圍 `places`，從 OSM 的面整理，依 ODbL 1.0 提供。
Paved plaza polygons and landmark areas taken from OSM, ODbL 1.0.

## 分塊欄位 / Chunk fields
| 欄 | 內容 | 來源 |
|---|---|---|
| b | 房子：[樣式, 高度 0.1m, 底部高 0.1m, 高度來源, 是否為頂棚, 顏色(-1 無), 騎樓邊, 環, 亂數種子, 編號（只有部分房子有，其餘為 0）, 建物種類（只有 OSM 寫明才有）] | 環與編號：OSM；樣式、騎樓：推測 |
| r | 道路中心線：[等級 0–5, 單行道, 車道數, 中文名, 英文名, 線, 左寬 0.1m[], 右寬 0.1m[]] | OSM；寬度部分由車道數推估並避開房子 |
| a | 柏油面環 | 由 r 計算 |
| k | 路緣線：[道路等級, 線] | 由 r 計算 |
| f | 步道：[鋪面, 寬 0.1m, 線]；鋪面 0 鋪磚 1 自行車道 2 柏油 3 紅土 4 碎石泥土 5 階梯 6 木棧 | OSM；沒寫鋪面時為推測 |
| g / w | 綠地 [種類, 環]／水面 [環] | OSM |
| d | 高架與天橋：[1=車行, 寬 0.1m, 高 0.1m, 線] | OSM；高度為推估 |
| t | 樹：[x, z, 種子, 樹種碼 0–19, 樹高 0.1m, 胸徑 cm]；高度與胸徑 0 代表沒有資料 | 臺北市公園處逐株資料；12 公尺內沒有逐株資料時用 OSM 的樹。落在推估路面上的樹往外移 3 公尺以內 |
| e | 捷運出口：[x, z, 編號] | OSM |
| s | 號誌：[x, z, 角度, 懸臂長 cm, 相位] | 位置 OSM；相位示意 |
| m / z / mt | 標線／斑馬線／機車停等區：[x, z, 角度, 長 cm, 寬 cm, …] | 斑馬線位置 OSM；其餘依常見規格推算 |
| l / sc / ps | 路燈／停放機車／機車格 | 示意（部分機車格為 OSM 機車停車場） |
| pr | 小物：[x, z, 角度, 種類] 0 公車站牌 1 變電箱 2 垃圾桶 3 盆栽 4 行人號誌 | 0 為 OSM；其餘示意 |

本資料檔經過挑選、簡化與推估，不是完整地圖，也不代表現場全貌。
These files have been selected, simplified and partly estimated. They are not a complete map and do not represent everything on site.

**高度來源代碼**：0 OSM 高度、1 由 OSM 樓層數換算、2 依鄰近房子推估。
