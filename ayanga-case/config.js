// ============================================================
//  Ayanga Store — Бэлгийн хайрцаг: ТОХИРГОО
//  Бэлэг, магадлал, үлдэгдлийг зөвхөн энэ файлд солино.
//  (Сервер ч, дэлгэц ч энэ нэг файлыг уншдаг.)
// ============================================================

export default {
  campaign: "Аянга буусан шинэ жил",
  campaignSub: "Худалдан авалт бүр бэлэг эргүүлэх эрхтэй",

  branches: [
    { id: "mntower", name: "MN Tower" },
    { id: "tara", name: "Тара Центр" },
    { id: "dragon", name: "Шинэ Драгон" },
    { id: "central", name: "Central Mall" },
  ],

  // Худалдан авалтын дүнгээр эрхийн тоо.
  // max: энэ дүн хүртэл (₮). Сүүлийнх нь хязгааргүй.
  tiers: [
    { id: "t1", label: "1 сая хүртэл", max: 1_000_000, spins: 3 },
    { id: "t2", label: "1–3 сая", max: 2_999_999, spins: 5 },
    { id: "t3", label: "3 саяас дээш", max: Infinity, spins: 7 },
  ],

  // Upgrade нөхцлөөр авбал нэмэлт эрх (0 болгож унтраана)
  upgradeBonus: 2,

  // rarity: common | uncommon | rare | legendary | empty
  // stock: салбар бүрийн анхны үлдэгдэл. -1 = хязгааргүй (купон гэх мэт)
  // w: [3 эрх, 5 эрх, 7 эрх] — эрх тус бүрийн жин. Их байх тусам олон унана.
  //    3 эрхтэй хүнд том бэлэг унах магадлал өндөр, 7 эрхтэйд жижиг нь голлоно.
  // image: бүтээгдэхүүний зураг (assets/ дотор). Одоо байгаа нь ДЕМО дүрс — жинхэнэ зургаар солино.
  // ЖИШЭЭ ЖАГСААЛТ — дараа нь жинхэнэ бэлгүүдээр солино.
  prizes: [
    { id: "airpods",  name: "AirPods 4",            tag: "Онцгой бэлэг", rarity: "legendary", stock: 2,  w: [3, 2, 1],    image: "assets/demo/earbuds.svg" },
    { id: "cp100",    name: "100'000₮ купон",        tag: "Купон",        rarity: "rare",      stock: -1, w: [6, 4, 2],    image: "assets/demo/coupon100.svg" },
    { id: "powerbank",name: "Power bank 10'000 mAh", tag: "Дагалдах",     rarity: "rare",      stock: 6,  w: [10, 7, 4],   image: "assets/demo/powerbank.svg" },
    { id: "cp50",     name: "50'000₮ купон",         tag: "Купон",        rarity: "uncommon",  stock: -1, w: [13, 10, 7],  image: "assets/demo/coupon50.svg" },
    { id: "case",     name: "Утасны гэр",            tag: "Дагалдах",     rarity: "uncommon",  stock: 25, w: [17, 17, 16], image: "assets/demo/case.svg" },
    { id: "glass",    name: "Дэлгэцийн хамгаалалт",  tag: "Дагалдах",     rarity: "common",    stock: 30, w: [16, 18, 20], image: "assets/demo/glass.svg" },
    { id: "grip",     name: "Ayanga утасны холдер",  tag: "Мерч",         rarity: "common",    stock: 40, w: [13, 16, 19], image: "assets/demo/grip.svg" },
    { id: "socks",    name: "Ayanga оймс",           tag: "Мерч",         rarity: "common",    stock: 40, w: [12, 14, 16], image: "assets/demo/socks.svg" },
    { id: "cp20",     name: "20'000₮ купон",         tag: "Купон",        rarity: "common",    stock: -1, w: [10, 12, 15], image: "assets/demo/coupon20.svg" },

    // Хоосон хэсэг — давтагдаж болно. empty: true
    { id: "thanks",   name: "Баярлалаа",             tag: "Хоосон", rarity: "empty", empty: true, stock: -1, w: [18, 24, 30], image: "assets/demo/thanks.svg" },
  ],

  // ДҮРЭМ:
  // • Нэг хүнд (нэг баримтад) нэг бэлэг хоёр удаа унахгүй. Зөвхөн хоосон хэсэг давтагдана.
  // • Хүн бүр дор хаяж нэг бэлэг авна: сүүлийн эргэлт хүртэл бэлэг аваагүй бол
  //   сүүлийн эргэлтэд хоосон хэсэг унахгүй.
  // • Бэлэг заавал өгөх ёстой ч сонгох бэлэг үлдээгүй үед өгөх бэлэг (хязгааргүй байх ёстой):
  fallbackPrize: "cp20",
};
