import { P, CATS, PRICE_DATE } from './data/products.js';
import { R } from './data/recipes.js';
import * as E from './engine.js';

const tg = window.Telegram?.WebApp, inTg = !!tg?.initData;
const $ = s => document.querySelector(s), app = $('#app');
const DAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'], DAYF = ['Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота', 'Воскресенье'];
const MEAL = { B: 'Завтрак', L: 'Обед', D: 'Ужин', S: 'Перекус' };
const uah = n => Math.round(n).toLocaleString('ru-RU') + '\u00a0₴';
const plural = (n, a, b, c) => n % 10 === 1 && n % 100 !== 11 ? a : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? b : c;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const STORES = [['АТБ', '#1F5FA8'], ['Сільпо', '#E8772E'], ['Фора', '#3B8C4A'], ['Novus', '#2E7D5B'], ['Varus', '#D2452F'], ['Ашан', '#C2272D'], ['Metro', '#1E3E7B'], ['Еко маркет', '#5A9A3C'], ['Рукавичка', '#B8453A'], ['Близенько', '#D99A1C'], ['Рынок', '#7A5AA0'], ['Другой', '#7A6A5E']];
const DIETS = [['any', '🍽️', 'Без ограничений', 'ем всё'], ['veg', '🥦', 'Вегетарианское', 'без мяса и рыбы'], ['vegan', '🌱', 'Веганское', 'только растительное'], ['pesc', '🐟', 'С рыбой, без мяса', 'рыба и морепродукты'], ['keto', '🔥', 'Кето', 'мало углеводов'], ['protein', '💪', 'Больше белка', 'мышцы сами себя не построят'], ['small', '🥗', 'Порции поменьше', 'лёгкие блюда'], ['lent', '🌿', 'Постное', 'без животных продуктов'], ['med', '🫒', 'Средиземноморское', 'овощи, рыба, масло'], ['home', '🥘', 'Домашняя кухня', 'супы, каши, котлеты']];
const STYLES = [['quick', '⚡', 'Быстро и просто', 'до 20 минут'], ['one', '🍳', 'Одна посудина', 'минимум мытья'], ['batch', '🍱', 'Готовлю впрок', 'раз готовишь, два ешь'], ['kids', '👨‍👩‍👧', 'Любимое семьёй', 'дети едят без суда'], ['home', '🍲', 'Домашняя классика', 'сытно, как у мамы'], ['fresh', '🥒', 'Свежее и лёгкое', 'больше овощей'], ['fiber', '🌾', 'Больше клетчатки', 'крупы, бобовые'], ['out', '🥡', 'Как из доставки', 'только дешевле']];
const ALLERG = [['nuts', '🌰', 'Орехи'], ['peanut', '🥜', 'Арахис'], ['egg', '🥚', 'Яйца'], ['gluten', '🌾', 'Глютен'], ['soy', '🫘', 'Соя'], ['seafood', '🦐', 'Морепродукты'], ['fish', '🐟', 'Рыба'], ['sesame', '⚪', 'Кунжут'], ['milk', '🥛', 'Молоко']];
const DISL = [['beef', '🥩', 'Говядина'], ['pork', '🥓', 'Свинина'], ['poultry', '🍗', 'Курица'], ['turkey', '🦃', 'Индейка'], ['liver', '🍖', 'Печень'], ['fish', '🐟', 'Рыба'], ['salmon', '🍣', 'Лосось'], ['seafood', '🦐', 'Морепродукты'], ['mushroom', '🍄', 'Грибы'], ['spicy', '🌶️', 'Острое'], ['pepper', '🫑', 'Болгарский перец'], ['tomato', '🍅', 'Помидоры'], ['eggplant', '🍆', 'Баклажаны'], ['zucchini', '🥒', 'Кабачки'], ['pumpkin', '🎃', 'Тыква'], ['broccoli', '🥦', 'Брокколи'], ['avocado', '🥑', 'Авокадо'], ['onion', '🧅', 'Лук'], ['cilantro', '🌿', 'Кинза'], ['pickles', '🥒', 'Солёные огурцы'], ['olives', '🫒', 'Оливки'], ['beet', '🍠', 'Свёкла'], ['cabbage', '🥬', 'Капуста'], ['banana', '🍌', 'Бананы'], ['curd', '🍚', 'Творог'], ['raisins', '🍇', 'Изюм'], ['honey', '🍯', 'Мёд'], ['legume', '🫘', 'Бобовые'], ['tofu', '⬜', 'Тофу']]
  .filter(([id]) => id === 'spicy' || Object.values(R).some(r => r.has.has(id)));

const DEF = { step: 0, store: '', adults: 1, kids: 0, meals: ['B', 'L', 'D'], days: [], kitchen: ['stove'], diet: 'any', styles: [], kcal: 0, body: { sex: 'm', age: 30, h: 175, w: 75, act: 1.375, goal: 1 }, allergies: [], dislikes: [], pantry: ['oil', 'sugar'], budget: 0, hidden: [], fav: [] };
let cfg = structuredClone(DEF), plan = null, misc = { prices: {}, got: [], cooked: [] };
let view = 'step', est = null, open = 0, tab = 'ing', q = '', cat = 'all', swapAll = false, timer;

