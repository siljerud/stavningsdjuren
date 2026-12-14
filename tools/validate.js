// Validerar orddatan: node tools/validate.js
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ctx = { window: {} };
vm.createContext(ctx);
const dir = path.join(__dirname, '..', 'words');
for (let i = 1; i <= 10; i++) {
  const f = path.join(dir, `level${String(i).padStart(2, "0")}.js`); if (!fs.existsSync(f)) continue;
  vm.runInContext(fs.readFileSync(f, 'utf8'), ctx, { filename: f });
}
const RULES = ['sj', 'tj', 'j', 'ng', 'dbl', 'ck', 'x', 'lan', 'tyst', 'sam', 'å', 'ä', 'c'];
const levels = ctx.window.WORD_LEVELS;
const seen = new Map();
let errors = 0, total = 0;
const ruleCount = {};
function err(msg) { errors++; console.log('FEL: ' + msg); }

for (let lvl = 1; lvl <= 10; lvl++) {
  const lines = (levels[lvl] || '').split('\n').map(l => l.trim()).filter(Boolean);
  if (lines.length !== 100) err(`nivå ${lvl} har ${lines.length} ord (ska vara 100)`);
  for (const line of lines) {
    total++;
    const p = line.split('|');
    if (p.length !== 5) { err(`nivå ${lvl}: fel antal fält: ${line}`); continue; }
    const [w, s, d1, d2, r] = p;
    if (seen.has(w)) err(`dubblett "${w}" (nivå ${seen.get(w)} och ${lvl})`);
    seen.set(w, lvl);
    if ((s.match(/___/g) || []).length !== 1) err(`"${w}": meningen ska ha exakt en ___`);
    if (s.startsWith('___') && w[0] !== w[0].toUpperCase()) {
      // tillåtet för "tack" osv. men varna
      console.log(`varning: "${w}" står först i meningen`);
    }
    if (d1 === w || d2 === w || d1 === d2) err(`"${w}": felstavningar måste skilja sig: ${d1}, ${d2}`);
    if (!RULES.includes(r)) err(`"${w}": okänd regel "${r}"`);
    ruleCount[r] = (ruleCount[r] || 0) + 1;
  }
}
console.log(`\nTotalt ${total} ord, ${seen.size} unika. Regler:`, ruleCount);
console.log(errors ? `${errors} fel.` : 'Allt OK!');
process.exit(errors ? 1 : 0);
