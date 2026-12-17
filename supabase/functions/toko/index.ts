// AL-STORE: satu fungsi server untuk katalog, QRIS Mutasiku, dan pembelian key Drip.
// Rute: POST /buat, POST /cek, POST /webhook (Mutasiku), POST /sinkron (cron).
// Secret yang dibutuhkan: MUTASIKU_API_KEY, MUTASIKU_WALLET_ID, MUTASIKU_WEBHOOK_SECRET,
// DRIP_API_KEY, DRIP_WORKER_URL, SINKRON_RAHASIA. SUPABASE_URL dan SERVICE_ROLE otomatis ada.
import { createClient } from "npm:@supabase/supabase-js@2";

const env = (k: string) => Deno.env.get(k) ?? "";
const db = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const out = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
class Gagal extends Error {
  constructor(public status: number, m: string) { super(m); }
}
class HttpErr extends Error {
  constructor(public status: number, public kode: string, m: string) { super(m); }
}

async function panggil(url: string, init: RequestInit & { ms?: number }) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), init.ms ?? 20000);
  try { return await fetch(url, { ...init, signal: ctl.signal }); } finally { clearTimeout(t); }
}

/* ---------- Mutasiku ---------- */
async function mu(path: string, init: RequestInit = {}) {
  const r = await panggil("https://mutasiku.co.id/api/v1" + path, {
    ...init,
    headers: { "x-api-key": env("MUTASIKU_API_KEY"), "Content-Type": "application/json" },
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.status === "error") {
    const e = j.error; throw new Error("Mutasiku: " + (typeof e === "string" ? e : e?.message ?? JSON.stringify(e ?? r.status)));
  }
  return j.data;
}

/* ---------- Drip ---------- */
async function drip(path: string, init: RequestInit = {}) {
  const r = await panggil("https://dripclientofficial.dev" + path, {
    ...init,
    ms: 25000,
    headers: { Accept: "application/json", "Content-Type": "application/json", Authorization: "Bearer " + env("DRIP_API_KEY"), ...(init.headers as Record<string, string> ?? {}) },
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new HttpErr(r.status, j?.error?.code ?? "", j?.error?.message ?? "Drip " + r.status);
  return j.data;
}

const jam = (x: string) => new TextEncoder().encode(x);
async function hmacHex(secret: string, pesan: string) {
  const k = await crypto.subtle.importKey("raw", jam(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const s = new Uint8Array(await crypto.subtle.sign("HMAC", k, jam(pesan)));
  return [...s].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function samaAman(a: string, b: string) {
  if (a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

/* ---------- alur pesanan ---------- */
async function tandaiDibayar(id: string, totalBayar: number | null) {
  const { data: o } = await db.from("orders").select("status,bayar_total").eq("id", id).maybeSingle();
  if (!o) return false;
  if (totalBayar !== null && o.bayar_total !== null && Number(totalBayar) !== Number(o.bayar_total)) {
    await db.from("orders").update({ status: "tinjau", catatan: `Nominal tidak cocok: dibayar ${totalBayar}, seharusnya ${o.bayar_total}` })
      .eq("id", id).in("status", ["menunggu", "batal"]);
    return false;
  }
  await db.from("orders").update({ status: "dibayar", paid_at: new Date().toISOString(), catatan: null })
    .eq("id", id).in("status", ["menunggu", "batal"]);
  return true;
}

// Beli key ke Drip untuk pesanan yang sudah dibayar. klaim_pesanan mencegah beli ganda.
async function proses(id: string) {
  const { data, error } = await db.rpc("klaim_pesanan", { p_id: id });
  if (error) throw error;
  const o = Array.isArray(data) ? data[0] : data;
  if (!o) return;
  try {
    const d = await drip("/api/v1/orders", {
      method: "POST",
      headers: { "Idempotency-Key": o.idem },
      body: JSON.stringify({ sku: o.sku, quantity: o.jumlah }),
    });
    const keys: string[] = (d?.keys ?? []).map((k: unknown) =>
      typeof k === "string" ? k : String((k as any)?.key ?? (k as any)?.code ?? (k as any)?.license ?? (k as any)?.value ?? JSON.stringify(k)));
    if (keys.length < o.jumlah) {
      await db.from("orders").update({ status: "tinjau", catatan: `Drip order ${d?.id ?? ""}: key diterima ${keys.length} dari ${o.jumlah}` }).eq("id", id);
      return;
    }
    await db.rpc("selesaikan_pesanan", { p_id: id, p_keys: keys });
  } catch (e) {
    if (e instanceof HttpErr) {
      // Drip menjawab dengan error: pesanan tidak jadi dibeli, boleh dicoba ulang otomatis (maks 24 jam).
      const cat = e.status === 402 ? "Saldo Drip admin kurang" : e.status === 409 ? "Stok Drip habis" : `Drip ${e.status} ${e.kode}`;
      await db.from("orders").update({ status: "gagal", catatan: cat, diproses_at: new Date().toISOString() }).eq("id", id).eq("status", "diproses");
    } else {
      // Tidak ada jawaban (timeout/jaringan): biarkan 'diproses'. Akan diklaim ulang dengan Idempotency-Key yang sama.
      console.error("drip tanpa jawaban", id, (e as Error).message);
    }
  }
}

// Cek status ke Mutasiku (jaring pengaman kalau webhook terlambat)
async function periksaBayar(o: any) {
  if (o.status !== "menunggu" || !o.mutasiku_id) return;
  const s = await mu("/payments/status/" + o.mutasiku_id);
  if (s.status === "COMPLETED") await tandaiDibayar(o.id, Number(s.totalAmount));
  else if (s.status === "EXPIRED" || s.status === "FAILED") await db.from("orders").update({ status: "batal" }).eq("id", o.id).eq("status", "menunggu");
}

/* ---------- rute ---------- */
const acak = () => Array.from(crypto.getRandomValues(new Uint8Array(6))).map((b) => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[b % 32]).join("");
const idBaru = () => "AL" + new Date().toISOString().slice(2, 10).replace(/-/g, "") + "-" + acak();

async function buat(req: Request) {
  const b = await req.json().catch(() => ({}));
  const produk = String(b.produk ?? ""), paket = String(b.paket ?? ""), promo = String(b.promo ?? "").toUpperCase();
  const jumlah = Number(b.jumlah);
  if (!produk || !paket || !Number.isInteger(jumlah) || jumlah < 1 || jumlah > 10) throw new Gagal(400, "Data pesanan tidak valid.");

  let uid: string | null = null;
  const tok = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (tok.split(".").length === 3) { const { data } = await db.auth.getUser(tok); uid = data?.user?.id ?? null; }

  const { count } = await db.from("orders").select("id", { count: "exact", head: true })
    .eq("status", "menunggu").gt("created_at", new Date(Date.now() - 10 * 60e3).toISOString());
  if ((count ?? 0) > 60) throw new Gagal(429, "Server sedang ramai, coba lagi sebentar.");

  const { data: total, error } = await db.rpc("hitung_total", { p_produk: produk, p_paket: paket, p_jumlah: jumlah, p_promo: promo });
  if (error) throw new Gagal(400, error.message);
  if (!(Number(total) >= 1)) throw new Gagal(400, "Total tidak valid.");

  const { data: pk } = await db.from("product_packages").select("sku,products!inner(nama,aktif)").eq("label", paket).eq("products.nama", produk).maybeSingle();
  if (!pk?.sku) throw new Gagal(400, "Paket tidak ditemukan.");
  try {
    const s = await drip("/api/v1/stock?sku=" + encodeURIComponent(pk.sku));
    if (!(s.inStock && !s.is_maintenance && !s.busy && s.stock >= jumlah)) throw new Gagal(409, "Stok paket ini sedang habis.");
  } catch (e) { if (e instanceof Gagal) throw e; throw new Gagal(502, "Stok belum bisa dicek, coba lagi sebentar."); }

  const id = idBaru();
  const { data: o, error: e2 } = await db.from("orders").insert({
    id, user_id: uid, produk, paket, jumlah, total: Number(total), promo: promo || null, cara: "QRIS", status: "menunggu", sku: pk.sku,
  }).select("token").single();
  if (e2) throw new Gagal(500, "Pesanan gagal dicatat.");

  try {
    const wallet = env("MUTASIKU_WALLET_ID") || "GATEWAY";
    const p = await mu("/payments", {
      method: "POST",
      body: JSON.stringify({ amount: Number(total), walletAccountId: wallet, ...(wallet === "GATEWAY" ? {} : { type: "QRIS-DYNAMIC" }), orderId: id, description: `${produk} - ${paket} x${jumlah}`.slice(0, 120) }),
    });
    const bayar = Number(p.totalAmount ?? Number(total) + Number(p.uniqueCode ?? 0));
    await db.from("orders").update({ mutasiku_id: p.id, qris_image: p.qrisImage ?? null, bayar_total: bayar, expires_at: p.expiresAt ?? null }).eq("id", id);
    return out({ id, token: o.token, total: Number(total), bayar_total: bayar, qris_image: p.qrisImage ?? null, expires_at: p.expiresAt ?? null });
  } catch (e) {
    console.error("mutasiku", (e as Error).message);
    await db.from("orders").update({ status: "batal", catatan: "Gagal membuat QRIS" }).eq("id", id);
    throw new Gagal(502, "QRIS belum bisa dibuat, coba lagi sebentar.");
  }
}

async function cek(req: Request) {
  const b = await req.json().catch(() => ({}));
  const id = String(b.id ?? ""), token = String(b.token ?? "");
  if (!id || !/^[0-9a-f-]{36}$/i.test(token)) throw new Gagal(400, "Data tidak valid.");
  let { data: o } = await db.from("orders").select("*").eq("id", id).eq("token", token).maybeSingle();
  if (!o) throw new Gagal(404, "Pesanan tidak ditemukan.");
  try {
    if (o.status === "menunggu") await periksaBayar(o);
    ({ data: o } = await db.from("orders").select("*").eq("id", id).single());
    if (["dibayar", "diproses", "gagal"].includes(o.status)) { await proses(id); ({ data: o } = await db.from("orders").select("*").eq("id", id).single()); }
  } catch (e) { console.error("cek", id, (e as Error).message); }
  return out({ status: o.status, keys: o.status === "lunas" ? o.keys : null, bayar_total: o.bayar_total, expires_at: o.expires_at, catatan: ["tinjau", "gagal"].includes(o.status) ? o.catatan : null });
}

async function webhook(req: Request) {
  const secret = env("MUTASIKU_WEBHOOK_SECRET");
  if (!secret) throw new Gagal(500, "Webhook belum dikonfigurasi.");
  const p = await req.json().catch(() => null);
  if (!p?.data) throw new Gagal(400, "Payload kosong.");
  const sig = (req.headers.get("x-webhook-signature") ?? "").toLowerCase();
  if (!samaAman(sig, await hmacHex(secret, JSON.stringify(p.data)))) throw new Gagal(401, "Tanda tangan tidak valid.");
  if (p.type !== "payment.completed") return out({ ok: true });
  const d = p.data;
  let { data: o } = await db.from("orders").select("id,status,bayar_total").eq("mutasiku_id", String(d.paymentRequestId ?? "")).maybeSingle();
  if (!o && d.orderId) ({ data: o } = await db.from("orders").select("id,status,bayar_total").eq("id", String(d.orderId)).maybeSingle());
  if (!o) return out({ ok: true, abaikan: true });
  const dibayar = Number(d.amount) + Number(d.uniqueCode ?? 0);
  if (await tandaiDibayar(o.id, dibayar)) await proses(o.id);
  return out({ ok: true });
}

// Dipanggil cron: sinkron katalog dari worker, lalu coba lagi pesanan yang tertunda.
async function sinkron(req: Request) {
  const r = env("SINKRON_RAHASIA");
  if (!r || req.headers.get("x-rahasia") !== r) throw new Gagal(401, "Tidak diizinkan.");
  const hasil: Record<string, unknown> = {};
  const base = env("DRIP_WORKER_URL").replace(/\/$/, "");
  if (base) {
    try {
      const res = await panggil(base + "/catalog", { headers: { Accept: "application/json" }, ms: 40000 });
      const j = await res.json();
      if (!res.ok || !Array.isArray(j.products)) throw new Error("worker " + res.status);
      const { data, error } = await db.rpc("sinkron_katalog", { p_products: j.products });
      if (error) throw error;
      hasil.produk = data;
    } catch (e) { hasil.katalog_error = (e as Error).message; console.error("sinkron", hasil.katalog_error); }
  } else hasil.katalog_error = "DRIP_WORKER_URL belum diisi";

  const sejam = new Date(Date.now() - 2 * 3600e3).toISOString();
  const { data: tunggu } = await db.from("orders").select("*").eq("status", "menunggu").not("mutasiku_id", "is", null).gt("created_at", sejam).limit(20);
  for (const o of tunggu ?? []) { try { await periksaBayar(o); } catch (e) { console.error("periksa", o.id, (e as Error).message); } }
  const { data: antre } = await db.from("orders").select("id").in("status", ["dibayar", "diproses", "gagal"]).gt("paid_at", new Date(Date.now() - 24 * 3600e3).toISOString()).limit(10);
  for (const o of antre ?? []) { try { await proses(o.id); } catch (e) { console.error("proses", o.id, (e as Error).message); } }
  hasil.menunggu = tunggu?.length ?? 0; hasil.antre = antre?.length ?? 0;
  return out(hasil);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return out({ error: "Method tidak diizinkan." }, 405);
  const rute = new URL(req.url).pathname.replace(/\/+$/, "").split("/").pop();
  try {
    if (rute === "buat") return await buat(req);
    if (rute === "cek") return await cek(req);
    if (rute === "webhook") return await webhook(req);
    if (rute === "sinkron") return await sinkron(req);
    return out({ error: "Rute tidak ditemukan." }, 404);
  } catch (e) {
    if (e instanceof Gagal) return out({ error: e.message }, e.status);
    console.error("toko", rute, (e as Error).message);
    return out({ error: "Terjadi gangguan, coba lagi sebentar." }, 500);
  }
});
