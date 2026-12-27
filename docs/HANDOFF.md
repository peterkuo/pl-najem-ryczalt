# pl-najem-ryczalt 接手紀錄

## 基本識別與地區歸類

- **專案 Slug**：`pl-najem-ryczalt`
- **顯示名稱**：PL Rental Ryczałt 8.5%（中文：波蘭房東租金平稅 Ryczałt）
- **地區分類**：**(A) 類硬法規／硬格式地區限定**，`data-region="PL"`（Poland）
- **當前版本**：`v001 · Beta`（`version.js` 為 `v001`）
- **支援語系**：雙語 `[pl, en]`（Beta 期豁免；`#language` 與依 R053 放置之 `#shareBtn` 均收折於「？」彈窗頂端，首選不支援回退 `en`）
- **發布狀態**：**已完成本機初始化提交（`main`）與 Local 清單登記，待 GH 發布員統一建倉、推送、啟用 Pages 與投遞 `directory-queue`**（嚴禁個別對話搶跑 `gh repo create`）。

## 2026-12-28 出廠驗證與評審團 2.1 紀錄

- **`node tools/prepare-preview.mjs`**：`Preview v001`（已產製 `offline.html` 與自訂屋頂＋% 帳本圖示 `icons/app-{180,192,512}.png`）。
- **`node --test tools/verify.mjs`**：**20 / 20 通過**（含 `LAW_META`、`isLawReviewDue()`、8.5%/12.5% 100k/200k 級距、水電費排除/全包、一般 12×/偶發 6× 押金上限、Art. 63 累計整數元零尾差月/季排程、`Date.UTC()` 跨年與月底夾緊繳款日、中英千分位解析、`#shareBtn` 位於彈窗、`directory-names.json` 18 語驗證、離線白名單、SW 快取與無孤兒控件）。
- **`stability-lint.mjs . --strict`**：**0 error(s), 0 warn(s)**。
- **`stability-smoke.mjs .`**：**8 / 8 gates PASS**（桌機 `1280×800` `shRatio=1.00`、手機 `390×844` Inputs `shRatio=1.21` / Tax & Kaucja `shRatio=1.19`、`<header>` `44px`、無水平溢位、毀損儲存自癒、`file://offline.html` 零錯誤）。
- **獨立唯讀評審團 2.1 分數**：**`94 / 100`（零 P0 / 零 P1，R105/R161、R110、R099、R053、R127、R130/LAW_META、R170、R203 八項底線全綠放行）**；並已採納其全部 3 項低風險 P2 微打磨建議（列印前後統一保護 `#scheduleDetails` 展開與還原狀態、`@media print` 改對子區塊設 `break-inside: avoid` 避免展開排程時整卡被推至第 2 頁、月租歸零時押金倍數改顯示 `—` 並微調 `heroSub` 明示每月依 Art. 63 以整數 zł 繳納），修後重跑硬防線全過。

## 18 語系一句話自然簡介草稿（R040，供公開清單與 GH 發布員／公關使用）

