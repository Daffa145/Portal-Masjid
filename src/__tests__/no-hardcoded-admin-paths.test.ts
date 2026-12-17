import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

function collectSourceFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "__tests__") continue;
      results.push(...collectSourceFiles(full));
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

describe("Aturan statis: tidak ada literal /admin atau /login di luar lib/paths.ts dan proxy.ts", () => {
  it("tidak menemukan string literal /admin atau /login selain pada revalidatePath", () => {
    const srcDir = path.resolve(import.meta.dirname, "..");
    const files = collectSourceFiles(srcDir);
    const violations: string[] = [];

    for (const file of files) {
      const normalized = file.replace(/\\/g, "/");
      if (normalized.endsWith("/lib/paths.ts") || normalized.endsWith("/src/proxy.ts")) continue;

      const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
      lines.forEach((line, idx) => {
        if (line.includes("revalidatePath(")) return;
        if (/["'`]\/(admin|login)(\/|["'`])/.test(line)) {
          violations.push(`${normalized}:${idx + 1}: ${line.trim()}`);
        }
      });
    }

    expect(violations).toEqual([]);
  });
});
