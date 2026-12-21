# Data provenance

One file per reporting subject. The file's basename is the domain it is served
under: `data/<domain>.json` is published at
`/{domain}/.well-known/sustainability-data`. Files are loaded at startup — drop
a new one in, redeploy, and it is served; **no code change is needed**. Files
beginning with `_` are ignored by the subject registry.

This file is the audit trail. If a figure cannot be traced to a row here, and
from that row to a public document, it does not belong in this directory.

---

## The rules (non-negotiable)

1. **No invented figures attributed to a real organization. Ever.** Every number
   in a document about a real subject must be readable in that subject's own
   published report, or be the stated arithmetic sum of such readable figures on
   the declared basis, recorded as such in this file.
2. **`methodology-uri` points at that actual source document** — not at a
   summary, not at a press release, not at anything the gateway operator wrote.
3. **Every document about a third party states in band, in its `provider`
   member, that it is an illustrative mapping prepared by the gateway operator
   and is not published or endorsed by the reporting subject**, followed by the
   scope caveats that apply to it.
4. **Omit rather than approximate.** A member the source does not support is
   left out. The specification has no in-band "not reported" marker precisely so
   that omission carries that meaning; filling a gap with a plausible number is
   the one failure mode this registry exists to avoid.
5. **If nothing can be verified, publish nothing.**
6. **Record the source URL and the retrieval date here**, in this file, at the
   same time as adding the data file.
7. **Serve only what the source's own terms allow.** A document about a real
   organization is served only when that organization's published terms do not
   prohibit reuse of the content it is taken from, or when the organization has
   agreed in writing. Where the source carries an open licence, the document
   gives the attribution that licence asks for. The terms of every source are
   recorded under "Rights in the sources" at the end of this file; a document
   whose source terms prohibit reuse, or could not be read, is kept in
   `withheld/` and is not served.
8. **`measurement-method` names how the source produced its figures.** An
   organizational inventory built from activity data (metered or billed energy,
   travel, purchases) multiplied by published emission factors is
   `third-party-modeled`, whoever compiled it: the carbon comes from someone
   else's factors. `hardware-estimated` is kept for a figure the organization
   estimated from its own equipment, and `hardware-metered` for one read from a
   meter in the power path of the declared subject. Only `automattic.com` is
   `hardware-estimated` (its reasoning is in its section below); every other real
   subject is `third-party-modeled`. Until 2026-10-02 fourteen of them carried
   `hardware-estimated`, copied from Automattic's case without that reasoning.

See [GUIDE.md](../GUIDE.md#adding-a-subject) for the mechanical steps.

---

## Summary

| File | Subject | Period | Basis | Verified from | Principal caveat |
|---|---|---|---|---|---|
| `mozilla.org.json` | Mozilla Foundation and Corporation | 2025 (CY) | market-based | 2026 Impact Fact Sheet | no energy figure published |
| `wikimedia.org.json` | Wikimedia Foundation | 2024 (CY) | *omitted* | Environmental Sustainability Metrics 2024 | Scope 2 basis unlabeled in source |
| `hetzner.com.json` | Hetzner Online GmbH | 2024 (CY) | market-based | EMAS Umwelterklärung 2025 | Germany only; Scope 1+2 combined |
| `automattic.com.json` | Automattic Inc. (data centres) | **2020** (CY) | *omitted* | sustainability page + methodology post | **six years stale**; data centres only |
| `thegreenwebfoundation.org.json` | Green Web Foundation (digital estate) | 2023 (CY) | *omitted* | its own `dist.json` (DIST v0.0.1) | total is the sum of the file's entries; one duplicated entry counted once |
| `scottlogic.com.json` | Scott Logic Limited | 2025 (CY) | market-based | Environmental Impact Report 2025 | — |
| `infomaniak.com.json` | Infomaniak Group SA | 2024 (CY) | *omitted* | Bilan de gaz à effet de serre 2024 | total excludes a data-centre construction booked to 2023 |
| `go.eco.json` | Big Room Inc. (.eco registry) | **FY2025**, ended 2025-09-30 | *omitted* | GHG Emissions Report FY2025 | **fiscal year, not calendar year** |
| `hmrc.gov.uk.json` | HM Revenue and Customs | **FY 2025-26**, ended 2026-03-31 | *omitted* | Annual Report and Accounts 2025-26, Annex 3 | **financial year**; energy is the sum of the table's rows |
| `home.cern.json` | CERN | 2024 (CY) | location-based | Environment Report 2023-2024 | total and Scope 3 are sums of printed figures |
| `commission.europa.eu.json` | European Commission (EMAS sites) | 2024 (CY) | *omitted* | Environmental Statement 2025 | Scope 2 method not labelled |
| `eca.europa.eu.json` | European Court of Auditors | 2024 (CY) | *omitted* | Environmental statement 2025 | no scope split |
| `ema.europa.eu.json` | European Medicines Agency | 2024 (CY) | *omitted* | 2024 Environmental Statement | no scope split; commuting added from 2024 |
| `eea.europa.eu.json` | European Environment Agency | 2024 (CY) | *omitted* | Environmental statement report 2024 | footprint = travel-and-meetings boundary |
| `retailer.example.json` | *synthetic* | 2025 | market-based | — invented — | reserved `.example` name |
| `saas-platform.example.json` | *synthetic* | 2025 | location-based | — invented — | reserved `.example` name |
| `cloud-demo.example.json` | *synthetic* upstream provider | 2025 | market-based | — invented — | tenant-scoped declaration; reserved `.example` name |
| `tenant-demo.example.json` | *synthetic* downstream organization | 2025 | market-based | — invented — | names the declaration above through `upstream`; reserved `.example` name |
| `sfc-network.example.json` | *synthetic* network-level system (an SFC 1.1.1 example; SFC profile 2.0 has its own, `sfc-network-2.example`) | 2025 | market-based | — invented — | one annual, system-wide figure set for a many-party network; reserved `.example` name |
| `sfc-operator.example.json` | *synthetic* operator inside that network (an SFC 1.1.1 example; 2.0: `sfc-operator-2.example`) | 2025 | market-based | — invented — | names `sfc-network.example` through an extension; no `upstream` (it meters its own machines); reserved `.example` name |

**Withheld — kept for the record, not served** (rule 7; see "Rights in the sources"):

| File | Subject | Period | Basis | Verified from | Principal caveat |
|---|---|---|---|---|---|
| `withheld/cloudflare.com.json` | Cloudflare, Inc. | 2024 (CY) | location-based | 2024 emissions inventory PDF | total is the sum of published scopes |
| `withheld/akamai.com.json` | Akamai Technologies, Inc. | 2025 (CY) | market-based | FY2025 IFRS S2/TCFD report + FY25 Sustainability Report + metrics addendum | gross total from FY25 report |
| `withheld/fastly.com.json` | Fastly, Inc. | 2024 (CY) | location-based | 2024 Sustainability Report | energy is PoP network + offices |
| `withheld/microsoft.com.json` | Microsoft Corporation | **FY25**, ended 2025-06-30 | market-based | 2026 Environmental Data Fact Sheet | **fiscal year, not calendar year** |
| `withheld/ovhcloud.com.json` | OVH Groupe SA (OVHcloud) | **FY2025**, ended 2025-08-31 | market-based | 2025 Universal Registration Document | **fiscal year, not calendar year** |
| `withheld/scaleway.com.json` | Scaleway | 2024 (CY) | location-based | Impact Report 2025 | the report prints two totals; the table's is used |
| `withheld/torchbox.com.json` | Torchbox | 2024 (CY) | location-based | 2024 impact report | the site's terms prohibit reuse (removed from the origin 2026-10-02; the hosting provider's edge cache kept serving the last copy for its 24-hour lifetime, still cached at 2026-10-03 08:38 UTC; no purge exists on the plan in use) |

Plus `kepler-demo.example`, `sfc-ledger-demo.example`, `sfc-ledger-demo-2.example`,
`sfc-network-2.example` and `sfc-operator-2.example`, which have no file:
they are generated in code by adapters (see below).

The primary sources of the first nine real subjects were read on **2026-07-28 / 2026-07-29**; the twelve added afterwards (HMRC, CERN, European Commission, European Court of Auditors, EMA, EEA, Green Web Foundation, Scott Logic, Torchbox, Scaleway, Infomaniak, .eco) were read on **2026-10-01**. Each entry below
cites the source document and the figures read from it; the working verification
logs are not carried in the repository.

---

## Extension names served here

