#!/usr/bin/env node

import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP_DIR = path.resolve(__dirname, "..");
const REPO_DIR = path.resolve(APP_DIR, "..");
const SOURCE_FILE = path.join(REPO_DIR, "main.ts");
const TARGET_FILE = path.join(APP_DIR, "src", "deleometer-catalogue.ts");

const CONSTANT_REPLACEMENTS = [
  [/\[PHILOSOPHY_GROUP_KEY\]/g, "philosophy_first_discipline"],
  [/\[MYERS_BRIGGS_PERSPECTIVE_KEY\]/g, "myers_briggs_perspective"],
  [/PHILOSOPHY_GROUP_KEY/g, "'philosophy_first_discipline'"],
  [/MYERS_BRIGGS_PERSPECTIVE_KEY/g, "'myers_briggs_perspective'"],
];

function findInitializer(source, constName) {
  const constIndex = source.indexOf(`const ${constName}`);
  if (constIndex === -1) {
    throw new Error(`Could not find const ${constName}`);
  }

  const equalsIndex = source.indexOf("=", constIndex);
  if (equalsIndex === -1) {
    throw new Error(`Could not find initializer for ${constName}`);
  }

  const start = source.slice(equalsIndex).search(/[\[{]/);
  if (start === -1) {
    throw new Error(`Could not find initializer body for ${constName}`);
  }

  const bodyStart = equalsIndex + start;
  const opener = source[bodyStart];
  const closer = opener === "{" ? "}" : "]";
  let depth = 0;
  let quote = "";
  let escaped = false;
  let lineComment = false;
  let blockComment = false;

  for (let i = bodyStart; i < source.length; i += 1) {
    const char = source[i];
    const next = source[i + 1] ?? "";

    if (lineComment) {
      if (char === "\n") lineComment = false;
      continue;
    }

    if (blockComment) {
      if (char === "*" && next === "/") {
        blockComment = false;
        i += 1;
      }
      continue;
    }

    if (quote) {
      if (escaped) {
        escaped = false;
        continue;
      }
      if (char === "\\") {
        escaped = true;
        continue;
      }
      if (char === quote) quote = "";
      continue;
    }

    if (char === "/" && next === "/") {
      lineComment = true;
      i += 1;
      continue;
    }

    if (char === "/" && next === "*") {
      blockComment = true;
      i += 1;
      continue;
    }

    if (char === "'" || char === '"' || char === "`") {
      quote = char;
      continue;
    }

    if (char === opener) {
      depth += 1;
      continue;
    }

    if (char === closer) {
      depth -= 1;
      if (depth === 0) {
        return source.slice(bodyStart, i + 1);
      }
    }
  }

  throw new Error(`Could not find end of initializer for ${constName}`);
}

function normalizeInitializer(value) {
  return CONSTANT_REPLACEMENTS.reduce(
    (current, [pattern, replacement]) => current.replace(pattern, replacement),
    value
  );
}

const source = readFileSync(SOURCE_FILE, "utf8");
const groups = normalizeInitializer(findInitializer(source, "PERSPECTIVE_GROUPS"));
const perspectives = normalizeInitializer(findInitializer(source, "PERSPECTIVES"));
const chronology = normalizeInitializer(
  findInitializer(source, "PERSPECTIVE_CHRONOLOGY")
);

const generated = `// Generated from ../../main.ts by scripts/sync-catalogue.mjs.
// Do not edit lens titles or descriptions here by hand; update the Obsidian source
// catalogue and re-run npm run sync:catalogue.

export interface LensGroup {
  title: string;
  description: string;
}

export interface PerspectiveDefinition {
  title: string;
  description: string;
  group: string;
}

export const lensGroups = ${groups} as const satisfies Record<string, LensGroup>;

export const perspectives = ${perspectives} as const satisfies Record<string, PerspectiveDefinition>;

export const perspectiveChronology = ${chronology} as const;

export type LensGroupKey = keyof typeof lensGroups;
export type PerspectiveKey = keyof typeof perspectives;

export function getChronologicalPerspectiveKeys(): PerspectiveKey[] {
  const knownPerspectiveKeys = Object.keys(perspectives) as PerspectiveKey[];
  const seen = new Set<PerspectiveKey>();
  const orderedKeys = perspectiveChronology.filter((key): key is PerspectiveKey => {
    if (!(key in perspectives) || seen.has(key as PerspectiveKey)) return false;
    seen.add(key as PerspectiveKey);
    return true;
  });

  for (const key of knownPerspectiveKeys) {
    if (!seen.has(key)) {
      orderedKeys.push(key);
      seen.add(key);
    }
  }

  return orderedKeys;
}

export function getChronologicalGroupKeys(): LensGroupKey[] {
  const seen = new Set<LensGroupKey>();
  const orderedGroups: LensGroupKey[] = [];

  for (const key of getChronologicalPerspectiveKeys()) {
    const groupKey = perspectives[key].group as LensGroupKey;
    if (!groupKey || seen.has(groupKey) || !(groupKey in lensGroups)) continue;
    seen.add(groupKey);
    orderedGroups.push(groupKey);
  }

  for (const groupKey of Object.keys(lensGroups) as LensGroupKey[]) {
    if (!seen.has(groupKey)) {
      seen.add(groupKey);
      orderedGroups.push(groupKey);
    }
  }

  return orderedGroups;
}
`;

writeFileSync(TARGET_FILE, generated, "utf8");
console.log(`Wrote ${path.relative(REPO_DIR, TARGET_FILE)}`);
