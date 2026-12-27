'use strict';

// Poland private rental mandatory Ryczałt tax (art. 12 ust. 1 pkt 4 lit. a & ust. 13):
// 8.5% up to PLN 100,000 annual revenue (PLN 200,000 for spouses filing joint declaration),
// 12.5% on excess above the threshold, plus statutory kaucja deposit caps
// (art. 6 ust. 1: 12x standard lease; art. 19a ust. 4: 6x najem okazjonalny).
// All monetary calculations use integer grosze (1 PLN = 100 gr).

const LAW_META = Object.freeze({
  region: 'PL',
  taxYear: '2025-2026',
  effectiveFrom: '2023-07-01',
  reviewDue: '2027-01-01',
  authority: 'Ministerstwo Finansów & Krajowa Administracja Skarbowa (KAS)',
  officialUrl: 'https://www.podatki.gov.pl/pit/osoba-nieprowadzaca-dzialalnosci-gospodarczej/ryczalt-od-najmu/'
});

const LIMIT_INDIVIDUAL_GROSZE = 10_000_000; // 100,000.00 PLN
const LIMIT_SPOUSES_GROSZE = 20_000_000;    // 200,000.00 PLN
const MAX_MONEY_GROSZE = 10_000_000_000;    // 100,000,000 PLN
const DEFAULT_RENT_PLN = 3500;
const DEFAULT_UTILITIES_PLN = 800;
const DEFAULT_KAUCJA_PLN = 7000;
const STANDARD_KAUCJA_MULT = 12;
const OCCASIONAL_KAUCJA_MULT = 6;

function toUtcDayStamp(dateInput) {
  if (dateInput instanceof Date) {
    if (Number.isNaN(dateInput.getTime())) return null;
    return Date.UTC(dateInput.getUTCFullYear(), dateInput.getUTCMonth(), dateInput.getUTCDate());
  }
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateInput || '').trim());
  if (!m) return null;
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

function isLawReviewDue(now = new Date()) {
  const nowDay = toUtcDayStamp(now);
  const dueDay = toUtcDayStamp(LAW_META.reviewDue);
  if (nowDay === null || dueDay === null) return false;
  return nowDay > dueDay;
}

// Compute statutory Ryczałt payment deadline using Date.UTC() (immune to DST ±1h shifts).
// Monthly: 20th of the following month (Dec -> Jan 20 of next year).
// Quarterly: 20th of month after quarter end (Q4 -> Jan 20 of next year).
function calcTaxDueDateIso(taxYear, month1to12, quarterly = false) {
  const y = clampInt(taxYear, 2023, 2035, 2026);
  const m = clampInt(month1to12, 1, 12, 1);
  const endMonth = quarterly ? Math.ceil(m / 3) * 3 : m;
  const dueMonthZero = endMonth; // 1-12 -> next month 0-indexed (12 wraps to Jan of y+1)
  const utcMs = Date.UTC(y, dueMonthZero, 20);
  const d = new Date(utcMs);
  const yy = d.getUTCFullYear();
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(d.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

// Statutory kaucja return date: 1 calendar month after move-out, clamped to month end via Date.UTC().
function calcKaucjaReturnDateIso(moveOutIso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(moveOutIso || '').trim());
  if (!m) return null;
  const y = Number(m[1]);
  const mon = Number(m[2]) - 1;
  const day = Number(m[3]);
  const targetMon = mon + 1;
  const lastDayNext = new Date(Date.UTC(y, targetMon + 1, 0)).getUTCDate();
  const d = new Date(Date.UTC(y, targetMon, Math.min(day, lastDayNext)));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
}

function clampInt(val, min, max, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

function parseMoneyToGrosze(raw, fallbackGrosze = 0) {
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw)) return fallbackGrosze;
    return clampInt(Math.round(raw * 100), 0, MAX_MONEY_GROSZE, fallbackGrosze);
  }
  let s = String(raw ?? '').replace(/[\s\u00A0]+/g, '').replace(/[^\d.,-]/g, '');
  if (!s || s === '.' || s === ',' || s === '-') return 0;
  if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) {
    s = s.replaceAll(',', '');
  } else if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) {
    s = s.replaceAll('.', '').replace(',', '.');
  } else if (s.includes(',') && s.includes('.')) {
    const lastComma = s.lastIndexOf(',');
    const lastDot = s.lastIndexOf('.');
    if (lastComma > lastDot) s = s.replaceAll('.', '').replace(',', '.');
    else s = s.replaceAll(',', '');
  } else if (s.includes(',')) {
    const parts = s.split(',');
    if (parts.length > 2) s = s.replaceAll(',', '');
    else s = s.replace(',', '.');
  } else if (s.split('.').length > 2) {
    s = s.replaceAll('.', '');
  }
  const n = Number(s);
  if (!Number.isFinite(n)) return fallbackGrosze;
  return clampInt(Math.round(n * 100), 0, MAX_MONEY_GROSZE, fallbackGrosze);
}

