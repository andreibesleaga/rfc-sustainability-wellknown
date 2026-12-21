/**
 * Checker 2.0.1: each test states what the profile says and fails on the 2.0.0 code (the false-positive check).
 * Fixed clock, no network; objects are built from the vector stubs.
 */
import { describe, expect, it } from "vitest";
import { runChecks } from "../lib/check.mjs";
import { exitCodeOf, overallVerdict } from "../lib/report.mjs";
import { s3 } from "../lib/signed.mjs";
import { s6 } from "../lib/coherence.mjs";
import { DEFAULT_LIMITS } from "../lib/limits.mjs";
import { fetchDocument, fetchBudget } from "../lib/input.mjs";
import { EXT } from "../lib/declaration.mjs";
import { jws } from "../vectors/build/declare.mjs";
import { ENTRY, stub, sign } from "../vectors/cases/stubs.mjs";
import { T0 } from "../vectors/cases/base.mjs";
import { pubPins } from "../vectors/cases/c01-basic.mjs";
import { vectorFiles, inputOf } from "./helpers.mjs";

const detailOf = async (declarations) => (await runChecks({ T: T0, pins: pubPins, declarations })).rows.filter((r) => r.id === "C-SFC-5").map((r) => r.detail ?? "");
const allZero = { "energy-consumption": 0, "scope-2": 0, "scope-3": 0, "carbon-footprint": 0, "carbon-intensity-gCO2e-per-kWh": 0 };
/** A network object whose C-SFC-5 is clean apart from what a test changes. */
const complete = (target, top = {}, ext = {}) => {
  const o = stub(target, { entries: [ENTRY("a")], top: { ...allZero, ...top } });
  o.extensions[`${EXT}carbon-neutrality`]["offsets-retired-tCO2e"] = 0;
  Object.assign(o.extensions, ext);
  return o;
};
const operatorObject = (target, period) => {
  const o = complete(target, { period, "target-type": "origin" });
  o.extensions[`${EXT}network-topology`] = { "member-of-network": "ledger.example" };
  return o;
};

describe("a limit hit during a stage (9.5, section 10)", () => {
  const file = vectorFiles().find((f) => f.name === "v05-sums-year");
  const scenario = file.inputs.scenarios.find((s) => s.name === "year-2025");
  /** A clock that reads 0 for its first `calls` readings and then jumps past 600 s. */
  const clockAfter = (calls) => { let n = 0; return () => (++n > calls ? 1e9 : 0); };
  const run = (calls) => runChecks({ ...inputOf(scenario, file), clock: clockAfter(calls) });

  it("keeps the rows made before it, adds one LIMIT row, stops later stages, and the result is NOT-EVALUABLE with exit status 2", async () => {
    const report = await run(400);                      // inside the deep check
    const ids = report.rows.map((r) => r.id);
    expect(ids).toEqual(expect.arrayContaining(["S2", "C-SFC-5", "S6.a", "D1"]));
    expect(report.rows.filter((r) => r.id === "LIMIT")).toEqual([{ id: "LIMIT", result: "NOT-EVALUABLE", detail: "limit: seconds per check" }]);
    expect(report.rows.at(-1).id).toBe("LIMIT");
    expect(ids).not.toContain("D8");
    expect(ids).not.toContain("ERROR");
    expect(report.verdict).toBe("NOT-EVALUABLE");
    expect(exitCodeOf(report.rows)).toBe(2);
  });

  it("a limit in the shallow stage keeps the shallow rows made before it and runs no deep stage", async () => {
    const report = await run(100);
    const ids = report.rows.map((r) => r.id);
    expect(ids).toEqual(expect.arrayContaining(["S2", "S3", "S4"]));
    expect(ids.at(-1)).toBe("LIMIT");
    expect(ids).not.toContain("D1");
    expect(report.verdict).toBe("NOT-EVALUABLE");
    expect(exitCodeOf(report.rows)).toBe(2);
  });

  it("never suppresses a FAIL already established: FAIL, exit status 1", () => {
    const rows = [{ id: "S2", result: "FAIL" }, { id: "LIMIT", result: "NOT-EVALUABLE", detail: "limit: seconds per check" }];
    expect(overallVerdict(rows)).toBe("FAIL");
    expect(exitCodeOf(rows)).toBe(1);
  });
});

describe("an S1 row alone (9.5)", () => {
  it("S1 NOT-EVALUABLE with no gate row is NOT-APPLICABLE overall; with a NOT-EVALUABLE gate row it is NOT-EVALUABLE", async () => {
    const none = await runChecks({ preRows: [{ id: "S1", result: "NOT-EVALUABLE", detail: "HTTP 404" }] });
    expect(none.verdict).toBe("NOT-APPLICABLE");
    expect(exitCodeOf(none.rows)).toBe(0);
    expect(overallVerdict([{ id: "S1", result: "NOT-EVALUABLE" }, { id: "C-SFC-7", result: "NOT-EVALUABLE" }])).toBe("NOT-EVALUABLE");
  });
});

