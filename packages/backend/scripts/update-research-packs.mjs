import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import stringify from "fast-json-stable-stringify";
import { spawn } from "child_process";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const repoRoot = path.resolve(__dirname, "../../..");
const evidenceDir = path.join(repoRoot, "evidence_packs");

function readJson(filePath) {
  const raw = fs.readFileSync(filePath, "utf8");
  try {
    return JSON.parse(raw);
  } catch (e) {
    console.error(`Failed to parse JSON: ${filePath}`);
    throw e;
  }
}

function validatePack(input) {
  const issues = [];
  const businessModel = input.businessModel ?? input["business-model"];
  if (!input.vertical) issues.push("missing vertical");
  if (!businessModel) issues.push("missing business-model");
  if (!input.compiledAt) issues.push("missing compiledAt");
  const sources = Array.isArray(input.sources) ? input.sources : [];
  sources.forEach((s, idx) => {
    if (
      typeof s?.id !== "string" ||
      typeof s?.title !== "string" ||
      typeof s?.url !== "string" ||
      s.id.trim() === "" ||
      s.title.trim() === "" ||
      s.url.trim() === ""
    ) {
      issues.push(`invalid source at index ${idx}`);
    }
  });
  const statistics = Array.isArray(input.statistics) ? input.statistics : [];
  statistics.forEach((st, idx) => {
    if (
      typeof st?.id !== "string" ||
      typeof st?.text !== "string" ||
      typeof st?.source !== "string" ||
      st.id.trim() === "" ||
      st.text.trim() === "" ||
      st.source.trim() === ""
    ) {
      issues.push(`invalid statistic at index ${idx}`);
    }
  });
  return issues;
}

function normalizePack(input, sourceFile) {
  // The files use `business-model` key; schema expects `businessModel`.
  const businessModel = input.businessModel ?? input["business-model"];
  if (!input.vertical || !businessModel || !input.compiledAt) {
    throw new Error(
      `Missing required fields in ${sourceFile}. Required: vertical, business-model, compiledAt`
    );
  }
  // Sanitize sources and statistics to satisfy validators
  const rawSources = Array.isArray(input.sources) ? input.sources : [];
  const sources = rawSources
    .map(s => ({ id: s?.id, title: s?.title, url: s?.url }))
    .filter(
      s =>
        typeof s.id === "string" &&
        s.id.trim() !== "" &&
        typeof s.title === "string" &&
        s.title.trim() !== "" &&
        typeof s.url === "string" &&
        s.url.trim() !== ""
    );

  const rawStats = Array.isArray(input.statistics) ? input.statistics : [];
  const statistics = rawStats
    .map(st => ({ id: st?.id, text: st?.text, source: st?.source }))
    .filter(
      st =>
        typeof st.id === "string" &&
        st.id.trim() !== "" &&
        typeof st.text === "string" &&
        st.text.trim() !== "" &&
        typeof st.source === "string" &&
        st.source.trim() !== ""
    );

  const reportValue =
    typeof input.report === "string"
      ? input.report
      : JSON.stringify(input.report ?? "");
  return {
    vertical: input.vertical,
    businessModel,
    compiledAt: String(input.compiledAt),
    sources,
    statistics,
    report: reportValue,
  };
}

function findJsonFiles(dir) {
  return fs
    .readdirSync(dir)
    .filter(f => f.endsWith(".json"))
    .map(f => path.join(dir, f));
}

function runConvex(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: "inherit" });
    child.on("close", code => {
      if (code === 0) resolve();
      else
        reject(
          new Error(`${command} ${args.join(" ")} exited with code ${code}`)
        );
    });
  });
}

async function main() {
  console.log(`Scanning directory: ${evidenceDir}`);
  const files = findJsonFiles(evidenceDir);
  if (files.length === 0) {
    console.log("No evidence pack files found.");
    return;
  }

  console.log(`Found ${files.length} JSON file(s). Reading and normalizing...`);
  const failed = [];
  const processed = files.map(file => {
    const base = path.basename(file);
    const raw = readJson(file);
    const issues = validatePack(raw);
    const isFailed = issues.length > 0;
    if (isFailed) failed.push({ file: base, issues });
    return { base, isFailed, pack: normalizePack(raw, base) };
  });

  const packs = processed.filter(p => !p.isFailed).map(p => p.pack);

  if (failed.length > 0) {
    console.log("\nFAILED files (excluded from upsert):");
    failed.forEach(f => {
      console.log(`  [FAILED] ${f.file} (${f.issues.length} issue(s))`);
    });
  } else {
    console.log("\nNo validation issues detected in evidence packs.");
  }

  // Group logs
  const summaryKey = p =>
    `${p.vertical} | ${p.businessModel} | ${p.compiledAt}`;
  console.log("Preview (first 5):");
  packs.slice(0, 5).forEach(p => console.log(`  - ${summaryKey(p)}`));
  if (packs.length > 5) console.log(`  ... and ${packs.length - 5} more`);

  if (packs.length === 0) {
    console.log("\nNo valid packs to upsert. All files failed validation.");
    return;
  }
  const payload = stringify({ packs });
  const runArgs = [
    "convex",
    "run",
    "researchPacks/mutations:upsertMany",
    payload,
  ];

  console.log("Executing upsert mutation via Convex run...\n");
  await runConvex("npx", runArgs);
  console.log(
    "\nDone. Review the logs above for inserted/updated/skipped counts."
  );
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