/* ---------- хранение: localStorage + облако Telegram ---------- */
const cloud = inTg && tg.isVersionAtLeast?.('6.9') ? tg.CloudStorage : null;
let saveT;
function save() {
  const d = { cfg, plan, misc, at: Date.now() };
  try { localStorage.setItem('dotyanu', JSON.stringify(d)); } catch { /* приватный режим */ }
  clearTimeout(saveT);
  if (cloud) saveT = setTimeout(() => { for (const k of ['cfg', 'plan', 'misc']) cloud.setItem(k, JSON.stringify(d[k])); cloud.setItem('at', String(d.at)); }, 700);
}
function take(d) {
  if (!d?.cfg) return;
  cfg = { ...structuredClone(DEF), ...d.cfg }; misc = { prices: {}, got: [], cooked: [], ...d.misc };
  plan = Array.isArray(d.plan) && d.plan.every(s => R[s.r]) ? d.plan : null;
}
async function load() {
  let loc = null; try { loc = JSON.parse(localStorage.getItem('dotyanu')); } catch { /* пусто */ }
  if (cloud) {
    const c = await new Promise(res => { const t = setTimeout(() => res(null), 2500); try { cloud.getItems(['cfg', 'plan', 'misc', 'at'], (e, v) => { clearTimeout(t); res(e ? null : v); }); } catch { clearTimeout(t); res(null); } });
    try { if (c?.cfg && +c.at > (loc?.at || 0)) loc = { cfg: JSON.parse(c.cfg), plan: JSON.parse(c.plan || 'null'), misc: JSON.parse(c.misc || '{}') }; } catch { /* битые данные */ }
  }
  take(loc);
}

