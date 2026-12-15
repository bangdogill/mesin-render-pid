// core_compat/gait_ik.js
// Pure math (no THREE): 2-bone leg IK + procedural gait with foot planting.
// Convention (sama dengan rig_builder): karakter menghadap +z, y ke atas.
//   hip.rotation.x  positif = paha ayun ke BELAKANG
//   knee.rotation.x positif = lutut menekuk (betis ke belakang)
//   foot pitch positif = ujung kaki turun (tumit naik)

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const smoother = (x) => { x = clamp(x, 0, 1); return x * x * x * (x * (x * 6 - 15) + 10); };
const lerp = (a, b, k) => a + (b - a) * k;

export const LEG0 = { thigh: 0.39, shin: 0.37, ankleH: 0.08, hipDrop: 0.08 };

// Boot nominal (kotak 0.155 x 0.10 x 0.26, pusat (0,-0.03,0.045) di frame foot). rig_v3 memakai vertex mesh sebenarnya
// (termasuk jitter) lewat footRise(); BOOT hanya fallback/dokumentasi.
export const BOOT = { w: 0.155, h: 0.10, d: 0.26, cy: -0.03, cz: 0.045 };
export const bootCorners = (b = BOOT) => {
  const pts = [];
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) pts.push({ x: sx * b.w / 2, y: b.cy + sy * b.h / 2, z: b.cz + sz * b.d / 2 });
  return pts;
};

/**
 * Tinggi ankle di atas lantai agar titik TERENDAH boot tepat menyentuh lantai.
 * pts = vertex boot di frame foot (x lateral, y atas, z maju); pitch (+ = ujung kaki turun) lalu roll (rotasi z pelvis).
 * Urutan rotasi sama dengan hierarki Euler XYZ three.js: titik diputar pitch (x) dahulu, lalu roll (z).
 */
export function footRise(pts, pitch, roll = 0) {
  const cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll);
  let m = -Infinity;
  for (const p of pts) { const y = (p.y * cp - p.z * sp) * cr + p.x * sr; if (-y > m) m = -y; }
  return m;
}
const NOMINAL_PTS = bootCorners();

/** Ankle target relatif ke hip (tz maju, ty naik; ty biasanya negatif) -> sudut hip & lutut. */
export function solveLegIK(tz, ty, L1 = LEG0.thigh, L2 = LEG0.shin) {
  const D = Math.hypot(tz, ty);
  const Dc = clamp(D, Math.abs(L1 - L2) + 0.02, (L1 + L2) * 0.999);
  const cosG = (L1 * L1 + L2 * L2 - Dc * Dc) / (2 * L1 * L2);
  const knee = Math.PI - Math.acos(clamp(cosG, -1, 1));
  const cosB = (L1 * L1 + Dc * Dc - L2 * L2) / (2 * L1 * Dc);
  const beta = Math.acos(clamp(cosB, -1, 1));
  const phi = Math.atan2(-tz, -ty);
  return { hip: phi - beta, knee, reach: D };
}

/** Forward kinematics (untuk verifikasi): posisi ankle relatif hip. */
export function legFK(hip, knee, L1 = LEG0.thigh, L2 = LEG0.shin) {
  return {
    z: -L1 * Math.sin(hip) - L2 * Math.sin(hip + knee),
    y: -L1 * Math.cos(hip) - L2 * Math.cos(hip + knee),
  };
}

// T = detik per siklus penuh (2 langkah), stride = jarak kaki tumpu bergeser relatif badan,
// duty = porsi siklus kaki menapak, dmaxFrac = jangkauan maks kaki tumpu (fraksi panjang kaki).
export const GAITS = {
  walk:  { T: 1.00, stride: 0.60, duty: 0.62, lift: 0.09, dmaxFrac: 0.987, armSwing: 0.42, yaw: 0.07, roll: 0.025, lean: 0.06, elbow: 0.30 },
  brisk: { T: 0.82, stride: 0.74, duty: 0.56, lift: 0.12, dmaxFrac: 0.975, armSwing: 0.55, yaw: 0.09, roll: 0.03,  lean: 0.09, elbow: 0.45 },
  run:   { T: 0.62, stride: 0.95, duty: 0.36, lift: 0.20, dmaxFrac: 0.91,  armSwing: 0.85, yaw: 0.12, roll: 0.03,  lean: 0.20, elbow: 1.35 },
  elder: { T: 1.30, stride: 0.42, duty: 0.66, lift: 0.05, dmaxFrac: 0.95,  armSwing: 0.18, yaw: 0.04, roll: 0.035, lean: 0.12, elbow: 0.22 },
  carry: { T: 1.05, stride: 0.50, duty: 0.64, lift: 0.07, dmaxFrac: 0.97,  armSwing: 0.0,  yaw: 0.04, roll: 0.03,  lean: -0.04, elbow: 0.0 },
};

