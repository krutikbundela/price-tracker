# P00-S02-T002 — Amazon India access assessment

| Field | Record |
|---|---|
| Owner / date / result | Codex; 2026-10-08, Asia/Calcutta; PASS for assessment, live NOT RUN |
| References | D12 §§5–8/18; D14 §16; D31 §§2.1/5; Q-001/003/006/008 |
| Revision / scope | `main` baseline `b88a1c8`; uncommitted public-policy research; no retailer product request |
| Source / route | Amazon India; documented Creators API candidate; exact API host/version/account not selected |

## Current primary evidence

[Creators API introduction](https://affiliate-program.amazon.in/creatorsapi/docs/en-us/introduction) lists Associates enrollment, ten qualifying sales within 30 days, API registration and credentials. [Rates](https://affiliate-program.amazon.in/creatorsapi/docs/en-us/concepts/api-rates) describes initial/account-dependent quotas and loss of access without qualifying referring sales. These are documentation facts, not evidence of this owner's entitlement.

[License guidance](https://affiliate-program.amazon.in/creatorsapi/docs/en-us/license-agreement) refers India users to local terms. The retrieved [India agreement](https://affiliate-program.amazon.in/help/operating/agreement) identifies a November 2021 update: its content rules constrain caching/client storage, personal purchases do not qualify, and mobile price tracking/alerts require prior written approval. Historical use and external redistribution need applicable permission; a key alone is insufficient. All pages checked 2026-10-08.

## Assessment matrix

| Required field/use | Finding |
|---|---|
| Existing account/operator/entitlement | Details unavailable; not established |
| Acquisition and metadata | API documented; actual route/auth/coverage permission unestablished |
| Web and native display | Exact intended-use scope unestablished; native approval dependency |
| Comparison, retained history and derivation | Suitability unestablished; caching/use conditions need explicit resolution |
| Internal reuse and Telegram content | Unestablished; no implied redistribution permission |
| Images / fixtures/raw diagnostics | Independent scope unestablished; no product data retained |
| Exact profile, selected variant/seller/context/stock/fees | NOT RUN; no approved reference purchase |
| Approved hosts/path/method/redirects/source version | Not configured; SDK hidden network/retry behavior not assessed |
| Quota/cadence/timeout/retention | Account limits and cache rules require concrete route record; D14 ceilings are not provider entitlement |
| Sustainable budget | Account-specific no-new-charge/continued eligibility not established |
| Technical / production state | Policy assessed only; production disabled |

**Disposition:** no full-MVP-qualified Amazon route selected. BLK-006/Q-001 remains open. Revalidate before any entitlement/route/region/use/account change, quota increase or live validation. Resolution needs existing entitlement, explicit required-use scope (including history/native/Telegram), approved request limits, exact identity coverage and a confirmed safe sample target. No scraping fallback, enrollment, permission correspondence or API call occurred.
