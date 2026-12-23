import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const env = (k: string) => Deno.env.get(k) ?? "";
const url = env("SUPABASE_URL");
const serviceKey = env("SUPABASE_SERVICE_ROLE_KEY");
const botToken = env("TELEGRAM_BOT_TOKEN");
const webhookSecret = env("TELEGRAM_WEBHOOK_SECRET");
const db = createClient(url, serviceKey, { auth: { persistSession: false } });
const api = (method: string) => `https://api.telegram.org/bot${botToken}/${method}`;

async function tg(method: string, body: Record<string, unknown>) {
  const r = await fetch(api(method), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.ok) throw new Error(`Telegram ${method}: ${j.description ?? r.status}`);
  return j.result;
}
async function say(chat: number, text: string, keyboard?: unknown) {
  return await tg("sendMessage", { chat_id: chat, text, parse_mode: "HTML", ...(keyboard ? { reply_markup: keyboard } : {}) });
}
async function hapus(chat: number, messageId?: number) {
  if (!messageId) return;
  try { await tg("deleteMessage", { chat_id: chat, message_id: messageId }); } catch { /* Telegram may reject deletion; never block the bot. */ }
}
const menu = { inline_keyboard: [
  [{ text: "🛍️ Produk", callback_data: "products" }, { text: "👤 Akun", callback_data: "account" }],
  [{ text: "💳 Saldo", callback_data: "balance" }, { text: "📦 Pesanan", callback_data: "orders" }],
  [{ text: "🛠️ Panel admin", callback_data: "admin" }],
  [{ text: "🔐 Login akun lama", callback_data: "login" }, { text: "✨ Buat akun", callback_data: "register" }],
] };
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));
const rand = (n = 18) => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789"[b % 56]).join("");
async function linked(tgId: number) {
  const { data } = await db.from("telegram_links").select("user_id").eq("telegram_user_id", tgId).maybeSingle();
  return data?.user_id as string | undefined;
}
async function state(tgId: number) {
  const { data } = await db.from("telegram_states").select("*").eq("telegram_user_id", tgId).maybeSingle();
  if (data && new Date(data.expires_at).getTime() < Date.now()) {
    await db.from("telegram_states").delete().eq("telegram_user_id", tgId); return null;
  }
  return data;
}
async function setState(tgId: number, chat: number, value: Record<string, unknown>) {
  await db.from("telegram_states").upsert({ telegram_user_id: tgId, chat_id: chat, ...value, created_at: new Date().toISOString(), expires_at: new Date(Date.now()+15*60_000).toISOString() });
}
async function profile(userId: string) {
  const { data, error } = await db.from("profiles").select("username,saldo_alstore,alstore_user_id,is_admin").eq("id", userId).maybeSingle();
  if (error) throw error; return data;
}
async function createAccount(tgId: number, chat: number) {
  const email = `tg_${tgId}_${rand(5).toLowerCase()}@telegram.al-store.biz.id`;
  const password = rand(24);
  const { data, error } = await db.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { source: "telegram", telegram_user_id: tgId } });
  if (error || !data.user) throw new Error(error?.message ?? "Akun gagal dibuat");
  const username = `tg_${String(tgId).slice(-12)}`;
  const { error: pe } = await db.from("profiles").upsert({ id: data.user.id, username }, { onConflict: "id" });
  if (pe) {
    await db.auth.admin.deleteUser(data.user.id);
    throw new Error("Profil akun gagal dibuat: " + pe.message);
  }
  const { error: le } = await db.from("telegram_links").upsert({ telegram_user_id: tgId, chat_id: chat, user_id: data.user.id, updated_at: new Date().toISOString() });
  if (le) throw le;
  return { email, password, userId: data.user.id };
}
async function handleMessage(m: any) {
  const chat = Number(m.chat?.id), tgId = Number(m.from?.id), msgId = Number(m.message_id);
  if (!chat || !tgId) return;
  const text = String(m.text ?? "").trim();
  if (text === "/start" || text.startsWith("/start ")) {
    await hapus(chat, msgId);
    await say(chat, "Selamat datang di <b>AL-STORE</b>!\nPilih menu di bawah.", menu); return;
  }
  const st = await state(tgId);
  if (st?.state === "await_email") {
    await hapus(chat, msgId);
    const email = text.toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { await say(chat, "Format email belum benar. Kirim email yang terdaftar di AL-STORE."); return; }
    const anon = createClient(url, env("SUPABASE_ANON_KEY"), { auth: { persistSession: false } });
    const { error } = await anon.auth.signInWithOtp({ email, options: { shouldCreateUser: false } });
    if (error) {
      console.error("OTP send failed:", error.status, error.message);
      const wait = String(error.message ?? "").match(/after (\\d+) seconds/i);
      await say(chat, wait
        ? "Supabase membatasi pengiriman OTP. Tunggu " + wait[1] + " detik sebelum meminta kode lagi."
        : "Gagal mengirim OTP: " + esc(error.message ?? "Kesalahan layanan email"));
      return;
    }
    await setState(tgId, chat, { state: "await_otp", email });
    await say(chat, "Kode verifikasi sudah dikirim ke email. Kirim kode OTP 8 digit di sini. Pesan OTP akan dihapus setelah diproses."); return;
  }
  if (st?.state === "await_otp") {
    await hapus(chat, msgId);
    const token = text.replace(/\s/g, "");
    if (!/^\d{6}$/.test(token)) { await say(chat, "Kirim kode OTP 8 digit dari email."); return; }
    const anon = createClient(url, env("SUPABASE_ANON_KEY"), { auth: { persistSession: false } });
    const { data, error } = await anon.auth.verifyOtp({ email: st.email, token, type: "email" });
    if (error || !data.user) { await say(chat, "Kode salah atau kedaluwarsa. Mulai lagi lewat Login akun lama."); await db.from("telegram_states").delete().eq("telegram_user_id", tgId); return; }
    const { error: le } = await db.from("telegram_links").upsert({ telegram_user_id: tgId, chat_id: chat, user_id: data.user.id, updated_at: new Date().toISOString() });
    await db.from("telegram_states").delete().eq("telegram_user_id", tgId);
    await say(chat, le ? "Login terverifikasi, tetapi pengaitan akun gagal. Hubungi admin." : "✅ Akun AL-STORE berhasil dihubungkan ke Telegram.", menu); return;
  }
  if (text.startsWith("/")) {
    await hapus(chat, msgId);
    await say(chat, "Gunakan tombol menu AL-STORE di bawah.", menu);
  }
}
async function callback(q: any) {
  const chat = Number(q.message?.chat?.id), tgId = Number(q.from?.id), data = String(q.data ?? "");
  if (!chat || !tgId) return;
  await tg("answerCallbackQuery", { callback_query_id: q.id });
  if (data === "login") {
    await setState(tgId, chat, { state: "await_email", email: null });
    await say(chat, "Kirim email yang terdaftar di AL-STORE. Jangan kirim password website."); return;
  }
  if (data === "register") {
    const exists = await linked(tgId);
    if (exists) { await say(chat, "Telegram ini sudah terhubung ke akun AL-STORE.", menu); return; }
    const a = await createAccount(tgId, chat);
    await say(chat, "✅ <b>Akun AL-STORE dibuat.</b>\nEmail internal: <code>" + esc(a.email) + "</code>\nPassword: <code>" + esc(a.password) + "</code>\n\nSimpan kredensial ini. Email internal tidak bisa menerima email/pemulihan. Tambahkan email asli dari halaman akun website untuk pemulihan.\n\nAkun sudah terhubung ke Telegram.", menu); return;
  }
  const uid = await linked(tgId);
  if (data === "products") {
    const { data: ps, error } = await db.from("products").select("id,nama,kategori,aktif").eq("aktif", true).order("urutan").limit(30);
    if (error) throw error;
    if (!ps?.length) { await say(chat, "Belum ada produk aktif."); return; }
    const lines = await Promise.all(ps.map(async (p: any) => {
      const { data: packs } = await db.from("product_packages").select("label,harga,stok").eq("product_id", p.id).order("urutan").limit(12);
      return "<b>" + esc(p.nama) + "</b> (" + esc(p.kategori) + ")\n" + (packs ?? []).map((x: any) => "• " + esc(x.label) + " — Rp" + Number(x.harga).toLocaleString("id-ID") + " | stok " + x.stok).join("\n");
    }));
    await say(chat, lines.join("\n\n") + "\n\nUntuk checkout dan pembayaran QRIS/saldo, lanjutkan di website AL-STORE.", { inline_keyboard: [[{ text: "Buka AL-STORE", url: "https://al-store.biz.id/" }]] }); return;
  }
  if (!uid) { await say(chat, "Hubungkan akun dulu lewat Login akun lama atau Buat akun.", menu); return; }
  const p = await profile(uid);
  if (data === "account") { await say(chat, "👤 <b>" + esc(p?.username ?? "Member") + "</b>\nID: <code>" + esc(p?.alstore_user_id ?? "-") + "</code>\nSaldo: Rp" + Number(p?.saldo_alstore ?? 0).toLocaleString("id-ID") + "\nRole: " + (p?.is_admin ? "Admin" : "Member")); return; }
  if (data === "balance") { await say(chat, "💳 Saldo AL-STORE: <b>Rp" + Number(p?.saldo_alstore ?? 0).toLocaleString("id-ID") + "</b>\nIsi saldo melalui website AL-STORE.", { inline_keyboard: [[{ text: "Isi saldo QRIS", url: "https://al-store.biz.id/" }]] }); return; }
  if (data === "orders") {
    const { data: os, error } = await db.from("orders").select("id,produk,paket,jumlah,total,cara,status,created_at").eq("app", "ALSTORE").eq("user_id", uid).order("created_at", { ascending: false }).limit(10);
    if (error) throw error;
    await say(chat, !os?.length ? "Belum ada pesanan." : "📦 <b>10 pesanan terakhir</b>\n" + os.map((o: any) => "• " + esc(o.produk) + " / " + esc(o.paket) + " ×" + o.jumlah + " — Rp" + Number(o.total).toLocaleString("id-ID") + "\n  " + esc(o.status) + " · " + esc(o.cara)).join("\n"));
    return;
  }
  if (data === "admin") {
    if (!p?.is_admin) { await say(chat, "Tidak diizinkan."); return; }
    const [{ count: waiting }, { count: review }, { count: topup }] = await Promise.all([
      db.from("orders").select("id", { count: "exact", head: true }).eq("app", "ALSTORE").eq("status", "menunggu"),
      db.from("orders").select("id", { count: "exact", head: true }).eq("status", "tinjau"),
      db.from("topups").select("id", { count: "exact", head: true }).eq("app", "ALSTORE").eq("status", "menunggu"),
    ]);
    await say(chat, "🛠️ <b>Admin AL-STORE</b>\nPesanan menunggu: " + (waiting ?? 0) + "\nPerlu ditinjau: " + (review ?? 0) + "\nIsi saldo menunggu: " + (topup ?? 0)); return;
  }
}
Deno.serve(async (req) => {
  if (req.method === "GET" && new URL(req.url).pathname.endsWith("/setup")) {
    if (!webhookSecret || req.headers.get("x-setup-secret") !== webhookSecret) return new Response("Forbidden", { status: 403 });
    const endpoint = url + "/functions/v1/telegram-bot";
    const result = await tg("setWebhook", { url: endpoint, secret_token: webhookSecret, allowed_updates: ["message", "callback_query"], drop_pending_updates: false });
    return Response.json({ ok: true, result });
  }
  if (req.method !== "POST") return new Response("OK");
  if (webhookSecret && req.headers.get("x-telegram-bot-api-secret-token") !== webhookSecret) return new Response("Forbidden", { status: 403 });
  const update = await req.json().catch(() => ({}));
  try {
    if (update.message) await handleMessage(update.message);
    if (update.callback_query) await callback(update.callback_query);
    return Response.json({ ok: true });
  } catch (e) {
    console.error("telegram-bot", (e as Error).message);
    const chat = Number(update.message?.chat?.id ?? update.callback_query?.message?.chat?.id);
    if (chat) { try { await say(chat, "Ada gangguan saat memproses permintaan. Coba lagi sebentar."); } catch {} }
    return Response.json({ ok: true });
  }
});