/** Skala gait terhadap panjang kaki (karakter anak / tinggi). */
export function scaleGait(g, legLen) {
  const k = legLen / (LEG0.thigh + LEG0.shin);
  return { ...g, stride: g.stride * k, lift: g.lift * k, T: g.T * Math.sqrt(k) };
}

/** Kecepatan root (m/s) agar kaki tumpu tidak menggeser (foot lock). */
export const gaitSpeed = (g) => g.stride / (g.duty * g.T);

// ---- Foot-lock telapak (v2.9) ----
// Ankle yang bergerak linear saja tidak cukup: saat telapak berputar (heel-strike -> flat -> toe-off),
// titik kontak boot bergeser relatif ankle, jadi telapak terlihat meluncur di tanah.
// Perbaikannya: selama stance, titik kontak material (tumit saat heel-strike, ujung kaki saat toe-off)
// dipin di dunia. Koreksi z ankle = off(pitch_awal_fase) - off(pitch), dengan off = offset z titik
// kontak relatif ankle sesudah rotasi pitch. Saat flat koreksi konstan, jadi seluruh telapak diam.
// Geometri telapak nominal dari BOOT; jitter vertex (±mm) tidak ikut, sisanya di bawah ambang visual.
const SOLE_Y = BOOT.cy - BOOT.h / 2;          // -0.08
const HEEL_Z = BOOT.cz - BOOT.d / 2;          // -0.085
const TOE_Z = BOOT.cz + BOOT.d / 2;           //  0.175
const soleOff = (localZ, pitch) => SOLE_Y * Math.sin(pitch) + localZ * Math.cos(pitch);
const HEEL_CORR_END = soleOff(HEEL_Z, -0.25) - soleOff(HEEL_Z, 0);       // koreksi sesudah heel-strike
const TOE_CORR_END = HEEL_CORR_END + soleOff(TOE_Z, 0) - soleOff(TOE_Z, 0.5); // koreksi total di toe-off

function stanceCorr(u, pitch) {
  if (u < 0.15) return soleOff(HEEL_Z, -0.25) - soleOff(HEEL_Z, pitch);
  if (u > 0.65) return HEEL_CORR_END + soleOff(TOE_Z, 0) - soleOff(TOE_Z, pitch);
  return HEEL_CORR_END;
}

function legState(g, p) {
  const s = g.stride;
  let z, y, pitch, stance;
  if (p < g.duty) {
    const u = p / g.duty;
    stance = true;
    y = 0;
    if (u < 0.15) pitch = -0.25 * (1 - smooth(u / 0.15));
    else if (u > 0.65) pitch = 0.5 * smooth((u - 0.65) / 0.35);
    else pitch = 0;
    z = s / 2 - s * u + stanceCorr(u, pitch);
  } else {
    const w = (p - g.duty) / (1 - g.duty);
    stance = false;
    // Hermite: kecepatan ujung ayunan dicocokkan dengan fase tumpu (-v), sehingga telapak
    // mendarat dengan kecepatan tanah ~0 dan tidak "mengerem" mendadak.
    // Titik awal ayunan = posisi ankle akhir stance (sudah termasuk koreksi foot-lock).
    const z0 = -s / 2 + TOE_CORR_END;
    const m = -(g.landMatch ?? 0.8) * s * (1 - g.duty) / g.duty;
    const w2 = w * w, w3 = w2 * w;
    z = (2 * w3 - 3 * w2 + 1) * z0 + (w3 - 2 * w2 + w) * m + (-2 * w3 + 3 * w2) * (s / 2) + (w3 - w2) * m;
    y = g.lift * Math.sin(Math.PI * Math.pow(w, 0.85));
    pitch = lerp(0.5, -0.25, smooth(w / 0.8));
  }
  // y = tinggi titik terendah BOOT di atas lantai (0 saat menapak). Kenaikan ankle akibat pitch dihitung
  // oleh footRise() dari bentuk boot, bukan konstanta tebakan.
  return { z, y, pitch, stance };
}

