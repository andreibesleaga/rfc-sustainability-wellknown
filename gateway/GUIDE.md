# Gateway guide

Everything you need to run, extend, verify and deploy the multi-domain
`sustainability-data` gateway.

- Deploying to Railway step by step → [GUIDE-RAILWAY.md](GUIDE-RAILWAY.md)
  (a condensed version is repeated in [Deploying](#deploying) below, so this
  document stands alone).
- How the gateway's own figures are derived → [METHODOLOGY.md](METHODOLOGY.md)
- Where every published number comes from → [data/README.md](data/README.md)

**Contents**

1. [What this is](#what-this-is)
2. [The honesty rules](#the-honesty-rules) ← read before adding any data
3. [Running it locally](#running-it-locally)
4. [Routes and HTTP contract](#routes-and-http-contract)
5. [Adding a subject](#adding-a-subject)
6. [Wiring an adapter](#wiring-an-adapter)
7. [Validating the data files](#validating-the-data-files)
8. [Verifying a deployment](#verifying-a-deployment)
9. [Deploying](#deploying)
10. [Configuration reference](#configuration-reference)
11. [Design notes](#design-notes)

---

## What this is

One small HTTP service that publishes conformant
`/.well-known/sustainability-data` documents for many reporting subjects at
once:

```
GET  /{domain}/.well-known/sustainability-data   one subject's document
GET  /.well-known/sustainability-data            the gateway's own report
GET  /                                           human-readable index
GET  /index.json                                 machine-readable index
GET  /healthz                                    liveness
GET  /legal                                      legal notice: what the third-party documents are, corrections and removal
```

It exists because the specification cannot be exercised at scale until
organizations deploy the endpoint themselves. A registry of *real, sourced*
annual disclosures, served in the wire format at the right path with the right
headers, lets clients, validators and reviewers work against something concrete
today.

It is **not** an authoritative origin for anybody. See the next section — that
distinction is the whole design.

The gateway does not reimplement the format. It depends on the published
[`sustainability-wellknown-publisher`](https://www.npmjs.com/package/sustainability-wellknown-publisher)
package (0.8.2) for normalization, the JTD validation gate, ETag generation,
caching and the per-document HTTP semantics; the gateway adds multi-subject
routing, `Last-Modified`, the index, and the honesty machinery.

## The honesty rules

This service publishes documents about organizations that never asked it to.
Everything below is a hard rule, enforced by the test suite where it can be.

1. **Never attribute an invented figure to a real organization.** Every number
   in a document about a real subject must be readable in that subject's own
   published report, or be the stated arithmetic sum of such readable figures on
   the declared basis, recorded as such in data/README.md. If you cannot verify it, you do not publish it.
2. **Say so in band.** Every third-party document's `provider` member states
   that it is an illustrative mapping prepared by the gateway operator and is
   *not published, reviewed, authorized, or endorsed by the reporting subject* —
   followed by the specific scope caveats for that subject. `test/data.test.ts`
   fails the build if that wording is missing.
3. **`methodology-uri` points at the subject's own source document**, never at
   anything the operator wrote. The test suite rejects a real subject whose
   `methodology-uri` points back into this repository.
4. **Omit rather than approximate.** A member the source does not support is
   left out. The format deliberately has no in-band "not reported" marker, so
   omission carries that meaning exactly. Filling a gap with a plausible number
   is the single failure mode this registry exists to avoid.
5. **Synthetic data lives under reserved names only.** Anything invented is
   served under a `.example` domain (RFC 2606), says `SYNTHETIC EXAMPLE` in
   capitals in its `provider` member, and is badged `synthetic` in the index.
6. **Record provenance at the same time as the data.** Source URL, retrieval
   date, and every caveat go into [data/README.md](data/README.md) in the same
   change. A test asserts every data file has an entry.
7. **The index says all of this**, on the HTML page and in `index.json`, so a
   reader who never opens a document still sees it.

## Running it locally

```bash
cd gateway
npm ci
npm run build
npm test                       # full gateway suite (vitest)
node dist/index.js             # binds 0.0.0.0:8080
```

Then:

```bash
curl -sS http://127.0.0.1:8080/index.json | jq '.count, .subjects[].domain'
curl -sSI http://127.0.0.1:8080/wikimedia.org/.well-known/sustainability-data
open http://127.0.0.1:8080/
```

If the process refuses to start, that is the design working: a data file that is
not conformant, is oversized, or would be silently altered by the publisher
pipeline stops the boot rather than being served. The error names the file and
the reason.

## Routes and HTTP contract

Relayed subject documents implement the **Basic** service level:
`capabilities: "basic"`, no query parameters — with two deliberate,
draft-conformant exceptions. The gateway's **own** report is an Extended
publisher (`start`, `end`, `granularity` and `target` honoured; see
[The gateway's own report](#the-gateways-own-report-extended-signed-attested)),
and the wire-format example subjects whose documents themselves declare
`capabilities: "extended"` honor the same four parameters and return the objects
they hold that satisfy them, as an array in ascending order of `period.start`
(see [Wiring an adapter](#wiring-an-adapter)).

| Route | Behaviour |
|---|---|
| `GET\|HEAD /{domain}/.well-known/sustainability-data` | The subject's declaration. `200` + the dedicated `application/sustainability-data+json` media type (or the generic `application/json`, per [Configuration reference](#configuration-reference)), or `404` if the subject is unknown. |
| `GET\|HEAD /.well-known/sustainability-data` | The gateway's own report, `target-type: "service"`, `capabilities: "extended"`: `?start=`, `?end=` (UTC date-times such as `2026-09-01T00:00:00Z`), `?granularity=yearly\|monthly\|daily` and `?target=` honoured; a request that names none of them is answered with one object, the latest whole month whose power was entered, and one that names any is answered with an array, empty (`200` and `[]`) when nothing is held for it. When `SUSTAINABILITY_SIGNING_KEY` is set, every object it returns carries a `signed` member — there is no separate signature resource. |
| a query value outside the grammar of the draft, or a parameter given twice, on a route that honours the parameters | Ignored, never an error: the parameter is read as absent and the answer is the one the request would get without it (draft §Query Parameters). |
| `?target=…` on a route that honours the parameters | An array of the objects whose `target` equals the value, compared as the draft says; for the gateway's own report that is its one `target`, any other value selects nothing and the answer is `200` and `[]`. |
| `GET\|HEAD /` | HTML index: every subject and the honesty notice. |
| `GET\|HEAD /index.json` | The same index, machine-readable. |
| `GET\|HEAD /healthz` | `{"status":"ok","subjects":N}`, `Cache-Control: no-store`. |
| `GET\|HEAD /legal` | The legal notice, `text/plain`, in English. |
| `GET\|HEAD /validate?origin=https://host` | The public validator: one retrieval of that origin's declaration with the published consumer, answered as JSON with `status` (`valid`, `invalid`, `unreachable`), `format` (`current` or `legacy`), `converted`, `disregarded`, `period` (an object), `signature`, `detail` and `note`. `https` on port 443 and public DNS names only; a name that resolves to a private address is refused; 64 KiB, 5 s; the outcome is kept for an hour per host. `400` for an origin that is not accepted or is in `VALIDATOR_EXCLUDE`; `503` with `Retry-After` when this client's or the whole service's budget of new retrievals is spent, which says nothing about the origin. |
| `GET\|HEAD /badge/<host>.svg` | The same outcome as an SVG badge with a text alternative; the word on it is the status (`valid`, `valid (legacy)`, `invalid`, `unreachable`) and never `verified` or `certified`. A request that was not answered with an outcome gets a "not checked" or "try later" notice badge, which is not stored as an outcome. |
| any other method on any of the above | `405` + `Allow: GET, HEAD`. |
| anything else | `404` with a JSON body. |
| more than `RATE_LIMIT_PER_MINUTE` requests from one client in a minute (any path but `/healthz`) | `429` + `Retry-After`, `Cache-Control: no-store`. |

Observed on a `200` for a subject document:

```
HTTP/1.1 200 OK
Cache-Control: public, max-age=86400
Access-Control-Allow-Origin: *
Content-Type: application/sustainability-data+json
X-Content-Type-Options: nosniff
ETag: "eaf71630ba91732fd7654c506d04d128bad209be"
Last-Modified: Tue, 15 Jul 2025 00:00:00 GMT
Content-Language: en
Content-Length: 939
```

Notes on each of those, and on the rules behind them:

- **`Content-Type` is the dedicated `application/sustainability-data+json`
  media type by default** — the type the draft registers (Location and
  Transport); a consumer MAY also process `application/json`. Set `SUSTAINABILITY_MEDIA_TYPE=json` to switch the whole service to
  the generic `application/json` type instead (the type under which
  declarations published before the registration exist, and which a consumer
  MAY still process; **not** conformant publishing), or pin one subject to it
  regardless of the service default via
  [`data/_media-type.json`](#pinning-a-subject-to-the-legacy-media-type) — so a
  generic-typed subject and a conformant one can be demonstrated side by side.
  Error responses (`400`/`404`/`405`/`503`) always use `application/json`,
  never the dedicated type.
- **`X-Content-Type-Options: nosniff` is sent on every response**, declaration
  or not. It is this deployment's own hardening — the draft does not mention the
  header — so a client cannot be induced to interpret the declaration as some
  other, more dangerous type.
- **`ETag` is strong** (no `W/`), a SHA-1 of the exact body, produced by the
  publisher package. `If-None-Match` — including `*` — yields `304` with the
  same validator and no body.
- **`Last-Modified` comes from the document's own `updated` member**, not from
  the file's mtime. It describes the published document, not the deploy, so it
  is stable across redeploys and replicas.
- **`Content-Language: en`** states the language of the `provider` text, as the
  draft's `provider` definition says a publisher does. No negotiation is
  offered, so there is no `Vary`.
- **`HEAD` returns byte-identical headers** to `GET`, `Content-Length`
  included, with no body.
- **CORS is on every response**, `404` and `405` included, so a cross-origin
  client can read the status rather than an opaque failure.
- **Query parameters are ignored, never an error.** The specification requires a
  server that does not support the Extended parameters to ignore them and return
  the Basic response. `?start=2019-01-01T00:00:00Z&granularity=hourly&target=/x` returns the
  byte-identical `200` with the same `ETag`. This also collapses every query
  string onto one cache entry, which keeps the cache-key space to one entry per
  subject (this deployment's choice; the draft's last Security Considerations
  paragraph asks a server that computes answers to rate-limit and cache). (On the declared-extended example
  subjects the parameters are honored; a value outside the grammar is ignored
  the same way, and equal values share one cache entry however they are spelled,
  so the key space stays bounded there too.)
- **An unknown subject is `404`**: this gateway holds nothing for it, with the same JSON body
  as any other unknown path:

  ```json
  {
    "status": 404,
    "error": "no sustainability metadata is published here for that reporting subject"
  }
  ```

- **No `carbon.txt` path is served or advertised.** The Independent Submission
  Editor's review asked that unregistered well-known paths not be advertised;
  `/carbon.txt` and `/.well-known/carbon.txt` both answer `404`, a test asserts
  the string `/.well-known/carbon.txt` appears nowhere in the index page, and
  another that `carbon.txt` appears in no data file. The `carbontxt-api` adapter
  demonstration does *describe* the Green Web Foundation's own carbon.txt, which
  is a description of an upstream, not an advertised path here.

## Adding a subject

The data layer is drop-in: **no code change is needed.**

1. **Read the primary source.** The organization's own sustainability report,
   ESG report, impact report, environmental data fact sheet, EMAS statement, or
   equivalent. Not a news article, not an aggregator, not memory. If it is a
   PDF, extract the text and read the actual table.

2. **Create `data/<domain>.json`**, a single JSON object in wire format. The
   domain in the filename is the route. Use the subject's primary domain,
   lowercase.

   ```json
   {
     "updated": "2026-07-29T00:00:00Z",
     "capabilities": "basic",
     "provider": "Illustrative mapping prepared by the gateway operator, OPERATOR ROLE (role address, e.g. registry@your.domain), from the reporting subject's own published DOCUMENT; NOT published, reviewed, authorized, or endorsed by the reporting subject. Every figure is read from the source document named in methodology-uri. Scope caveats: …",
     "measurement-method": "third-party-modeled",
     "methodology-uri": "https://example.com/their-actual-report.pdf",
     "period": { "start": "2025-01-01T00:00:00Z", "end": "2026-01-01T00:00:00Z" },
     "target": "Example Corporation",
     "carbon-footprint": 12345,
     "carbon-unit": "tCO2e",
     "carbon-accounting": "location-based",
     "scope-1": 100,
     "scope-2": 2245,
     "scope-3": 10000,
     "disclosure-uri": "https://example.com/sustainability/",
     "target-type": "organization"
   }
   ```

   Rules the loader and tests enforce:

   - a **single object**, never an array (the Basic response is one object);
   - all **seven** mandatory members present; **no `version` member** — the
     media type identifies the format; `capabilities: "basic"`;
   - `period` an object with `start` and `end`, both RFC 3339 date-times, `start`
     before `end`; the bounds of a calendar year are
     `YYYY-01-01T00:00:00Z` and `(YYYY+1)-01-01T00:00:00Z`;
   - `measurement-method` one of its four tokens (`hardware-metered`,
     `hardware-estimated`, `cloud-billing`, `third-party-modeled`), `carbon-unit` one
     of `gCO2e`, `kgCO2e`, `tCO2e`;
   - `target-type` one of `organization`, `origin`, `service` for a real
     subject (a synthetic `.example` vector may use any of the nine);
   - every URI member an absolute `https` URI, `upstream[].declaration`
     included (this registry's house style; the draft allows any URI
     reference);
   - **the top-level member set is closed**: the draft forbids a publisher adding a
     member of its own. Anything this specification does not define goes in
     `extensions`, an object whose keys are extension names and whose values are
     objects. An extension name is a URI under the definer's control when the
     name was minted (for example an `https` URI), or a UUID URN
     (`urn:uuid:…`, RFC 9562) for a definer without a domain. It is an
     identifier, compared as a string after JSON escapes are decoded, and never
     dereferenced; there is no registry of names. This registry itself mints
     only lowercase `https` names and lowercase UUID URNs: a house style, not a
     rule of the draft. This registry's own name is
     `urn:uuid:58f04ecf-c558-4674-8dc6-c8bdbb6a8041`; mint your own once
     (`python3 -c "import uuid;print('urn:uuid:'+str(uuid.uuid4()))"`, or pick
     an `https` URI you control) and publish what its members mean in your
     methodology document, as [METHODOLOGY.md](METHODOLOGY.md) does for these;
   - if scopes and a total are both present, they must reconcile (0.1% of the
     total, for publishers who round);
   - the file must survive the publisher pipeline **unchanged** — see
     [Design notes](#design-notes).

3. **Omit what the source does not support.** No renewable share published? Omit
   `renewable-energy`. Scope 2 basis unlabeled? Omit `carbon-accounting`. Only a
   combined Scope 1+2 figure? Omit all three scope members and publish only
   `carbon-footprint`. Every one of those cases is live in `data/` already; copy
   the nearest.

4. **Fiscal years.** `period` states its two bounds, so a fiscal year is
   written as it is: for a year from 1 October 2024 to 30 September 2025 the
   bounds are `2024-10-01T00:00:00Z` and `2025-10-01T00:00:00Z`. State the exact
   boundary in the `provider` caveats as well, in words. See `go.eco.json`.

5. **Naming an upstream provider.** A subject whose figures partly derive from
   what a provider delivered to it names that provider's declaration in
   `upstream`, an array of `{ "declaration": "<absolute https URI>", "role":
   "cloud" }`. Where the named declaration is one this gateway itself serves,
   write the URI with the leading token `{base}`, which the loader resolves
   against `BASE_URL` (falling back to the reference deployment's origin) so the
   member is true on whatever origin the gateway runs. See
   `tenant-demo.example.json`, whose `upstream` resolves to the tenant-scoped
   declaration relayed at `cloud-demo.example`.

6. **Record the provenance** in [data/README.md](data/README.md): source URL,
   retrieval date, the figures read, and every caveat. A test fails if a data
   file has no entry.

7. **Run the checks**, then deploy:

   ```bash
   npm test
   npm run build && node dist/index.js &
   until curl -sf http://127.0.0.1:8080/healthz >/dev/null; do sleep 1; done   # boot fetches live upstreams first
   curl -sS http://127.0.0.1:8080/<domain>/.well-known/sustainability-data | jq .
   ```

### Pinning a subject to the legacy media type

The service-wide default response media type (`SUSTAINABILITY_MEDIA_TYPE`, see
[Configuration reference](#configuration-reference)) can be overridden for one
subject at a time via `data/_media-type.json` — the
leading underscore keeps it out of the subject registry:

```json
{ "legacy-demo.example": "json" }
```

Each key is a domain already served by this gateway (a curated file, an
adapter demonstration, or a wire-format example); the value is `"json"` (the
generic `application/json` type) or `"sustainability-data+json"` (the
dedicated type the draft requires, spelled out explicitly — only useful to override a `json`
service default back to the default for one subject). A domain not listed
here simply inherits the service default. The file is optional; absent, no
subject is overridden. The loader rejects an unrecognized value, an invalid
domain key, or a domain that is not actually a served subject — the same
fail-fast-at-boot treatment as every other data problem.

## Wiring an adapter

Curated files answer "what do organizations publish today?". Adapters answer
"how would an organization generate this itself?". **Every upstream-backed
adapter shipped by the published publisher package runs end to end in this
gateway** — one demonstration subject each, under reserved `.example` names,
listed in the index's "Adapter demonstrations" section with the recorded input
it transforms (served at `/{domain}/input`), while `staticAdapter` is exercised
by every curated data file and every wire-format example (`staticFileAdapter`,
which reads the same data from a file, is not used here):

| Subject | Adapter | Mode |
|---|---|---|
| `grid-intensity-demo.example` | `computed` | **live** — grid intensity fetched daily from the NESO (GB) Carbon Intensity API (keyless, CC BY 4.0) |
| `co2js-demo.example` | `co2js` | **live** when `BASE_URL` is set — CO2.js computes locally a `sci-score` per gigabyte (`per-gigabyte`), with the size of one crawl of the gateway given for scale; green-hosting via keyless GWF Greencheck (ODbL) |
| `carbontxt-demo.example` | `carbontxt-api` | live when `GWF_API_KEY` is set (free key); otherwise replay of the real, retrieved `thegreenwebfoundation.org/carbon.txt` |
| `climatiq-demo.example` | `climatiq` | replay only: a synthetic response in Climatiq's documented shape. Climatiq's terms restrict redistribution, so this deployment relays nothing Climatiq computes, even with a key set |
| `kepler-demo.example` | `kepler-prometheus` | replay (no publicly queryable Prometheus with Kepler metrics exists) |
| `salesforce-nzc-demo.example` | `salesforce-nzc` | replay (documented `AnnualEmssnInventory` SOQL shape; NZC needs a tenant — 30-day trials exist) |
| `ms-sustainability-demo.example` | `ms-sustainability` | replay (the preview API this adapter targeted was retired 2025-05-30) |
| `watershed-demo.example` | `watershed` | replay (customer-only API keys, no sandbox) |
| `yang-energy-demo.example` | `yang-power-energy` (this gateway's own, `src/adapters/yang-power-energy.ts`) | **replay** — two recorded RFC 7951 snapshots of the IETF GREEN `ietf-power-and-energy` module; invented figures; no public RESTCONF server implements the draft |
| `dist-demo.example` | `dist` (this gateway's own, `src/adapters/dist.ts`) | **live** — the Green Web Foundation's own `dist.json`, fetched daily and summed under strict rules (CC BY 4.0, attributed in band); replay of a recorded copy when unreachable |
| `sfc-ledger-demo.example` | `sfc-ledger-bridge` (this gateway's own, `src/adapters/sfc-ledger-bridge.ts`), EXPERIMENTAL | **replay** — a recorded synthetic ledger excerpt (one operator, January–April 2026) signed with the public RFC 8032 test key; the declaration is signed with the same key and carries the `ledger-evidence` extension of disclosure profile 1.1; both bridge checks run on it at boot |
| `sfc-ledger-demo-2.example` | `sfc-ledger-bridge` (this gateway's own; its derivation and checks are the SFC checker `sfc-compliance/lib`, copied byte for byte to `vendor/sfc-compliance/` (`npm run sync:checker`; a test fails when the copy differs); the publisher glue is in `src/adapters/sfc-ledger-2/`), EXPERIMENTAL | **replay** — a recorded synthetic ledger read (excerpt format 2: three operators, fifteen months, their Registry entries) from the SFC 2.0 test vectors, bridged into the signed market-based network declaration for 2025 with `ledger-evidence-2`; signed with the public RFC 8032 test key; both checks of SFC profile 2.0 run on it at boot; to run the script's checks from outside (it is not a full SFC 2 verifier), see METHODOLOGY.md §4 ("Running the 2.0 checks on these three demos") |
| `sfc-network-2.example` | `sfc-reference-declaration` (a static relay inside `src/adapters/demo-specs.ts`) | **replay** — the reference network declaration of `sfc-compliance/examples/` (its market-based primary object; a subject relays one object), re-signed with the public test key; both checks run on it at boot (outside check: METHODOLOGY.md §4, needs `--excerpt`) |
| `sfc-operator-2.example` | `sfc-reference-declaration` (as above) | **replay** — the reference operator declaration of `sfc-compliance/examples/` (one operator, January 2025), re-signed with the public test key; both checks run on it at boot (outside check: METHODOLOGY.md §4, needs `--excerpt`) |

The mode contract lives in `src/live.ts`: a live build failure at boot falls
back to the recorded fixture (the gateway never refuses to start because
someone else's API is down); a failed *refresh* keeps the last good live
document; every document says in band which mode produced it and attributes
its upstream's license. Live subjects refresh every 24 h (`src/index.ts`).
Replay mode runs the *same adapter code* against a recorded upstream response
— only the transport is replayed.

The gateway also serves the repository's canonical **wire-format examples**
(`gateway/examples/`, byte-identical to `example-responses/`, enforced by
test): all forty-two cases: the original ones in the form of the current draft,
declaration files signed with Ed25519 and with ES256, a chain of upstream
declarations (`chain-org.example` and the ones it names), and the time-series
and Extended arrays. A request that names no parameter is answered as the
file's case says (one object, the most recent entry of a series, or the whole
array); a request that names `start`, `end`, `granularity` or `target` on a
document that itself declares `capabilities: "extended"`
(`?start=2026-01-01T00:00:00Z&end=2027-01-01T00:00:00Z&granularity=monthly`) is
answered with the array of the objects it holds that satisfy them. A selection
of a signed array keeps each object's own `signed` member: the gateway serves
the signed bytes and does not sign again.

At boot, every served document is additionally validated with the published
**consumer** library (`src/verify.ts`); a failure aborts startup, and the
index reports the validating version and document count.

Two of the demonstrations in detail, as worked examples:

**1. The gateway's own report — `computedAdapter`.**
`src/adapters/self-report.ts` composes the published `computedAdapter`: energy
= power × hours in the period, carbon = energy × grid intensity, with
the members that adapter does not carry (`updated`, `target`, `target-type`,
`disclosure-uri`) added by a thin wrapper. It is served at
`/.well-known/sustainability-data`.

**2. `kepler-prometheus` in replay mode.** `src/adapters/kepler-replay.ts` runs
the real Kepler/Prometheus adapter against a *recorded* `/api/v1/query`
response, so no cluster, credentials or network are needed. In production you
swap one option:

```ts
keplerPrometheusAdapter({
  provider: "Example Corp (sustainability@example.com)",
  methodologyUri: "https://example.com/methodology",
  period: "2025",
  gridIntensity: 245, // your grid's gCO2e/kWh, with its source in the methodology
  // replay:
  fixture: KEPLER_FIXTURE_2025,
  // live — delete `fixture` and add:
  // prometheusUrl: "http://prometheus.internal:9090",
  // query: "sum(kepler_node_platform_joules_total)",
});
```

It is served at `/kepler-demo.example/.well-known/sustainability-data`, under a
reserved name because the recorded counters are invented.

**Registering any adapter** takes one call in `createGateway()`
(`src/app.ts`):

```ts
subjects.set("example.com", await subjectFromAdapter({
  domain: "example.com",
  adapter: myAdapter,
  target: "Example Corporation",
  targetType: "organization",
  label: "adapter:climatiq",
}));
```

The document is produced at startup, passes the same JTD validation gate as a
curated file, and is served from the same route with the same headers.

**The adapters available** from `sustainability-wellknown-publisher`, and what
each is for:

| Adapter | Source of truth | Credentials |
|---|---|---|
| `staticAdapter` / `staticFileAdapter` | inline values, or a JSON file (native or wire format) | none |
| `computedAdapter` | an energy figure × a grid intensity factor | none |
| `keplerPrometheusAdapter` | Kepler joule counters via a Prometheus query — real hardware metering | Prometheus URL (or a fixture) |
| `climatiqAdapter` | Climatiq emission-factor API | API key |
| `co2jsAdapter` | `@tgwf/co2` models for transferred bytes | none |
| `carbonTxtApiAdapter` | a Green Web Foundation carbon.txt index, via its API | none |
| `salesforceNzcAdapter` | Salesforce Net Zero Cloud | org credentials |
| `msSustainabilityAdapter` | Microsoft Sustainability Manager | tenant credentials |
| `watershedAdapter` | Watershed | API key |

The realistic production shape for an organization is: enterprise carbon
platform (Watershed / Net Zero Cloud / Sustainability Manager) for the annual
inventory, or Kepler+Prometheus for measured infrastructure energy, feeding the
publisher, which validates and serves. The gateway is only what you do while
waiting for that.

## Validating the data files

Three independent checks, all of which must pass.

**1. In the test suite** (JTD + the specification's prose rules + the honesty
rules), via the publisher's validator:

```bash
npm test
```

**2. Against the repository's canonical schemas** — JTD (RFC 8927) and CDDL
(RFC 8610):

One-time setup for the two independent validators (any machine):

```bash
python3 -m venv ~/.cache/sustain-venv && ~/.cache/sustain-venv/bin/pip install jtd   # python JTD validator
gem install --user-install cddl                                                      # ruby CDDL validator
```

```bash
source ~/.cache/sustain-venv/bin/activate            # python `jtd`
export PATH="$(ruby -e 'print Gem.user_dir')/bin:$PATH"     # the `cddl` tool
cd ../schemas-validators
for f in ../gateway/data/*.json; do
  case "$(basename "$f")" in _*) continue;; esac
  echo "--- $(basename "$f")"
  python3 validator-json.py "$f" && python3 validator-cddl.py "$f"
done
```

Every registry document passes both validators (verified by hand; the loop above is the check). What runs continuously is `.github/workflows/gateway.yml`, which on every push touching `gateway/` or the schemas builds, runs the test suite, boots the server and runs the conformance battery — the publisher's JTD gate and the consumer library, not these two standalone validators. `full-verify.yml` runs both validators over `example-responses/`, which the gateway serves byte-identically.

**3. Against a running server**, including the documents produced by adapters
rather than files:

```bash
curl -sS http://127.0.0.1:8080/.well-known/sustainability-data > /tmp/self.json
cd ../schemas-validators    # both validators read their schema from the current directory
python3 validator-json.py /tmp/self.json
python3 validator-cddl.py /tmp/self.json
```

## Verifying a deployment

Set `BASE` and run the whole battery. This is what a reviewer will do.

```bash
BASE=https://your-gateway.example.org

# health
curl -sS "$BASE/healthz"

# a subject document, headers then body
curl -sSI "$BASE/wikimedia.org/.well-known/sustainability-data"
curl -sS  "$BASE/wikimedia.org/.well-known/sustainability-data" | jq .

# conditional GET -> 304
ETAG=$(curl -sSI "$BASE/wikimedia.org/.well-known/sustainability-data" \
       | awk 'tolower($1)=="etag:"{print $2}' | tr -d '\r')
curl -sS -o /dev/null -w '%{http_code}\n' -H "If-None-Match: $ETAG" \
     "$BASE/wikimedia.org/.well-known/sustainability-data"          # 304

# HEAD == GET headers, no body
curl -sSI -X HEAD "$BASE/wikimedia.org/.well-known/sustainability-data"

# 405 + Allow
curl -sSI -X POST "$BASE/wikimedia.org/.well-known/sustainability-data"

# unknown subject -> 404
curl -sS -o /dev/null -w '%{http_code}\n' "$BASE/nobody.example/.well-known/sustainability-data"

# query parameters IGNORED, not an error
curl -sS -o /dev/null -w '%{http_code}\n' \
     "$BASE/wikimedia.org/.well-known/sustainability-data?start=2019-01-01T00:00:00Z&granularity=hourly"   # 200

# the gateway's own report
curl -sS "$BASE/.well-known/sustainability-data" | jq .

# the repository's own conformance battery, root endpoint
#   (consumer >= 0.5.0 accepts the origin and options in either order)
npx -y -p sustainability-wellknown-consumer sustainability-fetch "$BASE" --strict

# the same battery against EVERY subject (walks /index.json)
npm run conformance -- "$BASE"
```

`sustainability-fetch` always requests `/.well-known/sustainability-data` at the
origin root, which for this service is the gateway's own report. To run the
battery per subject, `scripts/conformance.mjs` injects a `fetch` that rewrites
that one path to each subject's route; everything else about the battery is
unchanged. It is also part of `npm test`.

Expected result: **every check PASS, for the root and for every subject served.**

The front page repeats the essentials as hyperlinks: the table at the end of its
"HTTP behaviour" section lists every working `GET` on the deployment (the self
report at each service level, the signature and attestation resources, one
document of each relayed kind, the `404` cases) with the outcome a click should
show. It is built from the same index as `/index.json`, and a test clicks every
row.

## Deploying

The full runbook, with both the CLI and the dashboard path, custom domains and
DNS, is in [GUIDE-RAILWAY.md](GUIDE-RAILWAY.md). In brief:

**CLI**

```bash
npm i -g @railway/cli
railway login
cd gateway
railway init          # Empty Project
railway up            # builds the Dockerfile
railway domain        # assigns a public URL
```

Railway no longer reads `railway.json`: after the first deploy, set the
[service settings](GUIDE-RAILWAY.md#service-settings) in the dashboard.

If the service is instead GitHub-connected with **Root Directory `gateway`**
(the dashboard path below), run `railway up` from the repository root, not from
`gateway/` -- otherwise the build fails with `lstat .../gateway: no such file
or directory`. A push to the connected branch deploys on its own.

**Dashboard**

1. Push the branch containing `gateway/`.
2. railway.app → New Project → Deploy from GitHub repo.
3. Service → Settings → **Root Directory `gateway`**, Healthcheck Path
   `/healthz`, Healthcheck Timeout `30`, Restart Policy On Failure (5), Start
   Command empty. Railway finds the `Dockerfile` by itself.
4. Settings → Networking → Generate Domain.

**Custom domain**: Settings → Networking → Custom Domain, then a `CNAME` from
your subdomain to the hostname Railway shows (an `ALIAS`/`ANAME` record for an
apex domain, since a CNAME at the apex is not permitted). Railway issues and
renews the certificate automatically. If Cloudflare is in front, keep the record
**DNS only** until Railway reports the domain Active.

**Why a Dockerfile rather than Nixpacks**: this deployment is going to be cited
and curl-ed, so the build must be reproducible and inspectable rather than
inferred. The Dockerfile pins the Node major version, installs from the
lockfile with `npm ci`, ships only production dependencies and compiled output,
runs as a non-root user, and builds byte-identically on a laptop.

**Before citing the URL**: make sure `SELF_METHODOLOGY_URI` resolves publicly.
It is a mandatory member of a document you are publishing, so make sure it
resolves publicly, since readers follow it. The default points at `gateway/METHODOLOGY.md` on GitHub, which
works once the branch is pushed.

## Configuration reference

Everything comes from the environment; nothing is required except what Railway
injects.

| Variable | Default | Meaning |
|---|---|---|
| `PORT` | `8080` | Injected by the platform. |
| `HOST` | `0.0.0.0` | Bind address. |
| `DATA_DIR` | `<app>/data` | Where subject documents are read from. |
| `MAX_AGE` | `86400` | `Cache-Control: public, max-age=…` for the relayed subjects. The gateway's own report is capped at 3600, the resolution of the model behind it — it changes every hour for a period in progress. (The signature is inside the body, so there is no second resource whose cache entry could drift out of step with it.) |
| `BASE_URL` | *(empty)* | Public base URL for absolute links in the index. Also enables the co2js demonstration's live Greencheck lookup of this host. |
| `EXAMPLES_DIR` | `<app>/examples` | Where the canonical wire-format example documents are read from. |
| `SUSTAINABILITY_MEDIA_TYPE` | `sustainability-data+json` | `200` declaration response media type, service-wide. `sustainability-data+json` (default) serves the dedicated `application/sustainability-data+json` type the draft requires; `json` serves the generic `application/json` type (a consumer MAY process it, but publishing it is not conformant). Per-subject overrides live in [`data/_media-type.json`](#pinning-a-subject-to-the-legacy-media-type). |
| `GWF_API_KEY` | *(unset)* | Free Green Web Foundation API key; when set, the carbontxt demonstration runs live against the carbon.txt validator API. |
| `CLIMATIQ_API_KEY` | *(unset)* | Not read by this deployment: the climatiq demonstration is replay-only because Climatiq's terms restrict redistribution. The publisher package's `climatiqAdapter` takes a key for an operator whose own licence allows publishing the result. |
| `SELF_TARGET` | `sustainability-data-gateway` | `target` of the gateway's own report. |
| `SELF_PROVIDER` | operator contact | `provider` of the gateway's own report; prefer a role address. |
| `SELF_METHODOLOGY_URI` | `gateway/METHODOLOGY.md` on GitHub | Must resolve publicly. |
| `SELF_DISCLOSURE_URI` | `gateway/` on GitHub | Disclosure index for the gateway. |
| `SELF_PERIOD_START`, `SELF_PERIOD_END` | latest entered whole calendar month | Pin the period of the gateway's own answer to a request that names no parameter. Both are UTC date-times such as `2026-09-01T00:00:00Z` and are set together; one without the other stops the start. |
| `VALIDATOR_EXCLUDE` | *(empty)* | Comma-separated host names that the public validator and badge never fetch (an operator asked not to be checked); such a request is answered `400` before any lookup. |
| `data/_self-measured.json` | the entered months | Not a variable: the average power per month, entered with `scripts/self-watts.mjs` from the platform's usage metrics. A month without an entry is not reported (`METHODOLOGY.md`). |
| `SELF_GRID_INTENSITY` | `245` | gCO2e/kWh: the Netherlands, 2024 (EEA, CC BY 4.0), where this deployment runs; sourced and caveated in METHODOLOGY.md. Set it to your own region's figure. |
| `SELF_LIVE_SINCE` | `2026-07-30T00:00:00Z` | When the gateway went live (RFC 3339). The self model counts no hours before it; a range wholly before it selects nothing and is answered `200` and `[]`. |
| `SELF_MODEL_CHANGED_AT` | `2026-10-02T00:00:00Z` | When the self model's figures were last restated (RFC 3339). A complete period that ended earlier states this instant as `updated`, because its figures were recomputed then. |
| `SELF_ATTESTATION_URI` | *(unset)* | `verifiable-attestation-uri` of the self report — the URL of a signed third-party statement (the reference deployment: a `vc+jwt` credential issued with `scripts/issue-attestation.mjs`). |
| `SELF_SIGNING_KEY_URL` | *(unset)* | Where the PUBLIC signing key is hosted; shown on the index so verifiers can pin it. The key itself travels in the JWS header. |
| `SUSTAINABILITY_SIGNING_KEY` | *(unset)* | The PRIVATE JWK (JSON) that signs the self report: every declaration object it emits then carries a `signed` member. Unset, the member is simply absent, which the draft says means only that the publisher did not sign. Generate with `npx -p sustainability-wellknown-publisher sustainability-publisher keygen --out <file>` and paste the file's contents; never commit it. |
| `RATE_LIMIT_PER_MINUTE` | `600` | Requests per client per minute on every path but `/healthz`; `0` disables. The repository's own conformance script spaces its requests to stay under it (it makes about a dozen per document, so a run over every document takes a minute or two and grows with the subject count); a `429` is answered with `Retry-After` and is never stored as a declaration. |
| `TRUST_PROXY` | `1` | Trusted proxies in front of the process (the client is the last `X-Forwarded-For` entry); `0` when exposed directly. |

Bounds enforced by the loader (specification, Security Considerations), in
`src/config.ts`:

| Bound | Value |
|---|---|
| Largest source document, and largest parameterless body served | 256 KiB (Extended variant bodies are bounded by the calendar instead: the largest today, a year sliced daily, is about 52 KB) |
| Array-entry cap | 366 — a defensive default of this deployment, not a specification requirement: the draft puts the binding bound on the consumer. Curated `data/` files must be single objects (this registry relays one transcription of one period per subject); the wire-format example files and the gateway's own report, which holds at most 200 objects and is never cut, are the array paths |
| Longest domain accepted on a request line | 253 characters |

## Design notes

**The round-trip gate.** Every curated file is run through the publisher
pipeline at startup and the result compared, key-order-insensitively, with the
file. If they differ at all, the process refuses to start. This is what lets
[data/README.md](data/README.md) function as an audit trail: what is served is
byte-for-byte the document whose provenance is documented, never a
pipeline-massaged version of it. It catches real mistakes — a figure with more
decimal places than the normalizer keeps, or an `sci-score` missing its required
`functional-unit` (which the publisher's client-tolerance rule would otherwise
silently drop).

**Why the relayed subjects are Basic, and no query parameters there.** The
gateway relays static annual disclosures. It has no finer-grained data to
slice, so `start`, `end` and `granularity` would be honest only as no-ops — and the
specification's answer for a server that does not support them is to ignore
them and return the Basic response, which is exactly what happens. The side
benefit is that the cache-key space is one entry per subject (this deployment's
choice; the draft's last Security Considerations paragraph asks a server that
computes answers to rate-limit and cache).

## The gateway's own report: Extended, signed, attested

The self report is the one document whose figures the gateway *computes*, from
a closed-form model (see [METHODOLOGY.md](METHODOLOGY.md#2-the-gateways-own-report)),
so it is the one declaration that can honestly offer more than the Basic
service. It exercises every optional part of the draft:

- **Extended service.** `?start=` and `?end=` (UTC date-times),
  `?granularity=` (`yearly`, `monthly`, `daily`) and `?target=` are honoured: the
  answer is the array of the objects the gateway **holds** that satisfy every
  parameter given, in ascending order of `period.start`, and it computes no
  aggregate. The held set is whole days for the most recent 120 days since go-live,
  every whole month and every whole calendar year since go-live, and the two
  partial months at the edges (the go-live month and the month in progress), at most
  200 objects, so a selection is never cut. Only hours inside
  `[SELF_LIVE_SINCE, now)` count; a range that selects nothing is `200` and `[]`.
  A value outside the grammar of the draft, or a parameter given twice, is
  ignored and the answer is the one without it. `?target=` selects by equality
  with the report's own `target`; any other value selects nothing. The
  parameterless declaration is still one object, the latest whole calendar month whose power was entered.
- **Signature, embedded in the declaration.** With `SUSTAINABILITY_SIGNING_KEY`
  set (a private JWK as `sustainability-publisher keygen --out` writes it), the
  publisher library inserts a `signed` member into every declaration object the
  self report emits — the parameterless one and each object of an Extended
  trend array alike. The value is a JWS Compact Serialization (RFC 7515 §7.1,
  `cty: sustainability-data+json`) whose payload is that same object without
  `signed`, with the public key in the header as `jwk`, which the draft
  RECOMMENDS so that verification needs nothing but the declaration. The gateway
  implements no signing of its own; it only hands the library the key, and
  signing happens once per built (and therefore cached) document, regenerated
  at month rollover. `SELF_SIGNING_KEY_URL` publishes the same key out of band
  so a verifier can pin it and match it by `kid`. **The draft defines no signature
  resource**: a `.jws` path is an ordinary unknown path and
  answers a plain `404`. At boot the
  gateway verifies the signed self declaration once with the consumer library
  and refuses to start if that fails; a key that cannot be imported also stops
  the boot. Relayed declarations are never signed: the gateway can vouch for its
  own bytes, never for a third party's figures. (The synthetic
  `sfc-ledger-demo.example`, `sfc-ledger-demo-2.example`, `sfc-network-2.example` and
  `sfc-operator-2.example` are the stated exceptions: they are signed with the public
  RFC 8032 test key, which is nobody's statement.)
- **Upstream.** The gateway's own declaration carries **no** `upstream` member.
  The hosting platform publishes no declaration, so naming one would be false —
  an honest illustration of the mechanism's limit, stated on the front page. The
  `tenant-demo.example` / `cloud-demo.example` pair demonstrates a working chain
  instead.
- **Attestation.** `SELF_ATTESTATION_URI` puts `verifiable-attestation-uri`
  in the self document (and nowhere else). The reference deployment links a
  W3C Verifiable Credential 2.0 secured as `vc+jwt`, issued with
  `scripts/issue-attestation.mjs`, attesting the *model* for five years. The
  index page states that operator and issuer are the same person. A
  credential binds to a declaration by carrying a copy of it (without `signed`)
  at `credentialSubject.declaration`; the tool does that on
  `--declaration <file>`, and omits the copy by default, because a copy binds
  the credential to ONE period and the standing credential attests the model
  for five years.
- **Rate limiting.** `rate-limiter-flexible`, in memory, per client, fixed
  one-minute window, before routing (`/healthz` exempt). Behind Railway the
  client is the last `X-Forwarded-For` entry (`TRUST_PROXY=1`, the default);
  set `TRUST_PROXY=0` when exposing the process directly, or a client could
  rotate spoofed addresses. Railway's edge cache answers repeat hits before
  they reach the process, so the limiter is a backstop, not the primary control.

Verify all of it with the consumer (0.8.0 or newer, the revision that
implements the current draft): `sustainability-fetch <base> --strict --verify-attestation`
(battery incl. the embedded-signature check, then the credential) or `--verify
--verify-attestation` (one fetch, both outcomes on stderr). The upstream chain
is `sustainability-fetch <base>/tenant-demo.example --upstream`.

**Why `node:http` rather than Express or Fastify.** The gateway pins exact
status codes and header sets so that what it serves can be checked byte for byte,
and a framework that adds `X-Powered-By`, rewrites `ETag`, or synthesises its
own `HEAD` handling gets in the way of demonstrating that. The core server has no runtime dependencies beyond the publisher package.
Teams that already run Express or Fastify can use the publisher package's own
middlewares for a single-subject deployment; this gateway's multi-subject
routing is exported as `route()` for embedding.

**Failure posture.** Startup is fail-loud: a malformed, non-conformant,
oversized, duplicated, or altered document stops the boot, and Railway surfaces
it as a failed health check rather than serving something wrong. At request
time the only 5xx path is an unexpected throw, which is logged and answered with
a JSON `500`.

**Logging.** One JSON object per request on stdout, with the path truncated to
512 characters; `JSON.stringify` escapes control characters, so a hostile path
cannot forge a log line.

**Shutdown.** `SIGTERM`/`SIGINT` stop new connections, drain in-flight
requests, and exit, with a 10-second ceiling.
