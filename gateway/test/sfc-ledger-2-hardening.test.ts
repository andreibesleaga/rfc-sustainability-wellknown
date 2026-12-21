/**
 * What the gateway adds around the checker, against hostile input: the answers of `shallowCheck` and
 * `deepCheck` when a stage stops, the refusals of the bridge (time limit, units, a retirement or a 1.x
 * event that cannot be read), always in fixed words that never echo the input. The checker's own
 * hardening (parsing, limits, signatures, shapes) is tested in `sfc-compliance/test`.
 *
 * Deterministic: fixed instants, the RFC 8032 test key, a fake clock for the time limit, no network, no wall clock.
 * Spec: https://github.com/andreibesleaga/awesome-blockchain-greentech/blob/main/Innovative%20Projects/SFC_COMPLIANCE.md (sections 5.5, 9.3, 9.4, 10)
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { runChecks, type CheckInput, type Row } from "../src/adapters/sfc-checker";
import { bridge2 } from "../src/adapters/sfc-ledger-2/bridge";
import { Bridge2Error, readExcerptV2 } from "../src/adapters/sfc-ledger-2/excerpt";
import { deepCheck, shallowCheck } from "../src/adapters/sfc-ledger-bridge";
import { SFC_LEDGER_PROFILE_2_0 as PROFILE } from "../src/adapters/sfc-ledger-profile";
import { hashOf, withoutSig } from "./sfc2-helpers";
import { PARAMETERS, PINS, World, retirement, signObject } from "./sfc2-builder";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Json = any;

const READ_AT = "2026-05-02T00:10:00Z";
const MARCH = "2025-03-01T00:00:00Z";
const CN = PROFILE.extensions.carbonNeutrality;

const row = (rows: Row[], id: string): Row => {
  const found = rows.filter((r) => r.id === id);
  expect(found, `row ${id}`).toHaveLength(1);
  return found[0];
};
const UPDATED = "2026-02-10T09:00:00Z";
const YEAR = { start: "2025-01-01T00:00:00Z", end: "2026-01-01T00:00:00Z" };
const deep = async (excerpt: Json) => (await runChecks({ excerpt, parameters: PARAMETERS, pins: PINS, T: READ_AT })).rows;

/** One operator with one energy and one carbon event in March 2025, the carbon one citing `retirements`. */
function marchWorld(retirements: Json[] = [retirement("REF-1", 1000, { at: "2025-04-02T00:00:00Z" })]): { w: World; op: string; carbonHash: string; energyHash: string } {
  const w = new World(READ_AT);
  const op = w.operator("a");
  const energyHash = w.energy(op, MARCH, { kWh: 1000 });
  const carbonHash = w.carbon(op, MARCH, { s2: 100, s3: 50, retirements });
  return { w, op, carbonHash, energyHash };
}

describe("shallowCheck and deepCheck answer a stage that stops with a fixed row", () => {
  const evidence = { updated: UPDATED, target: "ledger.example", "target-type": "service", period: YEAR, extensions: { [PROFILE.extensions.ledgerEvidence2]: { "profile-version": "2.0" } } };

  it("the shallow check answers an unexpected failure with a fixed ERROR row (NOT-EVALUABLE, ok false), not the exception text", async () => {
    const hostileKeys = new Proxy([], { get(): never { throw new Error("SECRET-HOSTILE-TEXT"); } });
    const report = await shallowCheck({ ...evidence, extensions: { [CN]: { "net-zero-status": "achieved" } } }, { trustedKeys: hostileKeys as Json });
    expect(report.rows.find((r) => r.id === "ERROR")).toMatchObject({ status: "NOT-EVALUABLE", detail: "shallow check stopped" });
    expect(report.ok).toBe(false);
    expect(JSON.stringify(report)).not.toContain("SECRET-HOSTILE-TEXT");
  });

  it("the deep check without a read reports D1 and C-SFC-7 NOT-EVALUABLE 'no ledger read given', no ERROR row", async () => {
    const report = await deepCheck(evidence, undefined, { T: READ_AT });
    expect(report.rows.map((r) => [r.id, r.status, r.detail])).toEqual([["D1", "NOT-EVALUABLE", "no ledger read given"], ["C-SFC-7", "NOT-EVALUABLE", "no ledger read given"]]);
    expect(report.ok).toBe(true);
  });

  it("the shallow report holds no deep row for an object with ledger evidence, and the deep report no row of the shallow stage", async () => {
    const shallow = await shallowCheck(evidence, { trustedKeys: [], T: READ_AT });
    expect(shallow.rows.some((r) => r.id === "D1" || r.id === "C-SFC-7")).toBe(false);
    expect(shallow.rows.some((r) => r.id === "S2")).toBe(true);
    const full = await deepCheck(evidence, undefined, { T: READ_AT });
    expect(full.rows.some((r) => /^S\d/.test(r.id))).toBe(false);
  });
});

