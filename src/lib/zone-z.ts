// مطعم Zone Z — منيو محلي مميّز يظهر كأول مطعم في التطبيق.
// الأسعار بالقروش (جنيه × 100) زي باقي بيانات التطبيق.

import type { Product, Store } from "@/lib/types";
import cover from "@/assets/zone-z-cover.jpg";
import logo from "@/assets/zone-z-logo.jpg";

export const ZONE_Z_ID = "zone-z";

// مخفي مؤقتًا من العرض لحين استكمال بياناته في الباك اند — اقلبها true لإرجاعه
export const ZONE_Z_ENABLED = false;

const U = (id: string) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=800&h=800&q=80`;

const IMG = {
  waffle: U("1562376552-0d160a2f238d"),
  soda: U("1600271886742-f049cd451bba"),
  smoothie: U("1505252585461-04db1eb84625"),
  juice: U("1613478223719-2ab802602423"),
  cocktail: U("1536935338788-846bb9981813"),
  shake: U("1572490122747-3968b75cc699"),
  iceCream: U("1497034825429-c343d7c6a68f"),
  coffee: U("1495474472287-4d71bcdd2085"),
  iceCoffee: U("1461023058943-07fcbe16d735"),
  hot: U("1447933601403-0c6688de566e"),
  pancake: U("1567620905732-2d1ec7ab7445"),
  dessert: U("1486427944299-d1955d23e34d"),
  casserole: U("1504674900247-0877df9cc836"),
  madness: U("1551024506-0bccd828d307"),
  pizza: U("1513104890138-7c749659a591"),
  sandwich: U("1553909489-cd47e0907980"),
  crepe: U("1519676867240-f03562e64548"),
  calzone: U("1513104890138-7c749659a591"),
  spaghetti: U("1621996346565-e3dbc646d9a9"),
  meal: U("1562967914-608f82629710"),
  extras: U("1573080496219-bb080dd4f877"),
};

export const ZONE_Z_STORE: Store = {
  _id: ZONE_Z_ID,
  name: "Zone Z",
  description: "وافل وكريب وبيتزا ومشروبات — Where happiness becomes reality · مفتوح 24 ساعة",
  type: "restaurant",
  logo,
  cover,
  isOpen: true,
  deliveryFee: 1500,
  rating: 4.9,
  minOrder: 5000,
  etaMinutes: 30,
  address: "الجمالية - دهشور - الطريق الجديد، أمام مسجد الخلفاء",
  phone: "01044371067",
  pickupEnabled: true,
};

type Row = [name: string, egp: number];

function section(category: string, image: string, rows: Row[], slug: string): Product[] {
  return rows.map(([name, egp], i) => ({
    _id: `${ZONE_Z_ID}-${slug}-${i + 1}`,
    name,
    price: Math.round(egp * 100),
    image,
    category,
    isAvailable: true,
  }));
}

/** بيتزا بمقاسين: السعر الأساسي L مع اختيار XL */
function pizzaRows(rows: Array<[string, number | null, number]>): Product[] {
  return rows.map(([name, l, xl], i) => {
    const base = l ?? xl;
    const options =
      l == null
        ? undefined
        : [
            {
              title: "الحجم",
              required: true,
              maxChoices: 1,
              choices: [
                { label: "وسط L", extraPrice: 0 },
                { label: "كبير XL", extraPrice: Math.max(0, Math.round((xl - l) * 100)) },
              ],
            },
          ];
    return {
      _id: `${ZONE_Z_ID}-pizza-${i + 1}`,
      name: `بيتزا ${name}`,
      price: Math.round(base * 100),
      image: IMG.pizza,
      category: "بيتزا",
      isAvailable: true,
      ...(options ? { options } : {}),
    } satisfies Product;
  });
}

/** قهوة إسبشيالتي: ساخن أساسي مع خيار مثلج */
function coffeeRows(rows: Array<[string, number, number]>): Product[] {
  return rows.map(([name, hot, ice], i) => ({
    _id: `${ZONE_Z_ID}-coffee-${i + 1}`,
    name,
    price: Math.round(hot * 100),
    image: IMG.coffee,
    category: "إسبشيالتي كوفي",
    isAvailable: true,
    options: [
      {
        title: "طريقة التقديم",
        required: true,
        maxChoices: 1,
        choices: [
          { label: "ساخن", extraPrice: 0 },
          { label: "مثلج (Ice)", extraPrice: Math.max(0, Math.round((ice - hot) * 100)) },
        ],
      },
    ],
  }));
}

export const ZONE_Z_MENU: Record<string, Product[]> = {
  "وافل": section(
    "وافل",
    IMG.waffle,
    [
      ["وافل كلاسيك", 75],
      ["وافل نوتيلا", 85],
      ["وافل لوتس", 85],
      ["وافل وايت", 90],
      ["وافل كيندر", 100],
      ["وافل فسدق", 110],
      ["وافل أوريو", 90],
      ["وافل فروت", 100],
      ["وافل ميكس", 100],
      ["وافل زون", 120],
    ],
    "waffle",
  ),
  "بان كيك": section(
    "بان كيك",
    IMG.pancake,
    [
      ["بان كيك كلاسيك", 75],
      ["بان كيك نوتيلا", 85],
      ["بان كيك أوريو", 85],
      ["بان كيك لوتس", 85],
      ["بان كيك كيندر", 100],
      ["بان كيك فسدق", 110],
      ["بان كيك فروت", 100],
    ],
    "pancake",
  ),
  "بيتزا": pizzaRows([
    ["مارجريتا", 140, 160],
    ["أجبان", 150, 180],
    ["مشروم", 190, 220],
    ["سوبر سوبريم", 200, 235],
    ["تشيكن رانش", 210, 180],
    ["تشيكن باربكيو", 150, 190],
    ["ميكس فراخ", 210, 180],
    ["ميكس لحوم", 190, 160],
    ["بيروني", 190, 190],
    ["سموك تركي", 185, 185],
    ["بسطرمة", 210, 250],
    ["فور سيزون", null, 260],
    ["زون ميكس", null, 350],
  ]),
  "كالزوني": section(
    "كالزوني",
    IMG.calzone,
    [
      ["كالزوني ميكس جبن", 110],
      ["كالزوني ميكس لحوم", 140],
      ["كالزوني ميكس فراخ", 150],
    ],
    "calzone",
  ),
  "سباجيتي": section(
    "سباجيتي",
    IMG.spaghetti,
    [
      ["سباجيتي صوص أحمر", 75],
      ["سباجيتي وايت صوص", 85],
      ["سباجيتي ميكس جبن", 100],
      ["سباجيتي ميكس فراخ", 120],
      ["سباجيتي ميكس لحوم", 130],
    ],
    "spaghetti",
  ),
  "وجبات": section(
    "وجبات",
    IMG.meal,
    [
      ["شيش طاووق", 170],
      ["كفتة", 200],
      ["استربس", 180],
      ["ناجتس أطفال", 100],
    ],
    "meal",
  ),
  "طواجن": section(
    "طواجن",
    IMG.casserole,
    [
      ["طاجن نوتيلا", 80],
      ["طاجن أوريو", 90],
      ["طاجن لوتس", 120],
      ["طاجن كيندر", 85],
      ["طاجن فسدق", 100],
      ["أم علي مكسرات", 85],
      ["أم علي فواكه", 100],
    ],
    "casserole",
  ),
  "المجانين": section(
    "المجانين",
    IMG.madness,
    [
      ["تشيز مادنس", 120],
      ["مادنس أوريو", 120],
      ["فروت مادنس", 130],
      ["مادنس زون", 150],
    ],
    "madness",
  ),
  "ديسيرت": section(
    "ديسيرت",
    IMG.dessert,
    [
      ["مولتن كيك", 80],
      ["تشوكليت كيك", 75],
      ["ريد فيلفيت", 80],
      ["تشيز كيك", 70],
      ["رول زون", 70],
      ["صلي (Sally)", 200],
    ],
    "dessert",
  ),
  "ميلك شيك": section(
    "ميلك شيك",
    IMG.shake,
    [
      ["ميلك شيك لوتس", 85],
      ["ميلك شيك كيندر", 90],
      ["ميلك شيك فسدق", 90],
      ["ميلك شيك سنيكرز", 90],
      ["ميلك شيك موز", 80],
      ["ميلك شيك باشن", 80],
    ],
    "shake",
  ),
  "سموذي": section(
    "سموذي",
    IMG.smoothie,
    [
      ["سموذي مانجو", 65],
      ["سموذي فراولة", 65],
      ["سموذي كيوي", 70],
      ["سموذي خوخ", 65],
      ["سموذي أناناس", 70],
      ["سموذي بطيخ", 65],
      ["سموذي ليمون نعناع", 60],
      ["سموذي تفاح أخضر", 65],
      ["سموذي بلو بيري", 70],
      ["سموذي ميكس بيري", 70],
      ["سموذي باشن فروت", 75],
    ],
    "smoothie",
  ),
  "عصائر فريش": section(
    "عصائر فريش",
    IMG.juice,
    [
      ["عصير مانجو", 70],
      ["عصير فراولة", 70],
      ["عصير جوافة", 60],
      ["عصير برتقال", 55],
      ["عصير بطيخ", 60],
      ["عصير كيوي", 75],
      ["عصير ليمون", 50],
      ["عصير ليمون نعناع", 55],
      ["عصير أفوكادو", 80],
      ["موز باللبن", 65],
      ["عصير رمان", 70],
    ],
    "juice",
  ),
  "كوكتيل": section(
    "كوكتيل",
    IMG.cocktail,
    [
      ["كوكتيل مانجو", 70],
      ["كوكتيل فراولة", 70],
      ["كوكتيل كيوي", 80],
      ["كوكتيل أفوكادو", 90],
      ["كوكتيل مانجو بيري", 90],
      ["كوكتيل مانجو خوخ", 80],
      ["كوكتيل برتقال خوخ", 75],
      ["كوكتيل برتقال رمان", 75],
      ["كوكتيل كيوي ليمون", 80],
      ["كوكتيل زون", 100],
    ],
    "cocktail",
  ),
  "صودا كوكتيل": section(
    "صودا كوكتيل",
    IMG.soda,
    [
      ["صودا زون", 55],
      ["صودا تفاح", 55],
      ["صودا فراولة", 55],
      ["صودا بلو", 60],
      ["صودا كيوي", 60],
      ["صودا باشن", 65],
    ],
    "soda",
  ),
  "إسبشيالتي كوفي": coffeeRows([
    ["قهوة تركي", 100, 140],
    ["قهوة تركي دبل", 110, 140],
    ["قهوة فرنساوي", 100, 120],
  ]),
  "إضافات": section(
    "إضافات",
    IMG.extras,
    [
      ["بطاطس", 45],
      ["ثومية", 15],
      ["مخلل", 15],
      ["صوص", 20],
      ["بوبا", 25],
      ["فليفر", 15],
      ["مكسرات", 25],
    ],
    "extras",
  ),
};

/** أصناف مختارة تظهر في العروض السريعة (الفلاش) */
export const ZONE_Z_FLASH_IDS = [
  `${ZONE_Z_ID}-waffle-10`, // وافل زون
  `${ZONE_Z_ID}-pizza-13`, // زون ميكس
  `${ZONE_Z_ID}-shake-1`, // ميلك شيك لوتس
];

export function zoneZProducts(): Product[] {
  return Object.values(ZONE_Z_MENU).flat();
}

export function zoneZProduct(id: string): Product | undefined {
  return zoneZProducts().find((p) => p._id === id);
}

/** هل الفلاتر الحالية تسمح بظهور Zone Z في القائمة؟ */
export function zoneZMatches(p: { type?: string; q?: string; category?: string }): boolean {
  if (p.type && p.type !== "all" && p.type !== "restaurant") return false;
  if (p.category && !["pizza", "coffee", "juice", "sweets"].includes(p.category)) return false;
  const q = p.q?.trim().toLowerCase();
  if (q) {
    const hay = `zone z زون وافل بيتزا كريب عصائر قهوة شيك ${ZONE_Z_STORE.description}`.toLowerCase();
    if (!hay.includes(q)) return false;
  }
  return true;
}
