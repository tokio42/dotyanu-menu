// Подбор меню: чистая логика без интерфейса, её же гоняют тесты.
import { P } from './data/products.js';
import { R } from './data/recipes.js';

export const MEAL_SHARE = { B: 0.25, L: 0.35, D: 0.3, S: 0.1 };
export const CHILD = 0.6;
const all = Object.values(R);

const DIET = {
  any: () => true, home: () => true, med: () => true, small: () => true, protein: () => true,
  veg: r => !r.has.has('meat') && !r.has.has('fish') && !r.has.has('seafood'),
  vegan: r => !r.has.has('animal') && !r.has.has('honey'),
  lent: r => !r.has.has('animal'),
  pesc: r => !r.has.has('meat'),
  keto: r => r.nut.c <= 16 && r.nut.c * 4 / r.nut.kcal < 0.2,
};
export function fits(r, cfg) {
  if (r.eq.length && !r.eq.some(set => set.every(e => cfg.kitchen.includes(e)))) return false;
  if (!DIET[cfg.diet](r)) return false;
  if (cfg.allergies.some(a => r.has.has(a))) return false;
  if (cfg.dislikes.some(d => r.has.has(d) || r.tags.has(d))) return false;
  return !cfg.hidden?.includes(r.id);
}
export const candidates = (cfg, meal) => all.filter(r => r.meals.includes(meal) && fits(r, cfg));
export const slotsOf = cfg => cfg.days.flatMap(d => ['B', 'L', 'D', 'S'].filter(m => cfg.meals.includes(m)).map(m => ({ d, m })));
export const portions = cfg => cfg.adults + cfg.kids * CHILD;

/** Множитель взрослой порции для приёма пищи. */
export function factor(r, meal, cfg) {
  if (cfg.kcal) return Math.round(Math.min(1.5, Math.max(0.6, cfg.kcal * MEAL_SHARE[meal] / r.nut.kcal)) * 20) / 20;
  return cfg.diet === 'small' ? 0.9 : 1.25;
}
/** Сколько взрослых базовых порций готовим. Дети от цели по калориям не зависят. */
export const batch = (r, meal, cfg) => cfg.adults * factor(r, meal, cfg) + cfg.kids * CHILD;

export function needs(plan, cfg) {
  const n = {};
  for (const s of plan) { const r = R[s.r], b = batch(r, s.m, cfg); for (const [k, a] of r.ing) n[k] = (n[k] || 0) + a * b; }
  return n;
}
/** Своя цена хранится за базовую упаковку, у магазина упаковка может быть другой. */
export const packPrice = (k, prices) => prices?.[k] != null ? prices[k] * P[k].pack / P[k].base : P[k].price;
export const packs = (k, need) => Math.ceil(need / P[k].pack - 1e-6);

/** Чек в магазине: целые пачки, без того, что уже есть дома. */
export function basket(plan, cfg, prices) {
  const n = needs(plan, cfg), items = [], home = []; let total = 0;
  for (const k in n) {
    if (cfg.pantry.includes(k)) { home.push({ k, need: n[k] }); continue; }
    const q = packs(k, n[k]), cost = q * packPrice(k, prices);
    total += cost; items.push({ k, need: n[k], q, buy: q * P[k].pack, cost });
  }
  return { items, home, total };
}

export function liking(r, meal, cfg) {
  let s = 0;
  for (const v of cfg.styles) s += (v === 'quick' ? r.time <= 20 : r.tags.has(v)) ? 2 : 0;
  if (cfg.styles.length > 1) s /= Math.sqrt(cfg.styles.length);
  if (cfg.diet === 'home' && r.tags.has('home')) s += 3;
  if (cfg.diet === 'med' && r.tags.has('med')) s += 4;
  if (cfg.diet === 'protein') s += Math.min(6, r.nut.p / (meal === 'S' ? 3 : 6));
  if (cfg.fav?.includes(r.id)) s += 2;
  if (cfg.kcal) s -= Math.abs(r.nut.kcal * factor(r, meal, cfg) - cfg.kcal * MEAL_SHARE[meal]) / 40;
  return s;
}
export function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* Для скорости считаем в массивах: у каждого товара номер, у рецепта список номеров и количеств. */
const KEYS = Object.keys(P), NO = Object.fromEntries(KEYS.map((k, i) => [k, i]));
for (const r of all) { const m = new Map(); for (const [k, a] of r.ing) m.set(NO[k], (m.get(NO[k]) || 0) + a); r.ix = Int16Array.from(m.keys()); r.am = Float64Array.from(m.values()); }
const REP = [0, 0, 5, 9, 14];

