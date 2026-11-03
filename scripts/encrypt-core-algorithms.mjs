#!/usr/bin/env node
/**
 * Encrypts the core pigment mixing, inverse solver, CIEDE2000, brand tint recipe,
 * and 2D/3D coloring engine modules in `GK-Mixer-miniwebtools-main/utils/` into
 * runtime-decoded stream-cipher payloads under PolyForm Noncommercial License 1.0.0.
 *
 * Original readable TypeScript sources are backed up to:
 *   `scripts/.core-algorithms-backup/` (outside the web main tree)
 *
 * Usage:
 *   node scripts/encrypt-core-algorithms.mjs           # Encrypt core modules
 *   node scripts/encrypt-core-algorithms.mjs --restore # Restore readable TS sources
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");
const webDir = path.join(repoRoot, "GK-Mixer-miniwebtools-main");
const utilsDir = path.join(webDir, "utils");
const backupDir = path.join(__dirname, ".core-algorithms-backup");
const docsBackupDir = path.join(backupDir, "docs");

const require = createRequire(path.join(webDir, "package.json"));
const esbuild = require("esbuild");

const CORE_FILES = [
  {
    file: "ciede2000.ts",
    deps: [],
    typeImports: "",
  },
  {
    file: "mixbox.ts",
    deps: [],
    typeImports: "",
  },
  {
    file: "coloringEngine.ts",
    deps: [],
    typeImports: "",
  },
  {
    file: "colorUtils.ts",
    deps: [
      { id: "./mixbox", varName: "_dep_mixbox", importStmt: 'import * as _dep_mixbox from "./mixbox";' },
      {
        id: "./colorSpaceConverter",
        varName: "_dep_colorSpace",
        importStmt: 'import * as _dep_colorSpace from "./colorSpaceConverter";',
      },
      {
        id: "simple-color-converter",
        varName: "_dep_scc",
        importStmt: 'import _dep_scc from "simple-color-converter";',
      },
    ],
    typeImports:
      'import type { RGB, CMYK, HSB, LAB, ColorData, PaintBrand, ColorSpace, RALColor } from "../types";',
  },
  {
    file: "brandTintRecipe.ts",
    deps: [
      { id: "./ciede2000", varName: "_dep_ciede", importStmt: 'import * as _dep_ciede from "./ciede2000";' },
      {
        id: "./paintCatalog",
        varName: "_dep_catalog",
        importStmt: 'import * as _dep_catalog from "./paintCatalog";',
      },
      {
        id: "./brandEdition",
        varName: "_dep_edition",
        importStmt: 'import * as _dep_edition from "./brandEdition";',
      },
    ],
    typeImports: 'import type { CatalogPaint, Language } from "../types";',
  },
];

const INTERNAL_ALGORITHM_DOCS = [
  "MIXBOX_ALGORITHM_FIX.md",
  "HSB_LAB_SUMMARY.md",
  "DARK_COLOR_PRIMER_FIX.md",
  "MEDIUM_SATURATION_FIX.md",
  "COLOR_CALIBRATION.md",
];

const STREAM_KEY = "GKMixer::PolyForm-Noncommercial-1.0.0::CoreCipherKey::2026#HDINEVER";

function encryptUtf8ToBase64(plainUtf8) {
  const bytes = Buffer.from(plainUtf8, "utf8");
  const keyBytes = Buffer.from(STREAM_KEY, "utf8");
  const out = Buffer.allocUnsafe(bytes.length);
  let state = 0x5a3c9e17;
  for (let i = 0; i < bytes.length; i++) {
    const k = keyBytes[i % keyBytes.length];
    state = (Math.imul(state ^ k, 0x01000193) + (i & 0xff)) >>> 0;
    const mask = ((state >>> 16) ^ state ^ k ^ (i * 31)) & 0xff;
    out[i] = bytes[i] ^ mask;
  }
  return out.toString("base64");
}

function extractExportedTypesAndInterfaces(tsSource) {
  const blocks = [];
  const lines = tsSource.split(/\r?\n/);
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (/^export\s+(interface|type)\s+/.test(line.trim())) {
      const chunk = [line];
      if (line.includes("{")) {
        let depth = (line.match(/\{/g) || []).length - (line.match(/\}/g) || []).length;
        i++;
        while (i < lines.length && depth > 0) {
          const l = lines[i];
          chunk.push(l);
          depth += (l.match(/\{/g) || []).length - (l.match(/\}/g) || []).length;
          i++;
        }
      } else {
        while (!chunk[chunk.length - 1].trim().endsWith(";") && i + 1 < lines.length) {
          i++;
          chunk.push(lines[i]);
        }
        i++;
      }
      blocks.push(chunk.join("\n"));
    } else {
      i++;
    }
  }
  return blocks.join("\n\n");
}

const isRestore = process.argv.includes("--restore");

if (isRestore) {
  for (const item of CORE_FILES) {
    const bkp = path.join(backupDir, item.file);
    const dest = path.join(utilsDir, item.file);
    if (fs.existsSync(bkp)) {
      fs.copyFileSync(bkp, dest);
      console.log(`[restore] Restored ${item.file}`);
    }
  }
  for (const docName of INTERNAL_ALGORITHM_DOCS) {
    const bkpDoc = path.join(docsBackupDir, docName);
    const destDoc = path.join(webDir, "docs", docName);
    if (fs.existsSync(bkpDoc)) {
      fs.copyFileSync(bkpDoc, destDoc);
      console.log(`[restore] Restored docs/${docName}`);
    }
  }
  process.exit(0);
}

fs.mkdirSync(backupDir, { recursive: true });
fs.mkdirSync(docsBackupDir, { recursive: true });

// 1. Backup original unencrypted sources if not already backed up (or if current file is not yet encrypted)
for (const item of CORE_FILES) {
  const srcPath = path.join(utilsDir, item.file);
  const bkpPath = path.join(backupDir, item.file);
  const currentContent = fs.readFileSync(srcPath, "utf8");
  if (!currentContent.includes("__GK_CORE_CIPHER_PAYLOAD__")) {
    fs.writeFileSync(bkpPath, currentContent, "utf8");
    console.log(`[backup] Saved original readable source: ${item.file}`);
  } else if (!fs.existsSync(bkpPath)) {
    throw new Error(`Cannot encrypt ${item.file}: already encrypted and no backup found!`);
  }
}

// 2. Move sensitive internal algorithm markdown docs out of webDir/docs into backup
for (const docName of INTERNAL_ALGORITHM_DOCS) {
  const docPath = path.join(webDir, "docs", docName);
  const bkpDocPath = path.join(docsBackupDir, docName);
  if (fs.existsSync(docPath)) {
    fs.copyFileSync(docPath, bkpDocPath);
    fs.rmSync(docPath);
    console.log(`[compliance] Moved internal algorithm note docs/${docName} to private backup`);
  }
}

// 3. Compile, minify, stream-cipher encrypt, and emit runtime-decoded TypeScript module for each core file
for (const item of CORE_FILES) {
  const bkpPath = path.join(backupDir, item.file);
  const destPath = path.join(utilsDir, item.file);
  const originalSource = fs.readFileSync(bkpPath, "utf8");

  // Compile unencrypted TS to CJS first to extract exported symbol names
  const unminRes = esbuild.buildSync({
    entryPoints: [bkpPath],
    bundle: false,
    format: "cjs",
    target: "es2020",
    write: false,
  });
  const unminText = unminRes.outputFiles[0].text;
  const exportMatch = unminText.match(/__export\(\w+_exports,\s*\{([\s\S]*?)\}\);/);
  if (!exportMatch) {
    throw new Error(`Could not find exports in ${item.file}`);
  }
  const exportedNames = exportMatch[1]
    .split(",")
    .map((s) => s.split(":")[0].trim())
    .filter(Boolean);

  // Compile & minify with identifier mangling
  const minRes = esbuild.buildSync({
    entryPoints: [bkpPath],
    bundle: false,
    format: "cjs",
    target: "es2020",
    minify: true,
    legalComments: "none",
    write: false,
  });
  const minifiedJs = minRes.outputFiles[0].text;
  const cipherB64 = encryptUtf8ToBase64(minifiedJs);

  // Chunk base64 into 120-char lines for clean git diffs
  const chunkedLines = [];
  for (let i = 0; i < cipherB64.length; i += 120) {
    chunkedLines.push(`  "${cipherB64.slice(i, i + 120)}"`);
  }

  const typeDecls = extractExportedTypesAndInterfaces(originalSource);
  const depImports = item.deps.map((d) => d.importStmt).join("\n");
  const depMapEntries = item.deps.map((d) => `  "${d.id}": ${d.varName},`).join("\n");
  const reExports = exportedNames.map((name) => `export const ${name}: any = _gkCore.${name};`).join("\n");

  const encryptedModuleCode = `/**
 * ============================================================================
 * GK PAINT MIXER — ENCRYPTED CORE ALGORITHM MODULE (${item.file})
 * ============================================================================
 * License: PolyForm Noncommercial License 1.0.0 (see /LICENSE)
 * Required Notice: Copyright (c) 2025-2026 HDINEVER / HDIN Studio
 *
 * NOTICE: This core algorithm module is protected via stream-cipher payload
 * encryption to prevent unauthorized commercial plagiarism while supporting
 * 100% offline client-side execution. Commercial use is strictly prohibited.
 * ============================================================================
 */
