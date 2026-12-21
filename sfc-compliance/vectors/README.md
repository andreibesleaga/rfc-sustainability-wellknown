# Test vectors of the SFC profile, version 2.0

Inputs and expected results for every rule and check of the profile, generated from fixed values and checked by two independent implementations. They are normative for implementers: an implementation matches when it reproduces every row of `expected/`.

Every figure, name and URI is invented (reserved `.example` names). All signatures use the RFC 8032 section 7.1 test 1 key, whose private half is public: they prove format, never who signed. Where a second key is needed (rotation, a former registrar key, another network) the vectors use test key 2 of the same section.

## Run

```
node vectors/make-vectors.mjs     # writes inputs/, expected/, worked/ and ../examples/ (Node 22.13 or later, no network)
python3 vectors/crosscheck.py     # recomputes everything with Python's standard library only; exit 0 when all 190 scenarios match
npm test                          # both of the above, the schemas and the examples
```

`make-vectors.mjs` is deterministic: the clock is T = 2026-05-02T00:10:00Z (given as an explicit T, so the evaluation window is April 2025 to March 2026), there is no randomness, and a second run writes the same bytes. `--out <dir>` writes to `<dir>/vectors` and `<dir>/examples` instead.

## Files

| Path | What it holds |
|---|---|
| `make-vectors.mjs` | The generator. Cases are in `cases/`; the builders that make the signed objects are in `build/`; `scenario-report.mjs` and `functions.mjs` compute `expected/` with the checker in `../lib/`, the one JavaScript reference verifier. |
| `crosscheck.py`, `sfcx/` | The cross-check: its own RFC 8785, SHA-256, Ed25519 (RFC 8032 section 6 arithmetic, section 5.1.7 checks), exact decimals, rules, replay, sums and checks. It reads only `inputs/`, `worked/` and `expected/`. |
| `inputs/<id>.json` | One file per case: `scenarios`, and `excerpts` shared by several scenarios (`excerptRef`). |
| `expected/<id>.json` | For each scenario, `rows` (the report rows), `summary` (rows counted by result word) and, where the scenario asks, `effective` and `derived`. |
| `worked/` | One generated case: three operators, the twelve months of the evaluation window, one correction, one silent month, 1 500 kg of a 2 t retirement in January and 500 kg in February, one rounding case (a tie in the seventh decimal that rounds down). Where this description and the files in `worked/` differ, the files win. |

## Scenario and row format

A scenario has a `name` and either `fn` (a pure function: `canonical`, `ed25519`, `eventHash`, `b64url`, `figure`, `round`, `mechanism`, `registry1xTo2x`; the result is `result`) or the inputs of a check run:

| Member | Meaning |
|---|---|
| `excerpt`, `excerptRef`, `excerptText` | The ledger read (5.8), shared, or as raw text when a literal must stay as written. |
| `declarations`, `declarationText` | The served objects, or the served text. |
| `parameters`, `pins` | The methodology parameters (7.6) and what the checker pinned out of band: `registrar` keys per network host, `methodology` (the document is pinned), `publisherKeys`, `operatorKeys`, `entries1x`. |
| `T`, `now` | An explicit T, or the checker's clock. |
| `consumer` | The verdict of the published consumer library per object (step S2). The cross-check does not recompute it. |
| `limits` | Limits lowered for the scenario, so the input stays small. |
| `prior`, `oldLedgers`, `network`, `retrievalUri`, `select`, `derive`, `effectiveAt` | Earlier verified entry versions, old-ledger reads, the origin for S4, the retrieval URI, the row ids to report, figures to derive, the cut-off of the effective set. |

A row is `{id, result, scope?, detail?}`. `result` is a word of 9.1 (PASS, FAIL, NOT-EVALUABLE, DECLARED, NOT-DECLARED, INFO) or an object verdict (COMPLETE, INCOMPLETE, NOT-APPLICABLE). `scope` names the operator, month, window or object; `detail` is the exact reason, with the tokens sorted and joined by `; `. Row ids: `S2` to `S6.x`, `C-SFC-n`, `D1` to `D8`, with `.event`, `.chain`, `.entry`, `.void`, `.checkpoint`, `.info` for the parts of D2 to D5; `D5.1x` carries the 1.x notes; `PAIR`, `LEGACY`, `URI`, `VERDICT` carry the pairing of 7.3, the reading of 12.1 rule 3, the checks of section 10 on URIs, and the object verdict. A per-event row appears only for an event that fails or is not evaluable; each chain has one row.

## Cases

The 35 cases (`v01-canonical` to `v33-registrar-objects`, with `v29b` and `worked`) and what each proves are listed in Appendix B of the full profile (linked from the summary), not repeated here. `inputs/` holds one file per case.

## Reading choices

Where the profile leaves a form open, the vectors fix it, so that two implementations print the same rows:

- Signatures of events and entries must be the canonical 86-character base64url of a 64-byte Ed25519 signature; an event whose signature fails the encoding or small-order checks reports `encoding` or `weak key` and is skipped, without a second `L5`.
- `signed` is a JWS Compact whose payload is the RFC 8785 text of the object without `signed`.
- A reference with `range-first-last` is canonical as a single serial or as `first-last` with first below last.
- ES256 and PS256: `v29-signed-rejected` has an ES256 and a PS256 document, each as a declaration that claims SFC and one that does not, and an ES256 operator declaration of each kind, run with and without a pinned key. Their signature bytes are not a real signature, so no vector verifies an ES256 signature. With the Ed25519 key pinned, an algorithm that key cannot serve is "signature rejected" (FAIL on an object that claims SFC, INFO on the others). With no key pinned, ES256 is "signed, not verified against a pinned key" and PS256 "algorithm not supported".
- The seconds and fetch limits, and the bytes per declaration, belong to fetching and are not exercised.
- `S2` rows come from the consumer library (`consumer` in the input, one verdict per object of the body); the cross-check takes them as given.
- A `target` that is a host name is compared after ASCII lower-casing (S4 selection and 7.3 pairing); any other target as an exact string. The `signed` payload is compared as text, so the signed object carries the target as served.