/* ---------- мелочи ---------- */
const buzz = () => { try { tg?.HapticFeedback?.selectionChanged(); } catch { /* старый клиент */ } };
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('show'); clearTimeout(e.t); e.t = setTimeout(() => e.classList.remove('show'), 2400); }
const flip = (arr, v) => arr.includes(v) ? arr.filter(x => x !== v) : [...arr, v];
const on = b => b ? ' on' : '';
const att = (a, v, sel) => `data-a="${a}" data-v="${v}" aria-pressed="${!!sel}"`;
const opt = (a, [v, e, n, s], sel) => `<button class="opt tick${on(sel)}" ${att(a, v, sel)}><span class="e">${e}</span><b>${n}</b>${s ? `<small>${s}</small>` : ''}</button>`;
const hue = id => [...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
const bgOf = id => { const h = hue(id) % 110; return `linear-gradient(140deg,hsl(${h} 70% 86%),hsl(${h + 18} 58% 72%))`; };
const pic = r => `<span class="pic" style="background:${bgOf(r.id)}">${r.emoji}</span>`;
const fac = s => E.factor(R[s.r], s.m, cfg);
const kc = s => Math.round(R[s.r].nut.kcal * fac(s));

/* ---------- анкета ---------- */
const DEV = [['microwave', 'Микроволновка', 12, 22, 96], ['toaster', 'Тостер', 118, 22, 66], ['blender', 'Блендер', 194, 22, 62], ['grill', 'Гриль', 266, 22, 82], ['airfryer', 'Аэрогриль', 12, 124, 78], ['stove', 'Плита', 112, 124, 132], ['multi', 'Мультиварка', 258, 124, 90], ['oven', 'Духовка', 112, 218, 132]];
const ART = {
  microwave: '<rect x="17" y="34" width="86" height="50" rx="7" fill="#3A302B"/><rect x="24" y="41" width="54" height="36" rx="4" fill="#6B5D55"/><circle cx="91" cy="50" r="4" fill="#EADFCC"/><circle cx="91" cy="66" r="4" fill="#EADFCC"/>',
  toaster: '<rect x="133" y="38" width="14" height="22" rx="4" fill="#E0A86A"/><rect x="153" y="38" width="14" height="22" rx="4" fill="#E0A86A"/><rect x="124" y="52" width="54" height="32" rx="9" fill="#C9B9A2"/><circle cx="168" cy="68" r="4" fill="#3A302B"/>',
  blender: '<path d="M210 30h30l-4 34h-22z" fill="#F3B79B"/><rect x="208" y="26" width="34" height="6" rx="3" fill="#3A302B"/><rect x="209" y="64" width="32" height="20" rx="5" fill="#3A302B"/><circle cx="225" cy="74" r="4" fill="#F08A5D"/>',
  grill: '<rect x="274" y="50" width="66" height="12" rx="6" fill="#6B5D55"/><rect x="274" y="64" width="66" height="20" rx="6" fill="#3A302B"/><path d="M296 50v-7h22v7" stroke="#3A302B" stroke-width="5" fill="none"/>',
  airfryer: '<rect x="24" y="132" width="54" height="56" rx="17" fill="#3A302B"/><circle cx="51" cy="147" r="7" fill="#6B5D55"/><rect x="33" y="162" width="36" height="17" rx="5" fill="#6B5D55"/>',
  stove: '<rect x="118" y="166" width="120" height="22" rx="5" fill="#3A302B"/><circle cx="142" cy="177" r="6" fill="#C9B9A2"/><circle cx="178" cy="177" r="6" fill="#C9B9A2"/><circle cx="214" cy="177" r="6" fill="#C9B9A2"/><path d="M150 142h50v18a6 6 0 0 1-6 6h-38a6 6 0 0 1-6-6z" fill="#D9532F"/><rect x="140" y="146" width="70" height="6" rx="3" fill="#8E2A2A"/>',
  multi: '<rect x="270" y="142" width="66" height="46" rx="14" fill="#C9B9A2"/><rect x="266" y="138" width="74" height="10" rx="5" fill="#8C7B6B"/><rect x="296" y="131" width="14" height="8" rx="3" fill="#8C7B6B"/><rect x="288" y="160" width="30" height="15" rx="4" fill="#3A302B"/>',
  oven: '<rect x="120" y="226" width="116" height="58" rx="8" fill="#EADFCC"/><rect x="130" y="242" width="96" height="36" rx="5" fill="#3A302B"/><rect x="142" y="232" width="72" height="5" rx="2.5" fill="#8C7B6B"/>'
};
const kitchen = () => `<div class="kitchen"><svg viewBox="0 0 360 312" role="group" aria-label="Техника на кухне"><path d="M8 84h344M8 190h344" stroke="#D9C8AE" stroke-width="5" stroke-linecap="round"/><rect x="8" y="218" width="98" height="84" rx="8" fill="#F4E9D6"/><rect x="250" y="218" width="102" height="84" rx="8" fill="#F4E9D6"/>
${DEV.map(([id, n, x, y, w]) => { const s = cfg.kitchen.includes(id); return `<g class="dev${on(s)}" ${att('kitchen', id, s)} role="button" tabindex="0" aria-label="${n}"><rect class="hl" x="${x}" y="${y}" width="${w}" height="${id === 'oven' ? 86 : 84}" rx="12"/>${ART[id]}<text x="${x + w / 2}" y="${id === 'oven' ? 299 : y + 78}">${n}</text></g>`; }).join('')}</svg></div>`;

const poolSize = () => new Set(cfg.meals.flatMap(m => E.candidates(cfg, m).map(r => r.id))).size;
const empty = () => cfg.meals.filter(m => !E.candidates(cfg, m).length);
const poolHint = () => { const e = empty(); if (e.length) return `!Не осталось рецептов: ${e.map(m => MEAL[m].toLowerCase()).join(', ')}. Ослабь ограничения или добавь технику.`; const n = poolSize(); return `Подходит ${n} ${plural(n, 'рецепт', 'рецепта', 'рецептов')}`; };

const STEPS = [
  { t: 'Где ты покупаешь продукты?', s: `Название попадёт в список. Цены везде одни: средние по супермаркетам Украины, ${PRICE_DATE}. Любую можно поправить.`,
    b: () => `<div class="grid g3">${STORES.map(([n, c]) => `<button class="opt${on(cfg.store === n)}" ${att('store', n, cfg.store === n)}><span class="mark" style="background:${c}">${n[0]}</span><b>${n}</b></button>`).join('')}</div>`, ok: () => cfg.store, h: () => cfg.store ? '' : 'Выбери магазин' },
  { t: 'Кто будет есть?', s: 'Каждое блюдо сразу считаем на всех.',
    b: () => [['adults', '🧑', 'Взрослые', 'полные порции', 1], ['kids', '🧒', 'Дети', '60% взрослой порции', 0]].map(([k, e, n, s, min]) => `<div class="row"><span class="e">${e}</span><div class="t"><b>${n}</b><small>${s}</small></div><button class="step" data-a="cnt" data-v="${k}-" aria-label="Меньше: ${n}" ${cfg[k] <= min ? 'disabled' : ''}>−</button><span class="num">${cfg[k]}</span><button class="step" data-a="cnt" data-v="${k}+" aria-label="Больше: ${n}" ${cfg[k] >= 8 ? 'disabled' : ''}>+</button></div>`).join('') },
  { t: 'Какие приёмы пищи?', s: 'Отметь, что планировать на каждый день.',
    b: () => [['B', '🍳', 'быстро, пока не проснулся'], ['L', '🥗', 'можно взять с собой'], ['D', '🍲', 'главное блюдо дня'], ['S', '🍎', 'чтобы не дожить до доставки']].map(([m, e, s]) => `<button class="row${on(cfg.meals.includes(m))}" ${att('meals', m, cfg.meals.includes(m))}><span class="e">${e}</span><span class="t"><b>${MEAL[m]}</b><small>${s}</small></span><span class="box"></span></button>`).join(''), ok: () => cfg.meals.length, h: () => cfg.meals.length ? '' : 'Выбери хотя бы один приём' },
  { t: 'В какие дни готовишь?', s: 'Спланируем блюда только на эти дни.',
    b: () => `<div class="days">${DAYS.map((d, i) => `<button class="opt${on(cfg.days.includes(i))}" ${att('days', i, cfg.days.includes(i))} aria-label="${DAYF[i]}"><b>${d}</b><span class="box"></span></button>`).join('')}</div><button class="link" data-a="alldays">${cfg.days.length === 7 ? 'Снять все' : 'Вся неделя'}</button>`, ok: () => cfg.days.length, h: () => cfg.days.length ? `Планируем ${cfg.days.length} ${plural(cfg.days.length, 'день', 'дня', 'дней')}` : 'Выбери хотя бы один день' },
  { t: 'Что есть на кухне?', s: 'Нажми на технику. Предложим только то, что реально приготовить.', b: kitchen, ok: () => !empty().length, h: poolHint },
  { t: 'Как ты питаешься?', b: () => `<div class="grid g2">${DIETS.map(d => opt('diet', d, cfg.diet === d[0])).join('')}</div>`, ok: () => !empty().length, h: poolHint },
  { t: 'Что тебе ближе?', s: 'Можно несколько, можно ничего.', b: () => `<div class="grid g2">${STYLES.map(d => opt('styles', d, cfg.styles.includes(d[0]))).join('')}</div>` },
  { t: 'Считаешь калории?', b: kcalStep },
  { t: 'Есть аллергии?', s: 'Исключаем по составу. Следы аллергенов приложение не видит, при серьёзной аллергии читай этикетки.', b: () => `<div class="grid g2">${opt('noall', ['', '✅', 'Нет аллергий', 'ничего не исключаем'], !cfg.allergies.length)}${ALLERG.map(d => opt('allergies', [...d, cfg.allergies.includes(d[0]) ? 'исключено' : 'нажми, чтобы исключить'], cfg.allergies.includes(d[0]))).join('')}</div>`, ok: () => !empty().length, h: poolHint },
  { t: 'Что не любишь?', b: () => `<input class="search" type="search" placeholder="Найти продукт" aria-label="Найти продукт" value="${esc(q)}"><div class="chips" id="found">${dislList()}</div>`, ok: () => !empty().length, h: poolHint },
  { t: 'Что уже есть дома?', s: 'Это не попадёт в чек. Считаем, что запаса хватит на неделю.', b: () => `<input class="search" type="search" placeholder="Найти продукт" aria-label="Найти продукт" value="${esc(q)}"><div class="chips">${[['all', 'Всё'], ...Object.entries(CATS)].map(([k, n]) => `<button class="chip${on(cat === k)}" ${att('cat', k, cat === k)}>${n.split(' ')[0].replace(',', '')}</button>`).join('')}</div><div class="grid g4" id="found">${panList()}</div>`, h: () => { const n = cfg.pantry.map(k => P[k].name.toLowerCase()); return n.length ? 'Уже дома: ' + n.slice(0, 3).join(', ') + (n.length > 3 ? ` и ещё ${n.length - 3}` : '') : ''; } },
  { t: 'Твой бюджет на неделю', b: budgetStep, ok: () => est && cfg.budget > 0, cta: 'Собрать меню' },
];
const match = n => n.toLowerCase().replaceAll('ё', 'е').includes(q.trim().toLowerCase().replaceAll('ё', 'е'));
const none = '<p class="sub">Такого в рецептах нет. Уже хорошо.</p>';
const dislList = () => DISL.filter(d => match(d[2])).map(([v, e, n]) => `<button class="chip${on(cfg.dislikes.includes(v))}" ${att('dislikes', v, cfg.dislikes.includes(v))}>${e} ${n}</button>`).join('') || none;
const panList = () => Object.values(P).filter(p => (cat === 'all' || p.cat === cat) && match(p.name)).map(p => `<button class="opt${on(cfg.pantry.includes(p.id))}" ${att('pantry', p.id, cfg.pantry.includes(p.id))}><span class="e">${p.emoji}</span><b>${p.name}</b></button>`).join('') || none;

function kcalStep() {
  const y = cfg.kcal > 0, b = cfg.body, seg = (k, list) => `<div class="chips">${list.map(([v, n]) => `<button class="chip${on(b[k] === v)}" ${att('body', k + ':' + v, b[k] === v)}>${n}</button>`).join('')}</div>`;
  return `<button class="row${on(!y)}" ${att('kcal', 0, !y)}><span class="e">🍴</span><span class="t"><b>Нет, без подсчётов</b><small>Обычные порции, никаких целей</small></span><span class="box"></span></button>
  <button class="row${on(y)}" ${att('kcal', 1, y)}><span class="e">🎯</span><span class="t"><b>Да, есть цель</b><small>Подгоним размер порций взрослых</small></span><span class="box"></span></button>
  ${y ? `<div class="sum"><input id="kc" inputmode="numeric" value="${cfg.kcal}" aria-label="Калорий в день"><span> ккал</span></div><p class="sub" style="text-align:center">в день, от 1400 до 3600</p>
  <h2>Посчитать за меня</h2>${seg('sex', [['m', 'Мужчина'], ['f', 'Женщина']])}
  <div class="fld">${[['age', 'Возраст'], ['h', 'Рост, см'], ['w', 'Вес, кг']].map(([k, n]) => `<label>${n}<input data-body="${k}" inputmode="numeric" value="${b[k]}"></label>`).join('')}</div>
  ${seg('act', [[1.2, 'Сижу'], [1.375, 'Немного двигаюсь'], [1.55, 'Тренируюсь'], [1.725, 'Много нагрузки']])}${seg('goal', [[0.85, 'Похудеть'], [1, 'Держать вес'], [1.1, 'Набрать']])}
  <p class="sub">Формула Миффлина — Сан-Жеора, для здоровых взрослых. Это ориентир, а не назначение врача.</p>` : ''}`;
}
const range = () => { const lo = Math.floor(est.min * .8 / 50) * 50; return [lo, Math.max(lo + 500, Math.ceil(est.comfy * 1.8 / 50) * 50)]; };
function verdict() {
  const b = cfg.budget, d = b - est.min;
  if (d < -20) return ['bad', 'Не дотянешь', `Самое дешёвое меню с такими настройками выходит примерно на ${uah(est.min)}. Соберу его, но в бюджет оно не влезет. Отметь больше продуктов дома или убери дни.`];
  if (b < est.min * 1.15) return ['', 'Впритык', 'Влезет, но меню будет суровым: крупы, бобовые и философия.'];
  if (b < est.comfy) return ['ok', 'Нормально', 'Хватит на разнообразное меню, если без лосося.'];
  return ['ok', 'С запасом', `Комфортное меню стоит около ${uah(est.comfy)}. Остальное сэкономишь, теоретически.`];
}
function budgetStep() {
  if (!est) return '<p class="sub">Из этих настроек меню не собрать. Вернись и ослабь ограничения.</p>';
  const [lo, hi] = range(), n = E.slotsOf(cfg).length * (cfg.adults + cfg.kids);
  return `<p class="sub">${cfg.adults} ${plural(cfg.adults, 'взрослый', 'взрослых', 'взрослых')}${cfg.kids ? `, ${cfg.kids} ${plural(cfg.kids, 'ребёнок', 'ребёнка', 'детей')}` : ''}, ${cfg.days.length} ${plural(cfg.days.length, 'день', 'дня', 'дней')}, ${cfg.meals.length} ${plural(cfg.meals.length, 'приём', 'приёма', 'приёмов')} в день</p>
  <div class="sum"><input id="bud" inputmode="numeric" value="${cfg.budget}" aria-label="Бюджет в гривнах"><span> ₴</span></div>
  <input type="range" id="rng" min="${lo}" max="${hi}" step="50" value="${cfg.budget}" aria-label="Бюджет, ползунок"><div class="ends"><span>${uah(lo)}</span><span>${uah(hi)}</span></div>
  <div id="ver">${verHtml()}</div><div class="grid g3"><div class="stat"><b>${uah(est.min)}</b><small>минимум</small></div><div class="stat"><b id="pp">${uah(cfg.budget / n)}</b><small>на порцию</small></div><div class="stat"><b>${n}</b><small>${plural(n, 'порция', 'порции', 'порций')}</small></div></div>
  <p class="sub">Считаем целыми упаковками, как на кассе: пачку гречки на 60 граммов не делят. Соль и перец в чек не входят.</p>`;
}
const verHtml = () => { const [c, t, s] = verdict(); return `<div class="note ${c}"><b>${t}</b>${s}</div>`; };

function stepView() {
  const s = STEPS[cfg.step], h = s.h?.() || '', bad = h[0] === '!';
  return `<div class="top">${cfg.step || plan ? '<button class="round" data-a="back" aria-label="Назад">‹</button>' : '<span style="width:40px"></span>'}<div class="prog">Дотяну<div class="bar"><i style="width:${(cfg.step + 1) / STEPS.length * 100}%"></i></div></div><span style="width:40px"></span></div>
  <div class="body"><h1>${s.t}</h1>${s.s ? `<p class="sub">${s.s}</p>` : ''}${s.b()}</div>
  <div class="foot">${h ? `<p class="hint${bad ? ' bad' : ''}">${bad ? h.slice(1) : h}</p>` : ''}<button class="cta" data-a="next" ${!s.ok || s.ok() ? '' : 'disabled'}>${s.cta || 'Дальше'}</button></div>`;
}

/* ---------- результат ---------- */
const LOADS = ['Отбираем рецепты', 'Считаем корзину', 'Торгуемся с бюджетом', 'Собираем неделю'];
const loadView = n => `<div class="load"><div class="orbit">${[...'🍋🍅🥑🌽🥕🥦🥚🧄'].map((e, i) => `<span style="--i:${i}">${e}</span>`).join('')}<img src="icon.svg" alt=""></div><h1>Дотяну</h1>${LOADS.map((t, i) => `<div class="ld ${i < n ? 'ok' : i === n ? 'now' : ''}"><span class="box"></span>${t}</div>`).join('')}</div>`;
function generate() {
  const p = E.build(cfg, { budget: cfg.budget, start: est.lean, thrift: cfg.budget < est.min ? 25 : 1.2, seed: Date.now() % 1e9, prices: misc.prices });
  if (!p) return toast('Не хватает рецептов под эти настройки');
  plan = p; misc.got = []; misc.cooked = []; view = 'load'; save();
  let n = 0; const quiet = matchMedia('(prefers-reduced-motion:reduce)').matches;
  app.innerHTML = loadView(0); clearInterval(timer);
  timer = setInterval(() => { if (++n > LOADS.length) { clearInterval(timer); go('week'); } else app.innerHTML = loadView(n); }, quiet ? 120 : 480);
}
const bill = () => E.basket(plan, cfg, misc.prices);
function weekView() {
  const b = bill(), left = cfg.budget - b.total, n = b.items.length;
  const avg = plan.reduce((s, x) => s + kc(x), 0) / cfg.days.length;
  return `<div class="body" style="padding-top:20px"><h1>${left >= 0 ? 'Неделя готова' : 'Неделя готова, бюджет нет'}</h1>
  <div class="two"><div class="card"><small>В чеке из ${uah(cfg.budget)}</small><span class="big">${uah(b.total)}</span><div class="bar"><i style="width:${Math.min(100, b.total / cfg.budget * 100)}%"></i></div><span class="pill${left < 0 ? ' bad' : ''}">${left >= 0 ? 'останется' : 'не хватает'} ${uah(Math.abs(left))}</span></div>
  <button class="card" data-a="go" data-v="list"><span style="font-size:27px">🛒</span><b style="display:block;margin-top:6px">Список покупок ›</b><small>${n} ${plural(n, 'позиция', 'позиции', 'позиций')}</small></button></div>
  <p class="sub">В среднем ${Math.round(avg / 10) * 10} ккал в день на взрослого${cfg.kcal ? ` при цели ${cfg.kcal}` : ', без чая с печеньем'}.</p>
  ${cfg.days.map(d => `<h2>${DAYF[d]}</h2>${plan.map((s, i) => s.d !== d ? '' : `<div class="dish${misc.cooked.includes(i) ? ' done' : ''}"><button class="open" data-a="dish" data-v="${i}">${pic(R[s.r])}<span><small>${MEAL[s.m]}</small><b>${R[s.r].name}</b><small>${R[s.r].time} мин, ${kc(s)} ккал</small></span></button><button class="swap" data-a="swap" data-v="${i}" aria-label="Заменить: ${R[s.r].name}"><i>⇄</i>Заменить</button></div>`).join('')}`).join('')}</div>
  <div class="foot pair"><button class="sec" data-a="edit">Изменить анкету</button><button class="sec" data-a="again">Другое меню</button></div>`;
}
function dishView() {
  const s = plan[open], r = R[s.r], f = fac(s), b = E.batch(r, s.m, cfg), n = r.nut, e = { p: n.p * 4, c: n.c * 4, f: n.f * 9 }, tot = e.p + e.c + e.f;
  const col = { p: '#D9532F', c: '#3F9B77', f: '#E0A040' }, nm = { p: 'белков', c: 'углеводов', f: 'жиров' }, seen = [...new Set(r.ing.map(([k]) => P[k].emoji))].filter(x => x !== r.emoji).slice(0, 5);
  const pos = ['left:14%;top:32%', 'right:12%;top:18%', 'left:20%;bottom:20%', 'right:18%;bottom:24%', 'left:46%;top:7%'], fav = cfg.fav.includes(r.id), done = misc.cooked.includes(open);
  return `<div class="hero" style="background:${bgOf(r.id)}">${seen.map((x, i) => `<span class="f" style="${pos[i]}">${x}</span>`).join('')}<span class="main">${r.emoji}</span><button class="round" data-a="back" aria-label="Назад">‹</button></div>
  <div class="pane"><h1>${r.name}</h1><p class="sub">${DAYF[s.d]}, ${MEAL[s.m].toLowerCase()}</p>
  <div class="acts"><button class="${on(fav)}" data-a="fav" aria-pressed="${fav}"><i>${fav ? '★' : '☆'}</i>${fav ? 'Любимое' : 'Нравится'}</button><button data-a="swap" data-v="${open}"><i>⇄</i>Заменить</button><button data-a="hide"><i>✕</i>Не давать</button><button data-a="shareDish"><i>↗</i>Отправить</button></div>
  <div style="display:flex;justify-content:space-between"><b>На взрослую порцию</b><b>${kc(s)} ккал</b></div><div class="mac">${['p', 'c', 'f'].map(k => `<i style="background:${col[k]};width:${e[k] / tot * 100}%"></i>`).join('')}</div>
  <div class="leg">${['p', 'c', 'f'].map(k => `<span><i style="background:${col[k]}"></i>${Math.round(n[k] * f)} г ${nm[k]}</span>`).join('')}</div>
  <p class="sub">Подготовка ${r.prep} мин${r.cook ? `, готовка ${r.cook} мин` : ', готовить не нужно'}</p>
  <button class="row${done ? ' done' : ''}" data-a="cooked" aria-pressed="${done}"><span class="box"></span><span class="t"><b>${done ? 'Приготовлено' : 'Отметить приготовленным'}</b></span></button>
  <div class="tabs"><button class="${on(tab === 'ing')}" data-a="tab" data-v="ing">Продукты</button><button class="${on(tab === 'do')}" data-a="tab" data-v="do">Приготовление</button></div>
  ${tab === 'ing' ? `<p class="sub">На всех: ${cfg.adults + cfg.kids} ${plural(cfg.adults + cfg.kids, 'порция', 'порции', 'порций')}. Соль и перец по вкусу.</p>${r.ing.map(([k, a]) => `<div class="li"><span class="e">${P[k].emoji}</span><span class="t"><b>${P[k].name}</b>${cfg.pantry.includes(k) ? '<small>есть дома</small>' : ''}</span><span>${E.qty(k, a * b)}</span></div>`).join('')}` : `<ol>${r.steps.map(x => `<li><span>${x}</span></li>`).join('')}</ol>`}</div>`;
}
const left = i => i.buy - i.need > (P[i.k].unit === 'pc' ? .9 : i.buy * .15);
function listView() {
  const b = bill(), got = misc.got.filter(k => b.items.some(i => i.k === k)).length;
  return `<div class="top" style="padding-bottom:12px"><button class="round" data-a="back" aria-label="Назад">‹</button><div><h1 style="font-size:21px">Список покупок</h1><small style="color:var(--mute)">${esc(cfg.store)}, ${uah(b.total)}, в корзине ${got} из ${b.items.length}</small></div></div>
  <div class="body"><p class="sub" style="margin-top:0">Нажми на цену, чтобы вписать настоящую. «≈» значит прикидка: в статистике цены не нашлось.</p>
  ${Object.entries(CATS).map(([c, n]) => { const L = b.items.filter(i => P[i.k].cat === c); return L.length ? `<h2>${n}</h2>${L.map(i => { const p = P[i.k], d = misc.got.includes(i.k); return `<div class="li${d ? ' done' : ''}"><button class="chk" data-a="got" data-v="${i.k}" aria-pressed="${d}"><span class="box"></span><span class="e">${p.emoji}</span><span class="t"><b>${p.name}</b><small>${E.qty(i.k, i.buy)}${left(i) ? `, нужно ${E.qty(i.k, i.need)}` : ''}</small></span></button><button class="price" data-a="price" data-v="${i.k}" aria-label="Изменить цену: ${p.name}">${p.est && misc.prices[i.k] == null ? '≈ ' : ''}${uah(i.cost)}</button></div>`; }).join('')}` : ''; }).join('')}
  ${b.home.length ? `<h2>Возьми дома</h2>${b.home.map(i => `<div class="li"><span class="e">${P[i.k].emoji}</span><span class="t"><b>${P[i.k].name}</b></span><span>${E.qty(i.k, i.need)}</span></div>`).join('')}` : ''}</div>
  <div class="foot pair">${inTg && tg.Serverless && location.hostname.endsWith('.tgcloud.ai') ? '<button class="sec" data-a="toChat">Прислать в чат</button>' : ''}<button class="cta" style="flex:1" data-a="shareList">Отправить список</button></div>`;
}
const listText = () => { const b = bill(); return `🛒 Список покупок, ${cfg.store}, около ${uah(b.total)}\n` + Object.entries(CATS).map(([c, n]) => { const L = b.items.filter(i => P[i.k].cat === c); return L.length ? `\n${n}\n` + L.map(i => `${misc.got.includes(i.k) ? '✅' : '▫️'} ${P[i.k].name}, ${E.qty(i.k, i.buy)}`).join('\n') + '\n' : ''; }).join(''); };

async function share(text) {
  if (inTg) return tg.openTelegramLink('https://t.me/share/url?url=' + encodeURIComponent(' ') + '&text=' + encodeURIComponent(text));
  if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ text }); } catch { /* отменили */ } return; }
  try { await navigator.clipboard.writeText(text); toast('Скопировано, вставляй куда нужно'); } catch { sheet('Скопируй текст', `<pre style="white-space:pre-wrap;user-select:text;font:inherit;margin-top:12px">${esc(text)}</pre>`); }
}