describe("C-SFC-5 period length with ledger-evidence-2 (9.2)", () => {
  const start = (s, e) => ({ period: { start: s, end: e } });
  it("a network object must be one calendar year", async () => {
    const six = await detailOf([sign(complete("six-months.example", start("2025-01-01T00:00:00Z", "2025-07-01T00:00:00Z")))]);
    const month = await detailOf([sign(complete("one-month.example", start("2025-01-01T00:00:00Z", "2025-02-01T00:00:00Z")))]);
    const rolling = await detailOf([sign(complete("rolling.example", start("2025-02-01T00:00:00Z", "2026-02-01T00:00:00Z")))]);
    const year = await detailOf([sign(complete("year.example"))]);
    expect(six[0]).toContain("period length");
    expect(month[0]).toContain("period length");
    expect(rolling[0]).toContain("period length");
    expect(year).toEqual([""]);
  });

  it("an operator object is one month or one calendar year, not six months or a rolling year", async () => {
    const month = await detailOf([sign(operatorObject("node.op-a.example", { start: "2026-01-01T00:00:00Z", end: "2026-02-01T00:00:00Z" }))]);
    const year = await detailOf([sign(operatorObject("node.op-b.example", { start: "2025-01-01T00:00:00Z", end: "2026-01-01T00:00:00Z" }))]);
    const six = await detailOf([sign(operatorObject("node.op-c.example", { start: "2025-01-01T00:00:00Z", end: "2025-07-01T00:00:00Z" }))]);
    const rolling = await detailOf([sign(operatorObject("node.op-d.example", { start: "2025-03-01T00:00:00Z", end: "2026-03-01T00:00:00Z" }))]);
    expect(month[0]).not.toContain("period length");
    expect(year[0]).not.toContain("period length");
    expect(six[0]).toContain("period length");
    expect(rolling[0]).toContain("period length");
  });
});

describe("3.3 rule 3: the digit limit on every published figure", () => {
  it("applies to offsets-retired-tCO2e, to the members of an operators entry and to a paired object", async () => {
    const offsets = complete("offsets.example");
    offsets.extensions[`${EXT}carbon-neutrality`]["offsets-retired-tCO2e"] = 1234567890123456;
    const entry = complete("entry.example");
    entry.extensions[`${EXT}ledger-evidence-2`].operators = [ENTRY("a", { kwh: 1234567.1234567 })];
    const primary = complete("paired.example");
    const location = { ...primary, "carbon-accounting": "location-based", "scope-2": 0.1234567, extensions: undefined };
    delete location.extensions;
    const [a, b, c] = [await detailOf([sign(offsets)]), await detailOf([sign(entry)]), await detailOf([sign(primary), sign(location)])];
    expect(a[0]).toContain("figure:offsets-retired-tCO2e");
    expect(b[0]).toContain("figure:operators[0].kwh");
    expect(c[0]).toContain("paired:figure:scope-2");
  });
});

describe("S3 with a key pinned for the level (9.3 S3, 7.2 rule 2)", () => {
  const header = (alg) => ({ alg, cty: "sustainability-data+json" });
  const signedWith = (o, alg) => ({ ...o, signed: jws(o, { header: header(alg) }) });
  const base = (target) => stub(target, { entries: [], evidence: false, top: { "energy-consumption": 1, "scope-2": 1, "scope-3": 1, "carbon-footprint": 2 } });
  const keys = { publisherKeys: pubPins.publisherKeys, operatorKeys: pubPins.operatorKeys };
  const one = (obj, level, claims, pins) => s3(obj, level, claims, pins, null)[0];

  it("rejects an alg that no pinned key can serve: FAIL when the object claims SFC, else INFO", () => {
    for (const alg of ["ES256", "PS256"]) {
      const o = signedWith(base(`${alg.toLowerCase()}.example`), alg);
      expect(one(o, "network", true, keys)).toMatchObject({ result: "FAIL", detail: "signature rejected" });
      expect(one(o, "network", false, keys)).toMatchObject({ result: "INFO", detail: "signature rejected" });
    }
    const op = signedWith(base("node.op-a.example"), "ES256");
    expect(one(op, "operator", false, keys)).toMatchObject({ result: "INFO", detail: "signature rejected" });
  });

  it("with no key pinned for the level the notes are unchanged", () => {
    const es = signedWith(base("es.example"), "ES256"), ps = signedWith(base("ps.example"), "PS256");
    expect(one(es, "network", false, {}).detail).toBe("signed, not verified against a pinned key");
    expect(one(ps, "network", false, {}).detail).toBe("algorithm not supported");
    expect(one(es, "network", false, { operatorKeys: keys.operatorKeys }).detail).toBe("signed, not verified against a pinned key");
  });
});