function normalizeConfig(input = {}) {
  const monthlyRentGrosze = Number.isInteger(input.monthlyRentGrosze)
    ? clampInt(input.monthlyRentGrosze, 0, MAX_MONEY_GROSZE, DEFAULT_RENT_PLN * 100)
    : parseMoneyToGrosze(input.monthlyRentPln ?? DEFAULT_RENT_PLN, DEFAULT_RENT_PLN * 100);

  const monthlyUtilitiesGrosze = Number.isInteger(input.monthlyUtilitiesGrosze)
    ? clampInt(input.monthlyUtilitiesGrosze, 0, MAX_MONEY_GROSZE, DEFAULT_UTILITIES_PLN * 100)
    : parseMoneyToGrosze(input.monthlyUtilitiesPln ?? DEFAULT_UTILITIES_PLN, DEFAULT_UTILITIES_PLN * 100);

  const utilitiesExcluded = input.utilitiesExcluded === undefined ? true : Boolean(input.utilitiesExcluded);
  const spousesJoint = Boolean(input.spousesJoint);
  const occasionalLease = Boolean(input.occasionalLease);

  const kaucjaGrosze = Number.isInteger(input.kaucjaGrosze)
    ? clampInt(input.kaucjaGrosze, 0, MAX_MONEY_GROSZE, DEFAULT_KAUCJA_PLN * 100)
    : parseMoneyToGrosze(input.kaucjaPln ?? DEFAULT_KAUCJA_PLN, DEFAULT_KAUCJA_PLN * 100);

  const months = clampInt(input.months, 1, 12, 12);
  const taxYear = input.taxYear === 2025 || input.taxYear === '2025' ? 2025 : 2026;
  const priorYtdGrosze = Number.isInteger(input.priorYtdGrosze)
    ? clampInt(input.priorYtdGrosze, 0, MAX_MONEY_GROSZE, 0)
    : parseMoneyToGrosze(input.priorYtdPln ?? 0, 0);
  const quarterly = Boolean(input.quarterly);

  return {
    monthlyRentGrosze,
    monthlyUtilitiesGrosze,
    utilitiesExcluded,
    spousesJoint,
    occasionalLease,
    kaucjaGrosze,
    months,
    taxYear,
    priorYtdGrosze,
    quarterly
  };
}

// Polish tax rounding (art. 63 § 1 Ordynacja podatkowa): round to full PLN (50 gr rounds up).
function roundToFullPlnGrosze(grosze) {
  return Math.round(grosze / 100) * 100;
}

function calcTaxOnSegmentGrosze(priorYtdGrosze, segmentGrosze, thresholdGrosze) {
  if (segmentGrosze <= 0) {
    return { base85Grosze: 0, base125Grosze: 0, rawTax85Grosze: 0, rawTax125Grosze: 0, rawTotalGrosze: 0 };
  }
  const endYtd = priorYtdGrosze + segmentGrosze;
  const usedBefore = Math.min(priorYtdGrosze, thresholdGrosze);
  const usedAfter = Math.min(endYtd, thresholdGrosze);
  const base85Grosze = Math.max(0, usedAfter - usedBefore);
  const base125Grosze = segmentGrosze - base85Grosze; // zero-drift partition
  const rawTax85Grosze = Math.round((base85Grosze * 85) / 1000);
  const rawTax125Grosze = Math.round((base125Grosze * 125) / 1000);
  const rawTotalGrosze = rawTax85Grosze + rawTax125Grosze;
  return { base85Grosze, base125Grosze, rawTax85Grosze, rawTax125Grosze, rawTotalGrosze };
}

