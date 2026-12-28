import { P, CATS, PRICE_DATE, useStore } from './data/products.js';
import { ATB_DATE } from './data/atb.js';
import { R } from './data/recipes.js';
import * as E from './engine.js';

// Библиотека Telegram грузится параллельно (см. index.html), рисуем не дожидаясь её: attach() подключит, когда придёт.
const launch = new URLSearchParams(location.hash.slice(1)), inTg = !!window.dotyanuTg;
let tg = null;
const atbDay = ATB_DATE.split('-').reverse().join('.');
const $ = s => document.querySelector(s), app = $('#app');
const DAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'], DAYF = ['Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота', 'Воскресенье'];
const MEAL = { B: 'Завтрак', L: 'Обед', D: 'Ужин', S: 'Перекус' };
const uah = n => Math.round(n).toLocaleString('ru-RU') + '\u00a0₴';
const plural = (n, a, b, c) => n % 10 === 1 && n % 100 !== 11 ? a : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? b : c;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const MAIN = [['АТБ', '#1F5FA8'], ['Сільпо', '#D9661A'], ['Велмарт', '#2B8544'], ['Мида', '#8A4FBF']];
const OTHER = [['Фора', '#2B8544'], ['Novus', '#2E7D5B'], ['Varus', '#C93A26'], ['Ашан', '#C2272D'], ['Metro', '#1E3E7B'], ['Еко маркет', '#46822B'], ['Рукавичка', '#B8453A'], ['Близенько', '#A66F00'], ['Рынок', '#7A5AA0'], ['Другой', '#6C6C70']];
const DIETS = [['any', '🍽️', 'Без ограничений', 'ем всё'], ['veg', '🥦', 'Вегетарианское', 'без мяса и рыбы'], ['vegan', '🌱', 'Веганское', 'только растительное'], ['pesc', '🐟', 'С рыбой, без мяса', 'рыба и морепродукты'], ['keto', '🔥', 'Кето', 'мало углеводов'], ['protein', '💪', 'Больше белка', 'мышцы сами себя не построят'], ['small', '🥗', 'Порции поменьше', 'лёгкие блюда'], ['lent', '🌿', 'Постное', 'без животных продуктов'], ['med', '🫒', 'Средиземноморское', 'овощи, рыба, масло'], ['home', '🥘', 'Домашняя кухня', 'супы, каши, котлеты']];
const STYLES = [['quick', '⚡', 'Быстро и просто', 'до 20 минут'], ['one', '🍳', 'Одна посудина', 'минимум мытья'], ['batch', '🍱', 'Готовлю впрок', 'раз готовишь, два ешь'], ['kids', '👨‍👩‍👧', 'Любимое семьёй', 'дети едят без суда'], ['home', '🍲', 'Домашняя классика', 'сытно, как у мамы'], ['fresh', '🥒', 'Свежее и лёгкое', 'больше овощей'], ['fiber', '🌾', 'Больше клетчатки', 'крупы, бобовые'], ['out', '🥡', 'Как из доставки', 'только дешевле']];
const ALLERG = [['nuts', '🌰', 'Орехи'], ['peanut', '🥜', 'Арахис'], ['egg', '🥚', 'Яйца'], ['gluten', '🌾', 'Глютен'], ['soy', '🫘', 'Соя'], ['seafood', '🦐', 'Морепродукты'], ['fish', '🐟', 'Рыба'], ['sesame', '⚪', 'Кунжут'], ['milk', '🥛', 'Молоко']];
const DISL = [['beef', '🥩', 'Говядина'], ['pork', '🥓', 'Свинина'], ['poultry', '🍗', 'Курица'], ['turkey', '🦃', 'Индейка'], ['liver', '🍖', 'Печень'], ['fish', '🐟', 'Рыба'], ['salmon', '🍣', 'Лосось'], ['seafood', '🦐', 'Морепродукты'], ['mushroom', '🍄', 'Грибы'], ['spicy', '🌶️', 'Острое'], ['pepper', '🫑', 'Болгарский перец'], ['tomato', '🍅', 'Помидоры'], ['eggplant', '🍆', 'Баклажаны'], ['zucchini', '🥒', 'Кабачки'], ['pumpkin', '🎃', 'Тыква'], ['broccoli', '🥦', 'Брокколи'], ['avocado', '🥑', 'Авокадо'], ['onion', '🧅', 'Лук'], ['cilantro', '🌿', 'Кинза'], ['pickles', '🥒', 'Солёные огурцы'], ['olives', '🫒', 'Оливки'], ['beet', '🍠', 'Свёкла'], ['cabbage', '🥬', 'Капуста'], ['banana', '🍌', 'Бананы'], ['curd', '🍚', 'Творог'], ['raisins', '🍇', 'Изюм'], ['honey', '🍯', 'Мёд'], ['legume', '🫘', 'Бобовые'], ['tofu', '⬜', 'Тофу']]
  .filter(([id]) => id === 'spicy' || Object.values(R).some(r => r.has.has(id)));

