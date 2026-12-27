# pl-najem-ryczalt 專案規則

此為獨立的 GitHub Pages Web App。先讀全域指示指定的共用庫，或相鄰的 ../webapp-kit/AGENTS.md 及其共用章節。無法存取時，讀 [完整規則快照](docs/WEBAPP-RULES.md)。本專案的具體例外優先。用繁體中文溝通。

- 每次施工先依共用開工流程檢查規範更新。已登記時從共用庫執行 `node tools/audit.mjs changes pl-najem-ryczalt`，核對收件匣和適用範圍。再按固定順序查本專案的 `README.md`、`docs/HANDOFF.md`、`docs/KNOWLEDGE.md`（必先完整讀完第一層與第二層，絕不擅改真人原話與憲法）、`docs/RIGHTS.md` 和 Git 工作區；預設嚴格隔離不讀其他專案。
- App 交付內容修改後先核對 `origin/main`（已建倉後），預覽前執行 `node tools/prepare-preview.mjs` 編版並建置單檔，再跑 `node --test tools/verify.mjs`、`stability-lint.mjs --strict` 與 `stability-smoke.mjs`，確認離線檔與來源同步。

## 本專案特有需求（(A) 類硬法規地區限定）

- **地區分類**：**(A) 類硬法規／硬格式地區限定 App**，ISO 3166-1 alpha-2 `data-region="PL"`（Poland），適用波蘭私人房東強制平稅（Ryczałt 8.5% ≤ 100,000 PLN／夫妻合併申報 200,000 PLN，超額 12.5%，Art. 63 整數 PLN 進位）與法定押金（Kaucja：一般租約 12×／偶發租約 Najem okazjonalny 6×）檢核。
- **語系政策（R127 / Beta 期豁免）**：`v001 · Beta` 期僅提供雙語 `[pl, en]`（首選不支援一律回退 `en`），且 `#language` 強制收折於「？」說明彈窗頂端，維持 `<header>` 單行 ≤ 56px。摘除 `Beta` 轉正式版前須依 `languages.md` 補齊全 18 語 UI。
- **分享按鈕位置（R053）**：本工具屬純個人／家庭試算工具，`#shareBtn`（`data-role="share"`）放置於「？」說明彈窗頂端，主頁僅留複製與列印以守住極簡。
- **法規年度追蹤（R130）**：`calc.js` 導出 `LAW_META`（`region: 'PL'`, `taxYear: '2025-2026'`, `effectiveFrom: '2023-07-01'`, `reviewDue: '2027-01-01'`）與 `isLawReviewDue()`；逾期時顯示低調黃色警示條 `#lawExpiryBanner` 但維持開放試算。
- **公開清單與 18 語名稱**：`tools/directory-names.json` 維持全 18 語系在地名稱並註明適用波蘭，於公開清單標記 `data-region="PL"`。
