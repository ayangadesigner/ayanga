import CONFIG from "../../config.js";
import { redis, pipeline, toObj } from "./redis.js";

export { CONFIG };

export const K = {
  stock: (b) => `ayc:stock:${b}`,
  sess: (id) => `ayc:sess:${id}`,
  won: (id) => `ayc:sess:${id}:won`,
  receipt: (r) => `ayc:receipt:${r}`,
  log: "ayc:log",
};

export function tierFor(amount) {
  const i = CONFIG.tiers.findIndex((t) => amount <= t.max);
  return i === -1 ? CONFIG.tiers.length - 1 : i;
}

export function isBranch(b) {
  return CONFIG.branches.some((x) => x.id === b);
}

export function send(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
}

export async function readBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string") return JSON.parse(req.body || "{}");
  let raw = "";
  for await (const chunk of req) raw += chunk;
  return JSON.parse(raw || "{}");
}

// Шинэ бэлэг config-д нэмэгдвэл үлдэгдэл нь автоматаар үүснэ (байгааг нь өөрчлөхгүй)
export async function getStock(branch) {
  const cmds = CONFIG.prizes.map((p) => ["HSETNX", K.stock(branch), p.id, p.stock]);
  cmds.push(["HGETALL", K.stock(branch)]);
  const out = await pipeline(cmds);
  return toObj(out[out.length - 1]);
}

// Нэг эргэлтийг бүхэлд нь Redis дотор атомаар хийнэ:
// үлдэгдэлтэй, энэ хүнд хараахан унаагүй бэлгүүдээс жингээр сонгоно → үлдэгдэл −1 → эрх −1 → лог.
// Сүүлийн эргэлт хүртэл бэлэг аваагүй бол хоосон хэсгийг хасна.
// 4 салбар зэрэг эргүүлсэн ч нэг бэлэг давхар гарахгүй.
const SPIN_LUA = `
local left = tonumber(redis.call('HGET', KEYS[1], 'left') or '0')
if left <= 0 then return {'', '0'} end
local real = tonumber(redis.call('HGET', KEYS[1], 'real') or '0')
local mustReal = (left == 1 and real == 0)
local n = tonumber(ARGV[6])
local ids, ws, total, emptyId, isEmpty = {}, {}, 0, nil, {}
for i = 0, n - 1 do
  local id = ARGV[7 + i * 4]
  local w = tonumber(ARGV[9 + i * 4])
  local e = ARGV[10 + i * 4] == '1'
  isEmpty[id] = e
  if e and not emptyId then emptyId = id end
  redis.call('HSETNX', KEYS[2], id, ARGV[8 + i * 4])
  local s = tonumber(redis.call('HGET', KEYS[2], id))
  local seen = (not e) and redis.call('HEXISTS', KEYS[1], 'won:' .. id) == 1
  if w > 0 and s ~= 0 and not seen and not (e and mustReal) then
    ids[#ids + 1] = id; ws[#ws + 1] = w; total = total + w
  end
end
local pick
if total > 0 then
  local x = tonumber(ARGV[1]) * total
  pick = ids[#ids]
  for i = 1, #ids do
    x = x - ws[i]
    if x < 0 then pick = ids[i]; break end
  end
elseif mustReal or not emptyId then
  pick = ARGV[3]
else
  pick = emptyId
end
local s = tonumber(redis.call('HGET', KEYS[2], pick) or '-1')
if s > 0 then redis.call('HINCRBY', KEYS[2], pick, -1) end
redis.call('HSET', KEYS[1], 'won:' .. pick, 1)
if not isEmpty[pick] then redis.call('HINCRBY', KEYS[1], 'real', 1) end
left = redis.call('HINCRBY', KEYS[1], 'left', -1)
redis.call('RPUSH', KEYS[4], pick)
redis.call('EXPIRE', KEYS[4], 86400)
local receipt = redis.call('HGET', KEYS[1], 'receipt') or ''
redis.call('LPUSH', KEYS[3], ARGV[4] .. '|' .. ARGV[5] .. '|' .. pick .. '|' .. receipt)
redis.call('LTRIM', KEYS[3], 0, 999)
return {pick, tostring(left)}
`;

export async function spin(sessId) {
  const [branch, tier] = await redis("HMGET", K.sess(sessId), "branch", "tier");
  if (!branch) return null;
  const t = Number(tier);
  const flat = CONFIG.prizes.flatMap((p) => [p.id, p.stock, p.w[t] ?? 0, p.empty ? 1 : 0]);
  const [pick, left] = await redis(
    "EVAL", SPIN_LUA, 4,
    K.sess(sessId), K.stock(branch), K.log, K.won(sessId),
    Math.random(), t, CONFIG.fallbackPrize, Date.now(), branch,
    CONFIG.prizes.length, ...flat
  );
  if (!pick) return { error: "Эрх дууссан" };
  return { prize: pick, left: Number(left) };
}