function evaluateRental(input = {}) {
  const cfg = normalizeConfig(input);
  const thresholdGrosze = cfg.spousesJoint ? LIMIT_SPOUSES_GROSZE : LIMIT_INDIVIDUAL_GROSZE;
  const monthlyTaxableGrosze = cfg.monthlyRentGrosze + (cfg.utilitiesExcluded ? 0 : cfg.monthlyUtilitiesGrosze);
  const annualTaxableGrosze = monthlyTaxableGrosze * cfg.months;
  const annualExcludedUtilitiesGrosze = (cfg.utilitiesExcluded ? cfg.monthlyUtilitiesGrosze : 0) * cfg.months;
  const totalYtdGrosze = cfg.priorYtdGrosze + annualTaxableGrosze;

  const seg = calcTaxOnSegmentGrosze(cfg.priorYtdGrosze, annualTaxableGrosze, thresholdGrosze);
  const annualTaxRoundedGrosze = roundToFullPlnGrosze(seg.rawTotalGrosze);
  const netAnnualAfterTaxGrosze = annualTaxableGrosze - annualTaxRoundedGrosze;
  const headroomGrosze = Math.max(0, thresholdGrosze - totalYtdGrosze);
  const excessGrosze = Math.max(0, totalYtdGrosze - thresholdGrosze);
  const effectiveRatePct = annualTaxableGrosze > 0
    ? (annualTaxRoundedGrosze / annualTaxableGrosze) * 100
    : 0;

  // Build period schedule (monthly or quarterly) with cumulative Art. 63 rounding so
  // sum(periodTaxGrosze) === annualTaxRoundedGrosze with zero drift.
  const monthlyRows = [];
  let runningYtd = cfg.priorYtdGrosze;
  let paidTaxCumGrosze = 0;
  let crossesThresholdMonth = null;

  for (let m = 1; m <= cfg.months; m++) {
    const startYtd = runningYtd;
    runningYtd += monthlyTaxableGrosze;
    const cumSeg = calcTaxOnSegmentGrosze(cfg.priorYtdGrosze, runningYtd - cfg.priorYtdGrosze, thresholdGrosze);
    const cumRoundedGrosze = roundToFullPlnGrosze(cumSeg.rawTotalGrosze);
    const periodTaxGrosze = cumRoundedGrosze - paidTaxCumGrosze;
    paidTaxCumGrosze = cumRoundedGrosze;

    const mSeg = calcTaxOnSegmentGrosze(startYtd, monthlyTaxableGrosze, thresholdGrosze);
    let bracketTag = '8.5%';
    if (mSeg.base125Grosze > 0 && mSeg.base85Grosze > 0) {
      bracketTag = '8.5%→12.5%';
      if (crossesThresholdMonth === null) crossesThresholdMonth = m;
    } else if (mSeg.base125Grosze > 0) {
      bracketTag = '12.5%';
      if (crossesThresholdMonth === null) crossesThresholdMonth = m;
    }

    monthlyRows.push({
      period: m,
      label: `M${m}`,
      revenueGrosze: monthlyTaxableGrosze,
      cumYtdGrosze: runningYtd,
      bracketTag,
      taxGrosze: periodTaxGrosze,
      netAfterTaxGrosze: monthlyTaxableGrosze - periodTaxGrosze,
      dueDateIso: calcTaxDueDateIso(cfg.taxYear, m, false)
    });
  }

  let scheduleRows = monthlyRows;
  if (cfg.quarterly) {
    const qRows = [];
    let qPaidCum = 0;
    for (let q = 1; q <= 4; q++) {
      const startM = (q - 1) * 3 + 1;
      const slice = monthlyRows.filter(r => r.period >= startM && r.period <= q * 3);
      if (!slice.length) continue;
      const last = slice[slice.length - 1];
      const qRev = slice.reduce((acc, r) => acc + r.revenueGrosze, 0);
      const qCumSeg = calcTaxOnSegmentGrosze(cfg.priorYtdGrosze, last.cumYtdGrosze - cfg.priorYtdGrosze, thresholdGrosze);
      const qCumRounded = roundToFullPlnGrosze(qCumSeg.rawTotalGrosze);
      const qTax = qCumRounded - qPaidCum;
      qPaidCum = qCumRounded;
      const has85 = slice.some(r => r.bracketTag.includes('8.5%'));
      const has125 = slice.some(r => r.bracketTag.includes('12.5%'));
      const bracketTag = has85 && has125 ? '8.5%→12.5%' : (has125 ? '12.5%' : '8.5%');
      qRows.push({
        period: q,
        label: `Q${q}`,
        revenueGrosze: qRev,
        cumYtdGrosze: last.cumYtdGrosze,
        bracketTag,
        taxGrosze: qTax,
        netAfterTaxGrosze: qRev - qTax,
        dueDateIso: calcTaxDueDateIso(cfg.taxYear, q * 3, true)
      });
    }
    scheduleRows = qRows;
  }

  // Kaucja statutory cap (art. 6 ust. 1 = 12x; art. 19a ust. 4 = 6x monthly rent)
  const kaucjaMultCap = cfg.occasionalLease ? OCCASIONAL_KAUCJA_MULT : STANDARD_KAUCJA_MULT;
  const maxKaucjaGrosze = cfg.monthlyRentGrosze * kaucjaMultCap;
  const kaucjaExcessGrosze = Math.max(0, cfg.kaucjaGrosze - maxKaucjaGrosze);
  const kaucjaWithinCap = cfg.kaucjaGrosze <= maxKaucjaGrosze;
  const kaucjaMultiple = cfg.monthlyRentGrosze > 0 ? cfg.kaucjaGrosze / cfg.monthlyRentGrosze : 0;

  return {
    config: cfg,
    thresholdGrosze,
    monthlyTaxableGrosze,
    annualTaxableGrosze,
    annualExcludedUtilitiesGrosze,
    totalYtdGrosze,
    base85Grosze: seg.base85Grosze,
    base125Grosze: seg.base125Grosze,
    rawTax85Grosze: seg.rawTax85Grosze,
    rawTax125Grosze: seg.rawTax125Grosze,
    rawTotalTaxGrosze: seg.rawTotalGrosze,
    annualTaxRoundedGrosze,
    netAnnualAfterTaxGrosze,
    headroomGrosze,
    excessGrosze,
    effectiveRatePct,
    crossesThresholdMonth,
    scheduleRows,
    kaucja: {
      kaucjaGrosze: cfg.kaucjaGrosze,
      multCap: kaucjaMultCap,
      maxKaucjaGrosze,
      withinCap: kaucjaWithinCap,
      excessGrosze: kaucjaExcessGrosze,
      multipleOfRent: kaucjaMultiple
    }
  };
}

