#!/usr/bin/env node
/**
 * Copy the SFC checker (../sfc-compliance/lib/*.mjs, its package.json, which holds the version the
 * reports print, and vectors/build/publish.mjs, the publisher's half of the same derivation) into
 * vendor/sfc-compliance/, byte for byte. The Docker build
 * context is this folder, so the gateway cannot reach ../sfc-compliance at deploy time;
 * test/sfc-checker-vendor.test.ts fails when the copy differs from the original.
 * Run after any change to sfc-compliance/lib:  npm run sync:checker
 */
import { copyFileSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const from = resolve(here, "..", "..", "sfc-compliance");
const to = resolve(here, "..", "vendor", "sfc-compliance");

rmSync(to, { recursive: true, force: true });
mkdirSync(join(to, "lib"), { recursive: true });
mkdirSync(join(to, "vectors", "build"), { recursive: true });
copyFileSync(join(from, "vectors", "build", "publish.mjs"), join(to, "vectors", "build", "publish.mjs"));
copyFileSync(join(from, "package.json"), join(to, "package.json"));
for (const f of readdirSync(join(from, "lib")).filter((n) => n.endsWith(".mjs"))) copyFileSync(join(from, "lib", f), join(to, "lib", f));
console.log(`vendor/sfc-compliance synced from ${from}`);
