#!/usr/bin/env node
// Validate one or more story JSON files and add them to the site.
// Usage: node tools/add_story.mjs path/to/story1.json [story2.json ...]
// Each input is a full story object: {id, level, title, topic, min, added, s, gl, quiz, g, svg}.
// Writes stories/<id>.json (without svg), stories/<id>.svg and updates stories/index.json.
// Never overwrites an existing story. Exits with code 1 and prints every problem if anything is wrong.
import fs from "node:fs"; import path from "node:path";
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const dir = path.join(root, "stories"), idxPath = path.join(dir, "index.json");
const index = JSON.parse(fs.readFileSync(idxPath, "utf8"));
const LEVELS = ["A1", "A2", "B1", "B2"], POS = ["noun","verb","adjective","adverb","pronoun","article","preposition","conjunction","number","name","place","particle","phrase"];
let problems = [], add = [];
for (const file of process.argv.slice(2)) {
  const st = JSON.parse(fs.readFileSync(file, "utf8")), P = m => problems.push(`${st.id || file}: ${m}`);
  if (!/^[\w-]{3,60}$/.test(st.id || "")) P("id must be 3-60 letters, digits, - or _");
  if (index.some(x => x.id === st.id) || fs.existsSync(path.join(dir, st.id + ".json"))) P("a story with this id already exists - choose a new id");
  if (!LEVELS.includes(st.level)) P("level must be A1, A2, B1 or B2");
  for (const k of ["title", "topic", "added"]) if (typeof st[k] !== "string" || !st[k]) P(`missing ${k}`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(st.added || "")) P("added must be YYYY-MM-DD");
  if (!Number.isInteger(st.min)) P("min must be an integer");
  if (!Array.isArray(st.s) || st.s.length < 6) P("s must have at least 6 [German, English] pairs");
  const gl = st.gl || {};
  for (const [k, v] of Object.entries(gl)) {
    if (k !== k.toLowerCase()) P(`gl key "${k}" must be lowercase`);
    const f = String(v).split("|");
    if (f.length < 3 || !f[0] || !f[1]) P(`gl "${k}" needs "lemma|meaning|pos"`);
    else if (!POS.includes(f[2])) P(`gl "${k}" has unknown part of speech "${f[2]}"`);
    else if (f[2] === "noun" && !/plural only/i.test(f[3] || "") && f[0] !== "Deutsch") {
      if (!/^(der|die|das) /.test(f[0])) P(`noun "${k}" lemma must start with der/die/das`);
      if (f.length !== 5 || !f[3] || !f[4]) P(`noun "${k}" needs 5 fields: lemma|meaning|noun|plural|memory hook`);
    }
  }
  (st.s || []).forEach(([de, en], i) => {
    if (typeof de !== "string" || typeof en !== "string") return P(`sentence ${i} must be [German, English]`);
    for (const t of de.match(/[\p{L}-]+/gu) || []) if (!gl[t.toLowerCase()]) P(`sentence ${i}: "${t}" has no gl entry`);
  });
  if (!Array.isArray(st.quiz) || st.quiz.length !== 3) P("quiz needs exactly 3 questions");
  (st.quiz || []).forEach((q, i) => { if (!q.q || !Array.isArray(q.o) || q.o.length !== 3 || !(q.a >= 0 && q.a <= 2)) P(`quiz ${i} needs q, 3 options o and a in 0-2`); });
  if (!Array.isArray(st.g) || st.g.length < 2) P("g needs 2-4 grammar points");
  (st.g || []).forEach((g, gi) => {
    if (!g.t || !g.x) P(`grammar ${gi} needs t and x`);
    for (const i of g.at || []) {
      if (!st.s[i]) { P(`grammar ${gi}: sentence index ${i} out of range`); continue; }
      const toks = (st.s[i][0].match(/[\p{L}-]+/gu) || []).map(t => t.toLowerCase());
      if (!(g.hl || []).some(h => toks.includes(h))) P(`grammar ${gi} "${g.t}": sentence ${i} contains none of its hl forms`);
    }
    if (!Array.isArray(g.ex) || g.ex.length < 1) P(`grammar ${gi} needs examples ex`);
  });
  const svg = String(st.svg || "");
  if (!/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 800 450"/.test(svg)) P('svg must start with <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450"');
  if (/<script|<image|<text|<foreignObject|\son\w+=|href\s*=|url\(\s*['"]?(?!#)/i.test(svg)) P("svg contains forbidden content (script, image, text, event handler, link or external url)");
  if (svg.length > 12000) P("svg is longer than 12000 characters");
  add.push(st);
}
if (problems.length) { console.error("NOT ADDED. Fix these problems:\n- " + problems.join("\n- ")); process.exit(1); }
for (const st of add) {
  const { svg, ...rest } = st;
  fs.writeFileSync(path.join(dir, st.id + ".svg"), svg);
  fs.writeFileSync(path.join(dir, st.id + ".json"), JSON.stringify({ ...rest, src: "weekly" }));
  index.push({ id: st.id, level: st.level, title: st.title, topic: st.topic, min: st.min, added: st.added, gt: st.g.map(g => g.t) });
}
index.sort((a, b) => b.added.localeCompare(a.added) || a.id.localeCompare(b.id));
fs.writeFileSync(idxPath, JSON.stringify(index, null, 1) + "\n");
console.log(`Added ${add.length} stor${add.length === 1 ? "y" : "ies"}: ${add.map(s => s.id).join(", ")}. Library now has ${index.length} site stories.`);
