import { hasRedis } from "./_lib/redis.js";
import { send, readBody, spin } from "./_lib/core.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return send(res, 405, { error: "POST only" });
  if (!hasRedis) return send(res, 503, { error: "Redis холбогдоогүй" });
  try {
    const { id } = await readBody(req);
    const out = await spin(String(id || ""));
    if (!out) return send(res, 404, { error: "Эрх олдсонгүй" });
    if (out.error) return send(res, 400, out);
    send(res, 200, out);
  } catch (e) {
    send(res, 500, { error: e.message });
  }
}
