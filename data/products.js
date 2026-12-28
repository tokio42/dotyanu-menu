// Товары. Формат строки:
// id | название | эмодзи | отдел | ед. | упаковка | цена упаковки, грн | ккал | белки | жиры | углеводы (на 100 г) | метки | источник
// ед.: g, ml или pc (штуки). У штучных товаров после ед. указан вес одной штуки: pc55
// источник: m = средняя цена супермаркетов за ноябрь 2026 (index.minfin.com.ua), e = моя прикидка, проверь по чеку
// У весового товара «упаковка» — шаг взвешивания, цена указана за этот шаг.
import { ATB } from './atb.js';
const RAW = `
egg|Яйца|🥚|dairy|pc55|10|74.5|155|12.6|10.6|1.1|egg animal|m
milk|Молоко|🥛|dairy|ml|900|67.4|52|2.9|2.6|4.7|milk animal|m
kefir|Кефир|🥛|dairy|ml|950|67.1|50|3|2.5|4|milk animal|m
smetana|Сметана 15%|🥣|dairy|g|350|61.6|160|2.6|15|3.6|milk animal|m
butter|Сливочное масло|🧈|dairy|g|200|112.6|660|0.8|72.5|1.3|milk animal|m
curd|Творог 9%|🍚|dairy|g|300|112.7|159|16.7|9|2|milk animal|m
cheese|Твёрдый сыр|🧀|dairy|g|100|58.4|350|25|27|1|milk animal|m
cream|Сливки 10%|🥛|dairy|ml|200|41.1|118|2.8|10|4.5|milk animal|m
yogurt|Йогурт|🥣|dairy|g|300|45|62|4|3|4.8|milk animal|e
feta|Брынза или фета|🧀|dairy|g|200|95|265|15|21|3|milk animal|e
chicken|Куриное филе|🍗|meat|g|100|22.9|113|23|1.9|0|poultry meat animal|m
thigh|Куриные бёдра|🍗|meat|g|100|13.6|185|17|13|0|poultry meat animal|m
turkey|Индейка, филе|🦃|meat|g|100|26|115|23|2|0|turkey meat animal|e
pork|Свинина, лопатка|🥩|meat|g|100|22.3|230|17.5|17.5|0|pork meat animal|m
beef|Говядина|🥩|meat|g|100|42.9|187|19|12|0|beef meat animal|m
mince|Фарш свино-говяжий|🥩|meat|g|100|26|250|17|20|0|pork beef meat animal|e
liver|Куриная печень|🍖|meat|g|100|11|125|19|5|1|liver poultry meat animal|e
wieners|Сосиски|🌭|meat|g|100|30.6|260|11|23|2|pork meat animal soy milk|m
bacon|Бекон|🥓|meat|g|50|27.5|400|14|38|1|pork meat animal|m
hake|Хек мороженый|🐟|fish|g|100|23|86|16.6|2.2|0|fish animal|e
mackerel|Скумбрия|🐟|fish|g|100|47.5|205|18.5|14|0|fish animal|m
salmon|Лосось|🍣|fish|g|100|95|205|20|13.5|0|salmon fish animal|e
tuna|Тунец в банке|🐟|fish|g|160|85|116|25|1|0|fish animal|e
sardine|Сардины в банке|🐟|fish|g|230|93.2|200|20|13|0|fish animal|m
shrimp|Креветки|🦐|fish|g|250|140|95|20|1.5|0|seafood animal|e
potato|Картофель|🥔|veg|g|100|1.55|77|2|0.4|16.5||m
onion|Лук|🧅|veg|g|100|1.85|41|1.4|0.2|8.5|onion|m
carrot|Морковь|🥕|veg|g|100|1.7|35|1.3|0.1|7||m
cabbage|Капуста|🥬|veg|g|500|8.6|27|1.8|0.1|4.7||m
beet|Свёкла|🍠|veg|g|100|1.83|42|1.5|0.1|9||m
tomato|Помидоры|🍅|veg|g|100|13.9|20|1|0.2|3.8|tomato|m
cucumber|Огурцы|🥒|veg|g|100|15|15|0.8|0.1|2.8||m
pepper|Болгарский перец|🫑|veg|g|100|25|27|1.2|0.2|5.3|pepper|m
zucchini|Кабачок|🥒|veg|g|100|9|24|0.6|0.3|4.6|zucchini|e
eggplant|Баклажан|🍆|veg|g|100|11|25|1.2|0.1|4.5|eggplant|e
pumpkin|Тыква|🎃|veg|g|100|2.5|26|1|0.1|5|pumpkin|e
broccoli|Брокколи замороженная|🥦|veg|g|400|75|34|2.8|0.4|4.4|broccoli|e
vegmix|Овощная смесь замороженная|🥦|veg|g|400|70|45|2.5|0.3|7.5|broccoli|e
mushroom|Шампиньоны|🍄|veg|g|100|15.1|27|4.3|1|0.5|mushroom|m
garlic|Чеснок|🧄|veg|g|50|8.3|143|6.5|0.5|30|garlic|m
dill|Укроп|🌿|veg|g|50|26.5|40|2.5|0.5|6.3||m
parsley|Петрушка|🌿|veg|g|50|21.9|49|3.7|0.4|7.6||m
cilantro|Кинза|🌿|veg|g|30|25|23|2.1|0.5|2|cilantro|e
salad|Салатные листья|🥗|veg|g|170|78.4|16|1.4|0.2|2||m
avocado|Авокадо|🥑|veg|pc140|1|45|160|2|15|2|avocado|e
apple|Яблоки|🍎|veg|g|100|3.4|47|0.4|0.4|9.8||m
banana|Бананы|🍌|veg|g|100|8.05|95|1.5|0.5|21|banana|m
lemon|Лимон|🍋|veg|g|100|10|34|0.9|0.1|3||m
berries|Ягоды замороженные|🍓|veg|g|300|100|45|0.8|0.4|9||e
buckwheat|Гречка|🌾|grocery|g|1000|88|330|12.6|3.3|62||m
rice|Рис|🍚|grocery|g|1000|63.2|344|6.7|0.7|78||m
pasta|Макароны|🍝|grocery|g|1000|35.7|344|11|1.3|70.5|gluten|m
oats|Овсяные хлопья|🥣|grocery|g|500|32|352|12.3|6.1|59.5|gluten|e
bulgur|Булгур|🌾|grocery|g|500|45|342|12.3|1.3|63|gluten|e
millet|Пшено|🌾|grocery|g|1000|54|342|11.5|3.3|66||m
semolina|Манка|🌾|grocery|g|800|41.5|333|10.3|1|70|gluten|m
flour|Мука|🌾|grocery|g|1000|35.9|334|10.3|1.1|70|gluten|m
lentils|Чечевица красная|🫘|grocery|g|500|50|330|24|1.5|50|legume|e
chickpeas|Нут в банке|🫘|grocery|g|400|52|120|6.5|2.2|17|legume|e
beans|Фасоль в банке|🫘|grocery|g|400|45|95|6.5|0.5|15|legume|e
corn|Кукуруза в банке|🌽|grocery|g|420|47.5|75|2.5|1|14||m
peas|Горошек в банке|🟢|grocery|g|410|47|55|3.6|0.2|8|legume|m
tpaste|Томатная паста|🥫|grocery|g|350|99|90|4.5|0.5|18|tomato|m
pickles|Солёные огурцы|🥒|grocery|g|500|117.3|13|0.8|0.1|2|pickles|m
sauerkraut|Квашеная капуста|🥬|grocery|g|500|75|22|1.5|0.1|3||e
olives|Оливки|🫒|grocery|g|170|75.3|145|1|15|1|olives|m
oil|Подсолнечное масло|🌻|grocery|ml|850|103.3|884|0|100|0||m
sugar|Сахар|🍬|grocery|g|1000|35.8|398|0|0|99.8||m
honey|Мёд|🍯|grocery|g|250|60|320|0.8|0|80|honey|e
nuts|Грецкие орехи|🌰|grocery|g|100|38|655|15|65|7|nuts|e
pbutter|Арахисовая паста|🥜|grocery|g|300|150|600|25|50|13|peanut|e
sesame|Кунжут|⚪|grocery|g|50|18|570|19|49|12|sesame|e
soysauce|Соевый соус|🍶|grocery|ml|200|50|55|7|0|6|soy gluten|e
tofu|Тофу|⬜|grocery|g|200|95|120|12|7|2|soy|e
raisins|Изюм|🍇|grocery|g|100|30|290|2.5|0.5|66||e
cocoa|Какао|🍫|grocery|g|80|45|290|24|15|20||e
bread|Хлеб пшеничный|🍞|bread|g|650|53.3|245|8|1.5|49|gluten|m
rye|Хлеб ржаной|🍞|bread|g|950|50|210|6.5|1.2|41|gluten|m
lavash|Лаваш|🫓|bread|g|230|35.3|275|9|1.2|56|gluten|m
`;
export const CATS = { meat: 'Мясо', fish: 'Рыба и морепродукты', dairy: 'Молочное и яйца', veg: 'Овощи, фрукты, зелень', grocery: 'Бакалея', bread: 'Хлеб' };
export const PRICE_DATE = 'ноябрь 2026';
export const P = {};
for (const line of RAW.trim().split('\n')) {
  const [id, name, emoji, cat, u, pack, price, kcal, p, f, c, tags, src] = line.split('|');
  const pc = u.startsWith('pc');
  P[id] = { id, name, emoji, cat, unit: pc ? 'pc' : u, gpc: pc ? +u.slice(2) : 1, pack: +pack, price: +price,
    base: +pack, avg: +price, guess: src === 'e', shop: '',
    kcal: +kcal, p: +p, f: +f, c: +c, tags: tags ? tags.split(' ') : [], est: src === 'e' };
}
/** Подставляет упаковки и цены выбранного магазина. Чего в нём не нашли, остаётся средним и помечается «≈». */
export function useStore(name) {
  const S = name === 'АТБ' ? ATB : null;
  for (const k in P) { const p = P[k], i = S?.[k]; p.pack = i ? i[0] : p.base; p.price = i ? i[1] : p.avg; p.shop = i ? i[2] : ''; p.est = S ? !i : p.guess; }
}
