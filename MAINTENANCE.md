# 旅程網站維護

GitHub Pages 從 main 的根目錄發布。使用 HTTPS 或 localhost。無須編譯。修改前先抓取最新 main，僅提交需要的檔案，若 head 改變請先檢查差異。勿以舊版單檔首頁覆蓋整站。

| 分工 | 程式與資料 |
| --- | --- |
| ① 首頁及 A | index.html、assets/app.js、assets/italia.css、assets/maps.js、data/trip.enc、data/routes.enc、sw.js |
| ② B 城市 | assets/cities.js、data/cities/b1.enc 到 b9.enc，編號與網站相同 |
| ③ C 郵輪 | assets/ship.js、data/ship.enc，航程時間從 A 讀取 |
| ④ 票券 | data/transport.enc。days 每列依序為標題、城市字串、各事件。事件以 ~ 分隔時間、標題與補充。rail 是鐵路補充 HTML。調整事件順序時檢查 app.js 的 transport() 及 ship.js 的時間引用 |
| ⑤ D、F | assets/prep.js、data/checklist.enc、assets/guide.js、help.html。SOS 只放可公開的通用資料，兩處變更需一致。原待辦使用 voy27-序號，不要改舊順序，新增項目使用獨立 data-id |

## 私人資料

本庫公開。不要提交密碼、解密檔、票券圖、個人資料或完整訂位資訊。每個 enc 均為 base64(salt16 + iv12 + AES-GCM ciphertext with tag)，PBKDF2 SHA-256，600000 次，32 bytes key。網站從密碼解鎖各檔。tools/vault.py 需要 Python 3.10+ 及 cryptography，僅在可信任環境本機執行。使用既有密碼，輸入不回顯。解密暫存目錄應私有，且位於版本庫之外。

    python tools/vault.py open data/cities/b1.enc /private/temp/b1.json
    python tools/vault.py seal /private/temp/b1.json data/cities/b1.enc

修改前先驗證原檔，重新封裝後再解密比對。缺少解鎖資料時先整理內容，請使用者在可信環境協助，不要把密碼寫進程式、紀錄或公開 repo。

## 共用地點

旅程日索引從 0 開始。城市資料有 name、en、kind、intro、dates、places、plan。places 的 id 全站唯一，cat 可用景點、美食、甜點、素食、超市、購物、交通、港口、住宿。name 為地名，住宿用 hotels 陣列索引。xy 是 [緯度,經度]，未核實填 null。note 為介紹，photo 為有權使用的圖片路徑。plan 是以日索引字串為鍵、已確認地點 ID 陣列為值的物件。未確認景點僅放 places。A 會自動顯示 plan，並與 routes.stops 的固定交通點合併。若需在固定車次中間插入地點，與①協調調整 stops 順序。請勿引入未清理的第三方 HTML。

## 檢查

以本機 HTTP 測試正確及錯誤密碼、17 天日期與農曆、既有票券、A/B 跳轉、九座城市、地圖、待辦保存及 SOS。新增需離線的資源時同步更新 sw.js 的 files。底圖、外部連結及即時天氣需網路。Leaflet 1.9.4 授權見 vendor/LICENSE.txt，保留 OpenStreetMap 標示。發布後檢查 Pages 和資源載入。

## A-2 / B-3 共用資料試點（2027/01/31）

- 唯一資料來源：`data/cities/b3.enc`。原 B3 的景點、店家、美食及商品已從 cities.js 搬入該檔的 `places`；城市歷史、封面和一般交通說明仍使用原城市導覽資料。請勿在 cityAtlas/cityReader 再新增 B3 清單副本。
- `places[].id` 全站唯一，既有 `fort`、`civ`、`h2`、`port` 必須保留；新增 B3 項目使用 `b3-...`。實體地點有 `xy`、`query`、`address`（如有）；料理 `kind: "dish"`、商品 `kind: "product"` 不標地點，使用 `storeIds` 指向實體店家。尚無核實地址或座標時不要猜測；以空值並提供地圖搜尋。
- 圖像 `atlasPhoto` 含唯一 id、file（assets/city-photos 下的 WebP 檔名不含副檔名）、caption、source、author、license、rights。A/B 皆引用同一張圖，B 詳介與地圖 popup 保留署名。新增圖片需有使用權及來源；若要離線需加入 sw.js。
- `pilot.defaults[日索引]`：`planned` 是按順序的地點 ID 陣列，`wishes` 是 ID → sight/food/goods/backup，`times` 是 ID → HH:mm（建議時間）；本次只預設日索引 2。固定航班、車次、住宿及跨城交通仍由原 d.days / connections / stops 管理，不放入步行路線。
- `pilot.routes["起點ID|終點ID"]`：經步行路由服務取得的 meters、seconds、path（[lat,lon] 折線）。兩個方向分別計算。本次使用 Mapbox walking 查詢 5 個已有座標的遊覽／餐飲地點間 20 個方向。新增點或座標變更時需重查相連路段，未知路段不得畫直線冒充道路或顯示假距離。
- 共用互動程式 `assets/shared-plan.js`：B3 卡片依選取日期加入清單（不直接排路線）、收藏；A-2 勾選、分類、移除、排入／移出、排序、建議時間修改。A-2 使用已排入路線點，B-3 城市地圖顯示所有已定位實體地點。未查證地點仍在卡片／搜尋列表。
- 使用者收藏、願望清單與完成狀態以另一把 PBKDF2 衍生 AES-GCM key 加密後存在 localStorage `voy27-shared-plan-v1`；每次加密使用隨機 IV。僅同一瀏覽器記憶，非跨裝置同步；不提交至 GitHub。原 D Checklist 不受影響。已形成的本機使用者日期狀態優先於預設值，不要以新預設覆蓋使用者選擇。
- ② 城市研究視窗新增 B3 資料時僅改共用資料，新增 IDs、照片授權、地點／商品連結；需要新增或更新步行路線時與①協調。其他城市仍沿用既有模式，待試點確認再遷移。
