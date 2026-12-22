// =========================
// Nominal per produk: "Nama produk": [["label", harga], ...]
const NOMINAL = {
};
let SESI = null, SIAP = false, HARGA_MEMBER = {}, PROMO = null, DISKON_RES = 0;
const potong = v => v - Math.floor(v * DISKON_RES / 100);
const esc = t => String(t).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const userNow = () => SESI?.username || "";
const isAdmin = () => !!SESI?.admin;
// Harga member: hanya berlaku kalau sudah masuk.
const hargaM = (n, l, v) => { const o = +HARGA_MEMBER[n + "|" + l]; return o > 0 ? o : v; };
const ada = st => st === undefined || st > 0;
const gambar = u => u ? `<img src="${esc(u)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">` : "";
const daftarHarga = (n, h) => (NOMINAL[n] || [["Paket standar", h]]).map(([l, v, st]) => { const a = hargaM(n, l, v); return [l, potong(a), st, a]; });
const $ = id => document.getElementById(id);
const rp = n => "Rp" + n.toLocaleString("id-ID");
const saldoNow = () => +SESI?.saldo || 0;
// Akun admin menampilkan saldo wallet Drip (diambil dari worker drip), bukan saldo web.
let DRIP = { uid: "", waktu: 0, usd: null, gagal: "" };
const KET_SALDO = "Isi saldo untuk bayar pesanan lebih cepat";
function tulisSaldo(){
  const a = isAdmin(), ada = a && DRIP.uid === SESI.uid && DRIP.usd !== null;
  const t = !a ? rp(saldoNow()) : ada ? rp(Math.floor(DRIP.usd * 20000)) : DRIP.gagal ? "-" : "Memuat...";
  const ket = !a ? KET_SALDO : DRIP.gagal || (ada ? "$" + DRIP.usd.toFixed(2) + " di wallet Drip" : "Mengambil dari Drip...");
  const isi = { "p-saldo": t, "w-saldo": t, "saldo-bayar": rp(saldoNow()), "p-saldo-judul": a ? "Saldo Drip" : "Saldo tersedia", "w-saldo-judul": a ? "Saldo Drip" : "Saldo tersedia", "w-saldo-ket": ket };
  for (const i in isi) { const e = document.getElementById(i); if (e) e.textContent = isi[i]; }
}
async function muatSaldoDrip(){
  if (!isAdmin() || (DRIP.uid === SESI.uid && Date.now() - DRIP.waktu < 15000)) return;
  const uid = SESI.uid;
  if (DRIP.uid !== uid) DRIP = { uid, waktu: 0, usd: null, gagal: "" };
  DRIP.waktu = Date.now();
  try {
    const session = (await sb.auth.getSession()).data.session;
    const r = await fetch("https://dripervin.al-store.biz.id/admin/balance", { method: "POST", headers: { "Authorization": "Bearer " + session.access_token, "Content-Type": "application/json" }, body: "{}" });
    const data = await r.json().catch(() => ({}));
    if (!r.ok || !Number.isFinite(+data.usd)) throw new Error(data.error || "Gagal mengambil saldo Drip.");
    Object.assign(DRIP, { usd: +data.usd, gagal: "" });
  } catch (e) { Object.assign(DRIP, { usd: null, gagal: e.message === "Failed to fetch" ? "Worker Drip tidak bisa dihubungi." : e.message }); }
  tulisSaldo();
}
function segarSaldo(){ tulisSaldo(); muatSaldoDrip(); }
setInterval(() => { if (!document.hidden) muatSaldoDrip(); }, 30000);