function softMin(vals, k = 40) {
  let sum = 0;
  for (const v of vals) sum += Math.exp(-k * v);
  return -Math.log(sum) / k;
}

/**
 * Sampel gait deterministik pada waktu `time` (detik).
 * Tinggi pinggul H dipilih dari batas jangkauan KEDUA kaki (soft-min), sehingga
 * kaki selalu terjangkau, tidak menembus lantai, dan fase melayang saat lari muncul sendiri.
 * leg.rise(side, pitch) -> tinggi ankle agar titik terendah boot menyentuh lantai (lihat footRise).
 */
export function gaitSample(g, leg, time) {
  const L = leg.thigh + leg.shin;
  const dmax = g.dmaxFrac * L;
  const p = (((time / g.T) % 1) + 1) % 1;
  const left = legState(g, p);
  const right = legState(g, (p + 0.5) % 1);
  const rise = leg.rise || ((side, pitch) => footRise(NOMINAL_PTS, pitch));
  const cons = (st, side) => rise(side, st.pitch) + st.y + Math.sqrt(Math.max(0.0001, dmax * dmax - st.z * st.z));
  const H = softMin([cons(left, 'L'), cons(right, 'R')]);
  return { p, H, L: left, R: right, speed: gaitSpeed(g) };
}

// ---- Tangga (v2.10) ----
// Geometri tangga di dunia (meter): anak tangga k (k >= 1) setinggi k*rise, membentang z dari (k-1)*run sampai k*run
// (riser pertama di z = 0). Lantai (k = 0) untuk z < 0. Satu siklus (T detik) = 2 anak tangga: kiri menapak tangga ganjil,
// kanan tangga genap, tiap kaki naik 2 anak tangga per siklus. Root bergerak sepanjang bidang miring (lihat stairRoot di rig).
// clear = ketinggian ekstra telapak di atas ujung anak tangga saat melangkah (m dunia).
export const STAIRS = { rise: 0.17, run: 0.28, T: 1.10, duty: 0.55, clear: 0.05 };

/** Tinggi permukaan tangga (m dunia) di posisi z dunia: dasar pengukuran "tidak tembus pijakan" di tes. */
export const stairHeightAt = (z, S = STAIRS) => (z <= 0 ? 0 : Math.ceil(z / S.run - 1e-9) * S.rise);

/**
 * Keadaan satu kaki pada waktu t. S dalam satuan RAW rig {r, d, T, duty, clr}. phase 0 = kiri, 0.5 = kanan.
 * Mengembalikan pusat telapak zc (z), tinggi titik terendah boot h (keduanya koordinat dunia-ramp), pitch, stance.
 * Saat tumpu telapak rata (pitch 0) dan diam di tengah anak tangga; ayunan berkecepatan nol di kedua ujung (tanpa meluncur).
 */
export function stairFoot(S, phase, t) {
  const u = t / S.T - phase, n = Math.floor(u), p = u - n;
  const k = 2 * n + (phase ? 2 : 1);
  const zc = (k - 0.5) * S.d, h = k * S.r;
  if (p < S.duty) return { zc, h, pitch: 0, stance: true };
  const w = (p - S.duty) / (1 - S.duty);
  const sz = smoother((w - 0.12) / 0.88);                  // maju baru sesudah telapak terangkat
  const sy = smoother(Math.pow(w, 0.4));                   // naik lebih dulu (melewati ujung anak tangga)
  return { zc: zc + 2 * S.d * sz, h: h + 2 * S.r * sy + S.clr * Math.sin(Math.PI * w), pitch: -0.22 * Math.sin(Math.PI * w), stance: false };
}
