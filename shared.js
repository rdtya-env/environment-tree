// Used by index.html and admin.html

// Escapes every interpolated value automatically, so tree data can never inject HTML.
// Use raw(...) or each(...) only for markup you built yourself.
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const raw = s => ({ raw: s });
const html = (s, ...v) => s.reduce((a, x, i) => a + x + (i < v.length ? (v[i]?.raw !== undefined ? v[i].raw : esc(v[i])) : ''), '');
const each = (arr, f) => raw(arr.map(f).join(''));

// Carbon estimate (all steps are shown to visitors in the page):
// above-ground biomass (kg) = 0.0673 * (wood density g/cm3 * DBH cm^2 * height m)^0.976   [Chave et al. 2014]
// total biomass = above-ground * 1.26 (roots, approx. IPCC)  ->  carbon = 47% of biomass  ->  CO2e = carbon * 44/12
function estimateCarbon(t) {
  const d = parseFloat(t.dbhCm), h = parseFloat(t.heightM), rho = parseFloat(t.woodDensity) || 0.6;
  if (!(d > 0 && h > 0)) return null;
  const agb = 0.0673 * Math.pow(rho * d * d * h, 0.976), biomass = agb * 1.26, carbon = biomass * 0.47;
  return { agb, biomass, carbon, co2: carbon * 44 / 12 };
}

const fmtKg = n => n >= 1000
  ? (n / 1000).toLocaleString('id-ID', { maximumFractionDigits: 2 }) + ' ton'
  : n.toLocaleString('id-ID', { maximumFractionDigits: 0 }) + ' kg';
