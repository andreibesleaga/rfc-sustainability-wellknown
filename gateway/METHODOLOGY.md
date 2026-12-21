# Methodology

This document is the target of the `methodology-uri` member of every document
this gateway *generates* (as opposed to *relays*). It exists because the
specification requires that a published figure be interpretable: a reader must
be able to reconstruct where the number came from.

It covers three things:

1. what this gateway is, and what its documents do and do not assert;
2. how the gateway's own report (`/.well-known/sustainability-data`) is derived;
3. what the reserved `.example` documents are.

Documents about third-party organizations do **not** point here. Their
`methodology-uri` points at the reporting subject's own published report, which
is the only authority for those figures. Their provenance is recorded in
[`data/README.md`](data/README.md).

---

## 1. What this gateway is

A `sustainability-data` gateway serves conformant
`/.well-known/sustainability-data` documents on behalf of several reporting
subjects, each at `/{domain}/.well-known/sustainability-data`. It exists to
demonstrate and exercise the convention defined in
[draft-besleaga-sustainability-wellknown][draft], not to act as an authoritative
origin for anybody.

**What a document served here asserts.** For a third-party subject, the document
asserts exactly one thing: *this figure appears in that subject's own public
report, at the URL given in `methodology-uri`*. Nothing more. The gateway
operator has transcribed a published figure into the wire format; the operator
has not measured, modelled, audited, restated, or extrapolated anything.

**What it does not assert.** It does not assert endorsement, participation, or
awareness by the reporting subject. It does not assert that the figure is
correct, complete, current, or comparable with any other subject's figure. Each
document says so in band, in its `provider` member, and the index page says so
again.

The specification anticipates precisely this: a `target` naming a subject other
than the origin is, in the draft's words, "a claim by the origin's publisher
about that target".

## 2. The gateway's own report

`GET /.well-known/sustainability-data` returns a report about the gateway
service itself (`target-type: "service"`). It is produced in code by the
`computedAdapter` of the published `sustainability-wellknown-publisher` package —
see `src/adapters/self-report.ts` — and not hand-written.

### It is an estimate, not a measurement

`measurement-method` is `third-party-modeled`. The container's power draw is
**not metered**: Railway (like most PaaS platforms) exposes CPU and memory
utilisation, not wall-plug power, and does not publish a per-container energy
figure. Publishing `hardware-metered` here would be false.

### Derivation

```
energy-consumption (Wh)   = sum over the period's months of watts(month) x hours(month), four significant figures
carbon-footprint  (gCO2e) = energy-consumption (Wh) / 1000 x carbon-intensity-gCO2e-per-kWh
```

`hours(period)` is the number of hours of the object's `period` (its `start` up
to its `end`), in UTC, that fall inside the gateway's **live window** `[live-since, now)`. For
a complete period after go-live that is the whole period (a 30-day month is
720 h, a 31-day month 744 h, a common year 8760 h, a leap year 8784 h); for the
go-live month it is the hours from go-live to the month's end (July 2026: 48 h,
live since 2026-07-30); for a period in progress it is the hours to date; for a
period wholly before go-live it is zero, and no object is held for it (a request
for such a range is answered with an empty array). `watts(month)` is the average power the operator
entered for that calendar month (next section); a period that touches a month without an entry is not
reported. The document is fully determined by the period, the live window, the entered months and the
constants below.

| Input | Default | Environment variable | Basis |
|---|---|---|---|
| Average power per month | the entered figures in `data/_self-measured.json` | (a file, not a variable) | Entered by the operator from the hosting platform's usage metrics (next section). A month without an entry is not reported. |
| Grid carbon intensity | 245 gCO2e/kWh | `SELF_GRID_INTENSITY` | Netherlands, 2024: the European Environment Agency's greenhouse-gas emission intensity of electricity generation (CC BY 4.0) — see below. The gateway runs in Railway's Netherlands region. |
| Period of the parameterless answer | the latest entered whole calendar month | `SELF_PERIOD_START` and `SELF_PERIOD_END` | A request that names no parameter is answered with this one object; the objects the gateway holds for other periods since go-live are available through the Extended parameters below. |
| Live since | 2026-07-30T00:00:00Z | `SELF_LIVE_SINCE` | The earliest surviving deployment record of the reference gateway. No hours before it are counted. |

### Measured months: entering the platform's own figures

The average power of each month is entered from the hosting platform's own
metrics into `data/_self-measured.json`, written by `scripts/self-watts.mjs`:

```
node scripts/self-watts.mjs 2026-09 --vcpu 0.02 --memory-gb 0.15 --egress-gb 0.4
node scripts/self-watts.mjs 2026-09 --vcpu-minutes 0.83 --memory-gb-minutes 1486.7 --egress-gb 0.01
node scripts/self-watts.mjs 2026-09 --watts 1.8 --source "how the figure was obtained"
```

The `--vcpu-minutes` / `--memory-gb-minutes` form takes the totals of Railway's "Project Cost" view, which
are accumulated per minute over the billing period, and divides them by the month's minutes (or by
`--minutes` when the billing period is not exactly the month).

