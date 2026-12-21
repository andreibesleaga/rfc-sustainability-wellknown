/** The checker's primitives the tests use (the vendored `sfc-compliance/lib`), plus a few small helpers. */
import { createPrivateKey, sign } from "node:crypto";
/* eslint-disable @typescript-eslint/no-require-imports, @typescript-eslint/no-explicit-any */
const canonical = require("../vendor/sfc-compliance/lib/canonical.mjs");
const time = require("../vendor/sfc-compliance/lib/time.mjs");

export const canonicalize: (v: unknown) => string = canonical.canonicalize;
export const hashOf: (v: unknown) => string = canonical.hashOf;
export const textHash: (t: string) => string = canonical.textHash;
export const withoutSig = (o: Record<string, any>): Record<string, any> => canonical.withoutSig(o);
export const unb64u: (s: string) => Buffer | null = canonical.unb64u;
export const addMonths: (bound: string, k: number) => string = time.addMonths;
export const b64u = (b: Uint8Array): string => Buffer.from(b).toString("base64url");

/** The day after a date (YYYY-MM-DD). */
export const dayAfter = (date: string): string => new Date(Date.parse(`${date}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);

/** Ed25519 with a private JWK (the RFC 8032 test key, whose private half is public). */
export const signWithJwk = (jwk: object, message: Uint8Array): Uint8Array => sign(null, message, createPrivateKey({ key: jwk as any, format: "jwk" }));

export const hex = (b: Uint8Array): string => Buffer.from(b).toString("hex");
export const fromHexString = (h: string): Buffer => Buffer.from(h, "hex");
