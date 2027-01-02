# Google Scholar 新分頁儀表板 (beta v1.3)

每次打開瀏覽器新分頁，原本想偷懶逛個網拍或看個廢片，卻突然被自己的 Google Scholar 引用數「溫柔提醒」——沒錯，這就是一款專為研究者打造的**自我督促用新分頁儀表板**！

看著「今日 +1」的綠色小徽章確實很療癒，這些數字可以拿來激勵自己、追蹤研究軌跡，但也請**切莫被數字綁架**。如同社會學家 William Bruce Cameron 所說：

---

<div align="center">

**「並非所有能被數出來的東西都算數，也並非所有算數的東西都能被數出來。」**  
*"Not everything that can be counted counts, and not everything that counts can be counted."*  
<sub>—— William Bruce Cameron, <i>Informal Sociology</i> (1963)</sub>

</div>

---

指標只是過程中的風景，不是人生的成績單。期許我們都能在追求學術的路上，成為更健康、更好的人，用更長的時間，為這個世界做出不同且有意義的貢獻。

## ✨ 主要功能

* **深色／淺色主題自由切換（beta v1.3 新增）**：搜尋列最右側內建主題切換開關（`☀️ 淺色` / `🌙 深色`），完整適配三欄卡片、徽章、表單與 SVG 雙軸趨勢圖，並自動記憶偏好配色（重新開啟新分頁不閃白）。
* **今日新增引用明細區塊（beta v1.3 新增）**：每日自動比對各篇論文的引用基準值；只要今天有論文獲得新引用，便會於底部天氣列下方自動展開「🎉 今日新增引用」區塊，條列是哪一篇自己的論文被引用，並自動抓取最新引用者的**篇名、作者名、所屬單位（若第一作者具公開 Scholar 個人頁）與發表／刊登出處**，同時附上直達 Google Scholar 最新引用頁面的連結。
* **三欄單屏版面設計**：頂部配置 Google 搜尋列（右側標示 `beta v1.3` 與主題開關），中段為「左側研討會倒數 ＋ 中央 Scholar 儀表板 ＋ 右側共同作者」三欄式結構，左右側欄鎖定與中央卡片切齊、內部獨立捲動。
* **核心學術指標與今日新增追蹤**：即時顯示總引用次數、h-index、i10-index 與總發表篇數，並同步對照近 5 年數據；自動記錄每日基準值，數值變動時以醒目徽章標示「今日 +N」。
* **完整歷年雙軸趨勢圖**：結合藍色引用次數直方圖與發表篇數折線圖，自動補齊完整歷史年份（預設捲動至最右側最新年份），滑鼠移過長條或折線即可切換上層數字。
* **左側研討會多 Program 截稿倒數**：
  * 支援每場研討會獨立設定多個 Program 投稿截止日期與開幕日（`Conference Date`），相容 `YYYY-MM-DD`、`YYYY/MM/DD` 與 `"TBA"`，依最快到期日自動排序與顏色分級。
  * **預設全面收合**：僅顯示最快到期的單一 Program；**點擊整張研討會卡片區塊**即可展開／收合細部 Program，日期顯示統一採用 `/` 分隔格式。
  * **JSON 批次匯入與一鍵複製 AI 格式**：支援「📋 複製 AI 格式」、「↺ 載入預設」、「📂 讀檔」與「⬇ 匯出」，並完整保留單筆新增、網址自動抓取與個別編輯（`✎`）功能。
* **三欄下方當地天氣橫幅**：串接全球免 API Key 的 **Open-Meteo**，並排顯示**今日與明日（含日期與星期）**的天氣圖示、整天氣溫區間、整天溫差（`≥ 8°C` 提醒）、體感溫度區間與最高降雨機率（`≥ 50%` 提醒），支援全球城市搜尋與自動定位。
* **右側共同作者面板**：自動列出 Google Scholar 公開共同作者，點擊即可直接切換中央主面板檢視對方的指標與趨勢圖，並支援一鍵返回主學者。
* **隱私與安全**：採用 Manifest V3 架構，僅申請最小必要權限（`scholar.google.com`、`api.open-meteo.com`、`geocoding-api.open-meteo.com`，研討會網址抓取採動態 `optional_host_permissions`），背景抓取一律不夾帶 Cookie（`credentials: "omit"`）。

