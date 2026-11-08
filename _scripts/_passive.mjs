import fs from "node:fs";
const ids = process.argv.slice(2);
if (!ids.length) { console.error("usage: node _passive.mjs 1209 1509 ..."); process.exit(1); }
const strip = s => String(s || "").replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ").trim();
const wrap = t => (t.match(/[\s\S]{1,300}/g) || []).join("\n");
for (const id of ids) {
  const p = `_scripts/_appfeng-cache/${id}.json`;
  if (!fs.existsSync(p)) { console.log(`\n### ${id} MISSING`); continue; }
  const d = JSON.parse(fs.readFileSync(p, "utf8"));
  console.log(`\n${"=".repeat(90)}\n${id} ${d.name || ""}  tag=${(d.tag||[]).map(t=>t.name).join("/")}\n${"=".repeat(90)}`);
  for (const s of (d.skill || [])) {
    console.log(`\n[${s.type}] ${s.name}\n${wrap(strip(s.des))}`);
  }
  if (d.input && d.input.des) {
    console.log("\n--- input.des ---");
    for (const x of d.input.des) console.log("- " + wrap(strip(x)));
  }
}
