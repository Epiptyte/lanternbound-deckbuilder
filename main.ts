// LANTERNBOUND hand-in program (Node 22, standard library only).
// Copies the playable game/ and its screenshots/ beside this file into
// /output (or $MAKEFUN_OUTPUT_DIR outside the grader) and writes
// /output/dossier.json with buildDossier from the vendored make.fun
// library, exactly as the gate will rebuild it.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError } from "./vendor/makefun-game.ts";

const repoRoot = fileURLToPath(new URL(".", import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoRoot, "game"), join(outputDir, "game"), { recursive: true });
mkdirSync(join(outputDir, "screenshots"), { recursive: true });
if (existsSync(join(repoRoot, "screenshots"))) {
  cpSync(join(repoRoot, "screenshots"), join(outputDir, "screenshots"),
    { recursive: true });
}

// The gate's caps: dossier text 160 KiB, at most 4 screenshots of
// 256 KiB, game/ at most 993 entries and 48 MiB in all.
const dossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(outputDir, dossierCaps);
  writeFileSync(join(outputDir, "dossier.json"), dossier);
  console.log("LANTERNBOUND dossier written to " + join(outputDir, "dossier.json"));
} catch (error) {
  if (error instanceof DossierError) {
    console.error("main.ts: no dossier.json written: " + error.message);
    process.exitCode = 1;
  } else {
    throw error;
  }
}
