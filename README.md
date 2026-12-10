# The 'sustainability-data' Well-Known URI
## IETF Internet-Draft (Independent Submission)

[![full-verify](https://github.com/andreibesleaga/rfc-sustainability-wellknown/actions/workflows/full-verify.yml/badge.svg)](https://github.com/andreibesleaga/rfc-sustainability-wellknown/actions/workflows/full-verify.yml) [![npm publisher](https://img.shields.io/npm/v/sustainability-wellknown-publisher?label=publisher)](https://www.npmjs.com/package/sustainability-wellknown-publisher) [![npm consumer](https://img.shields.io/npm/v/sustainability-wellknown-consumer?label=consumer)](https://www.npmjs.com/package/sustainability-wellknown-consumer)

Datatracker: [draft-besleaga-sustainability-wellknown](https://datatracker.ietf.org/doc/draft-besleaga-sustainability-wellknown/)

**Author:** Andrei Nicolae Besleaga

**Status:** an individual Internet-Draft on the IETF Independent Submission Stream, proposed as an Informational RFC. The latest posted revision, `-12` (posted 2026-10-28), is under review by the Independent Submissions Editor; it removes one sentence after the CDDL at the Editor's comment on `-11`, and like `-11` it keeps the `-10` wire format, in which every date is an RFC 3339 `date-time` and every token member takes one of a listed set. An IANA well-known URI registration is requested ([protocol-registries/well-known-uris#95](https://github.com/protocol-registries/well-known-uris/issues/95)) and parked until the draft is adopted on a stream. Revision history: [internet-drafts/README.md](internet-drafts/README.md) and [internet-drafts/CHANGELOG.md](internet-drafts/CHANGELOG.md); the registration and naming case: [ADOPTION.md](ADOPTION.md). Current repo software implements Internet-Draft version `-10`, whose wire format `-11` and `-12` keep: the publisher and the consumer `0.8.2`, the gateway `0.3.0`.

Presented at the IRTF Sustainability Research Group (IETF 126, July 2026); Independent Submission under review.

---

## What this defines

> **The one distinction to hold onto:** the *origin* is **where** the document is
> published; the `target` member is **what** the metrics are about. For the common
> origin-wide case they coincide (the origin's host), but `target` may equally name
> an organization, a path, a cloud tenant, a device, or a data source.

A universal `/.well-known/sustainability-data` URI that allows any organization to publish reports, through a web server or digital service, declaring energy consumption and carbon footprint for a stated subject and period, in a human and machine-readable, minimal, backward and forward compatible, extensible, JSON format.

**Not limited to conventional websites, and not limited to a server's own electricity bill.**

A well-known URI is scoped to an HTTP(S) *origin* (RFC 8615) — any device or service that speaks HTTP can serve one alongside its normal API. That includes IoT and embedded devices (constrained devices already use the analogous well-known convention for discovery, e.g. CoAP's `/.well-known/core`, registered by RFC 6690) and Web3/Blockchain infrastructure — a RPC gateway, validator dashboard, or node operator's endpoint is an ordinary HTTP origin like any other.

![Overview: any HTTP(S) origin publishes the document; any consumer reads it](architecture/images/overview.png)

<sub>Source: [`architecture/diagrams/overview.mmd`](architecture/diagrams/overview.mmd) — every member name in the diagram matches [`schemas-validators/response-schema.json`](schemas-validators/response-schema.json).</sub>

**What it solves.** Sustainability data about digital services exists today, inside enterprise carbon platforms, PDF reports, billing dashboards and regulatory filings, but there is no agreed place to look for it and no common machine-readable shape to read it, so every consumer builds a bespoke integration per provider, and most build none.

**How.** One fixed URL per origin, one minimal JSON document with formal schemas (CDDL, RFC 8610; JSON Type Definition, RFC 8927), a declared subject (`target`), a mandatory methodology link, optional signed-attestation and disclosure links, and plain HTTP GET with standard caching and CORS. Publishers emit only valid documents; clients ignore what they do not recognize.

**Why now.** Regulation (the EU CSRD/ESRS E1, MiCA, the Digital Product Passport) already obliges organizations to produce these figures; carbon-aware schedulers and automated consumers need them in a fetchable, schema-validated form; and the well-known registry has no sustainability entry, so each platform is inventing its own endpoint. The longer version, with the adjacent work and the reasons this draft is the first of its kind, is in [ADOPTION.md](ADOPTION.md).

**Goals.** A single discoverable location per origin for environmental metrics about a declared subject; a minimal machine- and human-readable JSON structure; interoperability between clients and servers; mitigation of the security and privacy risks of publishing the data; a backward and forward compatible schema for any sustainability data; alignment with the GHG Protocol, EU CSRD and other initiatives.

**Non-goals.** It does not mandate a calculation or measurement methodology; it does not define verification, certificates or attestation mechanisms for the data itself (it links to external attestations); it does not replace domain-specific reporting standards, it defines discovery and semantics and a surface for linking to authoritative reports.

**Readiness.** One unchanged document is web-ready (a plain HTTPS GET with standard caching), API/M2M-ready (a stable wire format with formal schemas), human-readable (self-describing member names plus the methodology link) and AI/agent-ready (fixed location, schema-validatable, safe to ingest without negotiation).

Organization-level figures and regulatory reporting (CSRD and analogues, MiCA's crypto-asset energy disclosures) are in scope: `provider` names the entity operating the origin, and the reference publisher's enterprise adapters (Salesforce Net Zero Cloud, Microsoft Sustainability Manager, Watershed) publish organization-level figures through the same endpoint; they run against recorded responses only (detail in [ADOPTION.md](ADOPTION.md#2-technical-benefits)). Product and organization names are used only to identify the data sources these adapters read; they are trademarks of their owners and imply no affiliation or endorsement.

**Why the name `sustainability-data`.** The compound name registers the specific application, a machine-readable data document of sustainability metrics and disclosure links for a declared subject, as RFC 8615 Section 3 asks, rather than the generic term. The name is still to be discussed with the IANA reviewer; the full argued case is in [ADOPTION.md section 12](ADOPTION.md#12-the-name-why-sustainability-data--the-complete-registration-name-case) and [section 14](ADOPTION.md#14-naming-round-2-proper-name-options-and-precedents).

---

## The live gateway

Reference testing gateway: https://sustainability.up.railway.app/ — it runs the draft end to end. It serves fourteen demonstration subjects (eight on the publisher's adapters, six on four adapters of the gateway's own), every example document from this repository, and its own report; some demonstrations fetch their upstream daily, the rest replay a recorded response. Every document is produced by the published publisher library and validated by the published consumer library at start-up; a failure stops it from starting.

The gateway also serves illustrative mappings of real organizations' own published figures, prepared by the author, served only where the source's terms allow reuse, not endorsed by anyone, and removable on request ([gateway/LEGAL.md](gateway/LEGAL.md); sources and retrieval dates in [gateway/data/README.md](gateway/data/README.md)).

### What the live gateway shows

| | |
|---|---|
| **Real organisations** | Figures transcribed from each organisation's own report, with the source document, retrieval date and licence recorded per figure. Served only where the source's terms allow reuse; seven are withheld: six because their terms forbid reuse, one (Fastly) because its terms could not be read. |
| **Every case in the draft** | 42 wire-format examples: every `target-type`, unit, accounting basis, period precision, trend shape, negative scope, upstream chain, both kinds of extension name, and three really signed declarations (two Ed25519, one ES256). |
| **Every adapter** | Fourteen demonstrations (Kepler/Prometheus, NESO grid intensity, CO2.js, carbon.txt, Climatiq, Salesforce Net Zero Cloud, Microsoft emissions, Watershed, the IETF GREEN power-and-energy YANG model, the Green Web Foundation's DIST file, and experimental, synthetic SFC examples: a profile 1.2 ledger, and a profile 2.0 ledger, network and operator). Each shows **its raw input next to the declaration it becomes** at `/{domain}/input`, with the licence and a live-upstream link where one exists. |
| **Its own report** | Extended service: the objects it holds since go-live, selected by `start`, `end`, `granularity` and `target` and returned as they are held, never summed. Energy from the host's usage metrics, entered per month (a month without an entry is not reported), the Netherlands grid factor (EEA), an embedded `signed` member, and a Verifiable Credential attesting the model. |
| **HTTP behaviour** | The dedicated media type, strong ETags and `304`s, CORS, `405` with `Allow`, identical `404`s for an unknown subject and a withheld one, `200` with an empty array when a range or target selects nothing, rate limiting, and a legal notice with a removal route. |
| **For people** | A plain-language page that follows the system light/dark theme, with captioned tables, keyboard-scrollable regions and a link for every request it advertises. |
| **Check any origin** | `/validate?origin=https://host` fetches an origin's declaration once with the published consumer and says whether it is a schema-valid declaration; `/badge/<host>.svg` shows the same result as a README badge. At most one fetch per host per hour, `https` and public names only, a stricter limit for checks that cause a fetch, a `503` with `Retry-After` when the service's own budget is spent, no result stored, an exclusion list for operators who ask. A check describes the bytes served at that moment; it is never an endorsement. |

[`tools/report-to-declaration/`](tools/report-to-declaration/) (`0.3.0`) turns a published PDF or HTML report into a
**candidate** declaration through any OpenRouter model. A figure survives only if its quote is found in the
source and the number is inside that quote. Conflicting values and targets are refused. Nothing says it was
checked until a named reviewer approves it.

[`measurements/crawl/`](measurements/crawl/) (`0.1.0`) is a polite research crawler: for a dated list of origins it
checks `/.well-known/sustainability-data`, `/carbon.txt`, `/.well-known/carbon.txt` and `/.well-known/dist.json`,
plus a random path that shows whether the origin answers every request with a web page, and an analysis script turns
the records into the tables of a report. It honours `robots.txt`, identifies itself, and keeps a document only when
it parses.

### Publish it on your own site

Everything needed to serve `/.well-known/sustainability-data` from the platform you already use, each piece
tested the way its platform expects. Details and the verification status of each recipe:
[deploy/README.md](deploy/README.md).

| You run | Use | How it is verified |
|---|---|---|
| A static host (Cloudflare Pages, Netlify, Vercel, Render, AWS S3 + CloudFront, Google Cloud, Azure) | the header file or policy in [`deploy/static/`](deploy/static/); a Terraform module and a CLI script for AWS; honest notes where a host cannot do it (GitHub Pages, Shopify, Squarespace, Webflow) | Terraform `fmt` and `validate` in CI; the rest reviewed |
| A web server or proxy (nginx, Apache or LiteSpeed via `.htaccess`, Caddy, HAProxy, Envoy, Traefik, IIS) | the few lines in [`deploy/proxies/`](deploy/proxies/) | nginx, Apache and Caddy started and checked in strict mode in CI; HAProxy configuration-checked |
| An application (Express, Fastify, Koa, Next.js, Nuxt, SvelteKit, Astro; Flask, FastAPI, Django; PHP, Laravel, Symfony; Go; Spring Boot; ASP.NET Core; Rails; Axum) | one route in [`deploy/frameworks/`](deploy/frameworks/), or the publisher library for a signed, Extended service | seven of them (Express, Fastify, Koa, Flask, FastAPI, plain PHP, Go) started in CI, each checked for every MUST of the draft, `405` with `Allow`, `HEAD` like `GET`, `ETag`/`304`; the others reviewed |
| WordPress | the plugin [Sustainability Data (well-known)](deploy/wordpress/): a settings page that checks what you enter, a signed declaration, multisite, translation-ready, no external calls (GPLv2-or-later) | WordPress coding standards, PHP 8.1 compatibility, offline tests, and a run in a real WordPress in Docker checked by the consumer |
| Nothing yet | `create-sustainability-data` (`0.2.0`, writes the `-10` form; not yet on npm, run it from a clone as its README says, `npx create-sustainability-data` once published): a few questions, the file and your host's configuration ([`tools/create-sustainability-data/`](tools/create-sustainability-data/)) | tests, including the command run the way `npx` runs it |
| A container platform (Railway or any other) | the one-click node in [`deploy/one-click/railway/`](deploy/one-click/railway/): figures from environment variables, served and signed by the publisher library | tests; the image built and run |
| A home energy meter | the Home Assistant add-on in [`deploy/home-assistant/`](deploy/home-assistant/): a signed monthly `hardware-metered` declaration from the Energy dashboard's sensor, never a partial month | tests against a simulated Home Assistant; not yet run on a real instance |
| A spreadsheet or an ESG tool's export | the publisher's `csvAdapter`: one row per period, every cell checked, an unusable row reported and never published | publisher tests |
| An HPC cluster (Slurm) | the publisher's `slurmSacctAdapter`: monthly energy from `sacct` job accounting | publisher tests |
| CI for any of the above | the GitHub Action in [`deploy/github-action/`](deploy/github-action/): validates a file or a live origin | this repository runs it on itself |

### Adoption and deployments

* [IMPLEMENTATIONS.md](IMPLEMENTATIONS.md) — the software that implements the draft and the origins known to serve the document, checked daily ([`implementations.json`](implementations.json), eight origins, all operated by the author); says who operates each one.
* [ADOPTION.md](ADOPTION.md) — the case (technical, regulatory, business, ecosystem, environmental) for adopting this as an Informational RFC and for the IANA registration.

---

## Reference implementation (publisher/)

[publisher/](publisher/) publishes a draft-conformant `/.well-known/sustainability-data` document. It is on npm as
**[`sustainability-wellknown-publisher`](https://www.npmjs.com/package/sustainability-wellknown-publisher)**; the
current release, **`0.8.2`**, implements draft `-10`, whose wire format `-11` and `-12` keep, so it is conformant to `-12`.

- **What it does:** takes figures from pluggable adapters, normalises them to the draft's members, validates every
  document against this repository's JTD and CDDL schemas before serving it (nothing invalid is published), and
  serves the Basic and Extended service levels with the draft's safeguards. It can sign each declaration (the
  embedded `signed` member) and serve a matching `carbon.txt` that points back to the document.
- **Adapters:** static and computed values, Kepler/Prometheus, Climatiq, Green Web Foundation CO2.js and carbon.txt
  API, Salesforce Net Zero Cloud, Microsoft Sustainability Manager, Watershed, a CSV adapter for any ESG tool's
  export, and Slurm `sacct` for HPC energy.
- **How to run it:** Express or Fastify middleware, or a standalone server behind any web server. Usage, options and the
  version history: [publisher/README.md](publisher/README.md) and [publisher/USAGE.md](publisher/USAGE.md).

## Reference implementation (consumer/)

[consumer/](consumer/) reads `/.well-known/sustainability-data` from any origin. It is on npm as
**[`sustainability-wellknown-consumer`](https://www.npmjs.com/package/sustainability-wellknown-consumer)**; the
current release, **`0.8.2`**, implements draft `-10`, whose wire format `-11` and `-12` keep, so it is conformant to `-12`; by default it also reads the `-08` and `-09` forms that `-10` replaced.

- **What it does:** fetches, validates defensively (schema plus this package's prose checks: start before end, at-least-one-metric, the sci-score dependency, the day floor and the URI forms), verifies the embedded
  `signed` member, walks `upstream` declarations (depth three at most, no URI twice), and transforms a document to
  CSV, NDJSON or one row per metric, and totals non-overlapping periods (`total()`).
- **How to use it:** one function call, a client class for repeated polling, or the `sustainability-fetch` CLI, whose
  `--strict` mode is a conformance checker for any implementation. API, CLI and the version history:
  [consumer/README.md](consumer/README.md) and [consumer/USAGE.md](consumer/USAGE.md).

Both packages are also mirrored on GitHub Packages; npmjs.com is the canonical registry. The reference gateway (`0.3.0`)
uses both together in its tests and its live deployment.

## Verify a live deployment

Once a `/.well-known/sustainability-data` document is deployed anywhere, this repository's reference
implementation or a third party's, verify it with the same four checks used for
[`https://andreibesleaga.com/.well-known/sustainability-data`](https://andreibesleaga.com/.well-known/sustainability-data):

```bash
# 1. correct media type + CORS + caching
curl -sI https://example.org/.well-known/sustainability-data | grep -Ei 'HTTP/|content-type|cache-control|access-control'

# 2. valid JSON, correct content
curl -s https://example.org/.well-known/sustainability-data | python3 -m json.tool

# 3. full conformance battery (works against any implementation)
npx -y -p sustainability-wellknown-consumer sustainability-fetch https://example.org --strict

# 4. any linked methodology/disclosure pages actually resolve
curl -sI https://example.org/sustainability-methodology.html | head -1
```

The `--strict` severity model (a failed `MUST` is `FAIL`; an unmet `SHOULD` is `WARN` and does not fail the check) is
in [consumer/README.md § CLI](consumer/README.md#cli), and the consumer version needed for a `-10` document under its
"Entry points and version history"; the twelve checks and a sample output are in
[consumer/USAGE.md §5](consumer/USAGE.md#5-conformance-checking-any-origin).

---

## Repository Structure
The normative specification is the Internet‑Draft; this repo provides non‑normative examples, tooling, and documentation.

```
rfc-sustainability-wellknown/
├── internet-drafts/            # Draft sources (-05 to -12 posted), build script, changelog, VC companion note
├── example-responses/          # Valid JSON response examples (all validators pass)
├── schemas-validators/         # Formal schemas (CDDL, JTD) and validation tooling
├── example-scripts/            # Server-side security middleware + reference request handler (Python, JS, PHP), with tests
├── server-configurations/      # Web server configuration snippets (nginx, Apache)
├── publisher/                  # Reference publisher (TypeScript): adapters → conformant /.well-known/sustainability-data
├── consumer/                   # Reference client (TypeScript): fetch, validate, verify a /.well-known/sustainability-data document
├── gateway/                    # Reference multi-subject gateway (the live deployment: Extended self report, signed, attested)
├── measurements/               # crawl/: the research crawler and its analysis script (a dated list of origins → dataset and tables)
├── tools/                      # create-sustainability-data (initializer) and report-to-declaration (a published report → a candidate declaration)
├── deploy/                     # Copy-paste deployment recipes for hosts, servers and frameworks, each CI-run one validated in strict mode
├── bdd/                        # Behaviour scenarios for every normative sentence of the draft (cucumber-js), with the traceability check
├── fitness/                    # Architecture fitness functions: cross-package rules kept as tests
├── architecture/               # System overview diagram and architecture notes
├── sfc-compliance/             # SFC profile 2.0 tools: checker, schemas, test vectors, examples (the profile text is in awesome-blockchain-greentech)
├── .github/                    # CI workflows (build, test, conformance battery, package publishing) and Dependabot policy
├── SIGNING-AND-ATTESTATION.md  # How to deploy the OPTIONAL signature and a Verifiable Credential (publisher, attester, consumer); covers the embedded `signed` member of -10
├── ADOPTION.md                 # The case for RFC/IANA adoption (business, technical, regulatory benefits)
├── IMPLEMENTATIONS.md          # Implementations and live deployments (RFC 7942 style); implementations.json is the checked list
├── scripts/test-everything.sh  # Builds and tests every area in one run, from a clean clone
├── CONTRIBUTING.md             # How to build, test and change the draft or the packages; support and governance
├── CODE_OF_CONDUCT.md          # Contributor Covenant 2.1
├── SECURITY.md                 # Vulnerability reporting and supported versions
├── CITATION.cff                # How to cite the specification
└── llms.txt                    # Machine-readable summary of the repository for AI assistants

```

System architecture, with C4 diagrams: [architecture/README.md](architecture/README.md).

---

## internet-drafts/

The draft in Markdown, xml2rfc XML and rendered text, plus supplementary documents. The directory keeps the posted
`-05` to `-12`; earlier revisions are on the
[Datatracker](https://datatracker.ietf.org/doc/draft-besleaga-sustainability-wellknown/) and in this repository's
git history. The full revision history is in [internet-drafts/README.md](internet-drafts/README.md).

| File | Description |
|---|---|
| `draft-besleaga-sustainability-wellknown-12.md` / `.xml` / `.txt` | **Latest posted revision** (posted 2026-10-28, under ISE review). Editorial, at the Editor's comment on `-11`: one sentence after the CDDL is removed; the wire format, the CDDL and the requirements are those of `-10` |
| `draft-besleaga-sustainability-wellknown-11.md` / `.xml` / `.txt` | **Prior posted revision** (posted 2026-10-27). Editorial, at the Editor's comments on `-10`: the string-comparison paragraph is removed, `updated` and `period` are defined more briefly, and `measurement-method` calls its values methods; the wire format, the CDDL and the requirements are those of `-10` |
| `draft-besleaga-sustainability-wellknown-10.md` / `.xml` / `.txt` | Earlier posted revision (posted 2026-10-24). Changes the wire format at the Editor's suggestions on `-09`: every date is an RFC 3339 `date-time`, `period` is a half-open range of two such values, the `start` and `end` query parameters are UTC date-times, and `measurement-method`, `functional-unit`, `carbon-unit` and the `upstream` `role` take one of a listed set (the Internationalization Considerations section is removed and Security Considerations is shortened) |
| `draft-besleaga-sustainability-wellknown-09.md` / `.xml` / `.txt` | Earlier posted revision (posted 2026-10-16). Restructured the document and replaced `reporting-period` and the `period` query parameter with `period` (an object) and `start`, `end` and `granularity` |
| `draft-besleaga-sustainability-wellknown-08.*`, `-07.*` | Earlier posted revisions (`-08` 2026-10-09, `-07` 2026-09-17; `-07` defined the embedded `signed` member, `upstream` and `extensions`) |
| `draft-besleaga-sustainability-wellknown-06.*`, `-05.*` | Prior posted revisions, kept as files for reference |
| `draft-verifiable-credential.md` | Supplementary: W3C Verifiable Credential structure for anti-greenwashing attestations |
| `CHANGELOG.md`, `REVISION-07-RATIONALE.md` | Changes between every revision; the reasons behind the `-07` changes, with their migration and reversal costs |

**Compatibility between revisions.** `-07` and `-08` have the same wire format. `-09` replaced `reporting-period` with a
`period` object of two full-dates, and `-10` changed it again: a `-09` document is not a valid `-10` document (the bounds
of `period` are date-times, and a token outside its set is no longer allowed). The current library releases (`0.8.2`)
implement `-10`; the consumer also reads the `-08` and `-09` forms by default and reports what it converted, and
`sustainability-publisher upgrade` converts a file. The consumer still accepts the generic `application/json` while the media
type registration is pending, and the publisher can emit it with `mediaType: "json"` (not conformant). What earlier revisions
changed, and which library releases implemented them, is in [internet-drafts/README.md](internet-drafts/README.md#compatibility-between-draft-revisions-moved-from-the-root-readme-2026-10-09).

---

## example-responses/

42 JSON response files covering every service level and every member defined in the draft, including the OPTIONAL `signed` (three files are signed, two with the public RFC 8032 Ed25519 test key and one with an ES256 test key, so that the served signatures are real and verify). All pass both CDDL and JTD validation.

| File | Description |
|---|---|
| `example-response.json` | Basic service — single object, host-level metrics |
| `example-response-extended.json` | Extended service — single day of a path (`target-type: "path"`), every optional field but `upstream` and `signed`, including GHG scopes, `verifiable-attestation-uri`, `disclosure-uri` (market-based) and a URI-keyed `extensions` object |
| `example-response_yearly.json` | Extended service — array of 12 monthly objects for a full year trend (location-based) |
| `example-response-yearly-monthly-target.json` | Extended service — two monthly objects of the path `/api/v1`, named in the mandatory `target` member |
| `example-response-year-and-months.json` | Extended service — calendar 2025 beside its twelve months in one array; the year states the sums of the months |
| `example-response-unreported.json` | Partial reporting — demonstrates metric omission (the only "not reported" mechanism the format defines) and the default carbon unit (`gCO2e`, as no `carbon-unit` is given), with a `disclosure-uri` pointer |
| `example-response-organization.json` | Organization-level reporting (`target-type: "organization"`) — a synthetic corporate GHG inventory in the shape a real one takes: Scope 1/2/3 in `tCO2e`, the three scopes summing to `carbon-footprint`, location-based accounting. Every value is invented; no real organization is named. |
| `example-response-comprehensive.json` | Comprehensive organization report (`target-type: "organization"`) for a fictional data-centre operator — every optional member that fits an organization, plus six `https`-keyed `extensions` carrying what the base format does not define: ISO/IEC 30134 facility KPIs (PUE/REF/ITEU/ERF/CER/WUE) and CUE, water, waste, hardware circularity, refrigerant and generator emissions, and renewable procurement. Every figure is invented and internally coherent (the scopes sum to `carbon-footprint`; `carbon-intensity-gCO2e-per-kWh` times `energy-consumption` is `scope-2`). |
| `example-response-origin-annual.json` | Basic service — annual origin-level report (`target-type: "origin"`), the primary real-world static-file use case: no query parameters, one calendar year |
| `example-response-service.json` | Basic service — SaaS `target-type: "service"` annual report, with `sci-score`/`functional-unit` |
| `example-response-product.json` | Basic service — hardware product carbon disclosure (`target-type: "product"`), Digital Product Passport style, assessed per unit (`target-type` product); the footprint covers manufacture and use, the energy the use phase only, so the two imply no grid intensity |
| `example-response-device.json` | Basic service — IoT/edge node with hardware-metered energy (`target-type: "device"`), demonstrating a URI-keyed `extensions` member |
| `example-response-tenant.json` | Basic service — cloud tenant allocation (`target-type: "tenant"`, `measurement-method: "cloud-billing"`), full Scope 1/2/3 |
| `example-response-data-source.json` | Basic service — metrics-feed/data-source report (`target-type: "data-source"`) |
| `example-response-minimal.json` | Minimum-conformance example — the 7 mandatory members plus `disclosure-uri`, the minimum evidence a declaration may carry in place of a numeric metric |
| `example-response-organization-trend.json` | Basic service — 4-year annual trend array (2022-2025, `target-type: "organization"`); the objects of an array may cover any periods, in any order |
| `example-response-two-targets.json` | An origin and one of its paths in one array, for the same month (`target` `example.com` and `/api/v1`) |
| `example-response-accounting-pair.json` | One organization and year in two objects, location-based and market-based scope 2, as the draft asks for figures that differ only in their accounting method |
| `example-response-target-types.json` | One object for each of the nine `target-type` values |
| `example-response-functional-units.json` | One service and year in twelve objects, one `sci-score` for each of the twelve `functional-unit` values |
| `example-response-unit-grid.json` | Twelve monthly objects that between them use every pair of `energy-unit` and `carbon-unit`, each month 1.2 MWh and 0.45 tCO2e |
| `example-response-dst-month.json` | A month across a change of daylight-saving time, each bound written in the offset in force at that boundary (`+01:00` to `+02:00`) |
| `example-response-dst-days.json` | Two whole local days of one facility, one 23 hours long (spring) and one 25 hours long (autumn), each bound in its own offset |
| `example-response-local-days.json` | Three consecutive local days of a metered device, each bound at local midnight in the offset `+08:00` |
| `example-response-mixed-offsets.json` | Two objects for the same month whose bounds carry different offsets (`-05:00` and `Z`), held out of instant order, so ordering by `period.start` as an instant shows |
| `example-response-daily-trend.json` | Extended service — a `daily` series for a metered device, in watt-hours and grams: three days of the series the device holds, the response to `?granularity=daily` |
| `example-response-upstream-organization.json` | The downstream half of the `upstream` pair — an organization naming the tenant-scoped declaration of the cloud provider its figures partly derive from |
| `example-response-upstream-tenant.json` | The upstream half of the pair — what that provider states it delivered to one tenant (`target-type: "tenant"`, an opaque `target`), the only shape the draft defines a comparison for |
| `example-response-upstream-multiple.json` | Several `upstream` entries with different roles — `cloud` and `cdn` name tenant-scoped declarations about this customer (comparable), `electricity` names the supplier's own totals (no comparison defined); each entry is compared on its own |
| `example-response-upstream-roles.json` | One `upstream` entry for each of the six `role` values (`hosting`, `colocation`, `cloud`, `cdn`, `network`, `electricity`) and one with no `role` |
| `example-response-chain-org.json`, `-chain-tenant.json`, `-chain-host.json`, `-chain-colo.json`, `-chain-grid.json` | A chain of five declarations, each naming the next as its `upstream` (organization, tenant, hosting facility, colocation facility, electricity supplier), to walk to the depth a consumer allows |
| `example-response-chain-inconsistent.json` | An organization whose figures are smaller than what the tenant declaration it names says it delivered, so the comparison reports a difference |
| `example-response-loop-a.json`, `-loop-b.json` | Two declarations that name each other as `upstream`, so a consumer's no-revisit rule stops the walk |
| `example-response-signed.json` | The OPTIONAL `signed` member, real and verifiable: an `Ed25519` JWS whose payload is the object without `signed`, `cty: sustainability-data+json`, public key in the header as `jwk`. The origin is an internationalized host, so `target` and every URI carry its A-label (`xn--grn-ioa.example`) while `provider` is UTF-8 text |
| `example-response-signed-array.json` | An array of three monthly objects, each carrying its own `signed` member (`Ed25519`, the public RFC 8032 test key) |
| `example-response-signed-es256.json` | One object signed with `ES256` (a P-256 test key), so that both recommended algorithms are served and verify |
| `example-response-removals.json` | A negative scope — `scope-1` nets 320 t of inventoried removals against 140 t of direct emissions, as the draft allows where the accounting method conveys removals; `carbon-footprint` stays gross (140 + 400 + 700 = 1240), so the scopes as published no longer sum to it and the methodology document explains why. Also an attestation link for the removals claim |

---

## schemas-validators/

Formal schemas and validation tooling. See [schemas-validators/README.md](schemas-validators/README.md) for full setup and usage.

| File | Description |
|---|---|
| `response-schema.json` | JTD (RFC 8927) schema |
| `response-schema.cddl` | CDDL (RFC 8610) schema — matches the formal definition in the draft |
| `validator-json.py` | Validates a JSON file against the JTD schema; handles single objects and arrays |
| `validator-cddl.py` | Validates a JSON file against the CDDL schema using the `cddl` Ruby gem |
| `validate-all.sh` | Runs both validators over the example corpus (`schemas-validators/examples/` and `example-responses/`) and compares every verdict with the one recorded in `examples/manifest.json` |
| `check-live.py` | Checks every origin of `implementations.json` against the schema; run daily by CI |
| `gen/` | Generators of the all-pairs set, the signed files and the served examples; `--check` compares the committed files with a fresh run |
| `requirements.txt` | Python dependencies (`jtd`); `cddl` gem 0.12.14 for the CDDL validator |
| `install.py` | Installs all dependencies: `jtd` via pip, `cddl` via gem |

**Quick start:**
```bash
cd schemas-validators/
python3 install.py
./validate-all.sh
```

---

## example-scripts/

Server-side security middleware implementing the operational safeguards from the draft's Security and Privacy sections, plus a full reference request handler. Zero dependencies, for broad adoption.

| File | Description |
|---|---|
| `security.py` | Python — DoS cap, sub-daily filter, optional deterministic ~1% noise |
| `security.js` | JavaScript (Node, zero dependencies) — same three safeguards |
| `security.php` | PHP — same three safeguards + `Content-Type: application/sustainability-data+json` header |
| `request-handler.py` | Complete, zero-dependency (`http.server`) reference request handler: query-parameter parsing, Basic/Extended routing, single-object-vs-array shape, conditional requests, 404/405 — verified end-to-end against both schema validators |
| `test_security.py` / `.js` / `.php` | Unit tests for the corresponding `security.*` safeguards file |
| `test_request_handler.py` | End-to-end tests for `request-handler.py` (golden/error/edge-case paths, schema-validated) |
| `README.md` | Endpoint spec, service levels, mandatory safeguards, caching, validation field table |

**The draft's operational safeguards** (draft §Security / §Privacy):

| Safeguard | Detail |
|---|---|
| **DoS protection** | Since `-07` (and in `-10`), the specification bounds only the *consumer* (it MUST limit the bytes and objects it accepts); the earlier `-06` server-side "cap at 366 objects" MUST/RECOMMENDED rule is removed. `security.py`/`.js`/`.php` still refuse a held set above 366 entries (one leap year of daily data), never truncating an answer, as a server-side defense-in-depth measure, not a spec requirement |
| **Traffic analysis prevention** | Drop (or warn about) objects whose period is shorter than a calendar day or whose bounds are not the first instant of a calendar day in their own offset (the draft: a period SHOULD be a calendar day or longer; real-time telemetry is NOT RECOMMENDED) |
| **Anti-fingerprinting** (optional) | ~1% multiplicative (sign-preserving) noise on `energy-consumption`, `carbon-footprint`, `scope-1/2/3`, applied once at generation time, deterministic per period, consistent across related fields — non-negative members stay non-negative, and negative scope values keep their sign |

---

## server-configurations/

Drop-in configuration snippets for serving `/.well-known/sustainability-data`. See [server-configurations/README.md](server-configurations/README.md) for setup instructions.

| File | Description |
|---|---|
| `nginx.conf` | Nginx `location` block: media type, caching, CORS, method restriction, rate limiting (commented) |
| `apache.conf` | Apache `Alias` + `<Location>` block: same features, rate limiting options (commented) |
| `README.md` | Setup instructions, feature comparison table, security notes |

Both set the registered media type, `Cache-Control: public, max-age=86400` and `ETag`/`Last-Modified`, `Access-Control-Allow-Origin: *` on successful responses, `405` with `Allow: GET, HEAD` for other methods (HTTP practice, not requirements of the draft), and a commented rate-limiting snippet for the dynamic `start`/`end`/`granularity` parameters (the draft: SHOULD rate-limit a server that computes answers); the feature table in that README lists each.

---

## Key data model fields

The data model is **7 mandatory and 19 optional members (26 total)** as of draft `-12` (posted 2026-10-28; unchanged since `-10`; the member names are those of `-07`, except that `reporting-period` became the `period` object in `-09`). The authoritative definitions, with every requirement level, are in the draft itself; this README does not
restate them, so the two cannot drift apart:

* **Member definitions** — draft `-12`, "The Declaration".
* **Formal schemas** — [`schemas-validators/response-schema.cddl`](schemas-validators/response-schema.cddl)
  and [`response-schema.json`](schemas-validators/response-schema.json) (JSON Type Definition).
  These are identical to the draft's own blocks and to both packages' embedded copies (the embedded TypeScript copies are equal to the JSON schema as JSON values; the CDDL and JSON files are byte-identical);
  CI checks that equality on every push.
* **Worked documents** — [`example-responses/`](example-responses/), one per service level,
  all validated against both schemas in CI.

Four properties are worth knowing before you read any of that, because they shape everything
else:

* **Omission is the only "not reported" mechanism.** There is no in-band sentinel. A member
  that is present always carries a real value; a metric you cannot stand behind is left out.
* **The document asserts, it does not verify.** Retrieving it establishes who published it,
  nothing more. `disclosure-uri` and `verifiable-attestation-uri` are the composable path to
  independent verification, and the reference consumer never follows them automatically.
* **Unknown members must be ignored.** A consumer ignores a top-level member it does not
  recognize, which is how a later revision reaches a deployed client without stranding it.
  The top-level member set is closed (a publisher MUST NOT add other top-level members), and
  private extension data lives inside the OPTIONAL top-level `extensions` object, keyed by an
  URI (RFC 3986) the definer chooses once: a URI under its own control, which
  should identify human-readable documentation of the extension, or a UUID URN (RFC 9562) for a
  definer without a domain. A key is an identifier compared as a string and is never
  dereferenced, and there is no registry.
* **The subject is declared, not inferred.** The mandatory `target` member says what
  the figures describe — an origin, a subdomain, a service, a device, a tenant, a product, or
  the organization itself.

---

## Anti-greenwashing: signatures and Verifiable Credentials

The OPTIONAL `verifiable-attestation-uri` member MAY link to a signed attestation, such as a W3C Verifiable Credential issued by a third-party auditor; an example structure is in [internet-drafts/draft-verifiable-credential.md](internet-drafts/draft-verifiable-credential.md). The signature covers the figures inside the attestation, not the document served at the well-known URI: retrieving the document establishes only that the origin published it, and a consumer wanting assurance must fetch the attestation and compare the values itself. Nothing here makes a self-asserted figure true.

How to deploy it, and the draft's other optional mechanism, the `signed` member embedded in each declaration object, as a publisher, an attester or a consumer: [SIGNING-AND-ATTESTATION.md](SIGNING-AND-ATTESTATION.md). The reference gateway runs both live.

---

## How the repository checks itself

- **Behaviour scenarios** ([`bdd/`](bdd/)): plain-language scenarios that cite every normative sentence of the
  posted draft by id; a check fails if a sentence has no scenario, and a report lists what a draft in preparation
  changes.
- **Fitness functions** ([`fitness/`](fitness/)): rules that span the packages, such as the full header set on every
  response of the gateway, the libraries' dependency direction, package size, clocks injected in every test, and the
  coverage of the example corpus: the manifest lists exactly the files on disk, and every closed-set value and every
  member occurs in a valid example.
- **One command** runs everything: `bash scripts/test-everything.sh` (schemas, both libraries, the gateway and its
  conformance battery, the SFC profile, the example scripts, the tools, the scenarios, the fitness functions, and the
  draft build with zero nits). CI runs the same steps, plus every deployment recipe.

## Supporting material (non-normative)

* [sfc-compliance/](sfc-compliance/) — the checker, schemas, test vectors and examples for [SFC profile 2.0](https://github.com/andreibesleaga/awesome-blockchain-greentech/blob/main/Innovative%20Projects/SFC_COMPLIANCE.md), an optional profile of this well-known URI for ledger-based systems (the author's Sustainability-First Consensus framework). It changes nothing in the draft.

The product-discovery notes and the deployment research logs that informed earlier revisions are working material, not part of the specification, and are no longer carried in the repository. Their conclusions are in the draft and in `ADOPTION.md`.

## CHANGELOG

Changes between revisions of the draft: [internet-drafts/CHANGELOG.md](internet-drafts/CHANGELOG.md). The reasons behind the `-07` changes, with their migration and reversal costs: [internet-drafts/REVISION-07-RATIONALE.md](internet-drafts/REVISION-07-RATIONALE.md).

---

## Citation

If you reference this project or implement the specification in your academic or professional work, please cite the IETF Internet-Draft:

**Plain Text (APA):**
> Besleaga, A. N. (2026). *The 'sustainability-data' Well-Known URI* (Internet-Draft draft-besleaga-sustainability-wellknown). Internet Engineering Task Force. https://datatracker.ietf.org/doc/draft-besleaga-sustainability-wellknown/

---

## LICENSE

Exception: `deploy/wordpress/sustainability-data-wellknown/` is licensed GPLv2-or-later, as the WordPress.org plugin directory requires; the LICENSE file in that folder applies to it alone.

Copyright (c) 2026 IETF Trust and the persons identified as the document authors (for Drafts).

[BSD 3-Clause License](./LICENSE) (for any other software parts and supporting files in this repository).

Copyright 2026 Andrei Nicolae Besleaga. Licensed under the BSD 3-Clause License.
