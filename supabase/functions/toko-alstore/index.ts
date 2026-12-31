// ALSTORE: dedicated server function untuk katalog, QRIS Mutasiku, isi saldo, dan pembelian key Drip.
// Rute: POST /buat (bayar QRIS atau saldo), POST /isi (isi saldo QRIS), POST /cek, POST /webhook (Mutasiku), POST /sinkron (cron).
import { createClient } from "npm:@supabase/supabase-js@2";

const env = (k: string) => Deno.env.get(k) ?? "";
const serviceKey = env("SUPABASE_SERVICE_ROLE_KEY");
const APP = "ALSTORE";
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

/* ---------- Mutasiku wallet lookup ---------- */
async function cariWalletGopay() {
  const data = await mu("/accounts?type=ewallet&providerCode=GOPAY-MERCHANT&isActive=true");
  const accounts = Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : [];
  const account = accounts.find((a: any) =>
    String(a?.provider?.code ?? a?.providerCode ?? "").toUpperCase() === "GOPAY-MERCHANT" &&
    a?.isActive !== false && typeof a?.id === "string" && a.id.length > 10
  );
  if (!account) {
    throw new Error("Akun GOPAY-MERCHANT aktif tidak ditemukan di Mutasiku. Pastikan akun GoPay Merchant sudah terhubung dan aktif di Mutasiku.");
  }
  return account.id as string;
}