describe("the bridge refuses a read whose checks run past the time limit", () => {
  it("the bridge refuses a read whose checks run past the time limit, in fixed words, as E-LEDGER", () => {
    let now = 0;
    const { w } = marchWorld();
    const opts = { mode: "operator" as const, provider: "SYNTHETIC", methodologyUri: "https://ledger.example/m.md", ledgerAccessUri: "https://ledger.example/read", period: { start: MARCH, end: "2025-04-01T00:00:00Z" }, updated: "2025-04-10T00:00:00Z", target: "node.op-a.example", parameters: PARAMETERS, pins: PINS };
    expect(bridge2(readExcerptV2(w.excerpt()), opts).primary.target).toBe("node.op-a.example");
    let err: unknown;
    try {
      bridge2(readExcerptV2(w.excerpt()), { ...opts, clock: () => (now += 400_000) });
    } catch (e) {
      err = e;
    }
    expect(err).toBeInstanceOf(Bridge2Error);
    expect((err as Bridge2Error).code).toBe("E-LEDGER");
    expect((err as Bridge2Error).message).toContain("limit: seconds per check");
  });
});

// ---------------------------------------------------------------------------
// Bridge configuration: the units
// ---------------------------------------------------------------------------

describe("the bridge refuses a unit it cannot compute with, at construction, naming the member", () => {
  const { w } = marchWorld();
  const read = readExcerptV2(w.excerpt());
  const base = { mode: "operator" as const, provider: "SYNTHETIC", methodologyUri: "https://ledger.example/m.md", ledgerAccessUri: "https://ledger.example/read", period: { start: MARCH, end: "2025-04-01T00:00:00Z" }, updated: "2025-04-10T00:00:00Z", target: "node.op-a.example", parameters: PARAMETERS, pins: PINS };
  const code = (o: Json): { code: string; message: string } => {
    try {
      bridge2(read, { ...base, ...o });
    } catch (e) {
      expect(e).toBeInstanceOf(Bridge2Error);
      return { code: (e as Bridge2Error).code, message: (e as Bridge2Error).message };
    }
    throw new Error("expected a refusal");
  };

  it("an energy unit that is not Wh, kWh, MWh or GWh is E-CONFIG naming energyUnit and the allowed names", () => {
    for (const unit of ["TWh", "constructor", "__proto__", "toString"]) {
      const r = code({ energyUnit: unit });
      expect(r.code, unit).toBe("E-CONFIG");
      expect(r.message).toContain("energyUnit must be one of Wh, kWh, MWh, GWh");
    }
  });

  it("a carbon unit that is not gCO2e, kgCO2e or tCO2e is E-CONFIG naming carbonUnit", () => {
    for (const unit of ["MtCO2e", "constructor", "hasOwnProperty"]) {
      const r = code({ carbonUnit: unit });
      expect(r.code, unit).toBe("E-CONFIG");
      expect(r.message).toContain("carbonUnit must be one of gCO2e, kgCO2e, tCO2e");
    }
  });

  it("the units of the tables are accepted", () => {
    expect(() => bridge2(read, { ...base, energyUnit: "MWh", carbonUnit: "tCO2e" })).not.toThrow();
  });
});

// ---------------------------------------------------------------------------
// Hosts: ASCII-only case folding (3.5)
// ---------------------------------------------------------------------------