/** thrift: насколько цена важнее вкуса. 1 — обычный режим, 6 — «денег нет, но мы держимся». */
export function build(cfg, { budget = Infinity, thrift = 1, seed = 1, prices, restarts = 3, start } = {}) {
  const slots = slotsOf(cfg); if (!slots.length) return null;
  const pool = {}; for (const m of cfg.meals) { pool[m] = candidates(cfg, m); if (!pool[m].length) return null; }
  const rand = rng(seed), norm = Math.max(0.6, portions(cfg)) * 10;
  const noise = {}; for (const r of all) noise[r.id] = rand() * 1.5;
  const roomy = cfg.styles.includes('batch') ? 0.5 : 1;
  const price = Float64Array.from(KEYS, k => cfg.pantry.includes(k) ? 0 : packPrice(k, prices)), pack = Float64Array.from(KEYS, k => P[k].pack);
  // Кандидат на приём пищи: вкус и количества уже умножены на число порций.
  const cand = {}; for (const m of cfg.meals) cand[m] = pool[m].map(r => { const b = batch(r, m, cfg); return { id: r.id, ix: r.ix, am: r.am.map(a => a * b), like: liking(r, m, cfg) + noise[r.id] }; });
  const S = slots.map(s => cand[s.m]), n = slots.length;
  const costOf = (k, a) => a > 1e-6 ? Math.ceil(a / pack[k] - 1e-6) * price[k] : 0;
  const money = c => c / norm * thrift + (c > budget ? (c - budget) / norm * 8 + 1000 : 0);

  let best = null, bestV = Infinity;
  for (let t = 0; t < restarts; t++) {
    // Первый заход можно начать с готового дешёвого плана: тогда результат точно не выйдет за бюджет, если тот реален.
    const cur = t === 0 && start ? start.map((s, i) => S[i].find(c => c.id === s.r)) : S.map(L => L[Math.floor(rand() * L.length)]);
    if (cur.includes(undefined)) continue;
    const need = new Float64Array(KEYS.length), itemCost = new Float64Array(KEYS.length), cnt = {}; let cost = 0;
    const add = (c, sign) => { for (let j = 0; j < c.ix.length; j++) { const k = c.ix[j]; need[k] += c.am[j] * sign; const v = costOf(k, need[k]); cost += v - itemCost[k]; itemCost[k] = v; } cnt[c.id] = (cnt[c.id] || 0) + sign; };
    for (const c of cur) add(c, 1);
    // Цена, вкус и повторы, если поставить блюдо c в приём i (сам приём i сейчас пуст).
    const worth = (c, i) => {
      let x = cost; for (let j = 0; j < c.ix.length; j++) { const k = c.ix[j]; x += costOf(k, need[k] + c.am[j]) - itemCost[k]; }
      let v = money(x) - c.like + REP[Math.min((cnt[c.id] || 0) + 1, 4)] * roomy;
      const d = slots[i].d; for (let j = i - 1; j >= 0 && slots[j].d === d; j--) if (cur[j].id === c.id) v += 15;
      for (let j = i + 1; j < n && slots[j].d === d; j++) if (cur[j].id === c.id) v += 15;
      return v;
    };
    for (let pass = 0; pass < 8; pass++) {
      let moved = false;
      for (let i = 0; i < n; i++) {
        const old = cur[i]; add(old, -1);
        let pick = old, v = worth(old, i);
        for (const c of S[i]) { if (c === old) continue; const w = worth(c, i); if (w < v - 1e-6) { v = w; pick = c; moved = true; } }
        cur[i] = pick; add(pick, 1);
      }
      if (!moved) break;
    }
    let v = money(cost); const seen = {};
    cur.forEach((c, i) => { v += REP[Math.min(seen[c.id] = (seen[c.id] || 0) + 1, 4)] * roomy - c.like; for (let j = i - 1; j >= 0 && slots[j].d === slots[i].d; j--) if (cur[j].id === c.id) v += 15; });
    if (v < bestV) { bestV = v; best = cur.map(c => c.id); }
  }
  return best && slots.map((s, i) => ({ ...s, r: best[i] }));
}

/** Ориентиры для экрана бюджета. */
export function estimate(cfg, prices) {
  let lean = null, min = Infinity;
  for (let seed = 1; seed <= 6; seed++) {
    const p = build(cfg, { thrift: 25, seed, prices, restarts: 1 }); if (!p) return null;
    const t = basket(p, cfg, prices).total; if (t < min) { min = t; lean = p; }
  }
  const comfy = build(cfg, { thrift: 0.7, seed: 7, prices, restarts: 2 });
  return { lean, min, comfy: Math.max(min, basket(comfy, cfg, prices).total) };
}

/** Замены для одного приёма: сначала дешевле или вкуснее, без повторов недели. */
export function alternatives(plan, i, cfg, prices) {
  const now = basket(plan, cfg, prices).total, used = new Set(plan.map(s => s.r)), m = plan[i].m;
  return candidates(cfg, m).filter(r => r.id !== plan[i].r).map(r => {
    const p = plan.slice(); p[i] = { ...plan[i], r: r.id };
    const diff = basket(p, cfg, prices).total - now;
    return { r, diff, v: diff / (portions(cfg) * 10) - liking(r, m, cfg) + (used.has(r.id) ? 6 : 0) };
  }).sort((a, b) => a.v - b.v);
}

/** Суточная норма по Миффлину — Сан-Жеору. */
export function mifflin({ sex, age, h, w, act, goal }) {
  const bmr = 10 * w + 6.25 * h - 5 * age + (sex === 'm' ? 5 : -161);
  return Math.round(Math.min(3600, Math.max(1400, bmr * act * goal)) / 50) * 50;
}
export function qty(k, a) {
  const u = P[k].unit;
  if (u === 'pc') return `${(Math.round(a * 2) / 2 || 0.5).toString().replace('.', ',')} шт.`;
  const [s, b] = u === 'ml' ? ['мл', 'л'] : ['г', 'кг'];
  if (a >= 1000) return `${(Math.round(a / 10) / 100).toString().replace('.', ',')} ${b}`;
  return `${a < 20 ? Math.max(1, Math.round(a)) : Math.round(a / 5) * 5} ${s}`;
}