- `en`: Calculate Poland private rental Ryczałt tax (8.5% up to 100k / 200k PLN spouses, 12.5% above) and statutory kaucja deposit limits offline. (Poland only)
- `zh-TW`: 離線試算波蘭私人房租強制平稅 Ryczałt（8.5% 至年收 10 萬／夫妻 20 萬 PLN、超額 12.5%）與法定押金 Kaucja 上限。（僅適用波蘭）
- `zh-CN`: 离线试算波兰私人房租强制平税 Ryczałt（8.5% 至年收 10 万／夫妻 20 万 PLN、超额 12.5%）与法定押金 Kaucja 上限。（仅适用波兰）
- `ja`: ポーランド個人家賃の定率課税 Ryczałt（年10万/夫婦20万PLNまで8.5%、超過12.5%）と法定敷金（Kaucja）上限をオフライン試算。（ポーランド限定）
- `ko`: 폴란드 개인 임대료 Ryczałt 세금(연 10만/부부 20만 PLN까지 8.5%, 초과 12.5%)과 법정 보증금(Kaucja) 상한을 오프라인 계산합니다.(폴란드 전용)
- `es`: Calcula sin conexión el impuesto Ryczałt al alquiler privado en Polonia (8,5% hasta 100 mil/200 mil PLN, 12,5% exceso) y el tope legal de fianza Kaucja. (Solo Polonia)
- `pt`: Calcule offline o imposto Ryczałt de aluguel privado na Polônia (8,5% até 100 mil/200 mil PLN, 12,5% acima) e o limite legal da caução Kaucja. (Somente Polônia)
- `fr`: Calculez hors ligne l'impôt locatif Ryczałt en Pologne (8,5 % jusqu'à 100 k/200 k PLN, 12,5 % au-delà) et le plafond légal de caution Kaucja. (Pologne uniquement)
- `de`: Polnische private Mietsteuer Ryczałt (8,5 % bis 100 Tsd./200 Tsd. PLN, darüber 12,5 %) und gesetzliche Kautionsgrenzen (Kaucja) offline berechnen. (Nur Polen)
- `it`: Calcola offline l'imposta Ryczałt sugli affitti privati in Polonia (8,5% fino a 100k/200k PLN, 12,5% oltre) e il limite legale della cauzione Kaucja. (Solo Polonia)
- `ru`: Офлайн-расчёт налога Ryczałt с частной аренды в Польше (8,5% до 100 тыс./200 тыс. PLN, 12,5% свыше) и лимита залога Kaucja. (Только Польша)
- `tr`: Polonya özel kira Ryczałt vergisini (100 bin/eşler 200 bin PLN'ye kadar %8,5, üstü %12,5) ve yasal Kaucja depozito sınırını çevrimdışı hesaplayın. (Yalnızca Polonya)
- `ar`: احسب دون اتصال ضريبة الإيجار الخاص Ryczałt في بولندا (8.5% حتى 100 ألف/200 ألف زلوتي، و12.5% لما زاد) والحد القانوني للتأمين Kaucja. (لبولندا فقط)
- `hi`: पोलैंड में निजी किराये पर Ryczałt कर (100k/पति-पत्नी 200k PLN तक 8.5%, ऊपर 12.5%) और वैधानिक Kaucja जमा सीमा की ऑफ़लाइन गणना करें। (केवल पोलैंड)
- `bn`: পোল্যান্ডে ব্যক্তিগত ভাড়ার Ryczałt কর (১০০k/দম্পতি ২০০k PLN পর্যন্ত ৮.৫%, বেশি হলে ১২.৫%) ও আইনি Kaucja জামানত সীমা অফলাইনে হিসাব করুন। (শুধুমাত্র পোল্যান্ড)
- `id`: Hitung offline pajak sewa pribadi Ryczałt Polandia (8,5% hingga 100 rb/200 rb PLN, di atasnya 12,5%) dan batas resmi deposit Kaucja. (Khusus Polandia)
- `vi`: Tính ngoại tuyến thuế cho thuê nhà Ryczałt tại Ba Lan (8,5% đến 100k/200k PLN, vượt mức 12,5%) và trần tiền cọc Kaucja theo luật. (Chỉ dành cho Ba Lan)
- `th`: คำนวณภาษีค่าเช่าส่วนบุคคล Ryczałt ในโปแลนด์ (8.5% ไม่เกิน 100k/200k PLN, ส่วนเกิน 12.5%) และเพดานเงินประกัน Kaucja แบบออฟไลน์ (เฉพาะโปแลนด์)

## 待辦與轉正式版前提

- **GH 發布員接手**：單線執行 `gh repo create`、推送 `main`、啟用 GitHub Pages、並於 `directory-queue` 登記 `data-region="PL"`。
- **未來轉正式版（摘除 `Beta`）**：補齊全 18 語 UI（`locales.js`）並依 `PERSONA-QA.md` 完成假人實測。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-27T16:52:44.460Z
- **GitHub 儲存庫**：https://github.com/peterkuo/pl-najem-ryczalt（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/pl-najem-ryczalt/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs pl-najem-ryczalt --sync --queue` 投遞至 `webApps` 待合批收錄。