## 🚀 安裝與使用方式

1. 下載本專案最新版本的壓縮檔（`beta v1.3`）並解壓縮至本機資料夾。
2. 開啟 Chrome 瀏覽器，在網址列輸入 `chrome://extensions/` 並開啟右上角的 **「開發人員模式」**。
3. 點擊左上角 **「載入未封裝項目」**，選擇解壓縮後的 `scholar-newtab` 資料夾。
4. 開啟新分頁即可看到儀表板：
   * 點擊頂部搜尋列最右側的 **主題切換開關** 可在淺色與深色配色間即時切換並自動記憶。
   * 點擊中央右上角 **「⚙ 設定」**，貼上你的 Google Scholar 個人主頁網址或 User ID 並儲存。
   * 點擊左側 **「JSON」** 可一鍵複製 AI 提示詞格式、載入預設清單或匯入自訂的 `.json` 設定檔。
   * 點擊下方天氣列左側 **「📍 地點 ▾」** 可搜尋城市或使用自動定位。

## 📋 研討會 JSON 格式範例

```json
[
  {
    "name": "IEEE ISMAR 2027",
    "url": "https://www.ieeeismar.net/2027/",
    "programs": [
      { "label": "Abstract (Tentative)", "deadline": "2027-03-08" },
      { "label": "Full Papers (Tentative)", "deadline": "2027-03-15" },
      { "label": "Workshops & Tutorials", "deadline": "TBA" },
      { "label": "Posters & Demos", "deadline": "TBA" },
      { "label": "Conference Date", "deadline": "2027-10-11" }
    ]
  }
]
```

## 📁 檔案結構

```text
scholar-newtab/
├── manifest.json             # Chrome 擴充功能設定檔 (Manifest V3, beta v1.3)
├── background.js             # 背景排程、Scholar 論文/引用明細解析與 Open-Meteo 天氣抓取
├── newtab.html               # 新分頁三欄儀表板、天氣列與今日新增引用結構
├── newtab.css                # 淺色／深色雙主題樣式、卡片與天氣橫幅視覺設定
├── newtab.js                 # 主題切換、圖表繪製、研討會 JSON 管理、天氣與引用明細渲染
├── conferences-default.json  # 預設 2027 研討會多 Program JSON 設定檔
└── README.md                 # 專案說明文件
```

## 💬 回饋與貢獻

這是一個持續進化中的小工具，非常歡迎大家提出各種不同的功能建議或使用心得！如果你覺得這個儀表板對你有幫助，也歡迎順手點個 **Star ⭐** 支持一下，或者自由 **Fork** 出去改造成專屬於你自己的不同版本！:)

## ⚠️ 免責聲明

* 本擴充功能僅供個人學術研究追蹤與日常便利使用，與 Google、Google Scholar、各研討會主辦單位及 Open-Meteo 無任何官方隸屬關係。
* Google Scholar 指標與引用來源明細係直接解析公開頁面；若短時間內頻繁重新整理，可能觸發 Google 的流量限制或驗證碼機制（HTTP 429）。此外，Google Scholar 引用列表頁本身不顯示作者單位，僅於引用論文第一作者具公開 Scholar 個人頁時可自動補齊單位。
* 內建與 AI 匯入之研討會截稿日期僅供參考，實際投稿時間與規範請務必以各研討會官方網站最新公告為準。
* 天氣預報資料由 [Open-Meteo](https://open-meteo.com/)（CC BY 4.0）提供，數值預報可能與在地即時天氣存在誤差，外出請仍視實際天候調整。
* 本專案按「現狀（AS-IS）」提供，不附帶任何明示或默示之擔保；使用本擴充功能所產生之任何風險，請由使用者自行承擔。
