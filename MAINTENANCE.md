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
