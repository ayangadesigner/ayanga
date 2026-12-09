// Дэлгэц ↔ сервер. Redis холбогдоогүй үед (эсвэл файлыг шууд нээхэд)
// "Демо горим" — үлдэгдэл зөвхөн энэ компьютерийн localStorage-д хадгалагдана.
import CONFIG from "../config.js";

export { CONFIG };

export const prizeById = Object.fromEntries(CONFIG.prizes.map((p) => [p.id, p]));

export function tierFor(amount) {
  const i = CONFIG.tiers.findIndex((t) => amount <= t.max);
  return i === -1 ? CONFIG.tiers.length - 1 : i;
}

async function post(url, body) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Алдаа (${res.status})`);
  return data;
}

// ---------- Сервер (Vercel + Redis) ----------
const remote = {
  mode: "live",
  startSession: (b) => post("/api/session", b),
  spin: (id) => post("/api/spin", { id }),
  admin: (b) => post("/api/admin", b),
};

// ---------- Демо (localStorage) ----------
const LS = {
  get(k, d) {
    try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; }
  },
  set(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch {}
  },
};
const sessions = {};

function localStock(branch) {
  const s = LS.get(`ayc:stock:${branch}`, {});
  for (const p of CONFIG.prizes) if (!(p.id in s)) s[p.id] = p.stock;
  LS.set(`ayc:stock:${branch}`, s);
  return s;
}

const local = {
  mode: "demo",
  async startSession({ branch, receipt, amount, upgrade }) {
    const r = String(receipt || "").trim();
    if (!r) throw new Error("Баримтын дугаар оруулна уу");
    if (!(Number(amount) > 0)) throw new Error("Дүн оруулна уу");
    const used = LS.get("ayc:receipts", []);
    if (used.includes(r)) throw new Error("Энэ баримтаар аль хэдийн эргүүлсэн байна");
    LS.set("ayc:receipts", [...used, r]);
    const tier = tierFor(Number(amount));
    const spins = CONFIG.tiers[tier].spins + (upgrade ? CONFIG.upgradeBonus : 0);
    const id = Math.random().toString(36).slice(2);
    sessions[id] = { branch, tier, left: spins, receipt: r };
    return { id, tier, spins, stock: localStock(branch) };
  },
  async spin(id) {
    const s = sessions[id];
    if (!s || s.left <= 0) throw new Error("Эрх дууссан");
    const stock = localStock(s.branch);
    s.won ||= new Set(); s.real ||= 0;
    const mustReal = s.left === 1 && s.real === 0;
    const pool = CONFIG.prizes.filter((p) => (p.w[s.tier] ?? 0) > 0 && stock[p.id] !== 0
      && (p.empty || !s.won.has(p.id)) && !(p.empty && mustReal));
    const emptyId = CONFIG.prizes.find((p) => p.empty)?.id;
    let pick = mustReal || !emptyId ? CONFIG.fallbackPrize : emptyId;
    const total = pool.reduce((a, p) => a + p.w[s.tier], 0);
    if (total > 0) {
      let x = Math.random() * total;
      pick = pool[pool.length - 1].id;
      for (const p of pool) { x -= p.w[s.tier]; if (x < 0) { pick = p.id; break; } }
    }
    s.won.add(pick);
    if (!prizeById[pick].empty) s.real += 1;
    if (stock[pick] > 0) stock[pick] -= 1;
    LS.set(`ayc:stock:${s.branch}`, stock);
    s.left -= 1;
    const log = LS.get("ayc:log", []);
    log.unshift({ ts: Date.now(), branch: s.branch, prize: pick, receipt: s.receipt });
    LS.set("ayc:log", log.slice(0, 200));
    await new Promise((r) => setTimeout(r, 120));
    return { prize: pick, left: s.left };
  },
  async admin({ action, branch, stock }) {
    if (action === "set") {
      const s = localStock(branch);
      for (const [id, n] of Object.entries(stock || {})) if (id in s) s[id] = Number(n);
      LS.set(`ayc:stock:${branch}`, s);
    }
    if (action === "reset") {
      const list = branch === "all" ? CONFIG.branches.map((b) => b.id) : [branch];
      for (const b of list) LS.set(`ayc:stock:${b}`, {});
      if (branch === "all") LS.set("ayc:receipts", []);
    }
    const all = {};
    for (const b of CONFIG.branches) all[b.id] = localStock(b.id);
    return { stock: all, log: LS.get("ayc:log", []) };
  },
};

// Сервер байгаа эсэхийг шалгаад тохирохыг нь буцаана
export async function connect() {
  try {
    const res = await fetch("/api/health", { cache: "no-store" });
    const h = await res.json();
    if (h.storage === "redis") return { api: remote, staffPin: h.staffPin };
    return { api: local, staffPin: false, note: "Redis холбогдоогүй" };
  } catch {
    return { api: local, staffPin: false };
  }
}

export const fmt = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, "'");
