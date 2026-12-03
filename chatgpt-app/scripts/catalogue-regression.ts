import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  perspectives,
  type PerspectiveKey,
} from "../src/deleometer-catalogue.js";
import { buildLensAnalysisGuidance } from "../src/lens-guidance.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const appDir = path.resolve(__dirname, "..");
const serverSource = readFileSync(path.join(appDir, "src", "server.ts"), "utf8");

assert.equal(
  Object.keys(perspectives).length,
  262,
  "The ChatGPT app catalogue must stay synchronized with the 262-lens Obsidian catalogue."
);
assert.ok(
  "value_theory_analysis" in perspectives,
  "The synchronized catalogue must include Value Theory."
);

for (const [key, perspective] of Object.entries(perspectives)) {
  const guidance = buildLensAnalysisGuidance(
    key as PerspectiveKey,
    perspective
  );
  assert.ok(guidance.method.trim(), `${key} must have an analytic method.`);
  assert.ok(
    guidance.evidenceToNotice.length >= 3,
    `${key} must specify at least three kinds of evidence.`
  );
  assert.ok(
    guidance.requiredMoves.length >= 3,
    `${key} must specify concrete required analytic moves.`
  );
  assert.ok(
    guidance.guardrails.length >= 2,
    `${key} must specify interpretive guardrails.`
  );
}

const cinemal = buildLensAnalysisGuidance(
  "tessa_laird_cinemal",
  perspectives.tessa_laird_cinemal
);
assert.equal(
  cinemal.basis,
  "source_backed_protocol",
  "Cinemal must use the source-backed protocol."
);
assert.match(cinemal.method, /experimental film becoming-animal/i);
assert.match(cinemal.evidenceToNotice.join(" "), /colour-as-animal/i);
assert.match(cinemal.evidenceToNotice.join(" "), /scratch-and-sniff/i);
assert.match(cinemal.evidenceToNotice.join(" "), /howls|echolocation/i);
assert.match(cinemal.evidenceToNotice.join(" "), /shimmering/i);

for (const key of [
  "asian_japanese_parental_guidance",
  "african_zimbabwean_parental_guidance",
  "western_parental_guidance",
] as const) {
  assert.equal(
    buildLensAnalysisGuidance(key, perspectives[key]).basis,
    "limited_construct",
    `${key} must disclose that it is a broad catalogue construct.`
  );
}
assert.doesNotMatch(
  serverSource,
  /entryText\s*:/,
  "Do not echo the full journal entry in tool response metadata."
);
assert.doesNotMatch(
  serverSource,
  /allLensOptions\s*:/,
  "Do not return the unused full lens catalogue in every workspace response."
);

console.log(
  "Catalogue, lens-protocol, and privacy regression checks passed (262 lenses)."
);
