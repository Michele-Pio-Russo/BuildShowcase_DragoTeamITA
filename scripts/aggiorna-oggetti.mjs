// Aggiorna le statistiche di base di Warframe e armi (per il compositore delle mod): node scripts/aggiorna-oggetti.mjs
import { writeFileSync } from 'node:fs';
import { fetchItems, inBatches } from './comune.mjs';

const round = (n) => Math.round((n ?? 0) * 1000) / 1000;
const sources = ['Warframes', 'Primary', 'Secondary', 'Melee', 'SentinelWeapons', 'Arch-Gun', 'Arch-Melee', 'Misc'];
const [warframes, ...weapons] = await Promise.all(sources.map((f) => fetchItems(`${f}.json`)));

// Il catalogo dà i valori al grado 0; quelli al 30 sono nella pagina di ogni Warframe sulla wiki.
const frames = warframes.filter((w) => w.type === 'Warframe' && w.health > 0);
const guessed = [];
const frameRows = [];
await inBatches(frames, async (w) => {
  const text = await fetch(w.wikiaUrl ?? `https://wiki.warframe.com/w/${encodeURIComponent(w.name)}`)
    .then((r) => (r.ok ? r.text() : ''))
    .then((t) => t.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' '));
  const at30 = (label, base, bonus) => {
    const m = text.match(new RegExp(`${label} ([\\d,]+) \\( ?([\\d,]+) at Rank 30`));
    if (m && Number(m[1].replace(/,/g, '')) === base) return Number(m[2].replace(/,/g, ''));
    guessed.push(`${w.name} (${label})`);
    return base > 0 ? base + bonus : 0;
  };
  frameRows.push({
    name: w.name,
    health: at30('Health', w.health, 100),
    shield: at30('Shields', w.shield, 100),
    armor: w.armor,
    energy: at30('Energy', w.power, 50),
    sprint: round(w.sprintSpeed),
  });
});

const weaponRows = new Map();
for (const w of weapons.flat()) {
  const damage = Object.fromEntries(
    Object.entries(w.damage ?? {}).filter(([k, v]) => k !== 'total' && v >= 0.05).map(([k, v]) => [k, round(v)])
  );
  if (!(w.totalDamage > 0) || Object.keys(damage).length === 0) continue;
  // In Misc servono solo le armi Exalted.
  if (w.category === 'Misc' && !w.uniqueName.startsWith('/Lotus/Powersuits/')) continue;
  if (weaponRows.has(w.name)) continue;
  const melee = w.productCategory === 'Melee' || /Melee/.test(w.type ?? '') || w.range > 0;
  weaponRows.set(w.name, {
    name: w.name,
    damage,
    critChance: round(w.criticalChance),
    critDamage: round(w.criticalMultiplier),
    status: round(w.procChance),
    fireRate: round(w.fireRate),
    ...(melee
      ? { melee: true, ...(w.range > 0 ? { reach: round(w.range) } : {}) }
      : { multishot: round(w.multishot ?? 1), magazine: w.magazineSize ?? 0, reload: round(w.reloadTime) }),
    ...(w.type === 'Bow' ? { bow: true } : {}),
    ...(w.maxLevelCap ? { maxLevel: w.maxLevelCap } : {}),
  });
}

const byName = (a, b) => a.name.localeCompare(b.name, 'en');
const lines = (rows) => '[\n' + rows.sort(byName).map((r) => JSON.stringify(r)).join(',\n') + '\n]';
writeFileSync('src/lib/equipment.json', `{"warframes":${lines(frameRows)},\n"weapons":${lines([...weaponRows.values()])}}\n`);
console.log(`${frameRows.length} Warframe, ${weaponRows.size} armi. Grado 30 stimato: ${guessed.join(', ') || 'nessuno'}`);
