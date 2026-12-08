// Fails the build if a new migration creates a public table without enabling RLS.
import { readdirSync, readFileSync } from "node:fs";
const dir = "supabase/migrations";
const FIRST_CHECKED = 69; // tables before this are covered by 069's catch-all
const bad = [];
for (const f of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
  if (parseInt(f, 10) < FIRST_CHECKED) continue;
  const sql = readFileSync(`${dir}/${f}`, "utf8").toLowerCase();
  for (const m of sql.matchAll(/create\s+table\s+(?:if\s+not\s+exists\s+)?([a-z0-9_."]+)/g)) {
    let t = m[1].replace(/"/g, "");
    if (t.includes(".")) { if (!t.startsWith("public.")) continue; t = t.slice(7); }
    const re = new RegExp(`alter\\s+table\\s+(?:if\\s+exists\\s+)?(?:public\\.)?${t}\\s+enable\\s+row\\s+level\\s+security`);
    if (!re.test(sql)) bad.push(`${f}: table "${t}" is created without "enable row level security"`);
  }
}
if (bad.length) { console.error("RLS check failed:\n" + bad.join("\n")); process.exit(1); }
console.log("RLS check passed");
