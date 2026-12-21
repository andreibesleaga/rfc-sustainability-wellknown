/**
 * Fitness test: every check scenario of the SFC profile 2.0 test vectors (`sfc-compliance/vectors/`,
 * Appendix B of the spec) runs through the checker as the gateway loads it (`src/adapters/sfc-checker.ts`,
 * the vendored copy of `sfc-compliance/lib`) and must reproduce the expected rows and summary exactly.
 * The effective attestations and the derived figures are the checker's own tests
 * (`sfc-compliance/test`); the gateway's publisher side is tested in `adapters-sfc-ledger-2.test.ts`.
 * The vectors are deterministic (fixed clock, the RFC 8032 test key, no network), so is this test.
 *
 * Spec: https://github.com/andreibesleaga/awesome-blockchain-greentech/blob/main/Innovative%20Projects/SFC_COMPLIANCE.md (Appendix B)
 */
import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { runChecks, summaryOf, type CheckInput, type Row } from "../src/adapters/sfc-checker";

/** One scenario must finish well inside this; a regression that loops or crawls fails that case, not the whole run. */
const CASE_TIMEOUT_MS = 5_000;

const VECTORS = resolve(__dirname, "..", "..", "sfc-compliance", "vectors");

/* eslint-disable @typescript-eslint/no-explicit-any */
type Json = any;
const read = (p: string): Json => JSON.parse(readFileSync(p, "utf8"));

function loadCases(): { id: string; input: Json; expected: Json }[] {
  const out = readdirSync(join(VECTORS, "inputs")).sort().map((f) => ({ id: f.replace(/\.json$/, ""), input: read(join(VECTORS, "inputs", f)), expected: read(join(VECTORS, "expected", f)) }));
  out.push({ id: "worked", input: read(join(VECTORS, "worked", "input.json")), expected: read(join(VECTORS, "worked", "expected.json")) });
  return out;
}

/** A scenario as the checker's input: shared excerpts resolved, the members that only steer the vector dropped. */
function inputOf(sc: Json, excerpts: Json): CheckInput {
  const { name: _name, select: _select, derive: _derive, effectiveAt: _effectiveAt, consumer: _consumer, excerptRef, ...rest } = sc;
  return { ...rest, ...(excerptRef ? { excerpt: excerpts[excerptRef] } : {}) };
}

const selectRows = (rows: Row[], select?: string[]): Row[] => (select ? rows.filter((r) => select.some((s) => r.id === s || r.id.startsWith(`${s}.`))) : rows);

/** The pure-function scenarios (`fn`) use the original's building blocks; the vendored copy is byte-identical to them (sfc-checker-vendor.test.ts). */
const loadFuncs = async (): Promise<Record<string, (sc: Json) => Json>> => (await import(join(VECTORS, "functions.mjs"))).FUNCS;

describe("SFC 2.0 test vectors reproduced by the checker the gateway loads", () => {
  let replayed = 0;
  for (const c of loadCases().filter((x) => x.input.scenarios.some((s: Json) => !s.fn))) {
    describe(c.id, () => {
      for (const sc of c.input.scenarios.filter((s: Json) => !s.fn)) {
        it(sc.name, { timeout: CASE_TIMEOUT_MS }, async () => {
          const want = c.expected.scenarios[sc.name];
          const rows = selectRows((await runChecks(inputOf(sc, c.input.excerpts ?? {}))).rows, sc.select);
          expect(rows).toEqual(want.rows);
          expect(summaryOf(rows)).toEqual(want.summary);
          replayed++;
        });
      }
    });
  }
  for (const c of loadCases()) {
    for (const sc of c.input.scenarios.filter((x: Json) => x.fn)) {
      it(`${c.id}: ${sc.name} (${sc.fn})`, async () => {
        expect((await loadFuncs())[sc.fn](sc)).toEqual(c.expected.scenarios[sc.name].result);
        replayed++;
      });
    }
  }
  it("replays every check scenario of every vector file", () => {
    const total = loadCases().reduce((n, c) => n + c.input.scenarios.length, 0);
    expect(total).toBe(190);
    expect(replayed).toBe(total);
  });
});