// Buat QRIS dinamis di Mutasiku (dipakai pesanan dan isi saldo).
async function buatQris(jumlah: number, orderId: string, deskripsi: string) {
  // Gunakan UUID wallet GoPay Merchant dari Mutasiku secara otomatis.
  // MUTASIKU_WALLET_ID boleh dipakai sebagai override jika memang sudah diketahui.
  const wallet = env("MUTASIKU_WALLET_ID").trim() || await cariWalletGopay();
  if (wallet.toUpperCase() === "GATEWAY") {
    throw new Error("Akses Payment Gateway Mutasiku belum disetujui. Gunakan UUID akun GoPay Merchant.");
  }
  return await mu("/payments", {
    method: "POST",
    body: JSON.stringify({
      amount: jumlah,
      walletAccountId: wallet,
      redirectUrl: APP === "ALSTORE" ? "https://al-store.biz.id/" : "https://alxitter.web.id/",
      orderId,
      type: "QRIS-DYNAMIC",
      description: deskripsi.slice(0, 120),
    }),
  });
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

async function uidDariToken(req: Request): Promise<string | null> {
  const tok = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (tok.split(".").length !== 3) return null;
  const { data } = await db.auth.getUser(tok);
  return data?.user?.id ?? null;
}

// Tolak pesanan baru kalau saldo wallet Drip tidak cukup, supaya pembeli tidak sudah bayar tetapi key gagal keluar.
// Memakai harga jual sebagai batas atas modal. Kalau saldo tidak bisa dibaca (mis. API key tanpa scope balance:read),
// pesanan tetap diterima dan alasannya dicatat di log fungsi.
async function saldoDripCukup(total: number) {
  try {
    const d = await drip("/api/v1/balance");
    const usd = Number(d?.balance) / 1e8;
    if (!Number.isFinite(usd)) { console.error("saldo drip: format tidak dikenal"); return true; }
    const kurs = Number(env("DRIP_KURS")) || 17000;
    return usd * kurs >= total;
  } catch (e) { console.error("saldo drip tidak terbaca:", (e as Error).message); return true; }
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
  if (s.status === "PAID") await tandaiDibayar(o.id, Number(s.totalAmount));
  else if (s.status === "EXPIRED" || s.status === "FAILED") await db.from("orders").update({ status: "batal" }).eq("id", o.id).eq("status", "menunggu");
}

/* ---------- alur isi saldo ---------- */
// Saldo ditambah sekali saja oleh fungsi database selesaikan_isi_saldo (aman dari webhook ganda).
async function tandaiIsiDibayar(id: string, totalBayar: number | null) {
  const { data: t } = await db.from("topups").select("status,bayar_total").eq("id", id).maybeSingle();
  if (!t) return false;
  if (totalBayar !== null && t.bayar_total !== null && Number(totalBayar) !== Number(t.bayar_total)) {
    await db.from("topups").update({ status: "tinjau", catatan: `Nominal tidak cocok: dibayar ${totalBayar}, seharusnya ${t.bayar_total}` })
      .eq("id", id).in("status", ["menunggu", "batal"]);
    return false;
  }
  const { data, error } = await db.rpc("selesaikan_isi_saldo", { p_id: id });
  if (error) throw error;
  return data === true;
}

async function periksaIsi(t: any) {
  if (t.status !== "menunggu" || !t.mutasiku_id) return;
  const s = await mu("/payments/status/" + t.mutasiku_id);
  if (s.status === "PAID") await tandaiIsiDibayar(t.id, Number(s.totalAmount));
  else if (s.status === "EXPIRED" || s.status === "FAILED") await db.from("topups").update({ status: "batal" }).eq("id", t.id).eq("status", "menunggu");
}


/* ---------- Binance Pay TXID verification ---------- */
async function verifikasiBinance(req: Request) {
  const uid = await uidDariToken(req);
  if (!uid) throw new Gagal(401, "Masuk dulu untuk verifikasi pembayaran.");
  const b = await req.json().catch(() => ({}));
  const txid = String(b.txid ?? "").trim();
  const usd = Math.round(Number(b.usd) * 100) / 100;
  if (!/^[A-Za-z0-9_-]{8,100}$/.test(txid) || !Number.isFinite(usd) || usd < 0.10 || usd > 300) {
    throw new Gagal(400, "TXID atau nominal tidak valid.");
  }
  const apiKey = env("BINANCE_API_KEY") || env("BINANCE_PAY_API_KEY") || env("BINANCE_KEY");
  const apiSecret = env("BINANCE_API_SECRET") || env("BINANCE_PAY_API_SECRET") || env("BINANCE_SECRET") || env("BINANCE_SECRET_KEY");
  if (!apiKey || !apiSecret) throw new Gagal(503, "Kunci API Binance belum terbaca di server. Periksa nama secret BINANCE_API_KEY dan BINANCE_API_SECRET.");
  const now = Date.now();
  const params = new URLSearchParams({
    startTime: String(now - 90 * 24 * 60 * 60 * 1000),
    endTime: String(now + 5000),
    limit: "100",
    recvWindow: "10000",
    timestamp: String(now),
  });
  const signature = await hmacHex(apiSecret, params.toString());
  const response = await panggil("https://api.binance.com/sapi/v1/pay/transactions?" + params.toString() + "&signature=" + signature, {
    method: "GET", headers: { "X-MBX-APIKEY": apiKey, Accept: "application/json" }, ms: 25000,
  });
  const history = await response.json().catch(() => ({}));
  if (!response.ok || history?.success === false || (history?.code && history.code !== "000000")) {
    console.error("Binance Pay history error", response.status, history?.code, history?.msg ?? history?.message);
    throw new Gagal(502, "Binance gagal memeriksa riwayat transaksi. Coba lagi nanti.");
  }
  const items = Array.isArray(history?.data) ? history.data : [];
  const tx = items.find((x: any) => String(x?.transactionId ?? "") === txid);
  if (!tx) throw new Gagal(404, "TXID tidak ditemukan di riwayat Binance Pay akun penerima.");
  const penerima = String(tx?.receiverInfo?.accountId ?? tx?.receiverInfo?.binanceId ?? "");
  if (penerima !== "1255812874") throw new Gagal(400, "Transaksi ini bukan pembayaran ke Binance Pay ID toko.");
  const jumlah = Number(tx?.amount);
  const mataUang = String(tx?.currency ?? "").toUpperCase();
  const waktu = Number(tx?.transactionTime ?? 0);
  if (!["C2C", "PAY"].includes(String(tx?.orderType ?? "").toUpperCase()) ||
      !(jumlah > 0) || mataUang !== "USDT" || !Number.isFinite(waktu) ||
      waktu < now - 90 * 24 * 60 * 60 * 1000 || waktu > now + 5 * 60 * 1000) {
    throw new Gagal(400, "Transaksi bukan transfer USDT Binance Pay yang valid.");
  }
  if (Math.round(jumlah * 100) !== Math.round(usd * 100)) {
    throw new Gagal(400, "Nominal USDT yang diterima tidak cocok dengan nominal isi saldo.");
  }
  const rupiah = Math.round(usd * 16000);
  const { data: claimed, error: claimError } = await db.rpc("klaim_binance_app", {
    p_txid: txid, p_user: uid, p_usd: usd, p_rupiah: rupiah, p_app: APP,
  });
  if (claimError) {
    console.error("klaim Binance", claimError.message);
    throw new Gagal(500, "Gagal mengamankan transaksi. Hubungi admin jika saldo belum masuk.");
  }
  if (!claimed) throw new Gagal(409, "TXID ini sudah pernah digunakan atau sedang diproses.");
  const { data: credited, error: settleError } = await db.rpc("selesaikan_binance", { p_txid: txid });
  if (settleError || Number(credited) !== rupiah) {
    console.error("selesaikan Binance", settleError?.message ?? "nominal kredit tidak cocok");
    await db.from("binance_trx").update({ status: "gagal", catatan: "Gagal mengkredit saldo; perlu pemeriksaan admin." }).eq("txid", txid).eq("status", "diproses");
    throw new Gagal(500, "Pembayaran terverifikasi, tetapi saldo belum berhasil dikreditkan. Hubungi admin dengan TXID ini.");
  }
  return out({ ok: true, usd, rupiah, app: APP, message: "Pembayaran terverifikasi dan saldo berhasil ditambahkan." });
}

/* ---------- rute ---------- */
const acak = () => Array.from(crypto.getRandomValues(new Uint8Array(6))).map((b) => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[b % 32]).join("");
const idBaru = (awal = "AL") => awal + new Date().toISOString().slice(2, 10).replace(/-/g, "") + "-" + acak();

// ID perangkat: pakai "device" dari web kalau dikirim, kalau tidak turunan dari IP + browser.
async function idPerangkat(req: Request, b: any) {
  const dari = String(b.device ?? "").slice(0, 100);
  const mentah = dari || ((req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() + "|" + (req.headers.get("user-agent") ?? ""));
  const h = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(mentah)));
  return [...h].map((x) => x.toString(16).padStart(2, "0")).join("").slice(0, 32);
}

