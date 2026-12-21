/**
 * The SFC checker, loaded once. The checker is `sfc-compliance/lib/*.mjs`; the gateway holds a
 * byte-identical copy in `vendor/sfc-compliance/` (`npm run sync:checker`; a test fails when the
 * two differ), so there is one implementation of the profile, and the gateway only has the glue
 * around it. The copy is an ES module read with `require` (unflagged on Node 22.12 and later).
 *
 * The path is the same from `src/adapters/` (tests) and `dist/adapters/` (the built service).
 */
export type Json = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

/** A report row: the id of the check, its result word (spec 9.1), a detail and the scope it names. */
export interface Row {
  id: string;
  result: string;
  detail?: string;
  scope?: string;
}

/** An exact decimal of the checker: `n` times ten to the minus `s`. */
export interface Dec {
  n: bigint;
  s: number;
}

export interface PinnedKey {
  [member: string]: unknown;
  x: string;
}

/** What `runChecks` is given (see the head of `check.mjs`); every member is optional. */
export interface CheckInput {
  declarations?: unknown;
  declarationText?: string;
  excerpt?: unknown;
  excerptText?: string;
  parameters?: unknown;
  pins?: { methodology?: boolean; registrar?: Record<string, readonly string[]>; publisherKeys?: PinnedKey[]; operatorKeys?: PinnedKey[] };
  T?: string;
  now?: string;
  network?: string;
  retrievalUri?: string;
  preRows?: Row[];
  /** Milliseconds, in place of the monotonic clock that measures the time limit (tests pass a fake). */
  clock?: () => number;
}

export interface CheckReport2 {
  rows: Row[];
  summary: Record<string, number>;
  verdict: string;
  record: Json;
}

/** The read as the checks hold it; opaque to the gateway. */
export type Ctx = Json;
export type TimeInfo = Json;

/** The exact figures of one period (derive.mjs); the members the bridge writes from. */
export interface Derivation {
  ops: Json[];
  incompleteEnergy: boolean;
  incompleteCarbon: boolean;
  E: Dec;
  S1: Dec;
  S2: Dec;
  S3: Dec;
  Off: Dec;
  hasS1: boolean;
  nodes: number;
  networkCoverage: boolean;
  status: string;
  leastDirect: string | null;
  footprint: Dec;
  [member: string]: any; // eslint-disable-line @typescript-eslint/no-explicit-any
}

/* eslint-disable @typescript-eslint/no-require-imports */
const checkLib = require("../../vendor/sfc-compliance/lib/check.mjs");
const ledgerLib = require("../../vendor/sfc-compliance/lib/ledger.mjs");
const deriveLib = require("../../vendor/sfc-compliance/lib/derive.mjs");
const deepLib = require("../../vendor/sfc-compliance/lib/deep.mjs");
const windowLib = require("../../vendor/sfc-compliance/lib/window.mjs");
const registryLib = require("../../vendor/sfc-compliance/lib/registry.mjs");
const declarationLib = require("../../vendor/sfc-compliance/lib/declaration.mjs");
const unitsLib = require("../../vendor/sfc-compliance/lib/units.mjs");
const timeLib = require("../../vendor/sfc-compliance/lib/time.mjs");
const formsLib = require("../../vendor/sfc-compliance/lib/forms.mjs");
const shapesLib = require("../../vendor/sfc-compliance/lib/shapes.mjs");
const inputLib = require("../../vendor/sfc-compliance/lib/input.mjs");
const deadlineLib = require("../../vendor/sfc-compliance/lib/deadline.mjs");
const publishLib = require("../../vendor/sfc-compliance/vectors/build/publish.mjs");
const reportLib = require("../../vendor/sfc-compliance/lib/report.mjs");
/* eslint-enable @typescript-eslint/no-require-imports */

/** The whole checker (shallow and deep, spec 9) over one input. Never throws on a document it cannot read. */
export const runChecks: (input: CheckInput) => Promise<CheckReport2> = checkLib.runChecks;
export const summaryOf: (rows: Row[]) => Record<string, number> = reportLib.summaryOf;

// the read and its figures (what the bridge derives and then self-checks)
export const buildContext: (input: CheckInput) => Ctx = ledgerLib.buildContext;
export const timeInfo: (ctx: Ctx) => TimeInfo = windowLib.timeInfo;
export const deepCheck: (ctx: Ctx, ti: TimeInfo, decl: Json | null, siblings: Json[]) => Row[] = deepLib.deepCheck;
export const deriveFor: (ctx: Ctx, cutoff: string, period: { start: string; end: string }, decl: Json | null, level: string) => Derivation = deriveLib.deriveFor;
export const locationFigures: (d: Derivation, opts: { carbonUnit?: string }) => Json | null = deriveLib.locationFigures;
export const nodeProfileComplete: (n: unknown) => boolean = windowLib.nodeProfileComplete;
export const MECHANISMS: string[] = windowLib.MECHANISMS;
export const activeIn: (entry: Json, month: string) => boolean = registryLib.activeIn;
export const excerptProblem: (ex: unknown) => string | null = inputLib.excerptProblem;
export const entryShape: (entry: Json) => string[] = shapesLib.entryShape;
export const METHODS: string[] = shapesLib.METHODS;
/** True for the error the checks throw when one check passes its time limit (10). */
export const isCheckLimit = (e: unknown): boolean => e instanceof deadlineLib.CheckLimit;

// the declaration
export const extOf: (obj: Json, name: string) => Json | undefined = declarationLib.extOf;
export const claimsSfc: (obj: Json) => boolean = declarationLib.claimsSfc;
export const objectsOf: (doc: unknown) => Json[] = declarationLib.objectsOf;

// units, time, forms
export const { ENERGY_SHIFT, CARBON_SHIFT } = unitsLib as { ENERGY_SHIFT: Record<string, number>; CARBON_SHIFT: Record<string, number> };
export const shiftOf: (table: Record<string, number>, unit: unknown) => number | undefined = unitsLib.shiftOf;
export const { before, isInstant, isMonthBound, monthsBetween, addMonths } = timeLib as {
  before: (a: string, b: string) => boolean; isInstant: (t: unknown) => boolean; isMonthBound: (t: unknown) => boolean;
  monthsBetween: (start: string, end: string) => string[]; addMonths: (bound: string, k: number) => string;
};
export const { isHost, isHttpsUri, isObject, sameHost } = formsLib as {
  isHost: (v: unknown) => boolean; isHttpsUri: (v: unknown) => boolean; isObject: (v: unknown) => boolean; sameHost: (a: unknown, b: unknown) => boolean;
};

// the publisher's half of the derivation: a derivation to the members a declaration publishes (7.4, 8.5)
export interface TopLevel {
  top: Json;
  carbonNeutrality: Json;
  networkTopology: Json;
}
export interface TopLevelOptions {
  energyUnit?: string;
  carbonUnit?: string;
  consensus?: string;
  level?: string;
}
export const topLevel: (d: Derivation, opts?: TopLevelOptions) => TopLevel = publishLib.topLevel;
export const evidenceValue: (d: Derivation, opts?: { level?: string; access?: string }) => Json = publishLib.evidenceValue;
export const derivedFor: (ctx: Ctx, spec: Json) => Json = publishLib.derivedFor;
