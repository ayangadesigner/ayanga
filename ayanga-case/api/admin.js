import { hasRedis, redis, pipeline } from "./_lib/redis.js";
import { CONFIG, K, isBranch, send, readBody, getStock } from "./_lib/core.js";

// Бүх салбарын үлдэгдэл харах, засах, анхны утгаар нь сэргээх
export default async function handler(req, res) {
  if (req.method !== "POST") return send(res, 405, { error: "POST only" });
  if (!hasRedis) return send(res, 503, { error: "Redis холбогдоогүй" });
  try {
    const { pin, action, branch, stock } = await readBody(req);
    if (!process.env.ADMIN_PIN) return send(res, 500, { error: "ADMIN_PIN тохируулаагүй байна" });
    if (pin !== process.env.ADMIN_PIN) return send(res, 401, { error: "PIN буруу байна" });

    if (action === "set") {
      if (!isBranch(branch)) return send(res, 400, { error: "Салбар буруу" });
      const ids = new Set(CONFIG.prizes.map((p) => p.id));
      const pairs = Object.entries(stock || {})
        .filter(([id, n]) => ids.has(id) && Number.isInteger(Number(n)) && Number(n) >= -1)
        .flatMap(([id, n]) => [id, Number(n)]);
      if (pairs.length) await redis("HSET", K.stock(branch), ...pairs);
    }

    if (action === "reset") {
      const list = branch === "all" ? CONFIG.branches.map((b) => b.id) : [branch];
      if (!list.every(isBranch)) return send(res, 400, { error: "Салбар буруу" });
      await pipeline(list.map((b) => ["DEL", K.stock(b)]));
    }

    const all = {};
    for (const b of CONFIG.branches) all[b.id] = await getStock(b.id);
    const log = (await redis("LRANGE", K.log, 0, 199)).map((line) => {
      const [ts, b, prize, receipt] = line.split("|");
      return { ts: Number(ts), branch: b, prize, receipt };
    });
    send(res, 200, { stock: all, log });
  } catch (e) {
    send(res, 500, { error: e.message });
  }
}