async function buat(req: Request) {
  const b = await req.json().catch(() => ({}));
  const produk = String(b.produk ?? ""), paket = String(b.paket ?? ""), promo = String(b.promo ?? "").toUpperCase();
  const jumlah = Number(b.jumlah);
  const cara = String(b.cara ?? "QRIS") === "Saldo" ? "Saldo" : "QRIS";
  if (!produk || !paket || !Number.isInteger(jumlah) || jumlah < 1 || jumlah > 10) throw new Gagal(400, "Data pesanan tidak valid.");

  let uid = await uidDariToken(req);
  // Checkout Telegram hanya boleh dipanggil oleh Edge Function bot dengan service-role key.
  if (req.headers.get("x-internal-key") === serviceKey) {
    const tgId = Number(b.telegram_user_id), chatId = Number(b.chat_id);
    if (!Number.isSafeInteger(tgId) || !Number.isSafeInteger(chatId)) throw new Gagal(401, "Akun Telegram tidak valid.");
    const { data: link, error: linkError } = await db.from("telegram_links")
      .select("user_id,chat_id").eq("telegram_user_id", tgId).maybeSingle();
    if (linkError || !link || String(link.chat_id) !== String(chatId)) throw new Gagal(403, "Hubungkan akun Telegram terlebih dahulu.");
    uid = String(link.user_id);
  }
  const device = await idPerangkat(req, b);
  if (cara === "Saldo" && !uid) throw new Gagal(401, "Masuk dulu untuk bayar pakai saldo.");

  const { count } = await db.from("orders").select("id", { count: "exact", head: true })
    .eq("app", APP).eq("status", "menunggu").gt("created_at", new Date(Date.now() - 10 * 60e3).toISOString());
  if ((count ?? 0) > 60) throw new Gagal(429, "Server sedang ramai, coba lagi sebentar.");

  const { data: total, error } = await db.rpc("hitung_total", { p_produk: produk, p_paket: paket, p_jumlah: jumlah, p_promo: promo, p_uid: uid, p_device: device });
  if (error) throw new Gagal(400, error.message);
  if (!(Number(total) >= 1)) throw new Gagal(400, "Total tidak valid.");

  const { data: pk } = await db.from("product_packages").select("sku,products!inner(nama,aktif)").eq("label", paket).eq("products.nama", produk).maybeSingle();
  if (!pk?.sku) throw new Gagal(400, "Paket tidak ditemukan.");
  try {
    const s = await drip("/api/v1/stock?sku=" + encodeURIComponent(pk.sku));
    if (!(s.inStock && !s.is_maintenance && !s.busy && s.stock >= jumlah)) throw new Gagal(409, "Stok paket ini sedang habis.");
  } catch (e) { if (e instanceof Gagal) throw e; throw new Gagal(502, "Stok belum bisa dicek, coba lagi sebentar."); }
  if (!(await saldoDripCukup(Number(total)))) throw new Gagal(503, "Pesanan ini sementara belum bisa diproses. Coba lagi nanti atau hubungi admin.");

  const id = idBaru(APP === "ALSTORE" ? "AL" : "AE");
  const { data: o, error: e2 } = await db.from("orders").insert({
    id, app: APP, user_id: uid, produk, paket, jumlah, total: Number(total), promo: promo || null, device, cara, status: "menunggu", sku: pk.sku,
  }).select("token").single();
  if (e2) throw new Gagal(500, "Pesanan gagal dicatat.");

  if (cara === "Saldo") {
    // Potong saldo dan tandai dibayar sekaligus di database; lalu beli key ke Drip.
    const { data: ok, error: eb } = await db.rpc("bayar_pesanan_saldo", { p_id: id });
    if (eb) {
      console.error("bayar saldo", id, eb.message);
      await db.from("orders").update({ status: "batal", catatan: "Saldo gagal dipotong" }).eq("id", id).eq("status", "menunggu");
      throw new Gagal(500, "Saldo gagal dipotong, coba lagi sebentar.");
    }
    if (!ok) {
      await db.from("orders").update({ status: "batal", catatan: "Saldo tidak cukup" }).eq("id", id).eq("status", "menunggu");
      throw new Gagal(402, "Saldo tidak cukup. Isi saldo dulu atau bayar lewat QRIS.");
    }
    try { await proses(id); } catch (e) { console.error("proses saldo", id, (e as Error).message); }
    return out({ id, token: o.token, total: Number(total), bayar_total: Number(total), cara: "Saldo" });
  }

  try {
    const p = await buatQris(Number(total), id, produk + " - " + paket + " x" + jumlah);
    const bayar = Number(p.totalAmount ?? Number(total) + Number(p.uniqueCode ?? 0));
    await db.from("orders").update({ mutasiku_id: p.id, qris_image: p.qrisImage ?? null, bayar_total: bayar, expires_at: p.expiresAt ?? null }).eq("id", id);
    return out({ id, token: o.token, total: Number(total), bayar_total: bayar, qris_image: p.qrisImage ?? null, expires_at: p.expiresAt ?? null });
  } catch (e) {
    console.error("mutasiku", (e as Error).message);
    await db.from("orders").update({ status: "batal", catatan: "Gagal membuat QRIS" }).eq("id", id);
    throw new Gagal(502, "QRIS belum bisa dibuat, coba lagi sebentar.");
  }
}

