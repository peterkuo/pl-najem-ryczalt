'use strict';

const el = id => document.getElementById(id);
const langStorageKey = 'pl-najem-ryczalt.language';
const stateStorageKey = 'pl-najem-ryczalt.state';
const language = el('language');
const dialog = document.querySelector('dialog');
const toast = el('toast');
const toastText = el('toastText');
const undoBtn = el('undoBtn');

let toastTimer = 0;
let undoHandler = null;

function hideToast() {
  clearTimeout(toastTimer);
  undoHandler = null;
  if (!toast) return;
  toast.classList.remove('show', 'has-action');
  if (undoBtn) undoBtn.hidden = true;
  if (typeof toast.hidePopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
  }
}

function showToast(message, durationMs = 1900, onUndo = null) {
  if (!toast || !toastText) return;
  clearTimeout(toastTimer);
  toastText.textContent = String(message ?? '');
  undoHandler = typeof onUndo === 'function' ? onUndo : null;
  if (undoBtn) undoBtn.hidden = !undoHandler;
  toast.classList.toggle('has-action', Boolean(undoHandler));
  if (typeof toast.showPopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    try { toast.showPopover(); } catch {}
  }
  toast.classList.add('show');
  toastTimer = setTimeout(hideToast, undoHandler ? 4200 : durationMs);
}

if (undoBtn) {
  undoBtn.onclick = () => {
    const fn = undoHandler;
    hideToast();
    if (fn) fn();
  };
}

function setFormattedStrong(node, text) {
  node.textContent = '';
  const parts = String(text ?? '').split(/(<strong>[\s\S]*?<\/strong>)/g);
  for (const part of parts) {
    if (part.startsWith('<strong>') && part.endsWith('</strong>')) {
      const strong = document.createElement('strong');
      strong.textContent = part.slice(8, -9);
      node.append(strong);
    } else if (part) {
      node.append(document.createTextNode(part));
    }
  }
}

let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(langStorageKey)); } catch {}
if (el('version')) el('version').textContent = RELEASE;
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

function currentLang() {
  return choice || detectLanguage(navigator.languages, navigator.language);
}

function loadInitialState() {
  const fromHash = decodeShareHash(location.hash);
  if (fromHash) return fromHash;
  try {
    const raw = localStorage.getItem(stateStorageKey);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') return normalizeConfig(parsed);
    }
  } catch {}
  return normalizeConfig({});
}

let state = loadInitialState();

function persistState() {
  try {
    localStorage.setItem(stateStorageKey, JSON.stringify(state));
  } catch {}
}