function encodeShareHash(cfg) {
  const c = normalizeConfig(cfg);
  const params = new URLSearchParams({
    r: String(c.monthlyRentGrosze),
    u: String(c.monthlyUtilitiesGrosze),
    ux: c.utilitiesExcluded ? '1' : '0',
    sp: c.spousesJoint ? '1' : '0',
    ok: c.occasionalLease ? '1' : '0',
    k: String(c.kaucjaGrosze),
    m: String(c.months),
    y: String(c.taxYear),
    p: String(c.priorYtdGrosze),
    q: c.quarterly ? '1' : '0'
  });
  return '#' + params.toString();
}

function decodeShareHash(hashStr) {
  const raw = String(hashStr || '').replace(/^#/, '').trim();
  if (!raw) return null;
  const p = new URLSearchParams(raw);
  if (!p.has('r')) return null;
  const r = Number(p.get('r'));
  if (!Number.isFinite(r) || r < 0) return null;
  return normalizeConfig({
    monthlyRentGrosze: r,
    monthlyUtilitiesGrosze: p.has('u') ? Number(p.get('u')) : DEFAULT_UTILITIES_PLN * 100,
    utilitiesExcluded: p.get('ux') !== '0',
    spousesJoint: p.get('sp') === '1',
    occasionalLease: p.get('ok') === '1',
    kaucjaGrosze: p.has('k') ? Number(p.get('k')) : DEFAULT_KAUCJA_PLN * 100,
    months: p.has('m') ? Number(p.get('m')) : 12,
    taxYear: p.get('y') === '2025' ? 2025 : 2026,
    priorYtdGrosze: p.has('p') ? Number(p.get('p')) : 0,
    quarterly: p.get('q') === '1'
  });
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    LAW_META,
    LIMIT_INDIVIDUAL_GROSZE,
    LIMIT_SPOUSES_GROSZE,
    DEFAULT_RENT_PLN,
    DEFAULT_UTILITIES_PLN,
    DEFAULT_KAUCJA_PLN,
    STANDARD_KAUCJA_MULT,
    OCCASIONAL_KAUCJA_MULT,
    toUtcDayStamp,
    isLawReviewDue,
    calcTaxDueDateIso,
    calcKaucjaReturnDateIso,
    parseMoneyToGrosze,
    normalizeConfig,
    roundToFullPlnGrosze,
    calcTaxOnSegmentGrosze,
    evaluateRental,
    encodeShareHash,
    decodeShareHash
  };
}