The keys of the `extensions` member are extension names. An extension name is a
URI under the definer's control when the name was minted (for example an `https`
URI), or a UUID URN (`urn:uuid:…`) for a definer without a domain. It is an
identifier, compared as a string after JSON escapes are decoded, and never
dereferenced. This registry itself mints only lowercase `https` names and
lowercase UUID URNs: a house style, not a rule of the draft. There is no
registry of names, and a consumer ignores a key it does not implement. The specification asks a publisher's methodology document to list the
names it uses together with what their members mean; these are the gateway's,
and the same list appears in [`METHODOLOGY.md`](../METHODOLOGY.md).

| Extension name | Used by | Members |
|---|---|---|
| `urn:uuid:58f04ecf-c558-4674-8dc6-c8bdbb6a8041` | none now (earlier copies of `go.eco.json`, `hmrc.gov.uk.json`, and the withheld `microsoft.com.json`, `ovhcloud.com.json` carried it) | `reporting-period-basis` (string) — it stated the exact boundary of a fiscal period as `fiscal-year-ended-<YYYY-MM-DD>`, at a time when the period member could only carry the calendar year in which it ended. No served document carries it now: `period` states the exact bounds of a fiscal year. Defined by this gateway's operator. The `urn:uuid:` form was used because the definition is the operator's, not any one domain's. |
| `https://acme.example/esg/extensions/water-and-waste` | `tenant-demo.example.json` | `water-consumption-m3` (number, cubic metres), `waste-generated-kg` (number, kilograms), `waste-recycled-percent` (number, 0–100). Defined, in the fiction of the specification's own worked example, by that example's publisher; reproduced here verbatim so the deployment serves the example as written. It demonstrates the `https` form of the key. `acme.example` is a reserved name (RFC 2606), so this particular URI documents nothing, where a real definer's would. |
| `urn:uuid:16c36135-e6ae-40f9-a972-015eefc68845` | `tenant-demo.example.json` | `packaging-recycled-percent` (number, 0–100). The other half of the specification's worked example: a name minted by a party that wants one independent of any domain. |
| `urn:uuid:96a3b405-2151-4b00-842e-02a5260331c1` | `example-response-device.json`, `example-response-extended.json` (wire-format examples) | `pue` (number — power usage effectiveness, ISO/IEC 30134-2). An illustrative name for data defined outside the specification. It is deliberately NOT the draft's `urn:uuid:16c36135…` name above: that one means `packaging-recycled-percent`, and a name is compared as a string, so one name never carries two definitions. |
| `https://andreibesleaga.com/sfc/extensions/hardware-lifecycle` | `sfc-network.example.json`, `sfc-operator.example.json`, `sfc-ledger-demo.example`, `sfc-ledger-demo-2.example`, `sfc-network-2.example`, `sfc-operator-2.example` (the last four generated in code) | `general-purpose-hardware` (boolean — the subject's equipment is general-purpose rather than purpose-built for this workload), `single-use-asic-required` (boolean — participation requires hardware that has no other use), `expected-service-life-years` (number, years — the planned service life before replacement), `embodied-carbon-in-scope-3` (boolean — the emissions of making that hardware are inside the same object's `scope-3` figure), `reuse-and-recycling-policy-uri` (string, absolute `https` URI — the published end-of-life policy). Minted under a domain the gateway operator controls. **The normative definition is [SFC profile 2.0](https://github.com/andreibesleaga/awesome-blockchain-greentech/blob/main/Innovative%20Projects/SFC_COMPLIANCE.md)**; this row records only what the documents here carry. |
| `https://andreibesleaga.com/sfc/extensions/carbon-neutrality` | `sfc-network.example.json`, `sfc-ledger-demo.example`, `sfc-ledger-demo-2.example`, `sfc-network-2.example`, `sfc-operator-2.example` (the last four generated in code) | `net-zero-status` (string, `achieved`, `partial` or `not-achieved` — the offset-coverage position for the period, retired credits set against gross emissions; the SFC framework calls it net zero, and it is not a claim of climate neutrality; a display must say "offset coverage" beside the gross `carbon-footprint`, SFC profile 2.0, section 8.3), `renewable-procurement` (string, one of `on-site-generation`, `power-purchase-agreements`, `unbundled-certificates`, `supplier-tariff`, `grid-average`, `mixed` — how renewable supply is procured), `residual-emissions-tCO2e` (number, metric tonnes CO2e — what remains for the period after reductions, which the retirements are meant to address), `offsets-retired-tCO2e` (number, metric tonnes CO2e retired for the reporting period), `offset-registry-uri` (string, absolute `https` URI — the retirement record), `offsets-attested-by` (string — the party that issued the statement at `verifiable-attestation-uri`, named so a reader knows whose key to look for; say *attested*, never *verified*, SFC profile 2.0, section 11). Gross figures stay in the top-level members: the offset-coverage position is carried here, with its evidence, and never by reducing `carbon-footprint`, which is defined as gross and MUST NOT be negative. **Defined in [SFC profile 2.0](https://github.com/andreibesleaga/awesome-blockchain-greentech/blob/main/Innovative%20Projects/SFC_COMPLIANCE.md).** |
| `https://andreibesleaga.com/sfc/extensions/network-topology` | `sfc-network.example.json`, `sfc-operator.example.json`, `sfc-ledger-demo.example`, `sfc-ledger-demo-2.example`, `sfc-network-2.example`, `sfc-operator-2.example` (the last four generated in code) | At network level: `consensus-mechanism` (string), `validated-node-count` (number, count — nodes counted as taking part over the declared period), `node-count-validation-method` (string — how that count was established), `per-transaction-energy-Wh` (number, watt-hours per transaction), `nakamoto-coefficient` (number, count), `geographic-regions` (number, count). At operator level, the membership members: `member-of-network` (string — the network the subject participates in) and `network-declaration` (string, absolute `https` URI — where that network's own declaration is published), which `upstream` cannot express because a network is not a supplier. **Defined in [SFC profile 2.0](https://github.com/andreibesleaga/awesome-blockchain-greentech/blob/main/Innovative%20Projects/SFC_COMPLIANCE.md).** |
| `https://andreibesleaga.com/sfc/extensions/ledger-evidence` | `sfc-ledger-demo.example` (generated in code; frozen; external material cites this exact document, so its bytes never change; a test pins their SHA-256). **Superseded** by `ledger-evidence-2` in SFC profile 2.0, which reads it as profile 1.1 evidence | `profile-version` (string, `1.2`), `ledger-access-uri` (string, absolute `https` URI — where a verifier reads the attestation events and the Registry keys), `hash-algorithm` (string, `sha-256`), `event-encoding` (string, `rfc8785`), `period-start` and `period-end` (strings, full dates), `operators` (array of objects, one per operator counted: `operator` (string, DID), `energy-head` and `carbon-head` (strings, 64 lowercase hex — SHA-256 of the RFC 8785 form of the latest attestation of each kind), `energy-events` and `carbon-events` (integers, counts), `kwh` (number, kWh), `scope2-kgco2e`, `scope3-kgco2e`, `offsets-kgco2e` (numbers, kgCO2e), `offset-coverage-every-period` (boolean)); at network level also `network-offset-coverage` (boolean). **New in disclosure profile 1.1**, which let a publisher emit it; its members are those of SFC ledger profile 1.2. [SFC profile 2.0](https://github.com/andreibesleaga/awesome-blockchain-greentech/blob/main/Innovative%20Projects/SFC_COMPLIANCE.md) calls it the superseded form: a 2.0 emitter does not use it and a 2.0 checker reads it as profile 1.1 evidence (spec 8.1, 12.1 rules 3b and 4). |
| `https://andreibesleaga.com/sfc/extensions/ledger-evidence-2` | `sfc-ledger-demo-2.example`, `sfc-network-2.example`, `sfc-operator-2.example` (generated in code) | SFC profile 2.0, section 8.5: `profile-version` (string, `2.<digits>`), `ledger-access-uri` (string, absolute `https` URI — where a verifier obtains a read of the ledger), `operators` (array, one entry per counted operator: `operator` (string, DID), `origin` (string, host), `energy-head` and `carbon-head` (strings, 64 lowercase hex, or null when the chain has no event up to the period's end), `energy-events` and `carbon-events` (integers, counts of the events whose period lies in the declared period, committed at or before `updated`, corrections and skipped events included), `kwh`, `scope1-kgco2e`, `scope2-kgco2e`, `scope3-kgco2e`, `offsets-kgco2e` (numbers, exact sums rounded half to even to six places), `offset-coverage-every-period` (boolean)), and `network-offset-coverage` (boolean, network level only). There are no period members: the object's `period` is the evidence period. Defined by this gateway's operator in the SFC profile; a name is never redefined, so 1.x documents keep `ledger-evidence`. |
| `https://greenhost.example/esg/extensions/facility-efficiency` | `example-response-comprehensive.json` (wire-format example) | `reporting-basis` (string — `annualized`), `measurement-boundary` (string — `site`), `site-identifier` (string), `site-total-energy-MWh` (number, MWh — the one site the KPIs cover, a part of the organization-wide `energy-consumption`), `pue` (number — ISO/IEC 30134-2), `ref` (number, 0–1 — 30134-3, renewable energy factor for that site), `iteu` (number, 0–1 — 30134-5), `erf` (number, 0–1 — 30134-6), `cer` (number — 30134-8, cooling capacity per unit of cooling energy), `wue-L-per-kWh` (number, litres per kWh — 30134-9), `cue-kgCO2e-per-kWh` (number, kgCO2e per IT kWh — The Green Grid), `heat-reuse-delivered-MWh` (number, MWh). |
| `https://greenhost.example/esg/extensions/water` | `example-response-comprehensive.json` (wire-format example) | `water-withdrawal-m3`, `water-consumption-m3`, `water-discharge-m3` (numbers, cubic metres; consumption + discharge = withdrawal), `municipal-supply-share-percent`, `groundwater-share-percent`, `recycled-water-share-percent` (numbers, 0–100, shares of withdrawal summing to 100), `water-stress-level` (string — the basin's stress band for the reporting site). |
| `https://greenhost.example/esg/extensions/waste` | `example-response-comprehensive.json` (wire-format example) | `waste-generated-kg`, `hazardous-waste-kg`, `e-waste-kg` (numbers, kilograms; the last two are parts of the first), `diverted-from-landfill-percent`, `recycled-percent`, `e-waste-reuse-percent` (numbers, 0–100). |
| `https://greenhost.example/esg/extensions/hardware-lifecycle` | `example-response-comprehensive.json` (wire-format example) | `general-purpose-hardware` (boolean), `expected-service-life-years` (number, years), `embodied-carbon-in-scope-3` (boolean — the emissions of making that hardware are inside the same object's `scope-3` figure), `refurbished-hardware-share-percent` (number, 0–100), `take-back-programme-uri` (string, absolute `https` URI). A DIFFERENT name from the SFC profile's `https://andreibesleaga.com/sfc/extensions/hardware-lifecycle` above: same topic, different definer, and a name is compared as a string. |
| `https://greenhost.example/esg/extensions/direct-emissions` | `example-response-comprehensive.json` (wire-format example) | `included-in-scope-1` (boolean — these emissions are inside the same object's `scope-1` figure, which they are not allowed to restate), `refrigerant-leakage-kg` (number, kilograms), `refrigerant-gwp-basis` (string — the GWP set used), `refrigerant-leakage-tCO2e` (number, metric tonnes CO2e), `diesel-generator-hours` (number, hours), `diesel-fuel-litres` (number, litres), `diesel-emissions-tCO2e` (number, metric tonnes CO2e). |
| `https://greenhost.example/esg/extensions/renewable-procurement` | `example-response-comprehensive.json` (wire-format example) | `power-purchase-agreement-share-percent`, `unbundled-certificate-share-percent`, `on-site-generation-share-percent` (numbers, 0–100 — the split of the base `renewable-energy` percentage by how the supply was obtained, summing to it), `on-site-generation-kWh` (number, kWh), `grid-mix-basis` (string — the mix the residual supply is priced against). |

Two of the wire-format examples that carry `extensions`
([`example-response-device.json`](../examples/example-response-device.json) and
[`example-response-extended.json`](../examples/example-response-extended.json))
use the same `urn:uuid:96a3b405-2151-4b00-842e-02a5260331c1` name with a `pue`
member — an illustrative name for data defined outside the specification, minted
for these two files. The
third,
[`example-response-comprehensive.json`](../examples/example-response-comprehensive.json),
carries the six `greenhost.example` names in the rows above: **their definitions
are illustrative and live in the example document itself**, not in any published
page. `greenhost.example` is a reserved name (RFC 2606), so those URIs document
nothing and are served only to show what a publisher's own extension set looks
like when it reports water, waste and facility efficiency alongside the members
the specification defines.

---

## Real, sourced subjects

The entries below marked WITHHELD are kept so that the record of what was read stays
complete; those files are in `withheld/` and are not served.

### `withheld/cloudflare.com.json` — Cloudflare, Inc., CY2024 — WITHHELD, not served

| | |
|---|---|
| Source (`methodology-uri`) | <https://cf-assets.www.cloudflare.com/slt3lc6tev37/2lg914L21Lyfpcya6weavX/6ded4e6ca673dbc1197c6b772a92aa29/Emission_inventory_PDF__2024.pdf> (short link `https://cfl.re/impact-report-2024`) |
| Disclosure index | <https://www.cloudflare.com/impact/> |
| Retrieved | 2025-07-15 (original transcription), re-verified 2026-07-28/29 with no figure changing. `updated` is 2026-07-29 because the document's `provider` caveat text was expanded on that date; every numeric member is unchanged since the 2025-07-15 transcription. |
| Scope 1 / 2 (LB) / 3 | 198 / 62,782 / 43,071 tCO2e — all read |
| `carbon-footprint` | 106,051 tCO2e |
| Assurance | independently reviewed and verified by Shift Advantage |

Caveats, disclosed here and in the document's `provider`:

- **The 106,051 total is the sum of the three published location-based scope
  figures, not a row printed in the report.** The report's printed total row is
  the *market-based* 43,071 tCO2e (market-based Scope 2 is 0 for 2024). The
  document declares `carbon-accounting: "location-based"`, on which basis the
  sum is the correct total.
- **`energy-consumption` is omitted** because the 2025 Impact Report states two
  conflicting totals for CY2024 — 182.89 GWh in the GRI index and 177.89 GWh in
  the SASB index of the same document. Neither is published here.
- **`renewable-energy` is omitted.** Cloudflare states it *matched* its grid
  electricity with renewable energy purchases; that is a market-based matching
  claim, not a share of energy from renewable sources, and mapping it onto this
  member would overstate what the source says.

These figures were transcribed by the draft author from the source PDF cited
above. The canonical example set in `example-responses/` is entirely synthetic and
names no real organization; real-organization documents live only here, where each
figure's source and retrieval date are recorded.

### `withheld/akamai.com.json` — Akamai Technologies, Inc., CY2025 — WITHHELD, not served

| | |
|---|---|
| Source (`methodology-uri`) | <https://akasus-wp-objectstore.us-ord-1.linodeobjects.com/uploads/20260708171857/FY-2025-Climate-Related-Financial-Disclosure-Report-IFRS-S2-with-TCFD.pdf> |
| Metrics addendum (energy, clean-energy %) | <https://akamaisustainability.com/governance/metrics-addendum/> |
| Attestation (`verifiable-attestation-uri`) | <https://akasus-wp-objectstore.us-ord-1.linodeobjects.com/uploads/20260723123132/Akamai-2025-GHG-Verification-Statement.pdf> (404 on 2026-10-26; retrieved 2026-07-28) |
| Disclosure index | <https://www.akamaisustainability.com/> |
| Retrieved | 2026-07-28 / 2026-07-29 |
| Scope 1 / 2 (MB) / 3 | 70 / 173,000 / 180,350 tCO2e — all read |
| Energy | 1,082,840 MWh — read |
| Assurance | reasonable assurance, CY2025, Scope 1, 2 and selected Scope 3 categories 3 and 8 |

Caveats:

- **`carbon-footprint: 353,420`** is read from Akamai's FY25 Sustainability
  Report (posted 2026-07-27): "Gross GHG emissions (Scopes 1 + 2 + 3) —
  353,420 t CO₂e", stated on a "net market-based methodology … as of
  December 31, 2025" — the same market-based basis this document declares, and
  exactly the sum of the three scope members. (Until that report appeared, the
  climate-disclosure document published no gross-total row and this member was
  omitted; the FY25 report also independently re-confirms the 1,082,840 MWh
  energy figure and the 52% clean-energy row.)
- Location-based Scope 2 is 322,800 tCO2e. The market-based basis is declared
  and used; the location-based figure is not carried.
- **`renewable-energy: 52`** is the 2025 row of the metrics addendum. The
  narrative report separately describes procurement rising "from 56% to 59% of
  total energy consumption"; the two pages disagree on which year 59% belongs
  to. The addendum's explicit 2025 row is used, and the ambiguity is recorded
  here.

### `withheld/fastly.com.json` — Fastly, Inc., CY2024 — WITHHELD, not served

| | |
|---|---|
| Source (`methodology-uri`) | <https://investors.fastly.com/files/doc_governance/2025/Nov/26/2024-Fastly-Sustainability-Report-290db1.pdf> |
| Disclosure index | *omitted* — see caveats |
| Retrieved | 2026-07-29 (the origin intermittently blocks automated fetches; read via an Internet Archive capture of that exact URL) |
| Scope 1 / 2 (LB) / 3 | 102 / 10,987 / 35,222 tCO2e — all read |
| `carbon-footprint` | 46,311 tCO2e — read, and the scopes sum to it exactly |
| Energy / renewable | 36,179 MWh / 64.7% — read |

Caveats: the location-based basis is declared and used; the market-based total
is 37,506 tCO2e (Scope 2 5,091, Scope 3 32,314). `energy-consumption` is
electricity for equipment across the global PoP network and Fastly's offices,
which is the report's stated boundary. **`disclosure-uri` is omitted** (an
earlier revision pointed at `fastly.com/social-impact/`): that page returns 404,
has zero Internet Archive captures ever, and Fastly's sitemaps contain no
sustainability/impact/ESG landing page — the company appears to publish the
report only through its investor-relations document index, whose host
intermittently rejects non-browser clients. Rather than ship a link that times
out for automated consumers, the member is omitted; the report PDF itself is
the `methodology-uri` document.

### `mozilla.org.json` — Mozilla Foundation and Mozilla Corporation, CY2025

| | |
|---|---|
| Source (`methodology-uri`) | <https://assets.mozilla.net/pdf/Mozilla_Impact_Report_2026.pdf> |
| Disclosure index | <https://www.mozilla.org/en-US/impact/> |
| Retrieved | 2026-07-29 (2026 SEI Fact Sheet, PDF created 2026-06-30) |
| Scope 1 / 2 (MB) / 3 | 30 / 0 / 17,288 tCO2e — all read (Table 1, 2025 column) |
| `carbon-footprint` | 17,318 tCO2e — read, market-based, scopes sum exactly |

Caveats: inventories were prepared by Watershed. Mozilla publishes no
location-based total (the location-based purchased-electricity line for 2025 is
91 tCO2e; summing would be a derivation and is not published here). **No
absolute energy figure is published**, so `energy-consumption` is omitted.
`renewable-energy: 100` is the source's figure scoped to global leased office
and data-centre spaces ("In 2025, Mozilla sourced 100% renewable energy for all
of our global leased office and data center spaces"). The `disclosure-uri`
points at `mozilla.org/en-US/impact/`, which links the current fact sheet and
the report archive — the older `sustainability/` microsite is the 2023 report
and its emissions-data subpage still shows only 2019–2022. An earlier revision
of this document carried the CY2024 figures (22,515 total) from the 2025 fact
sheet; it was superseded on 2026-07-29 when re-verification found the 2026
edition.

### `wikimedia.org.json` — Wikimedia Foundation, CY2024

| | |
|---|---|
| Source (`methodology-uri`) | <https://upload.wikimedia.org/wikipedia/commons/d/d7/Wikimedia_Foundation_Environmental_Sustainability_Metrics_2024.pdf> |
| Disclosure index | <https://meta.wikimedia.org/wiki/Sustainability> |
| Retrieved | 2026-07-29 |
| Scope 1 / 2 / 3 | 0.00 / 12.95 / 4,195.49 tCO2e — all read |
| `carbon-footprint` | 4,208.44 tCO2e — read, scopes sum exactly |
| Energy | 5,425,584 kWh — read |

Caveats: **`carbon-accounting` is omitted.** The source does not label the
Scope 2 basis. Since 2021 the Foundation states it uses grid emission factors
"rather than the procurement decisions of our vendors", which is location-based
in substance — but inferring a declared basis from that would be the registry's
judgement, not the publisher's, so the member is left out. No renewable share is
published, so `renewable-energy` is omitted. Scope 1 is published as 0.00 ("our
new office space… does not burn natural gas onsite") and is carried as a
reported zero, not an omission.

### `withheld/microsoft.com.json` — Microsoft Corporation, **fiscal year FY25** — WITHHELD, not served

| | |
|---|---|
| Source (`methodology-uri`) | <https://aka.ms/SustainabilityFactsheet2026> (2026 Environmental Data Fact Sheet) |
| Disclosure index | <https://www.microsoft.com/en-us/corporate-responsibility/sustainability> |
| Retrieved | 2026-07-28, re-confirmed 2026-07-29 |
| Scope 1 / 2 (MB) / 3 (GHGP) | 170,887 / 2,707,428 / 18,243,000 tCO2e — all read |
| `carbon-footprint` | 21,121,000 tCO2e — read (GHGP, market-based) |
| Energy | 37,461,476 MWh — read |
| Assurance | Section 1 reviewed by Deloitte & Touche LLP |

**Fiscal-year caveat — read this before using the document.** FY25 is
**1 July 2024 – 30 June 2025**, not a calendar year, and Microsoft publishes no
calendar-year inventory. The specification's `period` member is an object with
exact `start` and `end` bounds, so the document carries
`2024-07-01T00:00:00Z` to `2025-07-01T00:00:00Z` and the `provider` text says
it is a fiscal year. (Earlier copies carried the calendar year `"2025"` and a
`reporting-period-basis` member in an extension; see
[Extension names served here](#extension-names-served-here).) A consumer comparing this declaration with a calendar-year one is
comparing offset periods.

Other caveats: the market-based basis is declared; location-based Scope 2 is
12,030,556 tCO2e and is not carried. Scope 3 and the total are the
GHG-Protocol figures; Microsoft separately reports 17,412,000 / 20,290,000 under
management's criteria, which are not carried. The published total is stated to
the nearest thousand, so the scopes sum to 21,121,315 against a published
21,121,000 — a rounding difference in the source, not a transcription error.
`renewable-energy: 100` is the Fact Sheet's direct-renewable-electricity figure.

**GitHub, Inc.** is consolidated inside this operational-control boundary and
publishes no inventory of its own, so no separate declaration is served for it.

### `withheld/ovhcloud.com.json` — OVH Groupe SA (OVHcloud), **fiscal year FY2025** — WITHHELD, not served

| | |
|---|---|
| Source (`methodology-uri`) | <https://corporate.ovhcloud.com/sites/default/files/2025-11/ovh_urd_2025_en_mel_25_11_14.pdf> (2025 Universal Registration Document; GHG table ESRS E1-6, energy ESRS E1-5) |
| Disclosure index | <https://corporate.ovhcloud.com/en/sustainability/> |
| Retrieved | 2026-07-28 |
| Scope 1 / 2 (MB) / 3 (MB) | 1,325 / 9,981 / 101,557 tCO2e — all read |
| `carbon-footprint` | 112,863 tCO2e — read, scopes sum exactly |
| Energy / renewable | 516 GWh / 100% — read |

**Fiscal-year caveat.** FY2025 is **1 September 2024 – 31 August 2025**. As with
Microsoft, `period` states the exact bounds, `2024-09-01T00:00:00Z` to
`2025-09-01T00:00:00Z`, and the `provider` text says it is a fiscal year.

Other caveats: market-based basis; the location-based figures (total 158,748,
Scope 2 58,087, Scope 3 99,336) are not carried. `energy-consumption` covers
**directly held datacentres only**; the URD separately estimates a further
28 GWh for datacentres OVHcloud does not operate. The standalone "FY25 Carbon
Balance" infographic PDF has no extractable text layer and was not used.

### `hetzner.com.json` — Hetzner Online GmbH, CY2024 (German sites)

| | |
|---|---|
| Source (`methodology-uri`) | <https://cdn.hetzner.com/assets/Uploads/downloads/Umwelterklaerung.pdf> (EMAS Umwelterklärung 2025, covering 2022–2024) |
| Disclosure index | <https://www.hetzner.com/unternehmen/nachhaltigkeit/> |
| Retrieved | 2026-07-29 |
| `carbon-footprint` | 272.5 tCO2e — read from the report's combined Scope 1 and Scope 2 figure for 2024 |
| Energy / renewable | 235 GWh / 100% — read |
| Assurance | EMAS-validated by verifier DE-V-0404, 21 July 2025; EMAS registration DE-158-00156 |

Caveats: **German sites only** (Gunzenhausen, Falkenstein, Nürnberg). The 272.5
figure is **Scope 1 and Scope 2 combined, market-based** — no split is
published, so `scope-1`, `scope-2` and `scope-3` are all omitted rather than
guessed. **Scope 3 is not yet reported** (the environmental programme targets
end of 2027). `energy-consumption` is datacentre electricity only; company-wide
consumption adds about 1.8 GWh of conventional supply, giving a company-wide
renewable share above 99.5%. The "77,000 tonnes reduced" line on the landing
page is an avoided-emissions claim, not an inventory figure, and is excluded.

### `automattic.com.json` — Automattic Inc. (data centres), **CY2020**

| | |
|---|---|
| Source (`methodology-uri`) | <https://wordpress.com/blog/2020/09/21/toward-zero-reducing-and-offsetting-our-data-center-power-emissions/> |
| Disclosure index | <https://automattic.com/sustainability/> |
| Retrieved | 2026-07-28/29 |
| `carbon-footprint` | 1,850 tCO2e — read ("an overall figure of 1,850 tonnes of CO2e for 2020") |
| Renewable | ~50% — read ("As of 2020, about 50% of our data center energy needs come from renewables") |
| `scope-3` | 1,850 tCO2e — read: the source classifies the figure ("we treat the emissions from data center power use as being in Scope 3") |

Caveats: **data-centre operations only** — it excludes travel and everything
else, and Automattic has never published a scoped inventory. **The figure is
2020-vintage, six years old at the time of mapping, and is the most recent one
Automattic publishes.** `carbon-accounting` is omitted because the source never
states a basis; `scope-3` carries the whole figure because the source classifies
it as Scope 3, and `scope-1/2` are omitted because neither is published.
`measurement-method` is `hardware-estimated` because the source's method is an
estimate built from the operator's own hardware inventory — server power draw
multiplied by 1.5 as a PUE proxy ("multiply that by 1.5 to obtain a
conservative estimate that accounts for power usage effectiveness") — computed
by Automattic itself, not by a third party, so `third-party-modeled` would
misattribute it. This
document is kept deliberately: `period` and `updated` exist so a
consumer can see staleness rather than have to guess at it.

---

### `hmrc.gov.uk.json` — HM Revenue and Customs, **financial year 2025-26**

| | |
|---|---|
| Source (`methodology-uri`) | <https://assets.publishing.service.gov.uk/media/6a4f66c406e7256c331df8a2/HMRC_annual_report_and_accounts_2025_to_2026.pdf> (Annual Report and Accounts 2025 to 2026, published 9 July 2026; Annex 3, PDF page 282) |
| Retrieved | 2026-10-02 (read by two independent readers and checked by a third against the PDF) |
| `carbon-footprint` | 30,310 tCO2e — read: "Total gross emissions … 30.31" in a table headed "tCO2e, 000s", column 2025-26 |
| Energy | 115,351 MWh — the SUM of the five rows filled for 2025-26 under "Energy consumption (kWh, 000s)": electricity non-renewable 2,692, electricity renewable 54,871, gas 52,170, oil 290, Stratford district heating 5,328 |

Caveats: financial year, carried as `period` `2025-04-01T00:00:00Z` to `2026-04-01T00:00:00Z`; Scope 1 and 2 are published only combined (21.60 thousand tCO2e) and Scope 3 only for business travel (7.48 thousand), so no scope member is carried; no accounting basis stated. The 2024-25 column of the new report matches the figures previously served (33.16 / 120,160), so nothing was restated.

### `home.cern.json` — CERN, CY2024

| | |
|---|---|
| Source (`methodology-uri`) | CERN Environment Report 2023-2024 (Vol. 4, 2025), doi:10.25325/CERN-Environment-2025-004 |
| Retrieved | 2026-10-01 |
| Scope 1 / 2 (LB) | 170,024 / 66,965 tCO2e — read ("In 2023 and 2024, respectively: Direct Scope 1 emissions amounted to 170 482 and 170 024 …; Indirect Scope 2 … 63 572 and 66 965 tCO2e"; "The Organization reports according to the location-based methodology") |
| Scope 3 | 114,283 tCO2e — the SUM of 11,553 (excluding procurement) and 102,730 (procurement), both read |
| `carbon-footprint` | 351,272 tCO2e — the SUM of the three scopes; no all-scope total is printed |
| Energy | 1,333 GWh — the SUM of "1 290 GWh in 2024" of electricity and "43 GWh … of energy generated by fossil fuels" |

### `commission.europa.eu.json` — European Commission (EMAS sites), CY2024

| | |
|---|---|
| Source (`methodology-uri`) | Environmental Statement 2025 (data 2024), doi:10.2774/3841514 |
| Retrieved | 2026-10-01 |
| Scope 1 / 2 / 3 | 24,085 / 6,110 / 131,832 tCO2e — read (Table 3.1, last column) |
| `carbon-footprint` | 162,026 tCO2e — read ("Sum … 162 026"; also the 2024 total of Figure 3.1's table); the scopes add to 162,027 through the source's rounding |
| Energy | 266,358 MWh — read (Table 4.1, "Commission", 2024) |

Caveat: the headline table does not label the Scope 2 method (an annex shows both bases), so `carbon-accounting` is omitted.

### `eca.europa.eu.json` — European Court of Auditors, CY2024

| | |
|---|---|
| Source (`methodology-uri`) | Environmental statement 2025 presenting results for 2024 |
| Retrieved | 2026-10-01 |
| `carbon-footprint` | 9,108 tCO2e — read ("Gross annual emissions Total emissions (tCO2e) 9 108") |
| Energy | 5,912 MWh — read ("Total energy consumption (MWh) 5 912") |
| Renewable | 94.4% — read ("Renewable energy share 94.4 %") |

### `ema.europa.eu.json` — European Medicines Agency, CY2024

| | |
|---|---|
| Source (`methodology-uri`) | 2024 Environmental Statement, "Reporting on performance for 1 January to 31 December 2024" |
| Retrieved | 2026-10-01 |
| `carbon-footprint` | 2,480.2 tCO2e — read (Table 5, "Total Emissions of CO2, CH4, N2O, HFCs, PFCs, NF3 and SF6 … 2.480,2") |
| Energy | 3,574.8 MWh — read ("Total energy (MWh) … 3.574.8") |
| Renewable | 67% — read ("Share of energy from renewable source (%) … 67%") |

### `eea.europa.eu.json` — European Environment Agency, CY2024

| | |
|---|---|
| Source (`methodology-uri`) | Environmental statement report 2024 (EEA corporate report 02/2025) |
| Retrieved | 2026-10-01 |
| `carbon-footprint` | 617 tCO2e — read (Table 5.1, "Carbon footprint of the EEA including scope 1, 2 and 3 of the Greenhouse Gas Protocol methodology, in particular staff business travel … 617 tCO2e") |
| Energy | 1,165,784 kWh — read (Table 3.4, "Total direct", 2024) |

Caveat: the 617 tCO2e equals the total of Table 3.14, "CO2 emissions from travel and meetings"; the document says so in band.

### `thegreenwebfoundation.org.json` — Green Web Foundation, CY2023 (digital estate)

| | |
|---|---|
| Source (`methodology-uri`) | <https://www.thegreenwebfoundation.org/.well-known/dist.json> — the Foundation's own machine-readable file, in its Digital Impacts Schema and Taxonomy (DIST) v0.0.1, `verification: "self_reported"`, period 2023-01-01 to 2023-12-31 |
| Cross-check | <https://www.techcarbonstandard.org/case-studies/green-web-foundation/overview>, the method pages that every entry of the file cites: "Total Emissions: 496 kgCO2e/year" |
| Disclosure index | <https://www.thegreenwebfoundation.org/> |
| Retrieved | 2026-10-01 |
| Entries read (kgCO2e) | upstream employee hardware 186; operational employee devices 116, networking 40; cloud services 27; downstream end-user devices 117, network data transfer 10; all other entries 0; SaaS `null` |
| `carbon-footprint` | 496 kgCO2e |

Caveats:

- **The total is a sum, not a printed row.** `dist.json` states no total. The
  `upstream:employee_hardware` entry (186) appears **twice** in the file as
  retrieved; counted once, the entries add to 496, which is the total the cited
  method pages print. Counted twice they would add to 682, which no source
  supports.
- **Digital estate only.** The figure covers the organization's technology
  footprint in Technology Carbon Standard categories, not a full GHG inventory.
- GHG Protocol scopes, an accounting basis and energy are not in the source and
  are omitted. The SaaS category has no value in the source ("Reliable data not
  available") and contributes nothing.
- This is a mapping of a document the subject already publishes in another
  machine-readable format; the two are complementary (an organization's estate
  per year there, one declaration at a fixed address here).

### `scottlogic.com.json` — Scott Logic Limited, CY2025

| | |
|---|---|
| Source (`methodology-uri`) | <https://scottlogic.cdn.prismic.io/scottlogic/kZE3OZhZL4ljNWHy_EnvironmentalImpactReport2025.pdf> (Environmental Impact Report 2025, pages 4–5) |
| Disclosure index | <https://www.scottlogic.com/who-we-are/sustainability> |
| Retrieved | 2026-10-02 (read by two independent readers and checked by a third against the PDF); the CY2024 emissions served until then (0 / 41 / 489, total 530) are restated unchanged in the 2025 report; the CY2024 energy figure (226,110 kWh) is not restated there |
| Scope 1 / 2 / 3 | 0 / 39 / 431 tCO2e — all read (page 4, "Scope 2 – 39 tCO2e (8.2%)" etc., and the table on page 5) |
| `carbon-footprint` | 470 tCO2e — read: "(Market-based) Total … 470" |
| Energy | 214,219 kWh — read: "We consumed 214,219 kWh of energy" |

Caveats:

- Market-based basis as labelled in the report's total row; no location-based
  total is printed.
- The subject also publishes its technology estate in its own `tcs.json`
  (Technology Carbon Standard); that breakdown (123 tCO2e in the report's table)
  is a part of the organizational total and is not carried here.
- `renewable-energy` is omitted: the report says only that it was ahead of its
  2025 target to procure 100% renewable or low-carbon electricity, and gives no
  share.

### `withheld/torchbox.com.json` — Torchbox, CY2024 — WITHHELD, not served

**Withheld on 2026-10-02.** The "Copyright" section of <https://torchbox.com/privacy/>
reads: "No material, graphics, sounds, text, animation, design, interactive ideas, or
conceptual ideas from this site may be copied, uploaded, posted, modified or distributed in
any way … The use of any such material on any other website or computer environment is
prohibited unless agreed otherwise by the company." That is a prohibition, so rule 7 applies.
It had been served since 2026-10-01 under the earlier finding "no terms page found"; the terms
sit on the privacy page, which that check missed. The 2025 figures were also read (238.4
tCO2e location-based; Scope 1 / 2 / 3 = 7.7 / 2.1 / 228.6) and are not served either. The file
can return if Torchbox agrees in writing.

| | |
|---|---|
| Source (`methodology-uri`) | <https://torchbox.com/about/impact-report-2024/> (sustainability section) |
| Disclosure index | <https://torchbox.com/sustainability-policy/> |
| Retrieved | 2026-10-01 |
| `carbon-footprint` | 265.02 tCO2e — read: "our total location-based emissions fell to 265.02 tCO₂e" |
| Scope 1 / 2 (LB) | 8.59 / 2.4 tCO2e — read |

Caveats:

- **`scope-3` is omitted.** The page gives Scope 3 as "95.8% of total emissions"
  and as four category figures, never as a total; computing one would be the
  operator's arithmetic, not the subject's figure. The two scope members carried
  therefore account for only part of `carbon-footprint`, which the document's
  `provider` says in band.
- Market-based Scope 2 is 0 (renewable tariff); the location-based basis is
  declared and used.

### `withheld/scaleway.com.json` — Scaleway, CY2024 — WITHHELD, not served

| | |
|---|---|
| Source (`methodology-uri`) | <https://www-uploads.scaleway.com/Impact_Report2025_22ee3a8232.pdf> (Impact Report 2025, pages 22–25) |
| Disclosure index | <https://www.scaleway.com/en/environmental-leadership/> |
| Retrieved | 2026-10-01 |
| Scope 1 / 2 (LB) / 3 (LB) | 63 / 3,155 / 15,066 tCO2e — all read ("Carbon footprint in 2024 (tons of CO2e)") |
| `carbon-footprint` | 18,284 tCO2e — read, the table's total, equal to the sum of the scopes |
| Energy | 132,881 MWh — read (key figures: electricity consumption) |
| Renewable | 100% — read (data-centre energy from renewable sources, Guarantee of Origin) |

Caveats:

- **The report prints two totals.** The key-figures tile shows "118,284 Tonne of
  Co2e"; the table shows 18,284, which is what its three scopes add up to. The
  table's figure is used for that reason; which of the two the subject intends
  is for the subject to say.
- `renewable-energy` rests on Guarantees of Origin, as the report states.

### `infomaniak.com.json` — Infomaniak Group SA, CY2024

| | |
|---|---|
| Source (`methodology-uri`) | <https://news.infomaniak.com/wp-content/uploads/2026/10/Bilan_gaz_a_effet_de_serre_2024.pdf> (prepared by ecoLive; linked from <https://news.infomaniak.com/en/co2-report-2024/>) |
| Disclosure index | <https://www.infomaniak.com/en/ecology> |
| Retrieved | 2026-10-01 |
| `carbon-footprint` | 2,124.8 tCO2e — read: "Émissions totales (hors datacenter) … 2 124,8" (page 5, column 2024) |

Caveats:

- **The total excludes the construction of a data centre**, which the report
  books separately to 2023 (1,961.9 tCO2e).
- Scopes are omitted: Scope 1 and 2 are given only together ("43,5 tCO2e sur ses
  scopes 1 et 2") and Scope 3 only as a share (97,95%).
- No accounting basis is declared for the total, and the electricity quantity
  appears only in a chart, so `carbon-accounting` and `energy-consumption` are
  omitted.

### `go.eco.json` — Big Room Inc. (.eco registry), **fiscal year FY2025**

| | |
|---|---|
| Source (`methodology-uri`) | <https://go.eco/impact/ghg-report-2025/> (ISO 14064 inventory; "validated by Inhabit") |
| Disclosure index | <https://go.eco/impact/> |
| Retrieved | 2026-10-01 |
| Period | "October 1, 2024 to September 30, 2025" |
| Scope 1 / 2 / 3 | 0 / 0 / 3.96 t CO2e — all read ("Total emissions by scope") |
| `carbon-footprint` | 3.96 t CO2e — read, the table's total |

Caveats:

- **Fiscal year, not calendar year.** `period` states the exact bounds,
  `2024-10-01T00:00:00Z` to `2025-10-01T00:00:00Z`.
- No accounting basis is named and no energy total is published; both are
  omitted.

---

## Synthetic subjects (reserved `.example` names, RFC 2606)

These exist so that the full optional-member surface of the specification is
exercised by a live endpoint **without a single fabricated figure ever being
attributed to a real organization**. Their numbers are invented. Each says so,
in capitals, in its own `provider` member, and the index page badges them
`synthetic`.

### `retailer.example.json`

A synthetic organization-wide annual inventory (`2025`) exercising the widest
optional member set: energy with a non-default unit (MWh), a market-based total
with a full scope 1/2/3 breakdown, carbon intensity, an annualized figure,
renewable share and a disclosure link.

Until -07 it also carried a reverse-domain extension member
(`example.retailer.pue`). Draft -07 **closes** the top-level member set — a
publisher MUST NOT add a member of its own — so that member was removed rather
than re-homed: the `extensions` mechanism that replaces it is demonstrated on
`tenant-demo.example.json` below, with the draft's own worked extension name,
and on the four fiscal-year subjects above (two of them withheld) with this registry's.

Internally consistent by construction: 4,310 + 9,888 + 114,260 = 128,458 tCO2e,
and 41,200 MWh × 240 gCO2e/kWh = 9,888 tCO2e (the Scope 2 figure). Source: none
— **invented**. `methodology-uri` points at this gateway's own
[`METHODOLOGY.md`](../METHODOLOGY.md), which says so.

### `saas-platform.example.json`

A synthetic software service (`2025`) reporting a Software Carbon Intensity
score with its mandatory `functional-unit`, to exercise that co-occurrence rule
on a live endpoint. 1,860 MWh × 373 gCO2e/kWh = 693.78 tCO2e. Source: none —
**invented**. `methodology-uri` points at
[`METHODOLOGY.md`](../METHODOLOGY.md).

### `cloud-demo.example.json` — an upstream provider's tenant-scoped declaration

A synthetic cloud provider reporting what it **states it delivered to one
customer** in `2025`: `target-type: "tenant"` and an opaque tenant identifier
(`t-7f3a9c41`) as `target`, which is the shape draft -10 Section 3.5 (Upstream Declarations)
describes for an upstream that reports per customer. The identifier is
deliberately opaque: naming the customer in the provider's public declaration
would disclose the commercial relationship to every reader.

180,000 kWh and 48 tCO2e, with the delivered energy under the provider's own
Scope 2 (48 tCO2e), and 180,000 kWh × 267 gCO2e/kWh ≈ 48 tCO2e. Source: none
— **invented**. `methodology-uri` points at
[`METHODOLOGY.md`](../METHODOLOGY.md).

### `tenant-demo.example.json` — a downstream organization, with `upstream` and `extensions`

The other end of that relationship, and the live counterpart of the draft's
"Organization with Upstream Providers and Extensions" example. A synthetic
organization's annual inventory for `2025` (1.2 GWh, 310 tCO2e, scopes
35 + 115 + 160 = 310) that additionally carries:

- **`upstream`** — one entry, `role: "cloud"`, whose `declaration` is the URL
  at which **this gateway actually serves** `cloud-demo.example`. The file
  writes that URL with the leading token `{base}`, which the loader resolves
  against `BASE_URL` (falling back to the reference deployment's origin) before
  the declaration is validated or served, so the member names a real,
  retrievable declaration on whatever origin the gateway runs. A consumer's
  `sustainability-fetch …/tenant-demo.example --upstream` therefore walks a
  chain that genuinely resolves, and finds 180,000 kWh / 48 tCO2e to sit inside
  the subject's own 1,200,000 kWh / 310 tCO2e — `consistent`, which is evidence
  about consistency between two self-asserted claims and never proof of either.
- **`extensions`** — the draft's own worked example, reproduced verbatim: the
  water and waste members under
  `https://acme.example/esg/extensions/water-and-waste`, and
  `packaging-recycled-percent` under
  `urn:uuid:16c36135-e6ae-40f9-a972-015eefc68845`. An `extensions` key is an
  absolute URI compared as a string. The first is the `https` form — a name under
  the definer's own control that also points a human at the documentation of what
  the members mean (`acme.example` is reserved by RFC 2606, so this particular one
  documents nothing; a real definer's would) — and the second is the `urn:uuid:`
  form, for a definer that wants a name independent of any domain. Nothing is ever
  fetched from either. A consumer that does not implement a definition ignores the
  value and never dereferences anything inside it.

Source: none — **invented**. `methodology-uri` points at
[`METHODOLOGY.md`](../METHODOLOGY.md).

### `sfc-network.example.json` — a network-level subject

A synthetic many-party system reporting **one annual, system-wide figure set**
for `2025` — the level at which a whole-network claim can be read at all, as
distinct from the per-operator level below. `target-type` is **`service`**: the
enum has no `network` value, and `service` is its classification for a system
that is not an origin, an organization, a device or a tenant. The period is a
whole calendar year (`2025`), because a system-wide annual total is what the
figures are.

800 MWh and 95.5 tCO2e, internally consistent on every axis a consumer can
cross-check: 0 + 33.1 + 62.4 = 95.5 tCO2e; 800,000 kWh x 41.4 gCO2e/kWh =
33.12 tCO2e against the declared market-based `scope-2` of 33.1 (0.06%
rounding); 95.5 tCO2e = the declared 95,500 `estimated-annual-emissions-kgCO2e`.
MWh is used rather than GWh so the energy figure stays an integer. The
`verifiable-attestation-uri` is a reserved-name URI that dereferences to
nothing — presence of that member is evidence of nothing, here or anywhere.
Source: none — **invented**. `methodology-uri` points at
[`METHODOLOGY.md`](../METHODOLOGY.md). `updated` is 2026-10-03 because the
`provider` text was extended that day (what `net-zero-status` means, and the
system-wide boundary); no figure changed.

It carries three extension names — `hardware-lifecycle`, `carbon-neutrality` and
`network-topology`, all under `https://andreibesleaga.com/sfc/extensions/` (see
[Extension names served here](#extension-names-served-here)) — for the three
kinds of data this specification does not define and a network-level subject
nevertheless has to state: what its hardware is and how long it lives, what its
offset-coverage position (the framework's "net zero", not a neutrality claim) is and
what backs it, and how the network is actually
constituted. Their normative definitions live in
[SFC profile 2.0](https://github.com/andreibesleaga/awesome-blockchain-greentech/blob/main/Innovative%20Projects/SFC_COMPLIANCE.md), not here; a
consumer that does not implement them ignores the values and dereferences
nothing.

### `sfc-operator.example.json` — one operator inside that network

The other level of the same picture: a single node operator, `target-type:
"origin"`, `hardware-metered` at its own machines, 4,820 kWh and 0.19 tCO2e for
`2025` (4,820 kWh x 39.4 gCO2e/kWh = 0.19 tCO2e, carried as the whole of its
market-based Scope 2). Source: none — **invented**. `methodology-uri` points at
[`METHODOLOGY.md`](../METHODOLOGY.md).

What it demonstrates that the network document cannot:

- **No `upstream`** — the operator meters its own machines and buys no capacity
  from another publisher, so it has no supplier to name. It must not borrow
  `cloud-demo.example`: that declaration states what the cloud provider
  delivered to ONE customer (`tenant-demo.example`), and a consumer comparing
  this operator's 4,820 kWh with it would report the operator as under-reported.
  An operator that rents capacity names its own provider's declaration about
  it, as `sfc-compliance/examples/sfc-operator.example.json` does.
- **Membership, in band** — `member-of-network: "sfc-network.example"` under the
  `network-topology` extension name. `upstream` is the wrong mechanism for this:
  a network is not a supplier of energy or capacity to its operator, and
  overloading `upstream` would make a chain walk sum the same electricity twice.
  Without this member a per-operator declaration cannot be attributed to its
  network by machine at all.

  The profile's companion member `network-declaration` (the network's own
  declaration URI) is **omitted rather than guessed**: `{base}` is resolved only
  inside `upstream[].declaration`, so the only way to name this gateway's own
  `sfc-network.example` document from inside `extensions` would be to hard-code
  one deployment's origin, which would be false on every other one. Omission
  carries "not stated", which is true; a wrong absolute URI would not be.

Read together, the two files are the two levels at which a many-party system is
reported: a whole-network annual total that can be compared with a system-wide
expectation, and a per-operator declaration that can be compared with nothing of
the sort. A figure read at one level says nothing about the other, and neither
document labels itself compliant with anything — this specification's documents
carry self-asserted figures, never verdicts.

### `kepler-demo.example` — generated in code, no data file

Not a file in this directory. It is produced at startup by the
`kepler-prometheus` adapter of `sustainability-wellknown-publisher`, running in
**replay mode** against a recorded Prometheus `/api/v1/query` response
(`src/adapters/kepler-replay.ts`). It demonstrates the real generation path an
operator would use — Kepler exports joule counters, Prometheus stores them, the
adapter sums and converts them — with the network call replaced by a fixture.
The recorded counters are invented (two nodes at roughly 125 W average across
2025). See [GUIDE.md](../GUIDE.md#wiring-an-adapter).

### `sfc-ledger-demo.example` — generated in code, no data file

Not a file in this directory. It is produced at start-up by the gateway's own
`sfc-ledger-bridge` adapter (EXPERIMENTAL; `src/adapters/sfc-ledger-bridge.ts`)
from the recorded ledger excerpt in `src/adapters/sfc-ledger-fixture.ts`: one
operator's signed monthly `EnergyAttested` and `CarbonAttested` events for
January to April 2026, its Registry key and its signed allocation of one retired
tonne, under SFC ledger profile 1.2. April reproduces the worked example
of the SFC ledger-bridge paper; January to March are invented so that the chains
can be walked. Every signature, the declaration's own included, is made with the
public RFC 8032 test key. The excerpt is served at
`/sfc-ledger-demo.example/input`, which the declaration names as its
`ledger-access-uri`. Source: none — **invented**. See
[METHODOLOGY.md](../METHODOLOGY.md) §4 and §6.

### `sfc-ledger-demo-2.example`, `sfc-network-2.example`, `sfc-operator-2.example` — generated in code, no data file

Three subjects of SFC profile 2.0 (spec:
[SFC_COMPLIANCE.md](https://github.com/andreibesleaga/awesome-blockchain-greentech/blob/main/Innovative%20Projects/SFC_COMPLIANCE.md)),
all replays, none a file in this directory. Each is signed with the public RFC 8032 test
key (nobody's statement) and each names a reserved `.example` network. Every figure is
**invented**; they come from the test vectors of the profile
(`sfc-compliance/vectors/`, the three-operator network `ledger.example`).

| Subject | What it is | How it is made |
|---|---|---|
| `sfc-ledger-demo-2.example` | The market-based network declaration for the calendar year 2025, with `ledger-evidence-2`, `hardware-lifecycle`, `carbon-neutrality` and `network-topology` (spec 7.4, 8). `updated` is 2026-02-10T09:00:00Z, the cut-off. | Written by the `sfc-ledger-bridge` adapter (`src/adapters/sfc-ledger-2/bridge.ts`) from the recorded ledger read in `src/adapters/sfc-ledger-fixture.ts` (excerpt format 2, 90 events, three Registry entries). The read is served at `/sfc-ledger-demo-2.example/input`, which the declaration names as its `ledger-access-uri`. Both checks run on the served document at boot. |
| `sfc-network-2.example` | The reference network declaration of `sfc-compliance/examples/sfc-network.example.json`: its first object, the market-based primary. The file holds two objects (the primary and its location-based pair, spec 7.3); a gateway subject relays one, so the pair is not served. | The object is copied into `src/adapters/sfc-ledger-fixture.ts` (the gateway image is built from this folder alone) and a test compares the copy with the file. The publisher library signs it again, so `signed` differs from the file's string and carries the same payload. |
| `sfc-operator-2.example` | The reference operator declaration of `sfc-compliance/examples/sfc-operator.example.json`: one operator, January 2025, with `member-of-network`. | As the previous row. |

To run both 2.0 checks (shallow and deep) that the script makes on these demos, with the commands and the measured result counts, see [METHODOLOGY.md](../METHODOLOGY.md) §4, "Running the 2.0 checks on these three demos"; the script is not a full SFC 2 verifier. A test runs the same checks and keeps those counts true.

`sfc-ledger-demo.example` (ledger profile 1.2, excerpt format 1) is unchanged and frozen (external material cites this exact document, so its bytes never change; a test pins their SHA-256).
The `disclosure-uri` of `sfc-ledger-demo-2.example` names `_sfc-disclosures.example.json`
in this directory, a small synthetic index of filed reports; it begins with an underscore so the gateway does not
load it as a subject. Source: none — **invented**. See [METHODOLOGY.md](../METHODOLOGY.md) §4.

---

## The gateway's own report

`/.well-known/sustainability-data` reports on the gateway service itself. It is
a **modelled estimate**, not a measurement, and every assumption behind it —
including the source and the limitations of the grid carbon intensity factor —
is stated in [`METHODOLOGY.md`](../METHODOLOGY.md). It too is generated by a
publisher adapter rather than written by hand.

---

## Still unverified

Not published, because no primary-source read has been done by the operator:
Google, Amazon Web Services, Equinix, Digital Realty, and any subject whose
figures exist only in a news article or an aggregator database.

**Do not** fill these in from memory, from a news article, or from an aggregator
site. Read the primary document, quote it into a row here, then publish.

## Read, and deliberately not published

Read on 2026-10-01 and left out, because publishing them would need the
operator to decide something the source does not say (rule 4):

| Subject | Figure in its own source | Why it is not here |
|---|---|---|
| Wagtail (websites built with it, 2024) | "6,326.87 tons" of CO2 per year for 4,889 sampled sites | the unit is written as "tons of CO2"; metric tonnes of CO2e is an assumption until the subject confirms it |
| Mightybytes (2024) | "22.08 metric tons" | the gas basis is not named |
| Low-tech Magazine, solar server | 9.53 kWh, 3 December 2018 to 24 November 2019 | the period is not a calendar year, month or day |
| Wholegrain Digital | 27.7 tonnes CO2e for "2022/23" | the year's dates are not stated |
| Fairphone 5, Framework Laptop, Apple iPhone 17 | 42.1, 200 and 55 kg CO2e | life-cycle totals over three to five years of use, not emissions of a reporting period: `carbon-footprint` is defined as emissions "during the period" |
| PlanetHoster | PUE and "100%" renewable per data centre | no dated period and no energy or carbon total |
| World Bank | Scope 1 7,269, Scope 2 (LB) 28,548, Scope 3 162,280 tCO2e (FY24) | its terms allow reproduction "for noncommercial purposes" only, which this registry's open licences cannot carry |
| European Central Bank | 2025 environmental statement | the statement says "Reproduction for educational and non-commercial purposes is permitted"; non-commercial only |

**Live sourcing was considered and rejected.** Two of the subjects above publish
machine-readable files of their own (`dist.json`, `tcs.json`) that a gateway
could fetch at request time. It does not: a live fetch would publish figures
nobody has read, and the first file contains a duplicated entry that a
mechanical sum would turn into a wrong total. Every real document here is a
dated transcription with its source and caveats recorded above.

## Rights in the sources

What each source's own published terms say about reusing its content, as read on
2026-10-01 (the quotations are short extracts; the pages are the authority). A
document is served only under rule 7. This record is not legal advice.

| File | Source terms found | Served? |
|---|---|---|
| `wikimedia.org.json` | the source PDF's Wikimedia Commons page: "licensed under the Creative Commons Attribution-Share Alike 4.0 International license" | **yes** — attribution, licence link, "reformatted" and no-endorsement statement in `provider`; the document is offered under CC BY-SA 4.0 |
| `thegreenwebfoundation.org.json` | how-to-cite page: website content "published under the same Creative Commons Attribution License" (CC BY 4.0), "please attribute your use to the Green Web Foundation, linking back to our website"; `dist.json` itself states no licence; the Foundation's how-to-cite page adds "For data we publish, we use the permissive Open Database License", which `provider` now names | **yes** — attribution and link in `provider` and `disclosure-uri` |
| `mozilla.org.json` | mozilla.org: text "available under the Creative Commons Attribution Share-Alike 3.0 Unported license, or any later version"; the fact-sheet PDF states no licence; trademarks may be used "in text to truthfully refer to" Mozilla | **yes** — attribution in `provider`; offered under CC BY-SA 4.0 |
| `scottlogic.com.json` | the report PDF and scottlogic.com state a copyright line only; no reuse terms found (the Technology Carbon Standard site is CC BY-SA 4.0, but no figure here comes from it) | **yes** — figures only, with the notice and the removal procedure |
| `hetzner.com.json` | "© 2026 Hetzner Online GmbH. All Rights Reserved."; no reuse clause found except for press images | **yes** — figures only |
| `automattic.com.json` | copyright line only; the terms restrict trademarks ("doesn't grant you any right or license to reproduce or otherwise use any Automattic or third-party trademarks"), not the blog's content | **yes** — figures only; the name is used only to identify the source |
| `withheld/torchbox.com.json` | torchbox.com/privacy/, "Copyright": "The use of any such material on any other website or computer environment is prohibited unless agreed otherwise by the company" | **no** — withheld |
| `go.eco.json` | "© 2026 Big Room Inc."; no website terms found | **yes** — figures only |
| `infomaniak.com.json` | each PDF page "© ecoLive" (the consultancy that prepared it); the report says it "peuvent être utilisés dans la communication de l'entreprise" and that "Les parties A (Bilan climatique) et C (Annexes) peuvent être transmises aux clients"; no prohibition on third parties found | **yes** — figures from part A only |
| `hmrc.gov.uk.json` | the page: "This publication is licensed under the terms of the Open Government Licence v3.0 except where otherwise stated" | **yes** — OGL attribution statement in `provider` |
| `home.cern.json` | the report: "CERN publishes this volume open access under the Creative Commons Attributions (CC BY) 4.0 licence … excepting the images" | **yes** — attribution in `provider`; no image used |
| `commission.europa.eu.json` | the statement: reuse "authorised under a Creative Commons Attribution 4.0 International (CC BY 4.0) licence" (Commission Decision 2011/833/EU) | **yes** — attribution in `provider` |
| `eca.europa.eu.json` | the statement: "the ECA's content owned by the EU is licensed under the Creative Commons Attribution 4.0 International (CC BY 4.0) licence" | **yes** — attribution in `provider` |
| `ema.europa.eu.json` | the statement: "Reproduction is authorised provided the source is acknowledged" | **yes** — source acknowledged in `provider` |
| `eea.europa.eu.json` | the report: "published under a Creative Commons Attribution 4.0 International (CC BY 4.0) licence" | **yes** — attribution in `provider` |
| `withheld/scaleway.com.json` | legal notice: contents "(including data, information …)" — "Any reproduction … or quotation, in whole or in part … is strictly prohibited except as provided by law or expressly authorised" | **no** |
| `withheld/microsoft.com.json` | terms of use: "You may not … copy, distribute … reproduce, publish … any information … obtained from the Services"; documents may be used only for "non-commercial or personal use" and "will not be copied or posted on any network computer" | **no** |
| `withheld/ovhcloud.com.json` | website terms: "Any partial or full reproduction or representation of the website or its components … is prohibited without the express consent of OVH" | **no** |
| `withheld/cloudflare.com.json` | website terms: "Except as expressly authorized by Cloudflare you may not make use of the Materials" (Materials include "information, data"); the PDF "is the property of Cloudflare" | **no** |
| `withheld/akamai.com.json` | "All rights reserved"; the only grant found allows copying "without modification" with the copyright notice, and is worded for www.akamai.com | **no** |
| `withheld/fastly.com.json` | the investor site refuses automated reading, so its terms could not be read | **no**, until a person has read them |

A withheld document goes back into service only when the organization agrees in
writing, or when its terms are found to allow it; record which here, with the date.

