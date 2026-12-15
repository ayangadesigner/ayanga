import { hasRedis, pipeline, redis } from "./_lib/redis.js";
import { CONFIG, K, tierFor, isBranch, send, readBody, getStock, role, availableFor } from "./_lib/core.js";
import { randomUUID } from "node:crypto";

// Ажилтан баримтын дугаар, дүнг оруулж эрх нээнэ.
// test: true — зөвхөн админ PIN-ээр. Үлдэгдэл хасахгүй, логт орохгүй, баримт шаардахгүй.
export default async function handler(req, res) {
  if (req.method !== "POST") return send(res, 405, { error: "POST only" });
  if (!hasRedis) return send(res, 503, { error: "Redis холбогдоогүй" });
  try {
    const { pin, branch, receipt, amount, test } = await readBody(req);
    // Туршилт PIN шаардахгүй: үлдэгдэл хасахгүй, түүхэнд бичигдэхгүй тул аюулгүй
    if (!test && !role(pin)) return send(res, 401, { error: "PIN буруу байна" });
    if (!isBranch(branch)) return send(res, 400, { error: "Салбар буруу" });
    const amt = Number(amount);
    if (!(amt > 0)) return send(res, 400, { error: "Дүн оруулна уу" });

    const tier = tierFor(amt);
    const stock = await getStock(branch);
    if (!test && availableFor(stock, CONFIG.tiers.length - 1) <= 0) return send(res, 409, { error: "Энэ салбарын бүх бэлэг дууссан байна. Админд мэдэгдэнэ үү." });

    let r = String(receipt || "").trim();
    if (!test) {
      if (!r) return send(res, 400, { error: "Баримтын дугаар оруулна уу" });
      const ok = await redis("SET", K.receipt(r), branch, "NX", "EX", 90 * 86400);
      if (!ok) return send(res, 409, { error: "Энэ баримтаар аль хэдийн эргүүлсэн байна" });
    } else r = "ТУРШИЛТ";

    const spins = CONFIG.tiers[tier].spins;
    // Бэлэг гарах эргэлт: 2..N (1-р эргэлт дээр хэзээ ч гарахгүй)
    const winAt = spins < 2 ? 1 : 2 + Math.floor(Math.random() * (spins - 1));
    const id = randomUUID();
    await pipeline([
      ["HSET", K.sess(id), "branch", branch, "tier", tier, "spins", spins, "left", spins, "winAt", winAt, "receipt", r, "amount", amt, "test", test ? 1 : 0],
      ["EXPIRE", K.sess(id), 86400],
    ]);
    send(res, 200, { id, tier, spins, stock, test: !!test });
  } catch (e) {
    send(res, 500, { error: e.message });
  }
}