${item.typeImports ? item.typeImports + "\n" : ""}${depImports ? depImports + "\n" : ""}
${typeDecls ? typeDecls + "\n" : ""}
const __GK_CORE_CIPHER_PAYLOAD__ = [
${chunkedLines.join(",\n")}
].join("");

const _gkDeps: Record<string, any> = {
${depMapEntries}
};

function _decodeGkCorePayload(b64: string): Record<string, any> {
  const key = "${STREAM_KEY}";
  const binStr = typeof atob === "function" ? atob(b64) : Buffer.from(b64, "base64").toString("binary");
  const len = binStr.length;
  const out = new Uint8Array(len);
  let state = 0x5a3c9e17;
  for (let i = 0; i < len; i++) {
    const k = key.charCodeAt(i % key.length);
    state = (Math.imul(state ^ k, 0x01000193) + (i & 0xff)) >>> 0;
    const mask = ((state >>> 16) ^ state ^ k ^ (i * 31)) & 0xff;
    out[i] = (binStr.charCodeAt(i) & 0xff) ^ mask;
  }
  const code = new TextDecoder("utf-8").decode(out);
  const mod = { exports: {} as Record<string, any> };
  const req = (id: string) => {
    if (id in _gkDeps) return _gkDeps[id];
    throw new Error("Unknown core dependency: " + id);
  };
  const fn = new Function("module", "exports", "require", code);
  fn(mod, mod.exports, req);
  return mod.exports;
}

const _gkCore = _decodeGkCorePayload(__GK_CORE_CIPHER_PAYLOAD__);

${reExports}
`;

  fs.writeFileSync(destPath, encryptedModuleCode, "utf8");
  console.log(
    `[encrypt] Encrypted ${item.file} (${exportedNames.length} exports, payload=${cipherB64.length} chars)`
  );
}
