// Дэлгэц ↔ сервер. Redis холбогдоогүй үед (эсвэл файлыг шууд нээхэд)
// «Демо горим» — үлдэгдэл, лог зөвхөн энэ компьютерийн хөтөчид хадгалагдана.
import CONFIG, { initialStock } from "../config.js";

export { CONFIG, initialStock };

export const prizeById = Object.fromEntries(CONFIG.prizes.map((p) => [p.id, p]));
export const branchName = (id) => CONFIG.branches.find((b) => b.id === id)?.name || id;
export const realPrizes = () => CONFIG.prizes.filter((p) => !p.empty);
export const emptyId = CONFIG.prizes.find((p) => p.empty)?.id || "thanks";

export function tierFor(amount) {
  const i = CONFIG.tiers.findIndex((t) => amount <= t.max);
  return i === -1 ? CONFIG.tiers.length - 1 : i;
}

async function post(url, body) {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Алдаа (${res.status})`);
  return data;
}

// ---------- Сервер (Vercel + Redis) ----------
const remote = {
  mode: "live",
  startSession: (b) => post("/api/session", b),
  spin: (id) => post("/api/spin", { id }),
  stock: (b) => post("/api/stock", b),
  admin: (b) => post("/api/admin", b),
};

// ---------- Демо (localStorage) ----------
const LS = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
const sessions = {};
const TIERS = CONFIG.tiers.map((_, i) => i);
// { prizeId: [t0, t1, t2] }
function localStock(branch) {
  const s = LS.get(`ayc3:stock:${branch}`, {});
  for (const p of realPrizes()) if (!Array.isArray(s[p.id])) s[p.id] = TIERS.map((t) => initialStock(p, branch, t));
  LS.set(`ayc3:stock:${branch}`, s);
  return s;
}
export function poolOrder(branch, tier) {
  const tiers = [tier];
  for (let t = tier - 1; t >= 0; t--) tiers.push(t);
  for (let t = tier + 1; t < CONFIG.tiers.length; t++) tiers.push(t);
  return tiers.map((t) => ({ b: branch, t }));   // зөвхөн өөрийн салбар
}
export function availableFor(stock, tier) {
  let n = 0;
  for (const id in stock) for (let t = 0; t <= tier; t++) n += Math.max(stock[id][t] ?? 0, 0);
  return n;
}

const local = {
  mode: "demo",
  async startSession({ branch, receipt, amount, test }) {
    if (!(Number(amount) > 0)) throw new Error("Дүн оруулна уу");
    const tier = tierFor(Number(amount));
    const stock = localStock(branch);
    if (!test && availableFor(stock, CONFIG.tiers.length - 1) <= 0) throw new Error("Энэ салбарын бүх бэлэг дууссан байна. Админд мэдэгдэнэ үү.");
    let r = String(receipt || "").trim();
    if (!test) {
      if (!r) throw new Error("Баримтын дугаар оруулна уу");
      const used = LS.get("ayc3:receipts", []);
      if (used.includes(r)) throw new Error("Энэ баримтаар аль хэдийн эргүүлсэн байна");
      LS.set("ayc3:receipts", [...used, r]);
    } else r = "ТУРШИЛТ";
    const spins = CONFIG.tiers[tier].spins;
    const winAt = spins < 2 ? 1 : 2 + Math.floor(Math.random() * (spins - 1));
    const id = Math.random().toString(36).slice(2);
    sessions[id] = { branch, tier, spins, left: spins, winAt, won: false, receipt: r, amount: Number(amount), test: !!test };
    return { id, tier, spins, stock, test: !!test };
  },
  async spin(id) {
    const s = sessions[id];
    if (!s || s.left <= 0) throw new Error("Эрх дууссан");
    const spinNo = s.spins - s.left + 1;
    let pick = emptyId, outOfStock = false, source = null;
    if (!s.won && spinNo >= s.winAt) {
      for (const { b, t } of poolOrder(s.branch, s.tier)) {
        const stock = localStock(b);
        const pool = realPrizes().filter((p) => stock[p.id][t] > 0);
        const total = pool.reduce((a, p) => a + stock[p.id][t], 0);
        if (!total) continue;
        let x = Math.random() * total;
        pick = pool[pool.length - 1].id;
        for (const p of pool) { x -= stock[p.id][t]; if (x < 0) { pick = p.id; break; } }
        if (!s.test) { stock[pick][t] -= 1; LS.set(`ayc3:stock:${b}`, stock); }
        source = `${b}:${t}`;
        break;
      }
      if (!source) outOfStock = true;
      s.won = true;
    }
    s.left -= 1;
    if (!s.test && source) {
      const [sb, st] = source.split(":");
      const log = LS.get("ayc3:log", []);
      log.unshift({ ts: Date.now(), branch: s.branch, receipt: s.receipt, amount: s.amount, spin: `${spinNo}/${s.spins}`, prize: pick, srcBranch: sb, srcTier: Number(st) });
      LS.set("ayc3:log", log.slice(0, 5000));
    }
    await new Promise((r) => setTimeout(r, 120));
    return { prize: pick, left: s.left, outOfStock, source };
  },
  async stock({ branch }) {
    if (!branch) { const log = LS.get("ayc3:log", []); return { role: "admin", all: Object.fromEntries(CONFIG.branches.map((b) => [b.id, localStock(b.id)])), log: log.slice(0, 300), count: log.length }; }
    return { role: "admin", stock: localStock(branch) };
  },
  async admin({ action, branch, stock, all }) {
    if (action === "set") {
      const s = localStock(branch);
      for (const [id, byTier] of Object.entries(stock || {})) if (s[id]) for (const [t, n] of Object.entries(byTier)) s[id][Number(t)] = Number(n);
      LS.set(`ayc3:stock:${branch}`, s);
    }
    if (action === "reset") {
      const list = branch === "all" ? CONFIG.branches.map((b) => b.id) : [branch];
      for (const b of list) LS.set(`ayc3:stock:${b}`, {});
      if (branch === "all") LS.set("ayc3:receipts", []);
    }
    if (action === "clearlog") LS.set("ayc3:log", []);
    const out = {};
    for (const b of CONFIG.branches) out[b.id] = localStock(b.id);
    const log = LS.get("ayc3:log", []);
    return { stock: out, log: all ? log : log.slice(0, 300), count: log.length };
  },
};

export async function connect() {
  try {
    const h = await (await fetch("/api/health", { cache: "no-store" })).json();
    if (h.storage === "redis") return { api: remote, staffPin: h.staffPin };
    return { api: local, staffPin: false };
  } catch {
    return { api: local, staffPin: false };
  }
}

export const fmt = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, "'");