describe("a retirement that cannot be read is an L8 failure, never an exception", () => {
  const good = retirement("REF-1", 1000, { at: "2025-04-02T00:00:00Z" });
  const without = (member: string): Json => Object.fromEntries(Object.entries(good).filter(([k]) => k !== member));
  const cases: [string, Json][] = [
    ["kg is text", { ...good, kg: "x" }],
    ["kg is missing", without("kg")],
    ["tonnesRetired is missing", without("tonnesRetired")],
  ];

  /** The March read with the carbon event's citations replaced by `bad`, the event signed again (the builder cannot write a citation without kg). */
  function readWith(bad: Json): Json {
    const excerpt = marchWorld().w.excerpt();
    const ledger = excerpt.ledger.map((entry: Json) => {
      if (entry.event.type !== "CarbonAttested") return entry;
      const event = signObject({ ...withoutSig(entry.event), payload: { ...entry.event.payload, retirements: [bad], offsetsKgCO2e: 1000 } });
      return { commit: entry.commit, hash: hashOf(event), event };
    });
    return { ...excerpt, ledger };
  }
  const operatorOptions = { mode: "operator" as const, provider: "SYNTHETIC", methodologyUri: "https://ledger.example/m.md", ledgerAccessUri: "https://ledger.example/read", period: { start: MARCH, end: "2025-04-01T00:00:00Z" }, updated: "2025-04-10T00:00:00Z", target: "node.op-a.example", parameters: PARAMETERS, pins: PINS };

  for (const [name, bad] of cases) {
    it(`${name}: the deep check fails L8 on the event and goes on`, async () => {
      const rows = await deep(readWith(bad));
      expect(rows.some((r) => r.id === "D5.event" && r.result === "FAIL" && String(r.detail).includes("L8"))).toBe(true);
      expect(rows.some((r) => r.id === "ERROR")).toBe(false);
    });

    it(`${name}: the bridge refuses with a Bridge2Error, not a TypeError`, () => {
      let err: unknown;
      try {
        bridge2(readExcerptV2(readWith(bad)), operatorOptions);
      } catch (e) {
        err = e;
      }
      expect(err).toBeInstanceOf(Bridge2Error);
    });
  }
});

describe("a 1.x event without a 1.2 figure member is skipped under L8 (12.1), and the bridge refuses the read as E-LEDGER", () => {
  const VECTORS = resolve(__dirname, "..", "..", "sfc-compliance", "vectors", "inputs", "v15-profile-1x.json");
  const vector = JSON.parse(readFileSync(VECTORS, "utf8"));
  const scenario = vector.scenarios.find((s: Json) => s.name === "without-scope2-basis-1x");
  const OP = "did:web:op-x1.example";
  const DEC = "2025-12-01T00:00:00Z";

  /** The x1 read with one December 1.x event of op-x1 re-signed by `edit` (the vectors' events are signed with the RFC 8032 test key). */
  function readWith(type: string, edit: (payload: Json) => void): Json {
    const excerpt = structuredClone(vector.excerpts[scenario.excerptRef]);
    const entry = excerpt.ledger.find((l: Json) => l.event.subject === OP && l.event.type === type && l.event.payload.period.from === "2025-12-01");
    edit(entry.event.payload);
    entry.event = signObject(withoutSig(entry.event));
    entry.hash = hashOf(entry.event);
    return excerpt;
  }
  const cases: [string, string, (p: Json) => void][] = [
    ["energy without kWhConsumed", "EnergyAttested", (p) => { delete p.kWhConsumed; }],
    ["energy without nodeCount", "EnergyAttested", (p) => { delete p.nodeCount; }],
    ["carbon without offsetsKgCO2e", "CarbonAttested", (p) => { delete p.offsetsKgCO2e; p.netZero = false; }],
  ];
  const input = (excerpt: Json): CheckInput => ({ excerpt, parameters: scenario.parameters, pins: scenario.pins, T: scenario.T });

  for (const [name, type, edit] of cases) {
    it(`${name}: D5.event FAIL L8, no ERROR row, no NaN in the derived node count`, async () => {
      const run = { rows: (await runChecks(input(readWith(type, edit)))).rows };
      expect(run.rows.some((r) => r.id === "D5.event" && r.scope?.startsWith(`${OP} `) && r.result === "FAIL" && String(r.detail).includes("L8"))).toBe(true);
      expect(run.rows.some((r) => r.id === "ERROR")).toBe(false);
      expect(JSON.stringify(run.rows)).not.toContain("NaN");
    });

    it(`${name}: the bridge refuses with a Bridge2Error E-LEDGER, not a bare Error`, () => {
      let err: unknown;
      try {
        bridge2(readExcerptV2(readWith(type, edit)), { mode: "operator", provider: "SYNTHETIC", methodologyUri: "https://ledger.example/m.md", ledgerAccessUri: "https://ledger.example/read", period: { start: DEC, end: "2026-01-01T00:00:00Z" }, updated: scenario.T, target: "node.op-x1.example", disclosureUri: "https://ledger.example/d.json", parameters: scenario.parameters, pins: scenario.pins });
      } catch (e) {
        err = e;
      }
      expect(err).toBeInstanceOf(Bridge2Error);
      expect((err as Bridge2Error).code).toBe("E-LEDGER");
    });
  }
});

// ---------------------------------------------------------------------------
// The time limit is tested per key: an entry with many keys cannot outrun it inside one event
// ---------------------------------------------------------------------------
