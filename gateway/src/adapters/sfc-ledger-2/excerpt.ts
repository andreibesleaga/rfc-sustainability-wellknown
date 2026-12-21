/**
 * The ledger excerpt of format version 2 (5.8): the interchange document a ledger read is carried in.
 * This reader refuses a malformed excerpt with `[E-SHAPE]` before the bridge builds anything from it:
 * the structure the checker itself walks (`excerptProblem` of the checker), the version, the
 * `profile-version`, the registrar key and void acts, and the size limits of section 10 that the bridge needs. Every rule that needs
 * more than one member (L4 to L12, ledger order, Registry uniqueness, signatures) is the checks' business.
 *
 * Format version 1 (the 1.x excerpt) is read by `readExcerpt` in `../sfc-ledger-bridge.ts`;
 * `excerptFormatOf` tells the two apart.
 *
 * Spec: https://github.com/andreibesleaga/awesome-blockchain-greentech/blob/main/Innovative%20Projects/SFC_COMPLIANCE.md (5.8, Appendix A)
 * Schema: https://github.com/andreibesleaga/rfc-sustainability-wellknown/blob/main/sfc-compliance/schemas/ledger-excerpt.json
 */
import { SFC_LEDGER_PROFILE_2_0 as PROFILE, profile2For, type SfcLedger2Profile } from "../sfc-ledger-profile";
import { excerptProblem, isObject, type Json } from "../sfc-checker";

/** A refusal of the 2.0 bridge or reader; tests and logs match on the bracketed code. */
export const BRIDGE_2_CODES = ["E-SHAPE", "E-PERIOD", "E-OPERATOR", "E-UPDATED", "E-LEDGER", "E-DISCLOSURE", "E-CONFIG"] as const;
export type Bridge2Code = (typeof BRIDGE_2_CODES)[number];

export class Bridge2Error extends Error {
  constructor(readonly code: Bridge2Code, what: string) {
    super(`sfc-ledger-bridge: [${code}] ${what}`);
    this.name = "BridgeError";
  }
}

export function refuse2(code: Bridge2Code, what: string): never {
  throw new Bridge2Error(code, what);
}

/** An excerpt of format version 2, structurally read. Members the profile does not name are kept (they enter every hash). */
export interface LedgerExcerptV2 {
  "excerpt-version": 2;
  "profile-version": string;
  network: string;
  "read-at": string;
  registrar: { jwk: Json };
  registry: Json[];
  ledger: { commit: string; hash: string; event: Json }[];
  voids?: Json[];
  checkpoint?: Json;
  notice?: string;
}

export interface ReadExcerptV2 {
  excerpt: LedgerExcerptV2;
  profile: SfcLedger2Profile;
}

/** Which excerpt format a raw document is: 2 (`excerpt-version`), 1 (`fixture-version`), or undefined. */
export function excerptFormatOf(raw: unknown): 1 | 2 | undefined {
  if (!isObject(raw)) return undefined;
  const o = raw as Json;
  if (o["excerpt-version"] !== undefined) return o["excerpt-version"] === PROFILE.excerptVersion ? 2 : undefined;
  return o["fixture-version"] === 1 ? 1 : undefined;
}

const need = (ok: boolean, path: string, what: string): void => {
  if (!ok) refuse2("E-SHAPE", `${path}: ${what}`);
};

/** A received value for an error text: a string of at most 16 characters, a number, or its type. Never an unbounded echo of hostile input. */
export function shortValue(v: unknown): string {
  if (v === undefined) return "absent";
  if (typeof v === "number") return String(v);
  if (typeof v === "string" && v.length <= 16) return JSON.stringify(v);
  return `of type ${Array.isArray(v) ? "array" : typeof v}`;
}

/** A void act has exactly `commit`, `target` (a 64-digit hash) and `sig` (5.8). */
const isVoidAct = (v: Json): boolean => isObject(v) && Object.keys(v).sort().join() === "commit,sig,target" && /^[0-9a-f]{64}$/.test(v.target);

/** The most events one chain (one subject and type) may hold (section 10). */
function checkChainLimit(ledger: Json[]): void {
  const perChain = new Map<string, number>();
  ledger.forEach((l, i) => {
    const e = l.event;
    need(isObject(e.payload) && typeof e.type === "string" && typeof e.subject === "string", `excerpt.ledger[${i}].event`, "type, subject and payload are required");
    const k = `${e.subject}|${e.type}`;
    perChain.set(k, (perChain.get(k) ?? 0) + 1);
    need((perChain.get(k) as number) <= PROFILE.limits.eventsPerChain, `excerpt.ledger[${i}].event`, `more than ${PROFILE.limits.eventsPerChain} events in one chain`);
  });
}

/**
 * Read an excerpt of format version 2. Refuses `[E-SHAPE]` naming the member when the document is
 * not one, or `profile-version` is not `2.<digits>` (12.2 rule 3).
 */
export function readExcerptV2(raw: unknown): ReadExcerptV2 {
  need(isObject(raw), "excerpt", "an object is required");
  const o = raw as Json;
  need(o["excerpt-version"] === PROFILE.excerptVersion, "excerpt.excerpt-version", `${shortValue(o["excerpt-version"])} is not ${PROFILE.excerptVersion}`);
  const profile = profile2For(o["profile-version"]);
  need(profile !== undefined, "excerpt.profile-version", `unsupported value ${shortValue(o["profile-version"])} (this reader reads 2.<digits>)`);
  const problem = excerptProblem(o);
  need(problem === null, "excerpt", problem ?? "");
  need(isObject(o.registrar) && isObject(o.registrar.jwk) && o.registrar.jwk.kty === "OKP" && o.registrar.jwk.crv === "Ed25519" && typeof o.registrar.jwk.x === "string", "excerpt.registrar", "{jwk} with an Ed25519 OKP key is required");
  need(o.registry.length <= PROFILE.limits.registryEntries, "excerpt.registry", `${o.registry.length} entries exceed the ${PROFILE.limits.registryEntries} this reader reads`);
  need(o.voids === undefined || (Array.isArray(o.voids) && o.voids.length <= PROFILE.limits.voids && o.voids.every(isVoidAct)), "excerpt.voids", "an array of void acts (commit, target, sig) is required");
  checkChainLimit(o.ledger);
  need(o.notice === undefined || typeof o.notice === "string", "excerpt.notice", "a string is required");
  return { excerpt: o as LedgerExcerptV2, profile: profile as SfcLedger2Profile };
}
