# `sfc-compliance/`

The reference checker for the Sustainability-First Consensus (SFC) profile, version 2.0 (SFC 2), with its schemas, test vectors and examples. It checks a `/.well-known/sustainability-data` declaration, defined by the IETF Internet-Draft [draft-besleaga-sustainability-wellknown](https://datatracker.ietf.org/doc/draft-besleaga-sustainability-wellknown/), against the profile: [`SFC_COMPLIANCE.md`](https://github.com/andreibesleaga/awesome-blockchain-greentech/blob/main/Innovative%20Projects/SFC_COMPLIANCE.md), a summary that links the full text. Nothing here defines the profile; where this folder and that text differ, the text wins. With a ledger read, the checker also recomputes the declaration's figures from it.

## Run

Node 22.13 or later. Python 3 is needed only for the cross-check of the vectors (without it that test is skipped; `SFC_REQUIRE_PYTHON=1` makes it fail instead).

```
npm ci
node sfc-check.mjs examples/sfc-network.example.json --now 2026-05-02T00:10:00Z
node sfc-check.mjs ledger.example        # an origin: fetches https://ledger.example/.well-known/sustainability-data
node sfc-check.mjs <declaration> --excerpt <read.json> --parameters <methodology.md> --parameters-sha256 <hex> \
  --trusted-key <publisher.jwk> --registrar-key <registrar.jwk> --network <host> --at 2026-05-02T00:10:00Z --json
```

The source is a file, or an origin fetched over https (plain `http`, userinfo and blocked addresses are refused). A path that does not exist is fetched as an origin, unless it ends in `.json`, `.jsonld` or `.txt` or starts with `./`, `../` or `/`: then it is a usage error. Options (`--help` lists them all):

- `--excerpt <file>`: the ledger read (excerpt format 2); turns on the deep check. `--fetch-ledger` takes it from the declaration's `ledger-access-uri` (https only).
- `--parameters <file>` with `--parameters-sha256 <hex>`, the hash of that document obtained out of band; without it the parameters' registrar keys are not trusted.
- `--trusted-key`, `--publisher-key`, `--operator-key`: public keys pinned for `signed` (Ed25519, or P-256 for ES256). `--registrar-key` (Ed25519) is pinned for `--network <host>`.
- `--at <instant>`: the check instant T. `--now <instant>`: a fixed clock. `--json`: JSON output.

Sample, `npm run check` (first example, trimmed):

```
PASS            S2                  ledger.example 2025-01-01..2026-01-01 market-based
INFO            S3                  ledger.example 2025-01-01..2026-01-01 market-based  signed, not verified against a pinned key
COMPLETE        VERDICT             ledger.example 2025-01-01..2026-01-01 market-based
NOT-EVALUABLE   D1                  ledger.example 2025-01-01..2026-01-01 market-based  no ledger read given

rows: 12 PASS, 2 NOT-EVALUABLE, 4 DECLARED, 3 INFO
result: NOT-EVALUABLE (at least one applicable check could not be evaluated, or the document was not read; this is not a pass)
```

A record of what the run knew follows (T, `read-at`, period, pinned keys). `SFC_DEBUG=1` prints the cause of a stopped stage to standard error.

## Checks

Shallow, from the declaration alone: S1 fetch, S2 conformance to the draft, S3 `signed`, S4 selection of the annual object, S5 the remaining parts of C-SFC-5, S6 coherence of figures, S7 the record. Deep, from a ledger read: D1 the read, D2 operator set and Registry, D3 events, D4 chains and checkpoint, D5 effective attestations, D6 sums and declaration recomputed from the read, D7 corrections committed after `updated`, D8 Registry records of retirements (not performed), D9 the record. C-SFC-1 to 7 are the profile's criteria.

## Exit codes

1: any row is `FAIL`. 2: no `FAIL`, but a stage stopped (an `ERROR` or `LIMIT` row), or a usage or unexpected error. 0: otherwise. Exit 0 does not mean the declaration conforms: read the overall result. It is `NOT-EVALUABLE` while an applicable C-SFC-1, 2, 4, 5, 6 or 7 row is, a stage stopped, or the S1 fetch gave no document; `NOT-APPLICABLE` when no object read claims SFC (also when S1 is `NOT-EVALUABLE` and no gate row ran); else `PASS`. With no pinned registrar key the Registry is the source's word and the result is never `PASS`.

## Limits

A limit hit gives `NOT-EVALUABLE` with the limit named. Hit mid-stage, it keeps the earlier rows, adds a `LIMIT` row and stops the later stages (exit 2; an earlier `FAIL` still gives 1). `DEFAULT_LIMITS` in `lib/limits.mjs`:

| Limit | Value | Limit | Value |
|---|---|---|---|
| declarationBytes | 1048576 | readBytes | 67108864 |
| nesting | 32 | operators | 1000 |
| registryEntries | 1000 | eventsPerChain | 10000 |
| retirements (per event) | 100 | literalChars | 32 |
| stringBytes | 4096 | eventBytes | 65536 |
| arrayItems | 100 | checkpointChains | 2000 |
| voids | 10000 | parameterArray | 1000 |
| declarationObjects | 16 | maxReadAgeSeconds | 86400 |
| skewSeconds | 300 | secondsPerCheck | 600 |
| secondsPerFetch | 30 | fetchesPerCheck | 100 (redirects count) |

The reader itself stops at 64 levels of nesting (`MAX_JSON_DEPTH`).

## Hostile input

The subject controls the data, so every loop tests the clock and a read over a size or count limit is not walked. A stage that throws becomes one `ERROR` row; the others stay. Fetches share one deadline for headers and body. Number literals over 32 characters are not expanded, and `1e999` is a syntax error. A chain with no pinned methodology document and a non-null first `prev` is "takeover not verified". The report escapes control and bidi characters.

## What it can and cannot conclude

It shows conformance to the draft, agreement of the figures with each other and, with a ledger read, with that read as of `updated`. It cannot show that a figure is true or that the Registry is complete. A valid `signed` shows integrity, not accuracy. Hardware, offset coverage and node counts are `DECLARED`, never passed.

## Not done

D8; `verifiable-attestation-uri`; `x5c` certificate chains (keys are pinned); reads of an old ledger after a takeover (the library accepts them as input, the command line does not fetch them); the connected address of each fetch (blocked addresses are refused at the connection, the address used is not reported).

## Code map

`sfc-check.mjs`, `lib/cli.mjs`, `lib/input.mjs`: command line and fetching. `lib/check.mjs` runs the checks, `lib/report.mjs` prints them. `lib/shallow.mjs`, `signed.mjs`, `disclosure.mjs`, `coherence.mjs`: S2 to S6. `lib/deep*.mjs`, `registry-signed.mjs`, `bridge.mjs`, `window.mjs`: D1 to D9 and the window criteria. `lib/rules.mjs`, `replay.mjs`, `derive.mjs`, `profile1x.mjs`: rules, replay, sums, 1.x reading. The other `lib/` files are helpers (decimals, RFC 8785, Ed25519, time, limits, shapes). Also `schemas/`, `vectors/` ([README](vectors/README.md)), `examples/`, `test/`, and [`PROFILE.md`](PROFILE.md). The package is private; `sustainability-wellknown-consumer` does S2 and fetching.

## Tests, lint, vectors

```
npm test          # checker against every vector, schemas, examples, units
npm run lint      # eslint lib vectors sfc-check.mjs; every function at cyclomatic complexity 15 or less
npm run vectors   # regenerate vectors/ and examples/, then the Python cross-check
```

Licence: BSD-3-Clause.