/* ---------- шторка ---------- */
let back2;
function sheet(title, html) { if ($('#sheet').hidden) back2 = document.activeElement; $('#sheet').innerHTML = `<div role="dialog" aria-modal="true" aria-label="${title}"><div class="hd"><h1>${title}</h1><button class="round" data-a="close" aria-label="Закрыть">✕</button></div>${html}</div>`; $('#sheet').hidden = false; $('#sheet button').focus({ preventScroll: true }); }
function close() { $('#sheet').hidden = true; $('#sheet').innerHTML = ''; back2?.isConnected && back2.focus({ preventScroll: true }); }
function swapSheet(i) {
  open = view === 'dish' ? open : i; const L = E.alternatives(plan, i, cfg, misc.prices), show = swapAll ? L : L.slice(0, 5);
  sheet('На что заменить', L.length ? show.map(({ r, diff }) => { const d = Math.round(diff); return `<button class="dish" style="width:100%;padding:10px 14px 10px 10px;gap:12px" data-a="put" data-v="${i}:${r.id}">${pic(r)}<span style="flex:1"><b>${r.name}</b><small>${r.time} мин, ${Math.round(r.nut.kcal * E.factor(r, plan[i].m, cfg))} ккал</small></span><span class="diff ${d < 0 ? 'lo' : d > 0 ? 'hi' : ''}">${d ? (d > 0 ? '+' : '−') + uah(Math.abs(d)) : 'та же цена'}</span></button>`; }).join('') + (swapAll || L.length < 6 ? '' : `<button class="link" data-a="more" data-v="${i}">Показать все: ${L.length}</button>`) : '<p class="sub">Других рецептов под твои настройки нет. Ослабь ограничения в анкете.</p>');
}
function priceSheet(k) {
  const p = P[k], per = p.unit === 'pc' ? `за ${p.pack} шт.` : `за ${E.qty(k, p.pack)}`, loose = p.pack <= 100 && p.unit === 'g', cur = E.packPrice(k, misc.prices) * (loose ? 1000 / p.pack : 1);
  sheet(p.name, `<p class="sub">Цена ${loose ? 'за 1 кг' : per}, ₴${p.est ? '. Сейчас это прикидка.' : `. Средняя за ${PRICE_DATE}.`}</p><input class="search" id="pr" inputmode="decimal" value="${(Math.round(cur * 100) / 100).toString().replace('.', ',')}" aria-label="Цена"><button class="cta" style="margin-top:14px" data-a="setPrice" data-v="${k}:${loose ? p.pack / 1000 : 1}">Сохранить</button>${misc.prices[k] != null ? `<button class="link" data-a="resetPrice" data-v="${k}">Вернуть среднюю цену</button>` : ''}`);
  $('#pr').select();
}

