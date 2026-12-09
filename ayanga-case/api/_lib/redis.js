// Upstash Redis REST — нэмэлт сан шаардахгүй.
// Vercel → Storage → Upstash (Redis) холбоход эдгээр env автоматаар үүснэ.
const URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

export const hasRedis = Boolean(URL && TOKEN);

export async function redis(...cmd) {
  const res = await fetch(URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(cmd.map(String)),
  });
  const data = await res.json();
  if (data.error) throw new Error(data.error);
  return data.result;
}

export async function pipeline(cmds) {
  if (!cmds.length) return [];
  const res = await fetch(`${URL}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(cmds.map((c) => c.map(String))),
  });
  const data = await res.json();
  return data.map((d) => {
    if (d.error) throw new Error(d.error);
    return d.result;
  });
}

// HGETALL-ийн [k1, v1, k2, v2] хариуг объект болгоно
export function toObj(arr) {
  const o = {};
  for (let i = 0; i < (arr || []).length; i += 2) o[arr[i]] = Number(arr[i + 1]);
  return o;
}
