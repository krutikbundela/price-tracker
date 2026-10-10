# P00-S01-T005 — Resource, workload and cost baseline

| Field | Record |
|---|---|
| Owner / date | Codex; 2026-10-08, Asia/Calcutta |
| References | D11; D15; D28 §16; D29/D30; D31 §§5.2/6; D32 §8.1; Q-002/004/005/009/010 |
| Revision / scope | `main` at `b88a1c8` plus uncommitted assessment records |
| Result | PASS for baseline reconciliation; capacity, provider, native and OPS readiness NOT RUN |

Reconciled the three preceding inventories against owning specifications. Existing local Node tooling supports isolated offline feasibility work. Host/domain measurement, viable mail, bot/private chat, actual phone/signing, and independent storage/keys remain unevidenced. Ownership is not reclassified as absent. No quota, free tier, billing enrollment or provider entitlement is assumed.

| Dependency | Disposition |
|---|---|
| Local document/guard tooling | Node 24.13.1 available; no production workspace required |
| Existing server/domain and reserve | Details pending; BLK-002 |
| Authentication mail / Telegram | Route and target proof pending; BLK-003 |
| Signed Android/device path | Compatibility/device/signing prerequisites pending; BLK-004 |
| Independent usable storage/keys | Actual resources and round trip pending; BLK-005 |
| Store routes | Assessment/selection pending in S02; no production enablement |

## Workload and measurement boundary

D28 §16 defines 10 owners, 100 items per owner, four associations per item; five foreground clients across at least two owners, including three tabs in one browser context; page size 25 where allowed; eight-series/90-day bounded history; existing network plus 10 Mbps downstream/100 ms RTT. Native uses 100 items/four links and bounded history. Percentile scenarios need at least 30 samples under the stated method. These numbers are test workloads, not admitted production capacity.

Future measurements must establish server reserve/pools, queue lag, approved source cadence/quotas, auth-hash concurrency, database/history growth, client/native performance and independent recovery capability. Production admission remains Q-005/009/010 work. No requests/day guarantee or 30-minute/hourly availability is frozen here. D30's conditional RPO/RTO require later reconciled restore evidence.

Every required external dependency currently has either an evidenced local scope or a named prerequisite gap. No paid fallback, expiring-trial dependency or security bypass is introduced. Inventories may pass with these explicit gaps; positive checks cannot. Next ready work: P00-S02-T001 assessment procedure, then independent candidate records.