/* ---------- навигация и события ---------- */
const VIEWS = { step: stepView, week: weekView, dish: dishView, list: listView };
let weekY = 0;
function draw() { app.innerHTML = VIEWS[view](); try { const b = view !== 'week' && (view !== 'step' || cfg.step || plan); tg?.BackButton?.[b ? 'show' : 'hide'](); } catch { /* старый клиент */ } }
function go(v) { if (view === 'week') weekY = scrollY; view = v; draw(); scrollTo(0, v === 'week' ? weekY : 0); }
function soft() { const y = scrollY, a = document.activeElement?.closest?.('[data-a]'), sel = a && `[data-a="${a.dataset.a}"]${a.dataset.v != null ? `[data-v="${CSS.escape(a.dataset.v)}"]` : ''}`; draw(); scrollTo(0, y); if (sel) app.querySelector(sel)?.focus({ preventScroll: true }); }
function enter() { q = ''; cat = 'all'; if (cfg.step === STEPS.length - 1) { est = E.estimate(cfg, misc.prices); if (est) { const [lo, hi] = range(); if (!cfg.budget || cfg.budget < lo || cfg.budget > hi) cfg.budget = Math.ceil((est.min + est.comfy) / 2 / 50) * 50; } } save(); go('step'); }
function goBack() {
  if (!$('#sheet').hidden) return close();
  if (view === 'dish' || view === 'list') return go('week');
  if (view === 'step') { if (cfg.step) { cfg.step--; enter(); } else if (plan) go('week'); }
}
const num = (s, lo, hi, d) => { const n = parseFloat(String(s).replace(/\s/g, '').replace(',', '.')); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
const recalc = () => { cfg.kcal = E.mifflin(cfg.body); };

const ACT = {
  back: goBack, close, go: v => go(v),
  next() { const s = STEPS[cfg.step]; if (s.ok && !s.ok()) return; if (cfg.step === STEPS.length - 1) return generate(); cfg.step++; enter(); },
  store(v) { cfg.store = v; }, cnt(v) { const k = v.slice(0, -1); cfg[k] = Math.min(8, Math.max(k === 'adults' ? 1 : 0, cfg[k] + (v.endsWith('+') ? 1 : -1))); },
  meals(v) { cfg.meals = flip(cfg.meals, v); }, days(v) { cfg.days = flip(cfg.days, +v).sort((a, b) => a - b); }, alldays() { cfg.days = cfg.days.length === 7 ? [] : [0, 1, 2, 3, 4, 5, 6]; },
  kitchen(v) { cfg.kitchen = flip(cfg.kitchen, v); }, diet(v) { cfg.diet = v; }, styles(v) { cfg.styles = flip(cfg.styles, v); },
  kcal(v) { if (+v) { if (!cfg.kcal) recalc(); } else cfg.kcal = 0; }, body(v) { const [k, x] = v.split(':'); cfg.body[k] = k === 'sex' ? x : +x; recalc(); },
  noall() { cfg.allergies = []; }, allergies(v) { cfg.allergies = flip(cfg.allergies, v); }, dislikes(v) { cfg.dislikes = flip(cfg.dislikes, v); }, pantry(v) { cfg.pantry = flip(cfg.pantry, v); }, cat(v) { cat = v; },
  dish(v) { open = +v; tab = 'ing'; go('dish'); return 1; }, tab(v) { tab = v; },
  swap(v) { swapAll = false; swapSheet(+v); return 1; }, more(v) { swapAll = true; swapSheet(+v); return 1; },
  put(v) { const [i, id] = v.split(':'); plan[i] = { ...plan[i], r: id }; misc.cooked = misc.cooked.filter(x => x !== +i); close(); toast('Заменил, чек пересчитан'); },
  fav() { cfg.fav = flip(cfg.fav, plan[open].r); }, cooked() { misc.cooked = flip(misc.cooked, open); },
  hide() { const s = plan[open], alt = E.alternatives(plan, open, cfg, misc.prices)[0]; if (!alt) return toast('Это последний подходящий рецепт, оставляю'); sheet('Больше не предлагать?', `<p class="sub">«${R[s.r].name}» исчезнет из будущих меню. Сейчас поставлю «${alt.r.name}». Вернуть всё можно кнопкой «Начать с нуля» в анкете.</p><button class="cta" style="margin-top:16px" data-a="hideYes" data-v="${alt.r.id}">Не предлагать</button>`); return 1; },
  hideYes(v) { const bad = plan[open].r; cfg.hidden = [...cfg.hidden, bad]; plan[open] = { ...plan[open], r: v }; close(); go('week'); toast('Понял, забыли'); return 1; },
  shareDish() { const s = plan[open], r = R[s.r], b = E.batch(r, s.m, cfg); share(`${r.emoji} ${r.name}\n\n${r.ing.map(([k, a]) => `• ${P[k].name}: ${E.qty(k, a * b)}`).join('\n')}\n\n${r.steps.map((x, i) => `${i + 1}. ${x}`).join('\n')}`); return 1; },
  shareList() { share(listText()); return 1; },
  toChat() { tg.Serverless.call('sendList', { text: listText() }, e => toast(e ? 'Не вышло. Напиши боту /start и попробуй снова' : 'Список уже в чате с ботом')); return 1; },
  got(v) { misc.got = flip(misc.got, v); }, price(v) { priceSheet(v); return 1; },
  setPrice(v) { const [k, m] = v.split(':'), n = num($('#pr').value, 0, 100000, null); if (n == null) { toast('Нужна цена цифрами'); return 1; } misc.prices[k] = n * m; close(); }, resetPrice(v) { delete misc.prices[v]; close(); },
  again() { est = E.estimate(cfg, misc.prices); if (!est) { toast('Не хватает рецептов под эти настройки'); return 1; } if (misc.got.length || misc.cooked.length) { sheet('Собрать другое меню?', '<p class="sub">Отметки в списке покупок и приготовленные блюда сбросятся.</p><button class="cta" style="margin-top:16px" data-a="againYes">Собрать другое</button>'); return 1; } generate(); return 1; },
  againYes() { close(); generate(); return 1; },
  edit() { sheet('Изменить анкету', STEPS.map((s, i) => `<button class="li" data-a="jump" data-v="${i}"><span class="t"><b>${s.t}</b></span>›</button>`).join('') + '<button class="link" data-a="reset">Начать с нуля</button>'); return 1; },
  jump(v) { close(); cfg.step = +v; enter(); return 1; },
  reset() { sheet('Точно с нуля?', '<p class="sub">Сотру анкету, меню, любимые и скрытые рецепты. Исправленные цены останутся.</p><button class="cta" style="margin-top:16px" data-a="resetYes">Стереть и начать заново</button>'); return 1; },
  resetYes() { close(); cfg = structuredClone(DEF); plan = null; misc = { prices: misc.prices, got: [], cooked: [] }; enter(); return 1; },
};
const NAV = new Set(['back', 'next', 'go', 'close']);
document.addEventListener('click', e => {
  if (e.target.id === 'sheet') return close();
  const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; buzz();
  const r = ACT[b.dataset.a](b.dataset.v); if (view === 'load') return; if (!NAV.has(b.dataset.a) && !r) soft(); save();
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') goBack(); if ((e.key === 'Enter' || e.key === ' ') && e.target.classList?.contains('dev')) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', { bubbles: true })); } });
function live() { $('#ver').innerHTML = verHtml(); $('#pp').textContent = uah(cfg.budget / (E.slotsOf(cfg).length * (cfg.adults + cfg.kids))); $('.cta').disabled = !(cfg.budget > 0); }
document.addEventListener('input', e => {
  const t = e.target;
  if (t.type === 'search') { q = t.value; $('#found').innerHTML = cfg.step === 9 ? dislList() : panList(); }
  else if (t.id === 'rng') { cfg.budget = +t.value; $('#bud').value = t.value; live(); }
  else if (t.id === 'bud') { cfg.budget = Math.round(num(t.value, 0, 200000, 0)); $('#rng').value = cfg.budget; live(); }
});
document.addEventListener('change', e => {
  const t = e.target, k = t.dataset?.body;
  if (k) { const [lo, hi] = { age: [18, 100], h: [130, 220], w: [35, 250] }[k]; cfg.body[k] = num(t.value, lo, hi, cfg.body[k]); recalc(); setTimeout(soft); }
  if (t.id === 'kc') { cfg.kcal = Math.round(num(t.value, 1400, 3600, cfg.kcal)); t.value = cfg.kcal; }
  save();
});

/* ---------- старт ---------- */
if (inTg) { tg.ready(); tg.expand(); try { tg.setHeaderColor('#FBF3E4'); tg.setBackgroundColor('#FBF3E4'); tg.BackButton.onClick(goBack); } catch { /* старый клиент */ } }
await load();
cfg.step = Math.min(cfg.step, STEPS.length - 1);
if (plan) go(new URLSearchParams(location.search).get('tab') === 'list' ? 'list' : 'week'); else enter();
