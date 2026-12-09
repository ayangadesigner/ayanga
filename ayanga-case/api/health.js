import { hasRedis } from "./_lib/redis.js";
import { send } from "./_lib/core.js";

export default function handler(req, res) {
  send(res, 200, {
    ok: true,
    storage: hasRedis ? "redis" : "none",
    staffPin: Boolean(process.env.STAFF_PIN),
  });
}
