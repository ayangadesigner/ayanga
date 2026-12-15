import { hasRedis, redis, pipeline } from "./_lib/redis.js";
import { CONFIG, K, isBranch, send, readBody, getStock, realPrizes, parseLog } from "./_lib/core.js";

// Бүх салбарын үлдэгдэл харах/засах, анхны утгаар сэргээх, эргэлтийн лог (Excel татах)
export default async function handler(req, res) {
  if (req.method !== "POST") return send(res, 405, { error: "POST only" });
  if (!hasRedis) return send(res, 503, { error: "Redis холбогдоогүй" });
  try {
    const { pin, action, branch, stock, all } = await readBody(req);
    if (!process.env.ADMIN_PIN) return send(res, 500, { error: "ADMIN_PIN тохируулаагүй байна" });
    if (pin !== process.env.ADMIN_PIN) return send(res, 401, { error: "PIN буруу байна" });

    if (action === "set") {
      // stock: { prizeId: { tierIndex: n } }
      if (!isBranch(branch)) return send(res, 400, { error: "Салбар буруу" });
      const ids = new Set(realPrizes().map((p) => p.id));
      const cmds = [];
      for (const [id, byTier] of Object.entries(stock || {})) {
        if (!ids.has(id)) continue;
        for (const [t, n] of Object.entries(byTier || {})) {
          const ti = Number(t), v = Number(n);
          if (CONFIG.tiers[ti] && Number.isInteger(v) && v >= 0) cmds.push(["HSET", K.stock(branch, ti), id, v]);
        }
      }
      if (cmds.length) await pipeline(cmds);
    }
    if (action === "reset") {
      const list = branch === "all" ? CONFIG.branches.map((b) => b.id) : [branch];
      if (!list.every(isBranch)) return send(res, 400, { error: "Салбар буруу" });
      await pipeline(list.flatMap((b) => CONFIG.tiers.map((_, t) => ["DEL", K.stock(b, t)])));
    }
    if (action === "clearlog") await redis("DEL", K.log);

    const out = {};
    for (const b of CONFIG.branches) out[b.id] = await getStock(b.id);
    const lines = await redis("LRANGE", K.log, 0, all ? -1 : 299);
    const count = await redis("LLEN", K.log);
    const log = lines.map(parseLog);
    send(res, 200, { stock: out, log, count });
  } catch (e) {
    send(res, 500, { error: e.message });
  }
}
