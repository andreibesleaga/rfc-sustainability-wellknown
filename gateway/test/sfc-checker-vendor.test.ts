/**
 * The gateway's copy of the SFC checker (`vendor/sfc-compliance/`) is byte-identical to the original
 * (`sfc-compliance/`): one implementation, two places only because the Docker build context is the
 * gateway folder. After a change to the checker, run `npm run sync:checker`.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { runChecks } from "../src/adapters/sfc-checker";

const ORIGINAL = resolve(__dirname, "..", "..", "sfc-compliance");
const COPY = resolve(__dirname, "..", "vendor", "sfc-compliance");
const FILES = ["package.json", join("vectors", "build", "publish.mjs"), ...readdirSync(join(ORIGINAL, "lib")).filter((f) => f.endsWith(".mjs")).map((f) => join("lib", f))].sort();

describe("vendor/sfc-compliance is the checker, byte for byte", () => {
  it("holds exactly the files the original holds", () => {
    const held = [...readdirSync(join(COPY, "lib")).map((f) => join("lib", f)), "package.json", join("vectors", "build", "publish.mjs")].sort();
    expect(held).toEqual(FILES);
  });

  for (const f of FILES) {
    it(`${f}`, () => {
      expect(readFileSync(join(COPY, f)).equals(readFileSync(join(ORIGINAL, f)))).toBe(true);
    });
  }

  it("runs: an empty input is not a pass", async () => {
    const report = await runChecks({});
    expect(report.verdict).toBe("NOT-APPLICABLE");
    expect(report.record.checker.version).toBe(JSON.parse(readFileSync(join(ORIGINAL, "package.json"), "utf8")).version);
  });
});
