import CONFIG, { initialStock } from "../../config.js";
import { redis, pipeline, toObj } from "./redis.js";

export { CONFIG };

export const K = {
  stock: (b, t) => `ayc3:stock:${b}:${t}`,
  sess: (id) => `ayc3:sess:${id}`,
  receipt: (r) => `ayc3:receipt:${r}`,
  log: "ayc3:log",
};

export function parseLog(line) {
  const [ts, br, receipt, amount, spinNo, prize, src] = line.split("|");
  const [sb, st] = (src || "").split(":");
  return { ts: Number(ts), branch: br, receipt, amount: Number(amount), spin: spinNo, prize, srcBranch: sb || br, srcTier: st === undefined ? null : Number(st) };
}

export function tierFor(amount) {
  const i = CONFIG.tiers.findIndex((t) => amount <= t.max);
  return i === -1 ? CONFIG.tiers.length - 1 : i;
}

export const isBranch = (b) => CONFIG.branches.some((x) => x.id === b);
export const realPrizes = () => CONFIG.prizes.filter((p) => !p.empty);
export const emptyId = () => CONFIG.prizes.find((p) => p.empty)?.id || "thanks";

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

// PIN шалгалт. ADMIN_PIN нь ажилтны бүх эрхийг бас агуулна.
export function role(pin) {
  if (process.env.ADMIN_PIN && pin === process.env.ADMIN_PIN) return "admin";
  if (!process.env.STAFF_PIN || pin === process.env.STAFF_PIN) return "staff";
  return null;
}

const TIERS = () => CONFIG.tiers.map((_, i) => i);

// Салбарын 3 сангийн үлдэгдэл: { prizeId: [2spin, 3spin, 4spin] }
export async function getStock(branch) {
  const cmds = [];
  for (const t of TIERS()) {
    for (const p of realPrizes()) cmds.push(["HSETNX", K.stock(branch, t), p.id, initialStock(p, branch, t)]);
    cmds.push(["HGETALL", K.stock(branch, t)]);
  }
  const out = await pipeline(cmds);
  const per = realPrizes().length + 1;
  const res = Object.fromEntries(realPrizes().map((p) => [p.id, TIERS().map(() => 0)]));
  TIERS().forEach((t) => {
    const h = toObj(out[per * (t + 1) - 1]);
    for (const p of realPrizes()) res[p.id][t] = Number(h[p.id] ?? 0);
  });
  return res;
}

// Тухайн дүнгийн сан болон доод сангуудад үлдсэн бэлгийн тоо
export function availableFor(stock, tier) {
  let n = 0;
  for (const id in stock) for (let t = 0; t <= tier; t++) n += Math.max(stock[id][t], 0);
  return n;
}

// Бэлэг хайх сангийн дараалал (зөвхөн өөрийн салбар): өөрийн сан → доод сангууд → дээд сангууд
export function poolOrder(branch, tier) {
  const T = CONFIG.tiers.length;
  const tiers = [tier];
  for (let t = tier - 1; t >= 0; t--) tiers.push(t);
  for (let t = tier + 1; t < T; t++) tiers.push(t);
  return tiers.map((t) => ({ b: branch, t }));   // зөвхөн өөрийн салбар
}

// Нэг эргэлт, Redis дотор атомаар.
// KEYS: 1 sess, 2 log, 3 won, 4.. сангууд (poolOrder дарааллаар)
// ARGV: 1 now, 2 rand, 3 emptyId, 4 n, 5..4+n prize ids, дараа нь сан бүрийн анхны тоо (n ширхэг), дараа нь сан бүрийн шошго
const SPIN_LUA = `
local left = tonumber(redis.call('HGET', KEYS[1], 'left') or '0')
if left <= 0 then return {'', '0', '0', ''} end
local spins = tonumber(redis.call('HGET', KEYS[1], 'spins'))
local winAt = tonumber(redis.call('HGET', KEYS[1], 'winAt'))
local won = redis.call('HGET', KEYS[1], 'won') == '1'
local test = redis.call('HGET', KEYS[1], 'test') == '1'
local P = #KEYS - 3
local n = tonumber(ARGV[4])
local spinNo = spins - left + 1
local pick = ARGV[3]
local out = '0'
local src = ''
if (not won) and spinNo >= winAt then
  local found = false
  for k = 1, P do
    local key = KEYS[3 + k]
    local ids, ws, total = {}, {}, 0
    for i = 1, n do
      local id = ARGV[4 + i]
      redis.call('HSETNX', key, id, ARGV[4 + n + (k - 1) * n + i])
      local s = tonumber(redis.call('HGET', key, id))
      if s > 0 then ids[#ids + 1] = id; ws[#ws + 1] = s; total = total + s end
    end
    if total > 0 then
      local x = tonumber(ARGV[2]) * total
      pick = ids[#ids]
      for i = 1, #ids do
        x = x - ws[i]
        if x < 0 then pick = ids[i]; break end
      end
      if not test then redis.call('HINCRBY', key, pick, -1) end
      src = ARGV[4 + n + P * n + k]
      found = true
      break
    end
  end
  if not found then out = '1' end
  redis.call('HSET', KEYS[1], 'won', 1)
end
left = redis.call('HINCRBY', KEYS[1], 'left', -1)
redis.call('RPUSH', KEYS[3], pick)
redis.call('EXPIRE', KEYS[3], 86400)
if (not test) and src ~= '' then
  local h = redis.call('HMGET', KEYS[1], 'receipt', 'amount', 'branch')
  redis.call('LPUSH', KEYS[2], ARGV[1] .. '|' .. (h[3] or '') .. '|' .. (h[1] or '') .. '|' .. (h[2] or '') .. '|' .. spinNo .. '/' .. spins .. '|' .. pick .. '|' .. src)
end
return {pick, tostring(left), out, src}
`;

export async function spin(sessId) {
  const [branch, tierS] = await redis("HMGET", K.sess(sessId), "branch", "tier");
  if (!branch) return null;
  const order = poolOrder(branch, Number(tierS));
  const ps = realPrizes();
  const inits = order.flatMap(({ b, t }) => ps.map((p) => initialStock(p, b, t)));
  const labels = order.map(({ b, t }) => `${b}:${t}`);
  const [pick, left, out, src] = await redis(
    "EVAL", SPIN_LUA, 3 + order.length,
    K.sess(sessId), K.log, K.sess(sessId) + ":won", ...order.map(({ b, t }) => K.stock(b, t)),
    Date.now(), Math.random(), emptyId(), ps.length, ...ps.map((p) => p.id), ...inits, ...labels
  );
  if (!pick) return { error: "Эрх дууссан" };
  return { prize: pick, left: Number(left), outOfStock: out === "1", source: src || null };
}