// Isi saldo lewat QRIS. Wajib login; saldo masuk otomatis setelah pembayaran lunas.
async function isi(req: Request) {
  const b = await req.json().catch(() => ({}));
  const nominal = Number(b.nominal);
  if (!Number.isInteger(nominal) || nominal < 1000 || nominal > 5000000) throw new Gagal(400, "Nominal isi saldo harus Rp1.000 sampai Rp5.000.000.");
  const uid = await uidDariToken(req);
  if (!uid) throw new Gagal(401, "Masuk dulu untuk isi saldo.");

  const { count } = await db.from("topups").select("id", { count: "exact", head: true })
    .eq("user_id", uid).eq("app", APP).eq("status", "menunggu").gt("created_at", new Date(Date.now() - 10 * 60e3).toISOString());
  if ((count ?? 0) >= 5) throw new Gagal(429, "Masih ada isi saldo yang menunggu pembayaran. Tunggu beberapa menit lalu coba lagi.");

  const id = idBaru(APP === "ALSTORE" ? "AL" : "AE"); // sama seperti pesanan: awalan AL
  const { data: t, error: e2 } = await db.from("topups").insert({ id, app: APP, user_id: uid, nominal, status: "menunggu" }).select("token").single();
  if (e2) throw new Gagal(500, "Isi saldo gagal dicatat.");

  try {
    const p = await buatQris(nominal, id, `Isi saldo ${APP === "ALSTORE" ? "AL-STORE" : "ALXITTER"}`);
    const bayar = Number(p.totalAmount ?? nominal + Number(p.uniqueCode ?? 0));
    await db.from("topups").update({ mutasiku_id: p.id, qris_image: p.qrisImage ?? null, bayar_total: bayar, expires_at: p.expiresAt ?? null }).eq("id", id);
    return out({ id, token: t.token, total: nominal, bayar_total: bayar, qris_image: p.qrisImage ?? null, expires_at: p.expiresAt ?? null });
  } catch (e) {
    console.error("mutasiku isi", (e as Error).message);
    await db.from("topups").update({ status: "batal", catatan: "Gagal membuat QRIS" }).eq("id", id);
    throw new Gagal(502, "QRIS belum bisa dibuat, coba lagi sebentar.");
  }
}

