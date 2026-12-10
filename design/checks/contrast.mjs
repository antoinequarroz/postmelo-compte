// Contrast check of the suite's tokens: node checks/contrast.mjs (pnpm check in design/).
// Reads the hub's real globals.css and design/src/accents.ts, fails if a text colour is under 4.5:1.
import { readFileSync } from "node:fs";

const css = readFileSync(process.env.GLOBALS_CSS ?? new URL("../../src/app/globals.css", import.meta.url), "utf8");

function block(selector) {
  const start = css.indexOf(selector);
  if (start < 0) throw new Error(`Bloc introuvable dans globals.css : ${selector}`);
  const body = css.slice(css.indexOf("{", start) + 1, css.indexOf("}", start));
  return Object.fromEntries([...body.matchAll(/--([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
}

const parse = (c) => {
  if (c.startsWith("#")) {
    const n = parseInt(c.slice(1, 7), 16);
    return [n >> 16, (n >> 8) & 255, n & 255, 1];
  }
  const m = c.match(/[\d.]+/g).map(Number);
  return [m[0], m[1], m[2], m[3] ?? 1];
};
const over = (t, b) => [0, 1, 2].map((i) => t[i] * t[3] + b[i] * (1 - t[3]));
const lum = (rgb) => {
  const f = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(rgb[0]) + 0.7152 * f(rgb[1]) + 0.0722 * f(rgb[2]);
};
const ratio = (fg, bg) => {
  const b = parse(bg);
  const [l1, l2] = [lum(over(parse(fg), b)), lum(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
};

const light = block(":root {");
const dark = { ...light, ...block(':root[data-theme="dark"] {') };

let failures = 0;
const rows = [];
function check(label, fg, bg, min = 4.5, strict = true) {
  const r = ratio(fg, bg);
  const ok = r >= min;
  if (!ok && strict) failures++;
  rows.push(`${ok ? "ok  " : strict ? "FAIL" : "warn"}  ${r.toFixed(2).padStart(5)}:1  ${label}  (${fg} sur ${bg})`);
}

for (const [mode, t] of [["jour", light], ["nuit", dark]]) {
  for (const ink of ["ink", "ink-2", "ink-3"]) {
    check(`${mode} --${ink} sur --surface`, t[ink], t.surface);
    check(`${mode} --${ink} sur --bg`, t[ink], t.bg);
  }
  check(`${mode} --accent-ink sur --accent (bouton)`, t["accent-ink"], t.accent);
  check(`${mode} --accent sur --surface (texte)`, t.accent, t.surface);
  // State colours as text: reported, not yet blocking (the charter gives them light variants at night).
  for (const s of ["ok", "warn", "danger"]) check(`${mode} --${s} sur --surface`, t[s], t.surface, 4.5, false);
}

// Every app's accent, on the charter's card surfaces.
const { ACCENTS } = await import("../src/accents.ts");
for (const a of ACCENTS) {
  for (const [mode, m, surface] of [["jour", a.day, light.surface], ["nuit", a.night, dark.surface]]) {
    check(`${a.name} ${mode} bouton`, m.ink, m.accent);
    check(`${a.name} ${mode} texte`, m.text ?? m.accent, surface);
  }
}

console.log(rows.join("\n"));
console.log(failures ? `\n${failures} contraste(s) sous 4.5:1.` : "\nTous les contrastes bloquants passent.");
process.exit(failures ? 1 : 0);
