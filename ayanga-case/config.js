// ============================================================
//  Ayanga Store — SPIN & WIN: ТОХИРГОО
//  Бэлэг, салбар бүрийн тоо, эрхийн шатыг зөвхөн энэ файлд солино.
//  (Сервер ч, дэлгэц ч энэ нэг файлыг уншдаг.)
// ============================================================

export default {
  campaign: "SPIN & WIN",
  campaignSub: "Худалдан авалт бүртээ 2, 3, 4 SPIN эргүүл",

  branches: [
    { id: "mntower", name: "MN Tower" },
    { id: "dragon", name: "Шинэ Драгон" },
    { id: "central", name: "Central Mall" },
    { id: "tara", name: "Тара Центр" },
  ],

  // Худалдан авалтын дүнгээр SPIN-ий тоо. max: энэ дүн хүртэл (₮).
  // ⚠ 2–3 саяын хооронд 3 spin гэж үзсэн — өөрчлөх бол энд засна.
  // Худалдан авалтын дүнгээр SPIN-ий тоо ба бэлгийн сан (pool). max: энэ дүн хүртэл (₮).
  // Excel: Spin_Win_Rules_2026_1.xlsx
  tiers: [
    { id: "t1", label: "1 сая хүртэл", max: 1_000_000, spins: 2 },
    { id: "t2", label: "1–3 сая", max: 2_999_999, spins: 3 },
    { id: "t3", label: "3 саяас дээш", max: Infinity, spins: 4 },
  ],

  // ДҮРЭМ (сервер дээр хэрэгждэг):
  // 1. Салбар + дүнгээр тохирох SPIN-ий сангаас л бэлэг гарна. Өөр салбарынх хэрэглэхгүй.
  // 2. N эргэлтийн яг нэг нь бэлэг. 1-р эргэлт дээр хэзээ ч гарахгүй (2..N-ээс санамсаргүй).
  //    Бусад бүх эргэлт «Баярлалаа» (бэлгийн өмнөх ч, дараах ч).
  // 3. Бэлгийг тухайн сангийн үлдэгдлийн тоогоор жигнэж сонгоно, 1-ийг хасна.
  // 4. Сан дуусвал өөрийн салбарын доод сан (4→3→2), дараа нь дээд сангаас өгнө.
  //    Бусад салбараас хэзээ ч өгөхгүй. Аль сангаас гарсныг түүхэнд «Нөөцөөс» гэж тэмдэглэнэ.
  //
  // stock: { салбар: [2 SPIN, 3 SPIN, 4 SPIN] } — сан тус бүрийн тоо.
  // code: барааны код (Item No.) — түүх, Excel-ийн эхний баганад.
  // rarity: legendary = СУПЕР бэлэг (утас, таблет, Galaxy Fit3). Бусад нь зөвхөн харагдах байдал.
  prizes: [
    { id: "a08_green", code: "MOS03054",   name: "Galaxy A08",   tag: "Ногоон · 64GB",   rarity: "legendary", image: "assets/gifts/a08_green.png", stock: { dragon: [0,0,1], tara: [0,0,1] } },
    { id: "a08_blue", code: "MOS03053",    name: "Galaxy A08",   tag: "Хар хөх · 64GB",  rarity: "legendary", image: "assets/gifts/a08_blue.png",  stock: { central: [0,0,1] } },
    { id: "tab_a11", code: "COS04005",     name: "Galaxy Tab A11", tag: "64GB · Silver", rarity: "legendary", image: "assets/gifts/tab_a11.png",   stock: { dragon: [0,0,1] } },
    { id: "watch8", code: "WES01008",      name: "Galaxy Watch8", tag: "40mm · Dark Grey", rarity: "rare", image: "assets/gifts/watch8.png",      stock: { central: [0,0,1] } },
    { id: "av_adapter", code: "MOA07010",  name: "Lightning Digital AV Adapter", tag: "Apple", rarity: "rare", image: "assets/gifts/av_adapter.png", stock: { tara: [0,0,1] } },
    { id: "miband8pro", code: "WEX01005",  name: "Mi Band 8 Pro", tag: "Xiaomi · Black", rarity: "rare", image: "assets/gifts/miband8pro.png",     stock: { dragon: [0,0,1] } },
    { id: "fit3_graphite", code: "WES01004", name: "Galaxy Fit3", tag: "Graphite",      rarity: "legendary", image: "assets/gifts/fit3_graphite.png",  stock: { mntower: [0,0,2] } },
    { id: "fit3_silver", code: "WES01007", name: "Galaxy Fit3",  tag: "Silver",         rarity: "legendary", image: "assets/gifts/fit3_silver.png",    stock: { mntower: [0,0,2] } },
    { id: "watch_band", code: "WEA01052",  name: "Apple Watch оосор", tag: "Apple",     rarity: "rare", image: "assets/gifts/watch_band.png",     stock: { mntower: [0,0,1] } },
    { id: "mega30",      name: "Mega Coffee 30’000₮", tag: "Эрхийн бичиг", rarity: "uncommon", logo: "assets/gifts/mgc_logo.png", amount: "30’000₮", bg: "#FFDE00", stock: { mntower: [0,5,7], dragon: [0,5,7], central: [0,5,7], tara: [0,5,7] } },
    { id: "internom",    name: "Интерном", tag: "Эрхийн бичиг", rarity: "uncommon", logo: "assets/gifts/internom_logo.png", stock: { mntower: [3,2,0], dragon: [2,1,0], central: [2,1,0], tara: [2,1,0] } },
    { id: "earpods", code: "WEA02024",     name: "EarPods",      tag: "Lightning · Apple", rarity: "uncommon", image: "assets/gifts/earpods.png",  stock: { mntower: [0,10,0], tara: [0,5,0] } },
    { id: "dex_cable", code: "WES03001",   name: "DeX кабель",   tag: "Samsung",        rarity: "uncommon", image: "assets/gifts/dex_cable.png",  stock: { tara: [0,1,0] } },
    { id: "pencil_tips", code: "COA08005", name: "Apple Pencil хошуу", tag: "Apple",    rarity: "uncommon", image: "assets/gifts/pencil_tips.png", stock: { mntower: [0,1,0] } },
    { id: "adapter_20w", code: "MOA07005", name: "20W USB-C адаптер", tag: "Apple",     rarity: "common", image: "assets/gifts/adapter_20w.png",  stock: { mntower: [0,8,2], dragon: [0,4,1], central: [0,8,2], tara: [0,4,1] } },
    { id: "cable_usbc_ltn", code: "MOA07004", name: "USB-C → Lightning кабель", tag: "1м · Apple", rarity: "common", image: "assets/gifts/cable_usbc_ltn.png", stock: { mntower: [5,0,0], dragon: [5,0,0], central: [3,0,0] } },
    { id: "mega10",      name: "Mega Coffee 10’000₮", tag: "Эрхийн бичиг", rarity: "common", logo: "assets/gifts/mgc_logo.png", amount: "10’000₮", bg: "#FFDE00", stock: { mntower: [40,0,0], dragon: [40,0,0], central: [40,0,0], tara: [40,0,0] } },

    // Хоосон эргэлт — тоологдохгүй
    { id: "thanks", name: "Баярлалаа", tag: "Ayanga Store", rarity: "empty", empty: true, image: "assets/demo/thanks.svg" },
  ],
};

// Салбар, сан (0=2 SPIN, 1=3 SPIN, 2=4 SPIN) дахь анхны тоо
export function initialStock(prize, branch, tier) {
  if (prize.empty) return 0;
  const s = prize.stock && prize.stock[branch];
  if (!s) return 0;
  return tier === undefined ? s.reduce((a, n) => a + n, 0) : s[tier] || 0;
}