const DEF = { step: 0, store: '', adults: 1, kids: 0, meals: ['B', 'L', 'D'], days: [], kitchen: ['stove'], diet: 'any', styles: [], kcal: 0, body: { sex: 'm', age: 30, h: 175, w: 75, act: 1.375, goal: 1 }, allergies: [], dislikes: [], pantry: ['oil', 'sugar'], budget: 0, hidden: [], fav: [] };
let cfg = structuredClone(DEF), plan = null, misc = { prices: {}, got: [], cooked: [] };
let view = 'step', est = null, open = 0, tab = 'ing', q = '', cat = 'all', swapAll = false;

/* ---------- хранение: localStorage + облако Telegram ---------- */
let cloud = null;
let saveT;
function save() {
  if (!live0 && !touched) return; // до ответа облака не считаем пустую анкету свежей
  const d = { cfg, plan, misc, at: Date.now() };
  try { localStorage.setItem('dotyanu', JSON.stringify(d)); } catch { /* приватный режим */ }
  clearTimeout(saveT);
  if (cloud && live0) saveT = setTimeout(() => { for (const k of ['cfg', 'plan', 'misc']) cloud.setItem(k, JSON.stringify(d[k])); cloud.setItem('at', String(d.at)); }, 700);
}
function take(d) {
  if (!d?.cfg) return;
  cfg = { ...structuredClone(DEF), ...d.cfg }; misc = { prices: {}, got: [], cooked: [], ...d.misc };
  plan = Array.isArray(d.plan) && d.plan.every(s => R[s.r]) ? d.plan : null;
  useStore(cfg.store);
}
/* Сначала рисуем то, что есть на устройстве, облако подтягиваем следом: оно может отвечать долго или не ответить вовсе */
let live0 = false, touched = false;
function local() { try { return JSON.parse(localStorage.getItem('dotyanu')); } catch { return null; } }
function fromCloud(at) {
  return new Promise(res => {
    const t = setTimeout(() => res(null), 2500), done = v => { clearTimeout(t); res(v); };
    try { cloud.getItems(['cfg', 'plan', 'misc', 'at'], (e, c) => { try { done(!e && c?.cfg && +c.at > at ? { cfg: JSON.parse(c.cfg), plan: JSON.parse(c.plan || 'null'), misc: JSON.parse(c.misc || '{}') } : null); } catch { done(null); } }); } catch { done(null); }
  });
}