describe("S6", () => {
  const view = (o) => s6(o, "network", [], "label");
  const rowOf = (rows, id) => rows.find((r) => r.id === id);

  it("a negative scope3-kgco2e in an operators entry is allowed (8.5)", () => {
    const o = stub("negative.example", { entries: [ENTRY("a", { "scope3-kgco2e": -5 })], top: { ...allZero, "scope-3": -0.005, "carbon-footprint": -0.005 } });
    o.extensions[`${EXT}carbon-neutrality`]["offsets-retired-tCO2e"] = 0;
    expect(rowOf(view(o), "S6.a")).toEqual({ id: "S6.a", result: "PASS", scope: "label" });
  });

  it("k of a figure written with an exponent is the digits of its exact decimal (3.3 rule 4)", () => {
    const o = stub("exponent.example", { entries: [], evidence: false, top: { "energy-consumption": 1, "scope-2": 1.5e-7, "scope-3": 1.5e-7, "carbon-footprint": 3.5e-7 } });
    expect(rowOf(view(o), "S6.c")).toMatchObject({ result: "INFO", detail: expect.stringContaining("not derivable") });
  });

  it("S6 c names every absent member", () => {
    const o = stub("absent.example", { entries: [], evidence: false, top: { "energy-consumption": 1, "carbon-footprint": 2 } });
    expect(rowOf(view(o), "S6.c")).toMatchObject({ result: "NOT-EVALUABLE", detail: "scope-2 absent; scope-3 absent" });
  });

  it("a paired intensity at zero published energy is judged against the primary's entries (S6 d)", () => {
    const make = (entries) => stub("zero.example", { entries, top: { "energy-consumption": 0, "energy-unit": "MWh", "scope-2": 0, "scope-3": 0, "carbon-footprint": 0, "carbon-intensity-gCO2e-per-kWh": 5 } });
    const pairedRow = (primary) => {
      const location = { ...primary, "carbon-accounting": "location-based" };
      delete location.extensions;
      return rowOf(s6(primary, "network", [primary, location], "label"), "S6.i");
    };
    expect(pairedRow(make([ENTRY("a", { kwh: 0.0000001 })]))).toMatchObject({ result: "PASS" });
    expect(pairedRow(make([ENTRY("a", { kwh: 0 })]))).toMatchObject({ result: "FAIL", detail: "carbon-intensity-gCO2e-per-kWh" });
  });
});

describe("the limits of section 10 on fetching", () => {
  it("DEFAULT_LIMITS holds the fetch time, the fetches per check and the declaration size", () => {
    expect(DEFAULT_LIMITS).toMatchObject({ secondsPerFetch: 30, fetchesPerCheck: 100, declarationBytes: 1048576, secondsPerCheck: 600 });
  });

  it("the fetch after the budget is spent is NOT-EVALUABLE with the limit named", async () => {
    const budget = fetchBudget(2);
    const ok = async () => new Response("{}", { status: 200 });
    const lookup = async () => ["93.184.216.34"];
    const got = [];
    for (let i = 0; i < 3; i++) got.push(await fetchDocument("https://ledger.example/x", { maxBytes: 1000, fetchImpl: ok, lookup, budget }));
    expect(got.map((g) => g.ok)).toEqual([true, true, false]);
    expect(got[2].cause).toBe("limit: fetches per check (2)");
  });

  it("the default size and time of a fetch come from the limits", async () => {
    const lookup = async () => ["93.184.216.34"];
    const big = async () => new Response("x".repeat(20), { status: 200 });
    expect((await fetchDocument("https://ledger.example/x", { limits: { declarationBytes: 10 }, fetchImpl: big, lookup })).cause).toBe("limit: bytes (10)");
    const stalled = async (_u, { signal }) => new Response(new ReadableStream({ start(c) { signal.addEventListener("abort", () => c.error(signal.reason)); } }), { status: 200 });
    const keepAlive = setInterval(() => {}, 1000);
    try { expect((await fetchDocument("https://ledger.example/x", { limits: { secondsPerFetch: 0.05 }, fetchImpl: stalled, lookup })).cause).toBe("limit: seconds per fetch (0.05)"); } finally { clearInterval(keepAlive); }
  });
});

describe("a read with no excerpt-version and no read-at (9.4 D1)", () => {
  it("is D1 NOT-EVALUABLE naming the absent version, not a stopped deep check", async () => {
    const file = vectorFiles().find((f) => f.name === "v05-sums-year");
    const input = inputOf(file.inputs.scenarios.find((s) => s.name === "year-2025"), file);
    const { "excerpt-version": _v, "read-at": _r, ...rest } = input.excerpt;
    const report = await runChecks({ ...input, excerpt: rest });
    expect(report.rows.find((r) => r.id === "D1")).toMatchObject({ result: "NOT-EVALUABLE", detail: "excerpt version absent" });
    expect(report.rows.some((r) => r.id === "ERROR")).toBe(false);
  });
});
