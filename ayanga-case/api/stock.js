import { hasRedis, redis } from "./_lib/redis.js";
import { CONFIG, K, send, readBody, getStock, isBranch, role, parseLog } from "./_lib/core.js";

// branch-гүй: 4 салбарын үлдэгдэл, PIN-гүй, зөвхөн унших (тоо л). branch-тай: PIN шалгах.
export default async function handler(req, res) {
  if (req.method !== "POST") return send(res, 405, { error: "POST only" });
  if (!hasRedis) return send(res, 503, { error: "Redis холбогдоогүй" });
  try {
    const { pin, branch } = await readBody(req);
    if (!branch) {
      // Бүх салбар (админ хуудсанд ажилтан зөвхөн харна)
      const all = {};
      for (const b of CONFIG.branches) all[b.id] = await getStock(b.id);
      const lines = await redis("LRANGE", K.log, 0, 299);
      const count = await redis("LLEN", K.log);
      return send(res, 200, { all, log: lines.map(parseLog), count });
    }
    const who = role(pin);
    if (!who) return send(res, 401, { error: "PIN буруу байна" });
    if (!isBranch(branch)) return send(res, 400, { error: "Салбар буруу" });
    send(res, 200, { role: who, stock: await getStock(branch) });
  } catch (e) {
    send(res, 500, { error: e.message });
  }
}