/* ---------- мелочи ---------- */
const buzz = () => { try { tg?.HapticFeedback?.selectionChanged(); } catch { /* старый клиент */ } };
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('show'); clearTimeout(e.t); e.t = setTimeout(() => e.classList.remove('show'), 2400); }
const flip = (arr, v) => arr.includes(v) ? arr.filter(x => x !== v) : [...arr, v];
const on = b => b ? ' on' : '';
const att = (a, v, sel) => `data-a="${a}" data-v="${v}" aria-pressed="${!!sel}"`;
const IC = {
  back: '<path d="M15 5l-7 7 7 7"/>', next: '<path d="M9 5l7 7-7 7"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', swap: '<path d="M4 9h15l-4-4M20 15H5l4 4"/>', cart: '<path d="M3 4h2.5l2.3 11h10.4L20.5 8H6.4"/><circle cx="9" cy="19.5" r="1.2"/><circle cx="17" cy="19.5" r="1.2"/>',
  heart: '<path d="M12 20S4 15 4 9.2A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 8 2.2C20 15 12 20 12 20z"/>', hide: '<circle cx="12" cy="12" r="8.5"/><path d="M6 6l12 12"/>', share: '<path d="M12 15V3.5M8 7l4-4 4 4M7 11H5v9.5h14V11h-2"/>'
};
const ic = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;
const ck = `<span class="ck">${ic('check')}</span>`, box = `<span class="box">${ic('check')}</span>`, chev = `<span class="go">${ic('next')}</span>`;
const pick = (a, v, sel, lead, n, sub) => `<button class="cell${on(sel)}" ${att(a, v, sel)}>${lead}<span class="t"><b>${n}</b>${sub ? `<small>${sub}</small>` : ''}</span>${ck}</button>`;
const emo = e => `<span class="e">${e}</span>`;
const group = (html, c = 'lead') => `<div class="group ${c}">${html}</div>`;
const opt = (a, [v, e, n, sub], sel) => pick(a, v, sel, emo(e), n, sub);
const seg = (a, list, cur, pre = '') => `<div class="seg">${list.map(([v, n]) => `<button class="${on(cur === v)}" ${att(a, pre + v, cur === v)}>${n}</button>`).join('')}</div>`;
const line = (n, v, id = '') => `<div class="cell"><span class="t"><b>${n}</b></span><span class="v k"${id}>${v}</span></div>`;
/* в Telegram «Назад» рисует он сам, вторую кнопку не показываем */
let ownBack = !inTg;
const hue = id => [...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
const bgOf = id => `--h:${hue(id) % 110}`;
const pic = r => `<span class="pic" style="${bgOf(r.id)}">${r.emoji}</span>`;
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
const TONE = { '#3A302B': 'k1', '#6B5D55': 'k2', '#EADFCC': 'k3', '#C9B9A2': 'k4', '#8C7B6B': 'k5' };
const tone = h => h.replace(/fill="(#\w{6})"/g, (m, c) => TONE[c] ? `class="${TONE[c]}"` : m).replace(/stroke="#3A302B"([^>]*?) fill="none"/g, 'class="k1s"$1');
const kitchen = () => `<div class="group kitchen"><svg viewBox="0 0 360 312" role="group" aria-label="Техника на кухне"><path d="M8 84h344M8 190h344" class="kl" stroke-width="5" stroke-linecap="round"/><rect x="8" y="218" width="98" height="84" rx="8" class="kf"/><rect x="250" y="218" width="102" height="84" rx="8" class="kf"/>
${DEV.map(([id, n, x, y, w]) => { const s = cfg.kitchen.includes(id); return `<g class="dev${on(s)}" ${att('kitchen', id, s)} role="button" tabindex="0" aria-label="${n}"><rect class="hl" x="${x}" y="${y}" width="${w}" height="${id === 'oven' ? 86 : 84}" rx="12"/>${tone(ART[id])}<text x="${x + w / 2}" y="${id === 'oven' ? 299 : y + 78}">${n}</text></g>`; }).join('')}</svg></div>`;

const poolSize = () => new Set(cfg.meals.flatMap(m => E.candidates(cfg, m).map(r => r.id))).size;
const empty = () => cfg.meals.filter(m => !E.candidates(cfg, m).length);
const poolHint = () => { const e = empty(); if (e.length) return `!Не осталось рецептов: ${e.map(m => MEAL[m].toLowerCase()).join(', ')}. Ослабь ограничения или добавь технику.`; const n = poolSize(); return `Подходит ${n} ${plural(n, 'рецепт', 'рецепта', 'рецептов')}`; };

const STEPS = [
  { t: 'Где ты покупаешь продукты?', s: `У АТБ цены с его сайта на ${atbDay}. Для остальных считаю по средним за ${PRICE_DATE}. Любую цену можно поправить.`,
    b: () => [['Основные', MAIN], ['Другие', OTHER]].map(([h, L]) => `<h2>${h}</h2>` + group(L.map(([n, c]) => pick('store', n, cfg.store === n, `<span class="mark" style="background:${c}">${n[0]}</span>`, n)).join(''))).join(''), ok: () => cfg.store, h: () => cfg.store ? '' : 'Выбери магазин' },
  { t: 'Кто будет есть?', s: 'Каждое блюдо сразу считаем на всех.',
    b: () => group([['adults', '🧑', 'Взрослые', 'полные порции', 1], ['kids', '🧒', 'Дети', '60% порции', 0]].map(([k, e, n, s, min]) => `<div class="cell">${emo(e)}<div class="t"><b>${n}</b><small>${s}</small></div><span class="num">${cfg[k]}</span><div class="stepper"><button data-a="cnt" data-v="${k}-" aria-label="Меньше: ${n}" ${cfg[k] <= min ? 'disabled' : ''}>${ic('minus')}</button><button data-a="cnt" data-v="${k}+" aria-label="Больше: ${n}" ${cfg[k] >= 8 ? 'disabled' : ''}>${ic('plus')}</button></div></div>`).join('')) },
  { t: 'Какие приёмы пищи?', s: 'Отметь, что планировать на каждый день.',
    b: () => group([['B', '🍳', 'быстро, пока не проснулся'], ['L', '🥗', 'можно взять с собой'], ['D', '🍲', 'главное блюдо дня'], ['S', '🍎', 'чтобы не дожить до доставки']].map(([m, e, s]) => pick('meals', m, cfg.meals.includes(m), emo(e), MEAL[m], s)).join('')), ok: () => cfg.meals.length, h: () => cfg.meals.length ? '' : 'Выбери хотя бы один приём' },
  { t: 'В какие дни готовишь?', s: 'Спланируем блюда только на эти дни.',
    b: () => `<div class="group"><div class="days">${DAYS.map((d, i) => `<button class="${on(cfg.days.includes(i))}" ${att('days', i, cfg.days.includes(i))} aria-label="${DAYF[i]}">${d}</button>`).join('')}</div></div><button class="link" data-a="alldays">${cfg.days.length === 7 ? 'Снять все' : 'Вся неделя'}</button>`, ok: () => cfg.days.length, h: () => cfg.days.length ? `Планируем ${cfg.days.length} ${plural(cfg.days.length, 'день', 'дня', 'дней')}` : 'Выбери хотя бы один день' },
  { t: 'Что есть на кухне?', s: 'Нажми на технику. Предложим только то, что реально приготовить.', b: kitchen, ok: () => !empty().length, h: poolHint },
  { t: 'Как ты питаешься?', b: () => group(DIETS.map(d => opt('diet', d, cfg.diet === d[0])).join('')), ok: () => !empty().length, h: poolHint },
  { t: 'Что тебе ближе?', s: 'Можно несколько, можно ничего.', b: () => group(STYLES.map(d => opt('styles', d, cfg.styles.includes(d[0]))).join('')) },
  { t: 'Считаешь калории?', b: kcalStep },
  { t: 'Есть аллергии?', s: 'Исключаем по составу. Следы аллергенов приложение не видит, при серьёзной аллергии читай этикетки.', b: () => group(opt('noall', ['', '✅', 'Нет аллергий'], !cfg.allergies.length)) + `<h2>Исключить</h2>` + group(ALLERG.map(d => opt('allergies', d, cfg.allergies.includes(d[0]))).join('')), ok: () => !empty().length, h: poolHint },
  { t: 'Что не любишь?', b: () => `<input class="search" type="search" placeholder="Найти продукт" aria-label="Найти продукт" value="${esc(q)}"><div class="chips" id="found">${dislList()}</div>`, ok: () => !empty().length, h: poolHint },
  { t: 'Что уже есть дома?', s: 'Это не попадёт в чек. Считаем, что запаса хватит на неделю.', b: () => `<input class="search" type="search" placeholder="Найти продукт" aria-label="Найти продукт" value="${esc(q)}"><div class="chips roll">${[['all', 'Всё'], ...Object.entries(CATS)].map(([k, n]) => `<button class="chip${on(cat === k)}" ${att('cat', k, cat === k)}>${n.split(' ')[0].replace(',', '')}</button>`).join('')}</div><div id="found">${panList()}</div>`, h: () => { const n = cfg.pantry.map(k => P[k].name.toLowerCase()); return n.length ? 'Уже дома: ' + n.slice(0, 3).join(', ') + (n.length > 3 ? ` и ещё ${n.length - 3}` : '') : ''; } },
  { t: 'Твой бюджет на неделю', b: budgetStep, ok: () => est && cfg.budget > 0, cta: 'Собрать меню' },
];
const match = n => n.toLowerCase().replaceAll('ё', 'е').includes(q.trim().toLowerCase().replaceAll('ё', 'е'));
const none = '<p class="sub">Такого в рецептах нет. Уже хорошо.</p>';
const dislList = () => DISL.filter(d => match(d[2])).map(([v, e, n]) => `<button class="chip${on(cfg.dislikes.includes(v))}" ${att('dislikes', v, cfg.dislikes.includes(v))}>${e} ${n}</button>`).join('') || none;
const panList = () => Object.entries(CATS).filter(([c]) => cat === 'all' || cat === c).map(([c, n]) => { const L = Object.values(P).filter(p => p.cat === c && match(p.name)); return L.length ? `<h2>${n}</h2>` + group(L.map(p => pick('pantry', p.id, cfg.pantry.includes(p.id), emo(p.emoji), p.name)).join('')) : ''; }).join('') || none;

function kcalStep() {
  const y = cfg.kcal > 0, b = cfg.body;
  return group(pick('kcal', 0, !y, emo('🍴'), 'Нет, без подсчётов', 'Обычные порции, никаких целей') + pick('kcal', 1, y, emo('🎯'), 'Да, есть цель', 'Подгоним размер порций взрослых')) + (y ? `<div class="sum"><input id="kc" inputmode="numeric" value="${cfg.kcal}" aria-label="Калорий в день"><span> ккал</span></div><p class="sub" style="text-align:center">в день, от 1400 до 3600</p>
  <h2>Посчитать за меня</h2>${group([['age', 'Возраст'], ['h', 'Рост, см'], ['w', 'Вес, кг']].map(([k, n]) => `<label class="cell"><span class="t"><b>${n}</b></span><input data-body="${k}" inputmode="numeric" value="${b[k]}"></label>`).join(''), '')}
  ${seg('body', [['m', 'Мужчина'], ['f', 'Женщина']], b.sex, 'sex:')}
  <h2>Активность</h2>${group([[1.2, 'Сижу'], [1.375, 'Немного двигаюсь'], [1.55, 'Тренируюсь'], [1.725, 'Много нагрузки']].map(([v, n]) => pick('body', 'act:' + v, b.act === v, '', n)).join(''), '')}
  <h2>Цель</h2>${seg('body', [[0.85, 'Похудеть'], [1, 'Держать вес'], [1.1, 'Набрать']], b.goal, 'goal:').replace('class="seg"', 'class="seg" style="margin-top:0"')}
  <p class="foothint">Формула Миффлина — Сан-Жеора, для здоровых взрослых. Это ориентир, а не назначение врача.</p>` : '');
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
  <div id="ver">${verHtml()}</div>${group(line('Минимум', uah(est.min)) + line('На порцию', uah(cfg.budget / n), ' id="pp"') + line('Порций', n), '')}
  <p class="foothint">Считаем целыми упаковками, как на кассе: пачку гречки на 60 граммов не делят. Соль и перец в чек не входят.</p>`;
}
const verHtml = () => { const [c, t, s] = verdict(); return `<div class="note ${c}"><b>${t}</b>${s}</div>`; };

function stepView() {
  const s = STEPS[cfg.step], h = s.h?.() || '', bad = h[0] === '!';
  return `<div class="top">${ownBack && (cfg.step || plan) ? `<button class="nav" data-a="back" aria-label="Назад">${ic('back')}</button>` : ''}<div class="bar"><i style="width:${(cfg.step + 1) / STEPS.length * 100}%"></i></div><span class="count">${cfg.step + 1} из ${STEPS.length}</span></div>
  <div class="body"><h1>${s.t}</h1>${s.s ? `<p class="sub">${s.s}</p>` : ''}${s.b()}</div>
  <div class="foot">${h ? `<p class="hint${bad ? ' bad' : ''}">${bad ? h.slice(1) : h}</p>` : ''}<button class="cta" data-a="next" ${!s.ok || s.ok() ? '' : 'disabled'}>${s.cta || 'Дальше'}</button></div>`;
}

/* ---------- результат ---------- */
function generate() {
  const p = E.build(cfg, { budget: cfg.budget, start: est.lean, thrift: cfg.budget < est.min ? 25 : 1.2, seed: Date.now() % 1e9, prices: misc.prices });
  if (!p) return toast('Не хватает рецептов под эти настройки');
  plan = p; misc.got = []; misc.cooked = []; save(); go('week'); scrollTo(0, 0);
}
const bill = () => E.basket(plan, cfg, misc.prices);
function weekView() {
  const b = bill(), left = cfg.budget - b.total, n = b.items.length;
  const avg = plan.reduce((s, x) => s + kc(x), 0) / cfg.days.length;
  return `<div class="body" style="padding-top:20px"><h1>${left >= 0 ? 'Неделя готова' : 'Неделя готова, бюджет нет'}</h1>
  <div class="group"><div class="bill"><small>В чеке из ${uah(cfg.budget)}</small><span class="big">${uah(b.total)}</span><div class="bar"><i style="width:${Math.min(100, b.total / cfg.budget * 100)}%${left < 0 ? ';background:var(--red)' : ''}"></i></div><span class="st${left < 0 ? ' bad' : ''}">${left >= 0 ? 'Останется' : 'Не хватает'} ${uah(Math.abs(left))}</span></div></div>
  ${group(`<button class="cell" data-a="go" data-v="list"><span class="icon" style="width:32px">${ic('cart')}</span><span class="t"><b>Список покупок</b></span><span class="v">${n} ${plural(n, 'позиция', 'позиции', 'позиций')}</span>${chev}</button>`)}
  <p class="foothint">В среднем ${Math.round(avg / 10) * 10} ккал в день на взрослого${cfg.kcal ? ` при цели ${cfg.kcal}` : ', без чая с печеньем'}.</p>
  ${cfg.days.map(d => `<h2>${DAYF[d]}</h2>${group(plan.map((s, i) => s.d !== d ? '' : `<div class="cell dish${misc.cooked.includes(i) ? ' done' : ''}"><button class="open" data-a="dish" data-v="${i}">${pic(R[s.r])}<span class="t"><small>${MEAL[s.m]}</small><b>${R[s.r].name}</b><small>${R[s.r].time} мин, ${kc(s)} ккал</small></span></button><button class="icon" data-a="swap" data-v="${i}" aria-label="Заменить: ${R[s.r].name}">${ic('swap')}</button></div>`).join(''), '')}`).join('')}</div>
  <div class="foot pair"><button class="sec" data-a="edit">Анкета</button><button class="sec" data-a="again">Другое меню</button></div>`;
}
function dishView() {
  const s = plan[open], r = R[s.r], f = fac(s), b = E.batch(r, s.m, cfg), n = r.nut, e = { p: n.p * 4, c: n.c * 4, f: n.f * 9 }, tot = e.p + e.c + e.f;
  const nm = { p: 'Белки', c: 'Углеводы', f: 'Жиры' }, fav = cfg.fav.includes(r.id), done = misc.cooked.includes(open), all = cfg.adults + cfg.kids;
  return `<div class="hero" style="${bgOf(r.id)}"><span>${r.emoji}</span>${ownBack ? `<button class="round" data-a="back" aria-label="Назад">${ic('back')}</button>` : ''}</div>
  <div class="body" style="padding-top:18px"><h1>${r.name}</h1><p class="sub">${DAYF[s.d]}, ${MEAL[s.m].toLowerCase()}. Подготовка ${r.prep} мин${r.cook ? `, готовка ${r.cook} мин` : ', готовить не нужно'}.</p>
  <div class="acts"><button class="${on(fav)}" data-a="fav" aria-pressed="${fav}">${ic('heart')}${fav ? 'Любимое' : 'Нравится'}</button><button data-a="swap" data-v="${open}">${ic('swap')}Заменить</button><button data-a="hide">${ic('hide')}Не давать</button><button data-a="shareDish">${ic('share')}Отправить</button></div>
  <div class="group"><div class="pad"><div style="display:flex;justify-content:space-between;gap:12px"><span>На взрослую порцию</span><b style="font-weight:600;white-space:nowrap">${kc(s)} ккал</b></div><div class="mac">${['p', 'c', 'f'].map(k => `<i style="background:var(--${k});width:${e[k] / tot * 100}%"></i>`).join('')}</div>
  <div class="leg">${['p', 'c', 'f'].map(k => `<span><i style="background:var(--${k})"></i><b>${Math.round(n[k] * f)} г</b><small>${nm[k]}</small></span>`).join('')}</div></div></div>
  ${group(`<button class="cell${done ? ' ok' : ''}" data-a="cooked" aria-pressed="${done}">${box}<span class="t"><b>${done ? 'Приготовлено' : 'Отметить приготовленным'}</b></span></button>`, '')}
  ${seg('tab', [['ing', 'Продукты'], ['do', 'Приготовление']], tab)}
  ${tab === 'ing' ? group(r.ing.map(([k, a]) => `<div class="cell">${emo(P[k].emoji)}<span class="t"><b>${P[k].name}</b>${cfg.pantry.includes(k) ? '<small>есть дома</small>' : ''}</span><span class="v">${E.qty(k, a * b)}</span></div>`).join('')) + `<p class="foothint">На всех: ${all} ${plural(all, 'порция', 'порции', 'порций')}. Соль и перец по вкусу.</p>` : `<ol class="group">${r.steps.map(x => `<li class="cell"><span>${x}</span></li>`).join('')}</ol>`}</div>`;
}
const left = i => i.buy - i.need > (P[i.k].unit === 'pc' ? .9 : i.buy * .15);
function listView() {
  const b = bill(), got = misc.got.filter(k => b.items.some(i => i.k === k)).length;
  return `${ownBack ? `<div class="top"><button class="nav" data-a="back">${ic('back')}Меню</button></div>` : ''}
  <div class="body"><h1>Список покупок</h1><p class="sub">${esc(cfg.store)}, ${uah(b.total)}, в корзине ${got} из ${b.items.length}</p>
  ${Object.entries(CATS).map(([c, n]) => { const L = b.items.filter(i => P[i.k].cat === c); return L.length ? `<h2>${n}</h2>${group(L.map(i => { const p = P[i.k], d = misc.got.includes(i.k); return `<div class="cell li${d ? ' done' : ''}"><button class="chk" data-a="got" data-v="${i.k}" aria-pressed="${d}">${box}${emo(p.emoji)}<span class="t"><b>${p.name}</b><small>${E.qty(i.k, i.buy)}${left(i) ? `, нужно ${E.qty(i.k, i.need)}` : ''}</small></span></button><button class="price" data-a="price" data-v="${i.k}" aria-label="Изменить цену: ${p.name}">${p.est && misc.prices[i.k] == null ? '≈ ' : ''}${uah(i.cost)}</button></div>`; }).join(''), '')}` : ''; }).join('')}
  <p class="foothint">Нажми на цену, чтобы вписать настоящую. ${cfg.store === 'АТБ' ? `Цены с сайта АТБ на ${atbDay}, без акций. «≈» значит, что там товара не нашлось и цена примерная.` : `Цены средние за ${PRICE_DATE}. «≈» значит прикидка.`}</p>
  ${b.home.length ? `<h2>Возьми дома</h2>${group(b.home.map(i => `<div class="cell">${emo(P[i.k].emoji)}<span class="t"><b>${P[i.k].name}</b></span><span class="v">${E.qty(i.k, i.need)}</span></div>`).join(''))}` : ''}</div>
  <div class="foot pair">${inTg && tg.Serverless && location.hostname.endsWith('.tgcloud.ai') ? '<button class="sec" data-a="toChat">Прислать в чат</button>' : ''}<button class="cta" data-a="shareList">Отправить список</button></div>`;
}
const listText = () => { const b = bill(); return `🛒 Список покупок, ${cfg.store}, около ${uah(b.total)}\n` + Object.entries(CATS).map(([c, n]) => { const L = b.items.filter(i => P[i.k].cat === c); return L.length ? `\n${n}\n` + L.map(i => `${misc.got.includes(i.k) ? '✅' : '▫️'} ${P[i.k].name}, ${E.qty(i.k, i.buy)}`).join('\n') + '\n' : ''; }).join(''); };

async function share(text) {
  if (inTg) return tg.openTelegramLink('https://t.me/share/url?url=' + encodeURIComponent(' ') + '&text=' + encodeURIComponent(text));
  if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ text }); } catch { /* отменили */ } return; }
  try { await navigator.clipboard.writeText(text); toast('Скопировано, вставляй куда нужно'); } catch { sheet('Скопируй текст', `<pre style="white-space:pre-wrap;user-select:text;font:inherit;margin-top:12px">${esc(text)}</pre>`); }
}

/* ---------- шторка ---------- */
let back2;
function sheet(title, html) { if ($('#sheet').hidden) back2 = document.activeElement; $('#sheet').innerHTML = `<div role="dialog" aria-modal="true" aria-label="${title}"><div class="hd"><h1>${title}</h1><button class="round" data-a="close" aria-label="Закрыть">${ic('close')}</button></div>${html}</div>`; $('#sheet').hidden = false; $('#sheet button').focus({ preventScroll: true }); }
function close() { $('#sheet').hidden = true; $('#sheet').innerHTML = ''; back2?.isConnected && back2.focus({ preventScroll: true }); }
function swapSheet(i) {
  open = view === 'dish' ? open : i; const L = E.alternatives(plan, i, cfg, misc.prices), show = swapAll ? L : L.slice(0, 5);
  sheet('На что заменить', L.length ? group(show.map(({ r, diff }) => { const d = Math.round(diff); return `<button class="cell" style="--in:84px" data-a="put" data-v="${i}:${r.id}">${pic(r)}<span class="t"><b>${r.name}</b><small>${r.time} мин, ${Math.round(r.nut.kcal * E.factor(r, plan[i].m, cfg))} ккал</small></span><span class="diff ${d < 0 ? 'lo' : d > 0 ? 'hi' : ''}">${d ? (d > 0 ? '+' : '−') + uah(Math.abs(d)) : 'та же цена'}</span></button>`; }).join(''), '') + (swapAll || L.length < 6 ? '' : `<button class="link" data-a="more" data-v="${i}">Показать все: ${L.length}</button>`) : '<p class="sub">Других рецептов под твои настройки нет. Ослабь ограничения в анкете.</p>');
}
function priceSheet(k) {
  const p = P[k], per = p.unit === 'pc' ? `за ${p.pack} шт.` : `за ${E.qty(k, p.pack)}`, loose = p.pack <= 100 && p.unit === 'g', cur = E.packPrice(k, misc.prices) * (loose ? 1000 / p.pack : 1);
  sheet(p.name, `<p class="sub">Цена ${loose ? 'за 1 кг' : per}, ₴${p.shop ? `. На сайте АТБ ${atbDay}: ${esc(p.shop)}.` : p.guess ? '. Сейчас это прикидка.' : `. Средняя за ${PRICE_DATE}.`}</p><input class="search" id="pr" inputmode="decimal" value="${(Math.round(cur * 100) / 100).toString().replace('.', ',')}" aria-label="Цена"><button class="cta" data-a="setPrice" data-v="${k}:${loose ? p.pack / 1000 : 1}">Сохранить</button>${misc.prices[k] != null ? `<button class="link" data-a="resetPrice" data-v="${k}">${p.shop ? 'Вернуть цену АТБ' : 'Вернуть среднюю цену'}</button>` : ''}`);
  $('#pr').select();
}

/* ---------- навигация и события ---------- */
const VIEWS = { step: stepView, week: weekView, dish: dishView, list: listView };
let weekY = 0;
function draw() { app.innerHTML = VIEWS[view](); try { const b = view !== 'week' && (view !== 'step' || cfg.step || plan); tg?.BackButton?.[b ? 'show' : 'hide'](); } catch { /* старый клиент */ } }
function go(v) { if (view === 'week') weekY = scrollY; view = v; draw(); scrollTo(0, v === 'week' ? weekY : 0); }
function soft() { const y = scrollY, x = $('.roll')?.scrollLeft, a = document.activeElement?.closest?.('[data-a]'), sel = a && `[data-a="${a.dataset.a}"]${a.dataset.v != null ? `[data-v="${CSS.escape(a.dataset.v)}"]` : ''}`; draw(); if (x) $('.roll').scrollLeft = x; scrollTo(0, y); if (sel) app.querySelector(sel)?.focus({ preventScroll: true }); }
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
  store(v) { cfg.store = v; useStore(v); }, cnt(v) { const k = v.slice(0, -1); cfg[k] = Math.min(8, Math.max(k === 'adults' ? 1 : 0, cfg[k] + (v.endsWith('+') ? 1 : -1))); },
  meals(v) { cfg.meals = flip(cfg.meals, v); }, days(v) { cfg.days = flip(cfg.days, +v).sort((a, b) => a - b); }, alldays() { cfg.days = cfg.days.length === 7 ? [] : [0, 1, 2, 3, 4, 5, 6]; },
  kitchen(v) { cfg.kitchen = flip(cfg.kitchen, v); }, diet(v) { cfg.diet = v; }, styles(v) { cfg.styles = flip(cfg.styles, v); },
  kcal(v) { if (+v) { if (!cfg.kcal) recalc(); } else cfg.kcal = 0; }, body(v) { const [k, x] = v.split(':'); cfg.body[k] = k === 'sex' ? x : +x; recalc(); },
  noall() { cfg.allergies = []; }, allergies(v) { cfg.allergies = flip(cfg.allergies, v); }, dislikes(v) { cfg.dislikes = flip(cfg.dislikes, v); }, pantry(v) { cfg.pantry = flip(cfg.pantry, v); }, cat(v) { cat = v; },
  dish(v) { open = +v; tab = 'ing'; go('dish'); return 1; }, tab(v) { tab = v; },
  swap(v) { swapAll = false; swapSheet(+v); return 1; }, more(v) { swapAll = true; swapSheet(+v); return 1; },
  put(v) { const [i, id] = v.split(':'); plan[i] = { ...plan[i], r: id }; misc.cooked = misc.cooked.filter(x => x !== +i); close(); toast('Заменил, чек пересчитан'); },
  fav() { cfg.fav = flip(cfg.fav, plan[open].r); }, cooked() { misc.cooked = flip(misc.cooked, open); },
  hide() { const s = plan[open], alt = E.alternatives(plan, open, cfg, misc.prices)[0]; if (!alt) return toast('Это последний подходящий рецепт, оставляю'); sheet('Больше не предлагать?', `<p class="sub">«${R[s.r].name}» исчезнет из будущих меню. Сейчас поставлю «${alt.r.name}». Вернуть всё можно кнопкой «Начать с нуля» в анкете.</p><button class="cta" data-a="hideYes" data-v="${alt.r.id}">Не предлагать</button>`); return 1; },
  hideYes(v) { const bad = plan[open].r; cfg.hidden = [...cfg.hidden, bad]; plan[open] = { ...plan[open], r: v }; close(); go('week'); toast('Понял, забыли'); return 1; },
  shareDish() { const s = plan[open], r = R[s.r], b = E.batch(r, s.m, cfg); share(`${r.emoji} ${r.name}\n\n${r.ing.map(([k, a]) => `• ${P[k].name}: ${E.qty(k, a * b)}`).join('\n')}\n\n${r.steps.map((x, i) => `${i + 1}. ${x}`).join('\n')}`); return 1; },
  shareList() { share(listText()); return 1; },
  toChat() { tg.Serverless.call('sendList', { text: listText() }, e => toast(e ? 'Не вышло. Напиши боту /start и попробуй снова' : 'Список уже в чате с ботом')); return 1; },
  got(v) { misc.got = flip(misc.got, v); }, price(v) { priceSheet(v); return 1; },
  setPrice(v) { const [k, m] = v.split(':'), n = num($('#pr').value, 0, 100000, null); if (n == null) { toast('Нужна цена цифрами'); return 1; } misc.prices[k] = n * m * P[k].base / P[k].pack; close(); }, resetPrice(v) { delete misc.prices[v]; close(); },
  again() { est = E.estimate(cfg, misc.prices); if (!est) { toast('Не хватает рецептов под эти настройки'); return 1; } if (misc.got.length || misc.cooked.length) { sheet('Собрать другое меню?', '<p class="sub">Отметки в списке покупок и приготовленные блюда сбросятся.</p><button class="cta" data-a="againYes">Собрать другое</button>'); return 1; } generate(); return 1; },
  againYes() { close(); generate(); return 1; },
  edit() { sheet('Изменить анкету', group(STEPS.map((s, i) => `<button class="cell" data-a="jump" data-v="${i}"><span class="t"><b>${s.t}</b></span>${chev}</button>`).join(''), '') + '<button class="link red" data-a="reset">Начать с нуля</button>'); return 1; },
  jump(v) { close(); cfg.step = +v; enter(); return 1; },
  reset() { sheet('Точно с нуля?', '<p class="sub">Сотру анкету, меню, любимые и скрытые рецепты. Исправленные цены останутся.</p><button class="cta red" data-a="resetYes">Стереть и начать заново</button>'); return 1; },
  resetYes() { close(); cfg = structuredClone(DEF); useStore(''); plan = null; misc = { prices: misc.prices, got: [], cooked: [] }; enter(); return 1; },
};
const NAV = new Set(['back', 'next', 'go', 'close']);
document.addEventListener('click', e => {
  if (e.target.id === 'sheet') return close();
  const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; touched = true; buzz();
  const r = ACT[b.dataset.a](b.dataset.v); if (!NAV.has(b.dataset.a) && !r) soft(); save();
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
const mql = matchMedia('(prefers-color-scheme:dark)');
/* До прихода библиотеки цвет темы берём из параметров запуска */
function hashDark() { try { const n = parseInt(JSON.parse(launch.get('tgWebAppThemeParams')).bg_color.slice(1), 16); return ((n >> 16) * 3 + (n >> 8 & 255) * 6 + (n & 255)) / 10 < 128; } catch { return mql.matches; } }
function theme() {
  const dark = tg ? tg.colorScheme === 'dark' : inTg ? hashDark() : mql.matches, c = dark ? '#000000' : '#F2F2F7';
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'; $('meta[name=theme-color]').content = c;
  if (tg) try { tg.setHeaderColor(c); tg.setBackgroundColor(c); } catch { /* старый клиент */ }
}
const start = () => { cfg.step = Math.min(cfg.step, STEPS.length - 1); if (plan) go(new URLSearchParams(location.search).get('tab') === 'list' ? 'list' : 'week'); else enter(); };
theme(); mql.addEventListener('change', theme);
const loc = local(); take(loc);
start();

function attach(ok) {
  tg = ok && window.Telegram?.WebApp || null;
  if (!tg?.initData) { tg = null; ownBack = true; live0 = true; return soft(); }
  tg.ready(); tg.expand(); theme();
  try { tg.onEvent('themeChanged', theme); tg.BackButton.onClick(goBack); } catch { /* старый клиент */ }
  if (!tg.isVersionAtLeast?.('6.1')) ownBack = true;
  soft(); // «Назад» и кнопки, которым нужен Telegram
  if (!tg.isVersionAtLeast?.('6.9')) { live0 = true; return; }
  cloud = tg.CloudStorage;
  fromCloud(loc?.at || 0).then(d => {
    live0 = true;
    // На новом устройстве сохранённое в облаке важнее пары нажатий, сделанных до его ответа
    if (d && (!touched || !loc)) { close(); take(d); start(); } else if (touched) save();
  });
}
if (inTg) window.dotyanuTg.then(attach); else live0 = true;