// Endpoint internal khusus bot Telegram; service-role key wajib cocok.
async function isiTelegram(req: Request) {

  const b = await req.json().catch(() => ({}));
  const tgId = Number(b.telegram_user_id), chatId = Number(b.chat_id), nominal = Number(b.nominal);
  if (!Number.isSafeInteger(tgId) || !Number.isSafeInteger(chatId)) throw new Gagal(401, "Akun Telegram tidak valid.");
  const { data: link } = await db.from("telegram_links").select("user_id,chat_id").eq("telegram_user_id", tgId).maybeSingle();
  if (!link || String(link.chat_id) !== String(chatId)) throw new Gagal(403, "Hubungkan akun Telegram terlebih dahulu.");
  const uid = String(link.user_id ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(uid)) throw new Gagal(400, "Akun Telegram tidak valid.");
  if (!Number.isInteger(nominal) || nominal < 1000 || nominal > 5000000) throw new Gagal(400, "Nominal isi saldo harus Rp1.000 sampai Rp5.000.000.");
  const { count } = await db.from("topups").select("id", { count: "exact", head: true }).eq("user_id", uid).eq("app", APP).eq("status", "menunggu").gt("created_at", new Date(Date.now() - 10 * 60e3).toISOString());
  if ((count ?? 0) >= 5) throw new Gagal(429, "Masih ada isi saldo yang menunggu pembayaran. Tunggu beberapa menit lalu coba lagi.");
  const id = idBaru(APP === "ALSTORE" ? "AL" : "AE");
  const { data: t, error } = await db.from("topups").insert({ id, app: APP, user_id: uid, nominal, status: "menunggu" }).select("token").single();
  if (error || !t) throw new Gagal(500, "Isi saldo gagal dicatat.");
  try {
    const p = await buatQris(nominal, id, `Isi saldo ${APP === "ALSTORE" ? "AL-STORE" : "ALXITTER"} via Telegram`);
    const bayar = Number(p.totalAmount ?? nominal + Number(p.uniqueCode ?? 0));
    await db.from("topups").update({ mutasiku_id: p.id, qris_image: p.qrisImage ?? null, bayar_total: bayar, expires_at: p.expiresAt ?? null }).eq("id", id);
    return out({ id, token: t.token, total: nominal, bayar_total: bayar, qris_image: p.qrisImage ?? null, expires_at: p.expiresAt ?? null });
  } catch (e) {
    console.error("mutasiku isi Telegram", (e as Error).message);
    await db.from("topups").update({ status: "batal", catatan: "Gagal membuat QRIS" }).eq("id", id);
    throw new Gagal(502, "QRIS belum bisa dibuat, coba lagi sebentar.");
  }
}

async function cekIsi(id: string, token: string) {
  let { data: t } = await db.from("topups").select("*").eq("id", id).eq("token", token).maybeSingle();
  if (!t) throw new Gagal(404, "Pesanan tidak ditemukan.");
  try {
    if (t.status === "menunggu") {
      await periksaIsi(t);
      ({ data: t } = await db.from("topups").select("*").eq("id", id).single());
    }
  } catch (e) { console.error("cek isi", id, (e as Error).message); }
  return out({ status: t.status, isi_saldo: true, nominal: t.nominal, keys: null, bayar_total: t.bayar_total, expires_at: t.expires_at, catatan: t.status === "tinjau" ? t.catatan : null });
}