function formatPln(grosze, lang = currentLang()) {
  const val = grosze / 100;
  const loc = lang === 'pl' ? 'pl-PL' : 'en-GB';
  try {
    return new Intl.NumberFormat(loc, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(val) + ' zł';
  } catch {
    return val.toFixed(2) + ' zł';
  }
}

function formatPlnCompact(grosze, lang = currentLang()) {
  const val = grosze / 100;
  const hasDec = grosze % 100 !== 0;
  const loc = lang === 'pl' ? 'pl-PL' : 'en-GB';
  try {
    return new Intl.NumberFormat(loc, {
      minimumFractionDigits: hasDec ? 2 : 0,
      maximumFractionDigits: 2
    }).format(val) + ' zł';
  } catch {
    return (hasDec ? val.toFixed(2) : String(Math.round(val))) + ' zł';
  }
}

function formatPct(pct, lang = currentLang()) {
  const loc = lang === 'pl' ? 'pl-PL' : 'en-GB';
  try {
    return new Intl.NumberFormat(loc, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(pct);
  } catch {
    return pct.toFixed(2);
  }
}

function formatInputMoney(grosze) {
  return grosze % 100 === 0 ? String(Math.round(grosze / 100)) : (grosze / 100).toFixed(2);
}

function makeBreakdownRow(labelText, baseText, rateText, taxText) {
  const tr = document.createElement('tr');
  const th = document.createElement('th');
  th.textContent = labelText;
  const tdBase = document.createElement('td');
  tdBase.className = 'num';
  tdBase.dir = 'ltr';
  tdBase.textContent = baseText;
  const tdRate = document.createElement('td');
  tdRate.className = 'num';
  tdRate.dir = 'ltr';
  tdRate.textContent = rateText;
  const tdTax = document.createElement('td');
  tdTax.className = 'num';
  tdTax.dir = 'ltr';
  tdTax.textContent = taxText;
  tr.append(th, tdBase, tdRate, tdTax);
  return tr;
}

function makeScheduleRow(row, lang) {
  const tr = document.createElement('tr');
  const th = document.createElement('th');
  th.textContent = row.label;
  const tdRev = document.createElement('td');
  tdRev.className = 'num';
  tdRev.dir = 'ltr';
  tdRev.textContent = formatPlnCompact(row.revenueGrosze, lang);
  const tdRate = document.createElement('td');
  tdRate.className = 'num';
  tdRate.dir = 'ltr';
  tdRate.textContent = row.bracketTag;
  const tdTax = document.createElement('td');
  tdTax.className = 'num';
  tdTax.dir = 'ltr';
  tdTax.textContent = formatPlnCompact(row.taxGrosze, lang);
  const tdDue = document.createElement('td');
  tdDue.className = 'num';
  tdDue.dir = 'ltr';
  tdDue.textContent = row.dueDateIso;
  tr.append(th, tdRev, tdRate, tdTax, tdDue);
  return tr;
}

function render() {
  const lang = currentLang();
  const t = messages[lang];
  const res = evaluateRental(state);
  const c = res.config;

  // Law expiry check (R130)
  const expiryBanner = el('lawExpiryBanner');
  if (expiryBanner) expiryBanner.hidden = !isLawReviewDue();

  // Sync input controls without overwriting focused input
  const rentInput = el('rentInput');
  if (rentInput && document.activeElement !== rentInput) {
    rentInput.value = formatInputMoney(c.monthlyRentGrosze);
  }
  for (const btn of document.querySelectorAll('.preset-btn')) {
    const presetVal = Number(btn.dataset.preset) * 100;
    btn.setAttribute('aria-pressed', String(c.monthlyRentGrosze === presetVal));
  }

  el('modeIndBtn').setAttribute('aria-pressed', String(!c.spousesJoint));
  el('modeSpouseBtn').setAttribute('aria-pressed', String(c.spousesJoint));

  const utilInput = el('utilitiesInput');
  if (utilInput && document.activeElement !== utilInput) {
    utilInput.value = formatInputMoney(c.monthlyUtilitiesGrosze);
  }
  el('utilExclBtn').setAttribute('aria-pressed', String(c.utilitiesExcluded));
  el('utilInclBtn').setAttribute('aria-pressed', String(!c.utilitiesExcluded));

  el('leaseStdBtn').setAttribute('aria-pressed', String(!c.occasionalLease));
  el('leaseOccBtn').setAttribute('aria-pressed', String(c.occasionalLease));

  const kaucjaInput = el('kaucjaInput');
  if (kaucjaInput && document.activeElement !== kaucjaInput) {
    kaucjaInput.value = formatInputMoney(c.kaucjaGrosze);
  }
  el('kaucjaMaxHint').textContent = t.kaucjaMaxHint
    .replace('{max}', formatPlnCompact(res.kaucja.maxKaucjaGrosze, lang))
    .replace('{mult}', String(res.kaucja.multCap));

  const monthsInput = el('monthsInput');
  if (monthsInput && document.activeElement !== monthsInput) monthsInput.value = String(c.months);
  el('taxYearSelect').value = String(c.taxYear);
  const priorInput = el('priorYtdInput');
  if (priorInput && document.activeElement !== priorInput) {
    priorInput.value = formatInputMoney(c.priorYtdGrosze);
  }
  el('freqMonthlyBtn').setAttribute('aria-pressed', String(!c.quarterly));
  el('freqQuarterlyBtn').setAttribute('aria-pressed', String(c.quarterly));

  // Status badge
  let badgeText;
  let badgeClass = 'is-exempt';
  if (res.base125Grosze === 0) {
    badgeText = t.status85.replace('{left}', formatPlnCompact(res.headroomGrosze, lang));
    badgeClass = 'is-exempt';
  } else if (res.base85Grosze > 0) {
    badgeText = t.statusSplit.replace('{month}', String(res.crossesThresholdMonth ?? 1));
    badgeClass = 'is-warn';
  } else {
    badgeText = t.statusAll125;
    badgeClass = 'is-warn';
  }

  for (const pill of [el('statusBadge'), el('msStatusPill')]) {
    pill.textContent = badgeText;
    pill.classList.remove('is-exempt', 'is-warn', 'is-danger');
    pill.classList.add(badgeClass);
  }

  // Hero & mobile summary
  const taxFormatted = formatPln(res.annualTaxRoundedGrosze, lang);
  const effPctStr = formatPct(res.effectiveRatePct, lang);
  const avgMonthlyTax = c.months > 0 ? Math.round(res.annualTaxRoundedGrosze / c.months) : 0;

  el('heroTotal').textContent = taxFormatted;
  el('heroEffRate').textContent = t.heroEffRate.replace('{pct}', effPctStr);
  el('heroSub').textContent = t.heroSub
    .replace('{net}', formatPln(res.netAnnualAfterTaxGrosze, lang))
    .replace('{monthly}', formatPlnCompact(avgMonthlyTax, lang));

  el('msTotal').textContent = taxFormatted;
  el('msEffRate').textContent = effPctStr + '%';
  el('msTax85').textContent = formatPlnCompact(res.rawTax85Grosze, lang);
  el('msTax125').textContent = formatPlnCompact(res.rawTax125Grosze, lang);
  el('msKaucja').textContent = res.kaucja.withinCap
    ? t.kaucjaOkShort.replace('{max}', formatPlnCompact(res.kaucja.maxKaucjaGrosze, lang))
    : t.kaucjaOverShort.replace('{over}', formatPlnCompact(res.kaucja.excessGrosze, lang));

  el('tileTax85Val').textContent = formatPln(res.rawTax85Grosze, lang);
  el('tileTax125Val').textContent = formatPln(res.rawTax125Grosze, lang);
  el('tileKaucjaVal').textContent = res.kaucja.withinCap
    ? t.kaucjaOkShort.replace('{max}', formatPlnCompact(res.kaucja.maxKaucjaGrosze, lang))
    : t.kaucjaOverShort.replace('{over}', formatPlnCompact(res.kaucja.excessGrosze, lang));
  el('tileKaucjaCard').classList.toggle('is-danger', !res.kaucja.withinCap);

  // Print header meta
  const modeStr = c.spousesJoint ? t.modeSpouseBtn : t.modeIndBtn;
  const leaseStr = c.occasionalLease ? t.leaseOccBtn : t.leaseStdBtn;
  el('printHeaderMeta').textContent = t.printHeaderMeta
    .replace('{year}', String(c.taxYear))
    .replace('{rent}', formatPlnCompact(c.monthlyRentGrosze, lang))
    .replace('{months}', String(c.months))
    .replace('{mode}', modeStr)
    .replace('{lease}', leaseStr);

  // Breakdown table
  const tbody = el('breakdownBody');
  tbody.textContent = '';
  const limitLabel = formatPlnCompact(res.thresholdGrosze, lang);
  tbody.append(makeBreakdownRow(
    t.rowBase85.replace('{limit}', limitLabel),
    formatPln(res.base85Grosze, lang),
    '8.5%',
    formatPln(res.rawTax85Grosze, lang)
  ));
  if (res.base125Grosze > 0) {
    tbody.append(makeBreakdownRow(
      t.rowBase125.replace('{limit}', limitLabel),
      formatPln(res.base125Grosze, lang),
      '12.5%',
      formatPln(res.rawTax125Grosze, lang)
    ));
  }
  if (res.annualExcludedUtilitiesGrosze > 0) {
    tbody.append(makeBreakdownRow(
      t.rowUtilExcl,
      formatPln(res.annualExcludedUtilitiesGrosze, lang),
      '0%',
      formatPln(0, lang)
    ));
  }

  el('footBase').textContent = formatPln(res.annualTaxableGrosze, lang);
  el('footRate').textContent = effPctStr + '%';
  el('footTax').textContent = taxFormatted;
  el('footNet').textContent = formatPln(res.netAnnualAfterTaxGrosze, lang);

  // Kaucja statutory guard box
  const multFormatted = c.monthlyRentGrosze > 0
    ? `${Math.round(res.kaucja.multipleOfRent * 10) / 10}×`
    : '—';
  el('kaucjaProposedLabel').textContent = t.kaucjaBoxProposed.replace('{mult}', multFormatted);
  el('kaucjaProposedVal').textContent = formatPln(res.kaucja.kaucjaGrosze, lang);
  el('kaucjaCapLabel').textContent = t.kaucjaBoxCap.replace('{capMult}', String(res.kaucja.multCap));
  el('kaucjaCapVal').textContent = formatPln(res.kaucja.maxKaucjaGrosze, lang);
  const kPill = el('kaucjaStatusPill');
  kPill.classList.remove('is-exempt', 'is-danger');
  if (res.kaucja.withinCap) {
    kPill.textContent = t.kaucjaBoxStatusOk;
    kPill.classList.add('is-exempt');
  } else {
    kPill.textContent = t.kaucjaBoxStatusOver.replace('{over}', formatPlnCompact(res.kaucja.excessGrosze, lang));
    kPill.classList.add('is-danger');
  }
  el('kaucjaBox').classList.toggle('is-danger', !res.kaucja.withinCap);

  // 100k vs 200k Comparison box
  const cmpInd = evaluateRental({ ...c, spousesJoint: false });
  const cmpSp = evaluateRental({ ...c, spousesJoint: true });
  el('cmpIndVal').textContent = formatPln(cmpInd.annualTaxRoundedGrosze, lang);
  el('cmpSpouseVal').textContent = formatPln(cmpSp.annualTaxRoundedGrosze, lang);
  el('cmpSaveVal').textContent = formatPln(Math.max(0, cmpInd.annualTaxRoundedGrosze - cmpSp.annualTaxRoundedGrosze), lang);

  // Schedule table
  el('scheduleSummary').textContent = t.scheduleSummary.replace('{count}', String(res.scheduleRows.length));
  const schedBody = el('scheduleBody');
  schedBody.textContent = '';
  for (const row of res.scheduleRows) {
    schedBody.append(makeScheduleRow(row, lang));
  }
}

function translate() {
  const code = currentLang();
  const t = messages[code];
  document.documentElement.lang = code;
  document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';
  for (const id of ['language', 'help', 'close']) {
    if (el(id)) el(id).setAttribute('aria-label', t[id]);
  }
  for (const node of document.querySelectorAll('[data-text]')) {
    const key = node.dataset.text;
    if (t[key] !== undefined) node.textContent = t[key];
  }
  for (const node of document.querySelectorAll('[data-text-html]')) {
    const key = node.dataset.textHtml;
    if (t[key] !== undefined) setFormattedStrong(node, t[key]);
  }
  const moreApps = el('moreApps');
  if (moreApps) moreApps.setAttribute('aria-label', t.moreAppsAria);
  const fb = el('feedback');
  if (fb) {
    const ver = typeof RELEASE === 'string' ? RELEASE : '';
    const params = new URLSearchParams({ app: 'pl-najem-ryczalt', v: ver, lang: code });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }
  render();
}

language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(langStorageKey, choice);
    else localStorage.removeItem(langStorageKey);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
};

window.addEventListener('languagechange', () => {
  if (!choice) translate();
});

el('help').onclick = () => dialog.showModal();

// Mobile 2-tab switching
function setActiveTab(tab) {
  const isCalc = tab === 'calc';
  el('tabCalc').setAttribute('aria-selected', String(isCalc));
  el('tabBreakdown').setAttribute('aria-selected', String(!isCalc));
  el('panelCalc').classList.toggle('is-active', isCalc);
  el('panelBreakdown').classList.toggle('is-active', !isCalc);
}

el('tabCalc').onclick = () => setActiveTab('calc');
el('tabBreakdown').onclick = () => setActiveTab('breakdown');

function updateState(patch) {
  state = normalizeConfig({ ...state, ...patch });
  persistState();
  render();
}

el('rentInput').oninput = e => {
  const g = parseMoneyToGrosze(e.target.value, 0);
  updateState({ monthlyRentGrosze: g });
};
el('rentInput').onblur = () => render();

for (const btn of document.querySelectorAll('.preset-btn')) {
  btn.onclick = () => {
    const pln = Number(btn.dataset.preset);
    el('rentInput').value = String(pln);
    updateState({ monthlyRentGrosze: pln * 100 });
  };
}

el('modeIndBtn').onclick = () => updateState({ spousesJoint: false });
el('modeSpouseBtn').onclick = () => updateState({ spousesJoint: true });

el('utilitiesInput').oninput = e => {
  const g = parseMoneyToGrosze(e.target.value, 0);
  updateState({ monthlyUtilitiesGrosze: g });
};
el('utilitiesInput').onblur = () => render();

el('utilExclBtn').onclick = () => updateState({ utilitiesExcluded: true });
el('utilInclBtn').onclick = () => updateState({ utilitiesExcluded: false });

el('leaseStdBtn').onclick = () => updateState({ occasionalLease: false });
el('leaseOccBtn').onclick = () => updateState({ occasionalLease: true });

el('kaucjaInput').oninput = e => {
  const g = parseMoneyToGrosze(e.target.value, 0);
  updateState({ kaucjaGrosze: g });
};
el('kaucjaInput').onblur = () => render();

el('monthsInput').oninput = e => {
  const n = Number(e.target.value);
  if (e.target.value.trim() !== '' && Number.isFinite(n)) updateState({ months: n });
};
el('monthsInput').onblur = () => render();

el('taxYearSelect').onchange = e => updateState({ taxYear: Number(e.target.value) });

el('priorYtdInput').oninput = e => {
  const g = parseMoneyToGrosze(e.target.value, 0);
  updateState({ priorYtdGrosze: g });
};
el('priorYtdInput').onblur = () => render();

el('freqMonthlyBtn').onclick = () => updateState({ quarterly: false });
el('freqQuarterlyBtn').onclick = () => updateState({ quarterly: true });

function syncDirectInputsFromState() {
  el('rentInput').value = formatInputMoney(state.monthlyRentGrosze);
  el('utilitiesInput').value = formatInputMoney(state.monthlyUtilitiesGrosze);
  el('kaucjaInput').value = formatInputMoney(state.kaucjaGrosze);
  el('monthsInput').value = String(state.months);
  el('priorYtdInput').value = formatInputMoney(state.priorYtdGrosze);
}

el('loadSampleBtn').onclick = () => {
  const prev = { ...state };
  const t = messages[currentLang()];
  state = normalizeConfig({
    monthlyRentPln: 9000,
    monthlyUtilitiesPln: 950,
    utilitiesExcluded: true,
    spousesJoint: false,
    occasionalLease: false,
    kaucjaPln: 18000,
    months: 12,
    taxYear: 2026,
    priorYtdPln: 0,
    quarterly: false
  });
  syncDirectInputsFromState();
  persistState();
  render();
  showToast(t.toastSample, 4200, () => {
    state = prev;
    syncDirectInputsFromState();
    persistState();
    render();
    showToast(messages[currentLang()].toastRestored);
  });
};

el('resetBtn').onclick = () => {
  const prev = { ...state };
  const t = messages[currentLang()];
  state = normalizeConfig({});
  syncDirectInputsFromState();
  persistState();
  render();
  showToast(t.toastReset, 4200, () => {
    state = prev;
    syncDirectInputsFromState();
    persistState();
    render();
    showToast(messages[currentLang()].toastRestored);
  });
};

function buildPlainSummary() {
  const lang = currentLang();
  const t = messages[lang];
  const res = evaluateRental(state);
  const c = res.config;
  const modeStr = c.spousesJoint ? t.modeSpouseBtn : t.modeIndBtn;
  const leaseStr = c.occasionalLease ? t.leaseOccBtn : t.leaseStdBtn;
  const kaucjaStatus = res.kaucja.withinCap
    ? t.kaucjaBoxStatusOk
    : t.kaucjaBoxStatusOver.replace('{over}', formatPlnCompact(res.kaucja.excessGrosze, lang));
  return [
    `${t.appTitle} (${t.regionBadge})`,
    `${t.rentLabel}: ${formatPln(c.monthlyRentGrosze, lang)} × ${c.months} | ${modeStr} | ${leaseStr}`,
    `- ${t.tileTax85}: ${formatPln(res.rawTax85Grosze, lang)}`,
    `- ${t.tileTax125}: ${formatPln(res.rawTax125Grosze, lang)}`,
    `${t.rowTotalTax}: ${formatPln(res.annualTaxRoundedGrosze, lang)} (${formatPct(res.effectiveRatePct, lang)}%)`,
    `${t.kaucjaLabel}: ${formatPln(res.kaucja.kaucjaGrosze, lang)} / ${formatPln(res.kaucja.maxKaucjaGrosze, lang)} (${kaucjaStatus})`
  ].join('\n');
}

async function copyTextSafe(text) {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {}
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  } catch {
    return false;
  }
}

