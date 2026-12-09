import { hasRedis, pipeline, redis } from "./_lib/redis.js";
import { CONFIG, K, tierFor, isBranch, send, readBody, getStock } from "./_lib/core.js";
import { randomUUID } from "node:crypto";

// Ажилтан баримтын дугаар, дүнг оруулж шинэ эрх нээнэ
export default async function handler(req, res) {
  if (req.method !== "POST") return send(res, 405, { error: "POST only" });
  if (!hasRedis) return send(res, 503, { error: "Redis холбогдоогүй" });
  try {
    const { pin, branch, receipt, amount, upgrade } = await readBody(req);
    if (process.env.STAFF_PIN && pin !== process.env.STAFF_PIN)
      return send(res, 401, { error: "PIN буруу байна" });
    if (!isBranch(branch)) return send(res, 400, { error: "Салбар буруу" });
    const r = String(receipt || "").trim();
    const amt = Number(amount);
    if (!r) return send(res, 400, { error: "Баримтын дугаар оруулна уу" });
    if (!(amt > 0)) return send(res, 400, { error: "Дүн оруулна уу" });

    // Нэг баримтаар нэг л удаа (60 хоног санана)
    const ok = await redis("SET", K.receipt(r), branch, "NX", "EX", 60 * 86400);
    if (!ok) return send(res, 409, { error: "Энэ баримтаар аль хэдийн эргүүлсэн байна" });

    const tier = tierFor(amt);
    const spins = CONFIG.tiers[tier].spins + (upgrade ? CONFIG.upgradeBonus : 0);
    const id = randomUUID();
    await pipeline([
      ["HSET", K.sess(id), "branch", branch, "tier", tier, "left", spins, "receipt", r, "amount", amt],
      ["EXPIRE", K.sess(id), 86400],
    ]);
    const stock = await getStock(branch);
    send(res, 200, { id, tier, spins, stock });
  } catch (e) {
    send(res, 500, { error: e.message });
  }
}
