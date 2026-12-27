# PL Rental Ryczałt 8.5%

Offline-first Polish private rental tax (**Ryczałt od przychodów ewidencjonowanych**) and statutory security deposit (**Kaucja**) cap calculator.

> **Region scope (`PL · Poland`)**: Applies to Polish private rental tax rules (`2025–2026` reference period: Art. 12 ust. 1 pkt 4 lit. a & ust. 13 Ryczałt Act; Art. 6 ust. 1 & Art. 19a ust. 4 Tenants Protection Act; Art. 63 § 1 Ordynacja podatkowa). **For calculation reference only — not formal legal or tax advice.**

## Features

- **Mandatory Ryczałt 8.5% / 12.5% brackets**:
  - **8.5%** up to **PLN 100,000** annual private rental revenue (**PLN 200,000** for spouses in joint marital property filing a joint-taxation declaration).
  - **12.5%** on excess above the threshold, with side-by-side 100k vs 200k annual tax savings comparison.
- **Utilities & admin fees toggle**: Exclude tenant-paid independent utilities (*opłaty niezależne / czynsz administracyjny*) per contract or include lump-sum utilities in the taxable base.
- **Statutory Kaucja deposit cap check (0% tax)**: Validates proposed deposit against the **12× monthly rent** cap for standard leases (*najem zwykły*) or **6× monthly rent** cap for occasional leases (*najem okazjonalny*), noting the 1-month return rule.
- **Art. 63 full-PLN schedule**: Integer *grosze* math with cumulative full-PLN tax rounding and zero-drift monthly (due 20th) or quarterly payment dates (plus annual PIT-28 by 30 April).
- **Bilingual (`pl` / `en`) & A4 print-ready**: Clean desktop split view, 2-tab mobile view, `?` dialog with language selector, private `#fragment` share link, offline single-file HTML download, and A4 printable worksheet.

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/pl-najem-ryczalt/`. The request uses a fixed title and a random cache buster. It excludes URL parameters, fragments, user input and actions. Local previews, offline launches and downloaded files skip counting.

## Development & verification

Use Node.js 22.15+ or 24+ and Git from the project root:

```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