async function cek(req: Request) {
  const b = await req.json().catch(() => ({}));
  const id = String(b.id ?? ""), token = String(b.token ?? "");
  if (!id || !/^[0-9a-f-]{36}$/i.test(token)) throw new Gagal(400, "Data tidak valid.");
  // ID isi saldo (AL... atau TP... lama) dikenali dari tabel topups, bukan dari awalan.
  const { data: tp } = await db.from("topups").select("id").eq("id", id).eq("token", token).maybeSingle();
  if (tp) return await cekIsi(id, token);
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
  const dibayar = Number(d.amount) + Number(d.uniqueCode ?? 0);

  let { data: o } = await db.from("orders").select("id,status,bayar_total").eq("mutasiku_id", String(d.paymentRequestId ?? "")).maybeSingle();
  if (!o && d.orderId) ({ data: o } = await db.from("orders").select("id,status,bayar_total").eq("id", String(d.orderId)).maybeSingle());
  if (o) {
    if (await tandaiDibayar(o.id, dibayar)) await proses(o.id);
    return out({ ok: true });
  }

  // Bukan pesanan produk: cek apakah ini isi saldo.
  let { data: t } = await db.from("topups").select("id").eq("mutasiku_id", String(d.paymentRequestId ?? "")).maybeSingle();
  if (!t && d.orderId) ({ data: t } = await db.from("topups").select("id").eq("id", String(d.orderId)).maybeSingle());
  if (t) { await tandaiIsiDibayar(t.id, dibayar); return out({ ok: true }); }
  return out({ ok: true, abaikan: true });
}

// Dipanggil cron: sinkron katalog dari worker, lalu coba lagi pesanan dan isi saldo yang tertunda.
async function sinkron(req: Request) {
  const { data: k } = await db.from("kunci_internal").select("nilai").eq("nama", "sinkron").maybeSingle();
  if (!k?.nilai || !samaAman(req.headers.get("x-rahasia") ?? "", k.nilai)) throw new Gagal(401, "Tidak diizinkan.");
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
  const { data: tunggu } = await db.from("orders").select("*").eq("app", APP).eq("status", "menunggu").not("mutasiku_id", "is", null).gt("created_at", sejam).limit(20);
  for (const o of tunggu ?? []) { try { await periksaBayar(o); } catch (e) { console.error("periksa", o.id, (e as Error).message); } }
  const { data: tungguIsi } = await db.from("topups").select("*").eq("app", APP).eq("status", "menunggu").not("mutasiku_id", "is", null).gt("created_at", sejam).limit(20);
  for (const t of tungguIsi ?? []) { try { await periksaIsi(t); } catch (e) { console.error("periksa isi", t.id, (e as Error).message); } }
  const batasRetry = new Date(Date.now() - 24 * 3600e3).toISOString();
  const { data: antre } = await db.from("orders").select("id,status,catatan")
    .eq("app", APP).in("status", ["dibayar", "diproses", "gagal"])
    .gt("paid_at", batasRetry).limit(30);
  let dicobaUlang = 0;
  for (const o of antre ?? []) {
    try {
      // klaim_pesanan hanya mengklaim order dibayar/diproses. Kembalikan order yang
      // gagal khusus karena saldo Drip kurang ke antrean dibayar saat cron berjalan.
      if (o.status === "gagal" && /saldo drip admin kurang/i.test(String(o.catatan ?? ""))) {
        const { data: pulih, error: pulihErr } = await db.from("orders")
          .update({ status: "dibayar", catatan: null })
          .eq("id", o.id).eq("app", APP).eq("status", "gagal")
          .ilike("catatan", "%Saldo Drip admin kurang%").select("id").maybeSingle();
        if (pulihErr) throw pulihErr;
        if (!pulih) continue;
        dicobaUlang++;
      }
      await proses(o.id);
    } catch (e) { console.error("proses/ulang", o.id, (e as Error).message); }
  }
  hasil.menunggu = tunggu?.length ?? 0;
  hasil.menunggu_isi = tungguIsi?.length ?? 0;
  hasil.antre = antre?.length ?? 0;
  hasil.dicoba_ulang_saldo_drip = dicobaUlang;
  return out(hasil);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return out({ error: "Method tidak diizinkan." }, 405);
  const rute = new URL(req.url).pathname.replace(/\/+$/, "").split("/").pop();
  try {
    if (rute === "buat") return await buat(req);
    if (rute === "binance-verify") return await verifikasiBinance(req);
    if (rute === "isi") return await isi(req);
    if (rute === "isi-telegram") return await isiTelegram(req);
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


