import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const TARGET_DIRS = ["src", "supabase", "scripts"];
const SECRET_PATTERNS = [
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
  /eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}/,
  /sk_live_[0-9a-zA-Z]{16,}/,
  /AKIA[0-9A-Z]{16}/,
];

function walk(dir, results = []) {
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "node_modules" || entry.name === ".next") continue;
      walk(full, results);
    } else if (/\.(ts|tsx|js|mjs|sql|md)$/i.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

const findings = [];
for (const d of TARGET_DIRS) {
  for (const file of walk(path.join(ROOT, d))) {
    const rel = path.relative(ROOT, file);
    if (rel === path.join("scripts", "check-secrets.mjs")) continue;
    const content = fs.readFileSync(file, "utf-8");
    for (const pattern of SECRET_PATTERNS) {
      if (pattern.test(content)) {
        findings.push(rel);
        break;
      }
    }
  }
}

if (findings.length > 0) {
  console.error("Terdeteksi potensi secret hardcoded pada file:", findings.join(", "));
  process.exit(1);
}

console.log("Pemindaian secret selesai: tidak ada secret/token hardcoded di src/, supabase/, atau scripts/.");