el('copyBtn').onclick = async () => {
  const t = messages[currentLang()];
  const ok = await copyTextSafe(buildPlainSummary());
  showToast(ok ? t.toastCopied : t.toastShareFailed);
};

let printOpenGuard = false;
let wasScheduleOpen = false;
function preparePrintSchedule() {
  const sd = el('scheduleDetails');
  if (!sd || printOpenGuard) return;
  wasScheduleOpen = sd.open;
  printOpenGuard = true;
  sd.open = true;
}
function restorePrintSchedule() {
  const sd = el('scheduleDetails');
  if (sd && printOpenGuard) sd.open = wasScheduleOpen;
  printOpenGuard = false;
}
window.addEventListener('beforeprint', preparePrintSchedule);
window.addEventListener('afterprint', restorePrintSchedule);

el('printBtn').onclick = () => {
  const t = messages[currentLang()];
  preparePrintSchedule();
  showToast(t.toastPrint, 2200);
  if (typeof window.print === 'function') window.print();
  if (!('onbeforeprint' in window)) restorePrintSchedule();
};

el('shareBtn').onclick = async () => {
  const t = messages[currentLang()];
  const hash = encodeShareHash(state);
  const baseUrl = /^https?:$/.test(location.protocol) ? location.origin + location.pathname : '';
  const shareUrl = baseUrl ? baseUrl + hash : '';
  const summary = buildPlainSummary();
  const textWithUrl = shareUrl ? `${summary}\n${shareUrl}` : summary;
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share(shareUrl ? { title: t.appTitle, text: summary, url: shareUrl } : { title: t.appTitle, text: summary });
      showToast(t.toastShared);
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
  }
  const ok = await copyTextSafe(textWithUrl);
  showToast(ok ? t.toastShareCopied : t.toastShareFailed);
};

translate();
