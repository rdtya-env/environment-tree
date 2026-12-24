// Used by index.html and admin.html

// Escapes every interpolated value automatically, so tree data can never inject HTML.
// Use raw(...) or each(...) only for markup the application built itself.
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const raw = s => ({ raw: s });
const html = (s, ...v) => s.reduce((a, x, i) => a + x + (i < v.length ? (v[i]?.raw !== undefined ? v[i].raw : esc(v[i])) : ''), '');
const each = (arr, f) => raw(arr.map(f).join(''));

// Strict number reader: '', null, undefined and non-numeric text are "missing" (null).
// A real 0 stays 0, so "missing" and "zero" can never be confused.
const num = v => { if (v === '' || v == null) return null; const n = Number(v); return Number.isFinite(n) ? n : null; };

/* ---------- Carbon estimate (a model-based estimate, never a direct measurement) ----------
   1. Above-ground biomass (kg) = 0.0673 * (wood density [g/cm3] * DBH [cm]^2 * height [m]) ^ 0.976
      Chave et al. (2014), pantropical model without the environmental term. Global Change Biology 20(10): 3177-3190.
   2. Total biomass = above-ground * ROOT_FACTOR. 1.26 means roots add 26%. This is a general assumption for
      tropical forest, not calibrated for this species or site.
   3. Carbon = 47% of dry biomass (IPCC 2006 default carbon fraction).
   4. CO2e = carbon * 44/12 (molecular-weight ratio of CO2 to C).
   Wood density: if the record has none, 0.6 g/cm3 is used AND the result is flagged assumedRho = true
   so the interface can say so. A density that is present but outside 0.1 to 1.2 is rejected, not replaced.   */
const ROOT_FACTOR = 1.26, CARBON_FRACTION = 0.47, DEFAULT_RHO = 0.6;

// Returns '' when the record can be calculated, otherwise a plain-language reason.
function carbonIssue(t) {
  const d = num(t.dbhCm), h = num(t.heightM), r = num(t.woodDensity);
  if (h === null) return 'Estimasi karbon belum tersedia: tinggi pohon belum dicatat.';
  if (d === null) return 'Estimasi karbon belum tersedia: diameter batang (DBH) belum dicatat.';
  if (!(h > 0 && h <= 150)) return 'Estimasi karbon tidak dihitung: tinggi pohon di luar rentang wajar (di atas 0 sampai 150 m).';
  if (!(d > 0 && d <= 500)) return 'Estimasi karbon tidak dihitung: diameter batang di luar rentang wajar (di atas 0 sampai 500 cm).';
  if (r !== null && !(r >= 0.1 && r <= 1.2)) return 'Estimasi karbon tidak dihitung: massa jenis kayu di luar rentang wajar (0,1 sampai 1,2 g/cm³).';
  return '';
}

function estimateCarbon(t) {
  if (carbonIssue(t)) return null;
  const d = num(t.dbhCm), h = num(t.heightM), r = num(t.woodDensity), rho = r ?? DEFAULT_RHO;
  const agb = 0.0673 * Math.pow(rho * d * d * h, 0.976), biomass = agb * ROOT_FACTOR, carbon = biomass * CARBON_FRACTION;
  return { agb, biomass, carbon, co2: carbon * 44 / 12, rho, assumedRho: r === null };
}

// Exact-looking formatter (kept for the admin preview).
const fmtKg = n => n >= 1000
  ? (n / 1000).toLocaleString('id-ID', { maximumFractionDigits: 2 }) + ' ton'
  : n.toLocaleString('id-ID', { maximumFractionDigits: 0 }) + ' kg';

// Estimate formatter: 2 significant figures with an approximate sign, so a model result is not shown as precise.
const fmtEst = n => {
  if (!(n > 0)) return '0 kg';
  const p = Math.pow(10, Math.floor(Math.log10(n)) - 1);
  return '≈ ' + fmtKg(Math.round(n / p) * p);
};