**Read the result for what it is.** These coefficients count only the CPU and memory the service actually
used. They count no share of the idle power of the machine it runs on, and for a service as small as this
one that share is most of the real energy. The entered figure is therefore a lower bound. For September
2026 it is 0.0149 W (10.73 Wh, 2.63 gCO2e at the factor below); a flat 3 W guess, which the gateway used
for months without an entry until 26 October 2026, would have given 2,160 Wh.
July (from go-live), August and October 2026 (to the 26th) were entered on 2026-10-26 from Railway's usage
API, read for the exact calendar range in UTC: 0.0143 W, 0.0155 W and 0.0192 W. October is re-entered when
the month closes; until then its whole-month object, once the month has ended, applies the average entered
to date to the whole month. Read that way, September gives about 0.018 W, 20% above its entered figure, which came
from the "Project Cost" view, whose billing period is not the calendar month; the entered figure stands.

To read a month from the usage API (the Railway CLI, logged in to the project; the totals of all entries
returned are the month's vCPU-minutes, GB-minutes and egress GB):

```
railway api 'query u($p:String!,$s:DateTime!,$e:DateTime!){ usage(projectId:$p, startDate:$s, endDate:$e,
  measurements:[CPU_USAGE,MEMORY_USAGE_GB,NETWORK_TX_GB], groupBy:[SERVICE_ID]){ measurement value } }' \
  --variables '{"p":"<project id from railway status --json>","s":"2026-10-01T00:00:00Z","e":"2026-11-01T00:00:00Z"}'
node scripts/self-watts.mjs 2026-10 --vcpu-minutes <CPU_USAGE> --memory-gb-minutes <MEMORY_USAGE_GB> --egress-gb <NETWORK_TX_GB>
```

Give `--minutes` when the range is not the whole month (the go-live month, or a month in progress).

The self report states its energy in **watt-hours**, to four significant figures. At a fraction of a
watt a day is about 0.36 Wh, which reads more plainly than 0.00036 kWh, and the days of a month add up
to the month to within 0.1%. The carbon figure is the energy times the grid factor; from publisher
0.8.2 it is written without binary rounding noise (0.8.1 wrote 72 Wh at 245 gCO2e/kWh as
17.639999999999997 g rather than 17.64 g). Every period carries the same `provider` text, naming the months whose
power was entered, so the objects of a trend agree and a year names the same
publisher and method as its months.

On Railway: project → service → Metrics, with the range set to the month; read
the average CPU (vCPU), the average memory (GB) and the total network egress
(GB). The first form converts them with the Cloud Carbon Footprint coefficients
(https://www.cloudcarbonfootprint.org/docs/methodology): compute power is
vCPU allocated × (0.71 W + utilisation × (4.26 W − 0.71 W)), GCP's median
minimum and maximum per vCPU — without `--vcpu-allocated` the used vCPU are
taken as fully used, so compute power is vCPU used × 4.26 W; memory 0.392 W per
GB; network 0.001 kWh per GB of egress, spread over the month's hours; the sum
multiplied by a PUE of 1.1 (`--pue` to change it). The result is still a model
(`third-party-modeled`), but one fed by the platform's measured utilisation
rather than a flat guess.

A month without an entry is not reported: no object exists for it, a range over
it is answered with `[]`, and the parameterless answer is the latest entered
whole month. Entering a month never changes the figures already published for
the others. A year is held only when every month of it is entered, and adds the
months up; a day takes its month's figure. The `provider` member of every object
names the entered months. A malformed file stops the gateway at boot; before the
first entry the gateway holds no object about itself.

### Extended parameters and the live window

The self report declares `capabilities: "extended"` and honours all four of the
draft's query parameters, `start`, `end`, `granularity` and `target`. A request
that names none of them is answered with one object, the latest whole calendar
month whose power was entered. A request that names any of them is answered with the array of
the objects the gateway **holds** that satisfy every parameter given, in ascending
order of `period.start`; when it holds none, the answer is `200` and `[]`. The
gateway computes no aggregate and cuts no selection.

**The held set** is closed-form, because the model is: among the periods whose
every month has an entered figure, whole days for the most recent 120 days since
go-live, every whole calendar month and every whole calendar year since go-live,
and the two partial months at the edges (the go-live month, from go-live to the
month's end, and the month in progress, from its first day to now), each only
when it holds at least one whole day. The two partial months are
not whole, so `granularity=monthly` does not select them. The set has at most 200
objects at any clock. Only hours inside the live window `[live-since, now)`
count, with `now` the start of the current UTC day.

- `start` and `end` — UTC date-times such as `2026-09-01T00:00:00Z`; an object
  satisfies them when its period overlaps the range they bound;
- `granularity` — `yearly`, `monthly` or `daily`; the object's period must be a
  whole calendar year, month or day;
- `target` — selects by equality with the report's own `target`; any other value
  selects nothing.

A value that does not match the draft's grammar, and a parameter given more than
once, are ignored: the request is answered as if the parameter were absent, and is
never refused.

Every object is the same closed-form model evaluated on its own window, so
there is nothing to sum.

### The grid intensity factor, and its limits

The default **245 gCO2e/kWh** is the Netherlands' 2024 greenhouse-gas emission
intensity of electricity generation, from the European Environment Agency's
indicator *Greenhouse gas emission intensity of electricity generation in Europe*
(ENER038, published 10 July 2026, temporal coverage 1990–2024):
<https://www.eea.europa.eu/en/analysis/indicators/greenhouse-gas-emission-intensity-of-1>.
The value is the 2024 column of the Netherlands row in the indicator's
country-level chart data (`data.csv`; 2023 was 255), retrieved 2026-10-02 and
checked by two independent readers and a third against the source.

> Source: European Environment Agency (EEA), "Greenhouse gas emission intensity of
> electricity generation in Europe" (ENER038), CC BY 4.0. The figure is reproduced
> unchanged; the EEA does not endorse this use.

The EEA's legal notice permits re-use "for commercial or non-commercial purposes,
provided that the EEA is always acknowledged as the original source of the
material" (<https://www.eea.europa.eu/en/legal-notice>).

The gateway runs in **Railway's Netherlands region** (confirmed by the operator),
which is why a Dutch factor applies. Electricity Maps, WattTime and cloud
providers' region figures were not used: their terms do not allow republication.

**Restatement.** Until 2026-10-02 the default was 373 gCO2e/kWh, the US national
average output rate (EPA eGRID2022, 823.1 lb CO2/MWh), which matched neither the
region nor the current year. The model is evaluated on demand, so every period
the gateway reports — including July to September 2026 — is now computed with
245. Figures fetched before that date used 373 and differ by that ratio.
Because those figures were restated, an object for a complete period that ended
before 2026-10-02 states `updated` 2026-10-02T00:00:00Z (`SELF_MODEL_CHANGED_AT`),
and an object covering a month whose power was entered later states the instant
it was entered (the `entered` member of that month in `data/_self-measured.json`),
so a consumer holding an older copy sees a later `updated` for the same period.

Honest caveats:

- It is a **national annual average for 2024**, which the EEA labels an *early
  estimate*. It is not the intensity of the grid at the times the container ran.
- It is **generation-based and direct-combustion**: the CO2-equivalent emitted
  per kWh generated in the Netherlands, with nuclear and renewables at zero,
  biomass combustion and upstream (life-cycle) emissions excluded, and imports and
  transmission and distribution losses not counted.
- The indicator's one-line definition says "CO2", while its unit and method say
  CO2e; the figure is published as gCO2e/kWh, as its unit states.
- The accounting basis declared is `location-based`, which is what an
  average-grid factor supports. No market-based instruments are claimed.

### What is deliberately omitted

`renewable-energy`, `scope-1`, `scope-2`, `scope-3`, and
`estimated-annual-emissions-kgCO2e` are **omitted**, not zeroed. The operator
does not have those figures for this service. The draft is explicit that an
unreported metric is omitted and that there is no in-band "not reported"
marker — so omission is the conformant, and the honest, thing to do.

### Anti-fingerprinting noise

None is applied. The figure is a model output at monthly or daily granularity,
from published assumptions; there is no hardware signal in it to obscure.
Nothing finer than 24 hours is ever reported.

## 3. The reserved `.example` documents

Documents whose `target` is a name under a reserved TLD (`.example`, per
RFC 2606) are **synthetic test vectors**. Their numbers are invented. They exist
so that the full optional-member surface of the specification — SCI scores,
scope breakdowns, market-based accounting, URI-keyed `extensions` — is
exercised by a live endpoint without a single fabricated figure ever being
attributed to a real organization.

Each says so in its own `provider` member, in capitals, and the index page
badges them `synthetic`.

- **`retailer.example`** — a synthetic organization-wide annual inventory
  exercising the widest optional member set. It carried a top-level
  reverse-domain extension member until the draft closed the top-level member set;
  that member was removed rather than re-homed, and `extensions` is demonstrated
  instead on `tenant-demo.example` (see
  [6. Extension names used here](#6-extension-names-used-here)). Internally consistent:
  scope 1 + 2 + 3 = `carbon-footprint`, and
  `energy-consumption x carbon-intensity-gCO2e-per-kWh` = `scope-2`.
- **`saas-platform.example`** — a synthetic software service reporting a
  Software Carbon Intensity score with its mandatory `functional-unit`.
- **`kepler-demo.example`** — generated in code, not from a file, by the
  `kepler-prometheus` adapter running in **replay mode** against a recorded
  Prometheus `/api/v1/query` response (`src/adapters/kepler-replay.ts`). It
  demonstrates the real measurement path an operator would use — Kepler exports
  joule counters, Prometheus stores them, the adapter sums them, the normalizer
  converts J to kWh and applies a grid factor — with the network call replaced
  by a fixture. The recorded counters are invented: two nodes at roughly 125 W
  average across the 2025 calendar year. Its `measurement-method` is
  `hardware-estimated` (the publisher library's Kepler default since 0.7.2):
  Kepler attributes power from hardware counters and models; it is not a meter.

## 4. The adapter demonstrations

Further `.example` subjects, listed in the index's "Adapter demonstrations" section
together with `kepler-demo.example` above, run every upstream-backed adapter shipped by the
published publisher package end to end, plus the adapters that live in this gateway
(described at the end of this section). Of these, `grid-intensity-demo.example` and
`sfc-ledger-demo.example` point their `methodology-uri` at this document (as
`kepler-demo.example` does); the SFC profile 2.0 subjects point it at
`sfc-compliance/examples/METHODOLOGY.md`.

- **`grid-intensity-demo.example`** (`computed` adapter) uses the gateway's own
  monthly energy exactly as §2 states it, for the latest entered whole month,
  but takes its grid intensity from the **NESO (GB) Carbon
  Intensity API** (keyless, CC BY 4.0), fetched at boot and refreshed daily.
  When the live API is unreachable it serves a recorded value (103 gCO2/kWh,
  retrieved 2026-07-30) and says so in band. Applying a GB grid factor to a
  container that does not run in Great Britain is deliberate and stated in the
  document: the subject demonstrates the computation, not a location-accurate
  footprint.
- **`co2js-demo.example`** (`co2js` adapter) runs the Green Web Foundation's
  CO2.js Sustainable Web Design model locally for one gigabyte of transfer; the
  measured byte size of one crawl of every curated and example document this
  gateway serves at boot is given for scale. Grid intensity comes from CO2.js's bundled Ember annual
  world average (CC BY 4.0); green-hosting status from the keyless Greencheck
  API (ODbL) when a public `BASE_URL` is configured. The result is a
  `sci-score` with `functional-unit` `per-gigabyte`, a rate and not this
  service's total footprint (§2 is that); it carries no `energy-consumption` or
  `carbon-footprint`.

The remaining five (`carbontxt-demo`, `climatiq-demo`, `salesforce-nzc-demo`,
`ms-sustainability-demo`, `watershed-demo`) carry their own methodology links
and run in the modes documented in GUIDE.md, "Wiring an adapter": live where
an upstream's license permits attributed republication, replay of a recorded
response otherwise, always saying which in band.

These adapters are this gateway's own (`src/adapters/`), not the publisher package's:

- **`yang-energy-demo.example`** (`yang-power-energy`) reads the IETF GREEN
  working group's Power and Energy YANG module (`ietf-power-and-energy`,
  draft-ietf-green-power-and-energy-yang-04, revision 2026-07-02). A period is
  two RFC 7951 snapshots of `/energy-objects` (what RESTCONF returns), and its
  energy is the growth of `total-energy-consumed` over the period, summed over
  the energy objects the caller names — energy objects can contain one another,
  so the adapter never adds every counter. It is `hardware-metered` only when
  every summed object reports an `accuracy-measured` identity, refuses to
  publish when a counter went down (a reset inside the period), and reads the
  counter in watt-hours, the leaf's `units` statement, because the leaf's
  description says milliwatt-hours; `counterUnit: "mWh"` selects the other
  reading. Replay only, with invented figures: no public RESTCONF server
  implements the draft. The document is `target-type: "device"`.
- **`dist-demo.example`** (`dist`) reads DIST, the Green Web Foundation's
  Digital Impacts Schema and Taxonomy, from the Foundation's own published
  `dist.json`, fetched daily (its website content is CC BY 4.0, attributed in
  band). DIST states no total, so the adapter adds the entries, under strict
  rules: one whole calendar year only, kgCO2e only, an identical repeated entry
  counted once, an entry without a value counted as nothing — and the document
  says how many of each it met. The file as retrieved on 2026-10-01 holds one
  repeated entry; summed this way it gives 496 kgCO2e, the total the method
  pages it cites print.

- **`sfc-ledger-demo.example`** (`sfc-ledger-bridge`, EXPERIMENTAL) implements
  the SFC ledger bridge of SFC ledger profile 1.2: from one operator's
  signed monthly `EnergyAttested` and `CarbonAttested` events and the Registry's
  keys to one signed declaration. Energy and the two scopes are the sums of the
  month's effective attestations; `carbon-footprint` is their gross sum, never
  reduced by credits; the retired credits allocated to the month go, in tonnes,
  into `carbon-neutrality`, and the chain heads, event counts, sums and the
  offset-coverage result into the `ledger-evidence` extension (SFC disclosure
  profile 1.1; spec 12.1 rule 3 (the superseded ledger-evidence form)). It
  refuses to publish when a hash, signature, `prev` link, timestamp, allocation
  or `netZero` flag fails its own check, and publishes a failed or silent month
  with `offset-coverage-every-period: false` (a silent month also drops the
  top-level figure it leaves unknown). The rules it enforces are listed in the
  module comment of `src/adapters/sfc-ledger-bridge.ts`, and every name and
  bound it uses comes from one descriptor, `src/adapters/sfc-ledger-profile.ts`,
  so a later profile version is a second descriptor. Replay only, from a recorded
  synthetic excerpt (the worked example of operator 7, April 2026); every
  signature in it, the declaration's included, uses the public RFC 8032 test
  key, so it demonstrates the checks and nothing about who signed. The excerpt
  is served at `/sfc-ledger-demo.example/input`, which is also the declaration's
  `ledger-access-uri`, so the deep check of its 1.x rules can be run by anyone
  (`node scripts/sfc-ledger-check.mjs <url>`); the gateway runs both checks on
  the served document at boot and refuses to start if either fails. The
  disclosure profile 1.1 defines the extension and lets a publisher emit it;
  the bridge is labelled experimental because it is one synthetic operator in
  replay, and no public ledger exists. The document is `target-type: "origin"`.

- **`sfc-ledger-demo-2.example`** (`sfc-ledger-bridge`, EXPERIMENTAL) is the same
  bridge for [SFC profile 2.0](https://github.com/andreibesleaga/awesome-blockchain-greentech/blob/main/Innovative%20Projects/SFC_COMPLIANCE.md):
  a recorded read of a synthetic three-operator ledger (excerpt format 2, fifteen
  months, from the profile's test vectors) becomes the signed market-based network
  declaration for 2025, with the `ledger-evidence-2`, `hardware-lifecycle`,
  `carbon-neutrality` and `network-topology` extensions. The code is in
  `src/adapters/sfc-ledger-2/` and the vendored checker, `vendor/sfc-compliance/`. The excerpt is served at
  `/sfc-ledger-demo-2.example/input`, which is the declaration's `ledger-access-uri`.
  The gateway runs the shallow and deep checks on the served document at boot and
  refuses to start if either fails; a check already passed for the same document
  in the same process is not run again. `target-type: "service"`.
- **`sfc-network-2.example`** relays, unchanged, the market-based primary object of
  the profile's reference network declaration (`sfc-compliance/examples/sfc-network.example.json`).
  Only that object is served: a gateway subject relays one object, so the paired
  location-based object stays in the example file. Same boot checks.
- **`sfc-operator-2.example`** relays the profile's reference operator declaration
  (`sfc-compliance/examples/sfc-operator.example.json`, one operator, January 2025).
  Same boot checks, `target-type: "origin"`.

### Running the 2.0 checks on these three demos

The checks are the same ones the gateway runs at boot, run from outside. Save the
served read of the ledger, then give it to the script with the methodology parameters
and the registrar's key, pinned out of band (the value below is the `x` of the
first `registrar-keys` entry in `sfc-compliance/examples/sfc-parameters.example.json`). Run `npm run build` first. `<host>` is the
gateway's address (`https://sustainability.up.railway.app` for the reference
deployment; for a local instance use `http://127.0.0.1:<port>` and add `--allow-http`).

```sh
curl -s <host>/sfc-ledger-demo-2.example/input -o read-demo-2.json
node scripts/sfc-ledger-check.mjs <host>/sfc-ledger-demo-2.example/.well-known/sustainability-data \
  --excerpt read-demo-2.json \
  --parameters ../sfc-compliance/examples/sfc-parameters.example.json \
  --registrar-key 11qYAYKxCrfVS_7TyWQHOg7hcvPapiMlrwIaaPcHURo --network ledger.example \
  --at 2026-05-02T00:10:00Z
```

Measured: no row FAILs, exit 0. PASS 44, INFO 6, DECLARED 5, COMPLETE 1,
NOT-EVALUABLE 2. The two NOT-EVALUABLE rows are `D4.chain` for the first operator's
energy chain (the chain itself starts at `prev: null`; the example parameters file lists a
takeover of an older ledger, `old-ledger.example`, for that operator's energy chain, and this
tool reads no old ledger, so the part before the takeover cannot be checked: "old ledger
unreachable"; with a parameters file that lists no takeover, the row is PASS) and D8 ("not
performed"). Neither is one of the six criteria rows, so no criteria row is NOT-EVALUABLE.
One of the INFO rows is `S4.info` "target differs from retrieval host": the declaration's
`target` is the synthetic network `ledger.example`, the document is served by the gateway's host.

```sh
curl -s <host>/sfc-network-2.example/input -o read-network-2.json
node scripts/sfc-ledger-check.mjs <host>/sfc-network-2.example/.well-known/sustainability-data \
  --excerpt read-network-2.json \
  --parameters ../sfc-compliance/examples/sfc-parameters.example.json \
  --registrar-key 11qYAYKxCrfVS_7TyWQHOg7hcvPapiMlrwIaaPcHURo --network ledger.example \
  --at 2026-05-02T00:10:00Z
```

Measured: no row FAILs, exit 0. The same counts as the previous run: PASS 44,
INFO 6, DECLARED 5, COMPLETE 1, NOT-EVALUABLE 2.

```sh
curl -s <host>/sfc-operator-2.example/input -o read-operator-2.json
node scripts/sfc-ledger-check.mjs <host>/sfc-operator-2.example/.well-known/sustainability-data \
  --excerpt read-operator-2.json \
  --parameters ../sfc-compliance/examples/sfc-parameters.example.json \
  --registrar-key 11qYAYKxCrfVS_7TyWQHOg7hcvPapiMlrwIaaPcHURo --network ledger.example \
  --at 2026-05-02T00:10:00Z
```

Measured: no row FAILs, exit 0. PASS 43 (one of them `D2.signed`: the operator's
`signed` member verified under its Registry key valid at T), DECLARED 4, COMPLETE 1,
INFO 4, NOT-EVALUABLE 2 (the same two rows as above; an operator declaration is not a
network object, so no retrieval-host note).

`--excerpt` is required for `sfc-network-2.example` and `sfc-operator-2.example`:
their `ledger-access-uri` is `https://ledger.example/sfc/read`, a reserved name that
does not resolve. For `sfc-ledger-demo-2.example` it is optional (its
`ledger-access-uri` is the served `/input`), and the run above is the same either
way. With `--at` alone, and no `--parameters` and `--registrar-key`, the run
reports NOT-EVALUABLE on the rows that need them and is not a pass (spec 9.1). The
registrar key is bound to the network named by `--network` (required with
`--registrar-key`), not to the network the read claims: a read of another network gets no
key and its Registry stays "claimed, not authenticated". The 1.x demo
`sfc-ledger-demo.example` is the one whose deep check needs no pins:
`node scripts/sfc-ledger-check.mjs <url>` is enough for it. The exit status is 0 when no
row FAILs, 1 when a row FAILs, and 2 when a stage stopped (an ERROR row; the run is
incomplete, so 0 would read as clean) or on a usage error.

The script is not a full SFC 2 verifier. The served declaration and the read are checked
as text (I-JSON, section 10 of the spec): duplicate member names, lone surrogates and
number literals are seen; an in-process caller that hands the checks objects alone cannot
have duplicates detected. For each fetch (of the declaration, and of the
`ledger-access-uri`, a URI taken from the checked declaration) the host is resolved in the
lookup of the connection itself, and the socket connects only to an address that passed the
consumer library's test (an approximation of the IANA Globally Reachable list; section 10
of the spec asks a verifier to state its rule), so a name that resolves differently a moment
later cannot change the answer after the check. `--allow-http` also admits loopback, for a
local instance. It does not pin or report the address the connection then uses. After the
closing sentence it prints the D9 record: whether the registrar key (and for which network)
and the methodology document were pinned, that the Registry records (D8) were not checked,
the address rule, and that figures, the operator set and the readings are not established.

### The gateway runs the reference checker

The gateway runs the reference checker itself. `vendor/sfc-compliance/` is a
byte-identical copy of `sfc-compliance/lib/` (with its `package.json`, which carries
the version the reports print), made by `npm run sync:checker` and enforced by
`test/sfc-checker-vendor.test.ts`. `src/adapters/sfc-ledger-2/` keeps only the
gateway's own part: the excerpt reader and the bridge that builds the published
object. `test/sfc-ledger-2-vectors.test.ts` runs the vectors in
`sfc-compliance/vectors` through the gateway and requires the expected rows exactly.
A change to a rule starts in the spec, then the reference checker and the vectors,
then `npm run sync:checker` here.

The checker verifies an Ed25519 `signed` under a pinned Ed25519 key and an ES256
`signed` (RFC 7518 section 3.4) under a pinned P-256 key; a pinned key of the other
type is not a candidate for the signature's algorithm.

A checker exit status of 0 is not a conformance statement: it means no row FAILed and no stage
stopped; read the overall result line. `x5c` certificate chains are not supported: keys are pinned.

## 5. Signature and attestation

The self report is the reference deployment's demonstration of the draft's two
optional integrity mechanisms. Neither changes a figure; both are described here
so that what they do — and do not — establish is on record.

### The embedded signature

The signature is a member of the declaration, not a resource of its
own: each declaration object the self report emits carries `signed`, a JWS
Compact Serialization (RFC 7515 §7.1, `alg` `Ed25519` (RFC 9864), `cty:
sustainability-data+json`) whose payload is that same object without `signed`.
It travels inside the body, so a cache that serves a re-encoded copy cannot
separate the two, and **every** representation is signed — the parameterless
declaration and each object of an Extended trend array alike, not just the
parameterless one as the withdrawn detached form did. The public key travels in
the signature's header as `jwk`, which the draft RECOMMENDS so that
verification needs nothing but the declaration, and is also hosted at the URL
the index names (`SELF_SIGNING_KEY_URL`), so a verifier can pin it and match it
by `kid`. The signing key lives only in the deployment's environment. What the
signature establishes: that the object a consumer holds is the object this key
signed, and that successive declarations came from the same key. What it does
not establish: who holds the key, and whether the figures are right — a
correctly signed estimate is still an estimate. The precedent for carrying a
signature inside the object it secures is the `signed_metadata` parameter of
RFC 8414. The draft makes that precedence conditional on the key: a payload overrides
the members around it only where the verifier obtained the key out of band,
pinned it from an earlier retrieval, or validated it through an `x5c` chain to an
anchor it already trusts. For this deployment's header-carried `jwk`, taken on
first sight, the members the origin serves remain the ones a consumer uses; a
verifier that pins the key gains precedence on the strength of continuity —
the same holder signed the earlier declaration — and not of identity.

### The attestation

`verifiable-attestation-uri` points at a W3C Verifiable Credential (Data Model
2.0) secured as `vc+jwt`, issued with `scripts/issue-attestation.mjs` and hosted
by the issuer. It attests the **model** of §2 — the grid intensity, the entered
months, the live window and the formula — for five years, and is re-issued when
a month is entered, so that every declaration derived from it is covered. Months whose power was entered from the platform's metrics are named in
the model (`entered-watts-by-month`), so a verifier recomputing any month from
the credential's constants gets the served figure. The credential is re-issued
whenever an entered month or a constant changes; the current one was issued on
2026-10-02 with the September 2026 entry and the 245 gCO2e/kWh grid intensity. The issuer's public key is
hosted at the URL the credential's `kid` names. A credential can also
bind to one declaration by carrying a copy of that object (without `signed`) at
`credentialSubject.declaration`; the issuing tool does that on
`--declaration <file>` and omits the copy otherwise, because a copy binds the
credential to a single reporting period and this one deliberately covers the
model for five.

**The operator of this gateway and the issuer of that credential are the same
person.** The credential therefore demonstrates the mechanism — a second key, a
second identity, a statement that can be verified against a published key — and
is not independent assurance of the figures. The draft says a consumer MUST NOT
treat the presence of the member as verification; this deployment says the same
in its own words, on its index page and in the credential's description.

### Third parties

The relayed declarations are not signed and carry no attestation: the gateway
can vouch for its own bytes, never for another organization's figures. (The
synthetic `sfc-ledger-demo.example`, `sfc-ledger-demo-2.example`, `sfc-network-2.example`
and `sfc-operator-2.example` are the stated exceptions: they are signed with
the public RFC 8032 test key, which is nobody's statement.) The draft
defines one resource and no signature path, so a request for a `.jws` path is an
ordinary `404`, at the root and under a subject alike.

### Upstream providers

The gateway's own declaration carries **no** `upstream` member. Its hosting
platform publishes no declaration of its own, so naming one would assert
something that does not exist. That is an honest limit of the mechanism rather
than a gap in this deployment, and the front page says so in a sentence. The
`cloud-demo.example` / `tenant-demo.example` pair demonstrates a working chain
instead: a synthetic upstream publishing a tenant-scoped declaration
(`target-type: "tenant"`, an opaque `target`), and a synthetic downstream
naming the URL this gateway really serves it at, with `role: "cloud"`. Both are
reserved names and invented figures; the comparison a consumer draws from them
is evidence about consistency between two self-asserted claims, never proof of
either.

## 6. Extension names used here

Data the specification does not define travels in the `extensions` member. An
extension name is a URI under the definer's control when the name was minted
(for example an `https` URI), or a UUID URN (`urn:uuid:…`) for a definer without
a domain. It is an identifier, compared as a string after JSON escapes are
decoded, and never dereferenced, so a later change in who owns a domain does not
change what an existing declaration means. This registry itself mints only
lowercase `https` names and lowercase UUID URNs: a house style, not a rule of
the draft. There is no registry of names, and a consumer ignores a key whose
definition it does not implement.

The specification asks a publisher's methodology document to list the extension
names it uses with their definitions. The names the gateway serves are below, and
the per-subject detail is in
[`data/README.md`](data/README.md#extension-names-served-here).

### `urn:uuid:58f04ecf-c558-4674-8dc6-c8bdbb6a8041`

Defined by this gateway's operator for a fiscal-year inventory, at a time when
the format could not state the boundary of a period other than a calendar year.
Its value object carried one member, `reporting-period-basis` (string), written
`fiscal-year-ended-<YYYY-MM-DD>` (a name of the earlier drafts, not of -10). It is no longer carried by any document served
here: `period` states its two bounds exactly, so a fiscal year is written as it
is, and the `provider` text of each such document says so in words. The name is
kept on record because earlier copies of those documents carried it.

### `https://acme.example/esg/extensions/water-and-waste` and `urn:uuid:16c36135-e6ae-40f9-a972-015eefc68845`

The specification's own worked example, reproduced verbatim by
`tenant-demo.example`, which is a synthetic document with invented figures. The
first name's value object carries `water-consumption-m3` (cubic metres),
`waste-generated-kg` (kilograms) and `waste-recycled-percent` (0–100); the
second's carries `packaging-recycled-percent` (0–100). Neither is defined by this
gateway: they belong, in the fiction of that example, to the example's own
publisher and to an industry group. They are here so that the deployment serves
the example as the draft writes it, and so that both forms of an extension name
appear on the wire. `acme.example` is a reserved name (RFC 2606), so that
particular URI documents nothing, where a real definer's would.

### `urn:uuid:96a3b405-2151-4b00-842e-02a5260331c1`

Carried by the wire-format examples `device.example` and `extended.example`,
with one member, **`pue`** (number — power usage effectiveness, ISO/IEC
30134-2). An illustrative name for data defined outside the specification,
minted for these two files so that the draft's own `urn:uuid:16c36135…` name
above keeps its one meaning (`packaging-recycled-percent`): a name is compared
as a string, and one name never carries two definitions.

### `https://andreibesleaga.com/sfc/extensions/hardware-lifecycle`, `.../carbon-neutrality`, `.../network-topology`, `.../ledger-evidence` and `.../ledger-evidence-2`

Five names minted under a domain the gateway operator controls and carried by
the synthetic `sfc-network.example`, `sfc-operator.example`, `sfc-ledger-demo.example` and the three SFC 2.0 documents (`sfc-ledger-demo-2.example`, `sfc-network-2.example`, `sfc-operator-2.example`). Their
normative definitions are in
[SFC profile 2.0](https://github.com/andreibesleaga/awesome-blockchain-greentech/blob/main/Innovative%20Projects/SFC_COMPLIANCE.md), not in this
document; what each document here actually carries is listed in
[`data/README.md`](data/README.md#extension-names-served-here).

- **`.../hardware-lifecycle`** — what the equipment is and how long it lives:
  `general-purpose-hardware` and `single-use-asic-required` (booleans),
  `expected-service-life-years` (years), `embodied-carbon-in-scope-3` (boolean —
  the emissions of making that hardware are inside the same object's `scope-3`
  figure), `reuse-and-recycling-policy-uri` (absolute `https` URI).
- **`.../carbon-neutrality`** — the offset-coverage position (retired credits set
  against gross emissions; never a neutrality claim, SFC profile 2.0, sections 8.3 and 11)
  and what backs it: `net-zero-status` (`achieved`, `partial` or `not-achieved`;
  label it "offset coverage" and show it beside the gross `carbon-footprint`),
  `renewable-procurement` (`on-site-generation`, `power-purchase-agreements`,
  `unbundled-certificates`, `supplier-tariff`, `grid-average` or `mixed`),
  `residual-emissions-tCO2e` (metric tonnes CO2e remaining after reductions),
  `offsets-retired-tCO2e` (metric tonnes CO2e), `offset-registry-uri`,
  `offsets-attested-by` (the issuer of the statement at
  `verifiable-attestation-uri`; say *attested*, never *verified*, SFC profile 2.0,
  section 11). The gross figures stay in the top-level members, which offset
  coverage never reduces.
- **`.../network-topology`** — how a many-party network is constituted:
  `consensus-mechanism`, `validated-node-count`,
  `node-count-validation-method`, `per-transaction-energy-Wh` (watt-hours),
  `nakamoto-coefficient`, `geographic-regions`; and, at operator level, the
  membership members `member-of-network` and `network-declaration`, which
  `upstream` cannot express because a network is not a supplier
  (`network-declaration` is defined by the profile and carried only by
  `sfc-operator-2.example`).
- **`.../ledger-evidence`** (new in disclosure profile 1.1; its members are those
  of SFC ledger profile 1.2) — where to read the ledger and what the declaration rests on:
  `profile-version`, `ledger-access-uri`, `hash-algorithm`, `event-encoding`,
  `period-start`, `period-end`, and per operator `operator`, `energy-head`,
  `carbon-head` (64-hex SHA-256 of the RFC 8785 form of the latest event),
  `energy-events`, `carbon-events`, `kwh` (kWh), `scope2-kgco2e`,
  `scope3-kgco2e`, `offsets-kgco2e` (kgCO2e), `offset-coverage-every-period`
  (boolean); at network level also `network-offset-coverage`. Carried only by
  `sfc-ledger-demo.example`, generated in code (§4). Superseded by `.../ledger-evidence-2` in
  profile 2.0, which calls it the superseded form (spec 12.1 rule 3) and reads it as profile 1.1 evidence (spec 12.1 rule 3b).
- **`.../ledger-evidence-2`** (SFC profile 2.0, section 8.5) — the 2.0 form of the same
  evidence: `profile-version`, `ledger-access-uri`, and per counted operator `operator`,
  `origin`, `energy-head` and `carbon-head` (64-hex, or null when the chain has no event
  up to the period's end), `energy-events`, `carbon-events`, `kwh`, `scope1-kgco2e`,
  `scope2-kgco2e`, `scope3-kgco2e`, `offsets-kgco2e`, `offset-coverage-every-period`;
  at network level also `network-offset-coverage`. It has no period members: the object's
  `period` is the evidence period. Carried by `sfc-ledger-demo-2.example`,
  `sfc-network-2.example` and `sfc-operator-2.example` (§4); the 1.x name is never
  redefined, so `sfc-ledger-demo.example` keeps `ledger-evidence`.

### The six `https://greenhost.example/esg/extensions/…` names

Carried by the wire-format example `comprehensive.example`, a synthetic
data-centre operator whose every figure is invented. The names are minted under
that document's own reserved domain (RFC 2606), so, like `acme.example` above,
they document nothing: **their definitions are illustrative and live in the
example document itself**, and the member-by-member listing is in
[`data/README.md`](data/README.md#extension-names-served-here). They are served
to show what one publisher's own extension set looks like when it reports the
whole of its sustainability data — everything the specification does not define
— beside the members it does:

- **`…/facility-efficiency`** — the ISO/IEC 30134 KPI family for one site,
  annualized: `pue`, `ref`, `iteu`, `erf`, `cer`, `wue-L-per-kWh`, plus The Green
  Grid's `cue-kgCO2e-per-kWh`, with `reporting-basis`, `measurement-boundary`,
  `site-identifier`, `site-total-energy-MWh` and `heat-reuse-delivered-MWh` as
  the frame and the quantities the ratios are taken over.
- **`…/water`** — withdrawal, consumption and discharge in cubic metres, the
  split of withdrawal by source, and the basin's water-stress band.
- **`…/waste`** — waste generated, hazardous and e-waste in kilograms, with the
  landfill-diversion, recycling and e-waste-reuse percentages.
- **`…/hardware-lifecycle`** — general-purpose hardware, expected service life,
  whether embodied carbon is inside `scope-3`, refurbished share, take-back
  programme. A different name from the SFC profile's `hardware-lifecycle` above:
  same topic, different definer, and a name is compared as a string.
- **`…/direct-emissions`** — refrigerant leakage and generator diesel, in mass
  and in tonnes CO2e, declared as already inside `scope-1` rather than added to
  it.
- **`…/renewable-procurement`** — how the base `renewable-energy` percentage was
  obtained: PPA, unbundled certificates, on-site generation, and the grid mix the
  rest is priced against.

[draft]: https://datatracker.ietf.org/doc/draft-besleaga-sustainability-wellknown/
