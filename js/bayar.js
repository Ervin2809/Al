let jamQris, pantauId = null, trxAkhir = null, hasilAkhir = false;
const idTrx = () => "AL" + new Date().toISOString().slice(2,10).replace(/-/g, "") + "-" + Math.random().toString(36).slice(2,8).toUpperCase();
const SIMPAN = "al_trx";
const simpanTrx = t => { try { t ? localStorage.setItem(SIMPAN, JSON.stringify(t)) : localStorage.removeItem(SIMPAN); } catch {} };
const bacaTrx = () => { try { return JSON.parse(localStorage.getItem(SIMPAN) || "null"); } catch { return null; } };
// Buat transaksi di server (QRIS Mutasiku), lalu pantau sampai lunas dan key terkirim.
async function bukaQris(item, rinci){
  trxAkhir = [item, rinci];
  tampilQris(item, rinci.nominal ? await DB.buatIsiSaldo(rinci.nominal) : await DB.buatPesanan(rinci));
}
// Bayar pakai saldo: server memotong saldo lalu membeli key; layar hasil memantau sampai key keluar.
async function bayarSaldo(item, rinci){
  const r = await DB.buatPesanan({ ...rinci, cara: "Saldo" });
  const trx = { id: r.id, token: r.token, item, total: r.bayar_total, img: null, exp: Date.now() + 10 * 60 * 1000 };
  simpanTrx(trx);
  DB.sesi().then(x => { SESI = x; segarSaldo(); }).catch(() => {});
  tampilHasil(trx, { status: "diproses" });
  pantau(trx);
}
function tampilQris(item, r){
  const batas = r.expires_at ? Date.parse(r.expires_at) : Date.now() + 10 * 60 * 1000;
  const trx = { id: r.id, token: r.token, item, total: r.bayar_total, img: r.qris_image, exp: batas };
  simpanTrx(trx);
  $("q-item").textContent = item;
  $("q-total").textContent = rp(r.bayar_total);
  $("q-id").textContent = r.id;
  $("q-salin").textContent = "Salin";
  $("q-salin").classList.remove("ok");
  $("q-habis").hidden = $("q-ulang").hidden = true;
  $("q-img").hidden = !r.qris_image; $("q-kosong").hidden = !!r.qris_image;
  $("q-kosong").textContent = "Kode QRIS belum tersedia. Buat transaksi baru.";
  if (r.qris_image) $("q-img").src = r.qris_image;
  const detik = () => {
    const sisa = Math.max(0, Math.ceil((batas - Date.now()) / 1000));
    $("q-waktu").textContent = String(Math.floor(sisa / 60)).padStart(2, "0") + ":" + String(sisa % 60).padStart(2, "0");
    if (sisa) return;
    clearInterval(jamQris);
    $("q-img").hidden = $("q-kosong").hidden = true;
    $("q-habis").hidden = $("q-ulang").hidden = false;
  };
  clearInterval(jamQris); jamQris = setInterval(detik, 1000); detik();
  if (!$("bayar-qris").open) $("bayar-qris").showModal();
  pantau(trx);
}
async function pantau(trx){
  const saya = pantauId = trx.id + ":" + Date.now();
  while (pantauId === saya) {
    if (!$("bayar-qris").open && !$("hasil").open) return;
    try {
      const s = await DB.cekPesanan(trx.id, trx.token);
      if (pantauId !== saya) return;
      if (s.status === "lunas" || s.status === "tinjau") { tampilHasil(trx, s); return; }
      if (s.status === "batal") {
        simpanTrx(null); clearInterval(jamQris);
        $("q-img").hidden = $("q-kosong").hidden = true;
        $("q-habis").hidden = $("q-ulang").hidden = false;
        return;
      }
      if (s.status !== "menunggu") tampilHasil(trx, s); // dibayar / diproses / gagal: key masih disiapkan
    } catch (e) { console.error(e); }
    await new Promise(r => setTimeout(r, 3000));
  }
}
function tampilHasil(trx, s){
  const lunas = s.status === "lunas", tinjau = s.status === "tinjau", isiSaldo = !!s.isi_saldo;
  hasilAkhir = lunas || tinjau;
  $("h-ikon").textContent = lunas ? "✓" : "…";
  $("h-ikon").classList.toggle("ok", lunas);
  $("h-judul").textContent = isiSaldo && lunas ? "Saldo berhasil ditambah" : lunas ? "Pembayaran berhasil" : "Pembayaran diterima";
  $("h-teks").textContent = isiSaldo ? (lunas ? "Terima kasih. Saldo kamu sudah bertambah." : "Pembayaran sudah masuk, tetapi isi saldo perlu dicek admin. Simpan ID TRX di bawah dan hubungi admin.")
    : lunas ? "Terima kasih. Salin key di bawah dan simpan baik-baik."
    : tinjau ? "Pembayaran sudah masuk, tetapi pesanan perlu dicek admin. Simpan ID TRX di bawah dan hubungi admin."
    : "Key sedang disiapkan, jangan tutup halaman ini." + (s.status === "gagal" ? " Penyedia sedang sibuk, sistem mencoba lagi otomatis." : "");
  $("h-item").textContent = trx.item;
  $("h-total").textContent = rp(trx.total);
  $("h-id").textContent = trx.id;
  $("h-baris-key").hidden = tinjau || isiSaldo;
  $("h-baris-key").classList.toggle("tunggu", !lunas);
  $("h-key").textContent = lunas ? (s.keys || []).join("\n") : "Key anda sedang disiapkan, mohon sabar";
  $("h-salin").hidden = !lunas || isiSaldo;
  if (lunas) { DB.sesi().then(x => { SESI = x; segarSaldo(); }).catch(() => {}); if (isiSaldo) dispatchEvent(new Event("isi-saldo")); }
  if (!$("hasil").open) { $("h-salin").textContent = "Salin"; $("h-salin").classList.remove("ok"); }
  if ($("bayar-qris").open) $("bayar-qris").close();
  if (!$("hasil").open) $("hasil").showModal();
}
// Setelah halaman dimuat ulang: lanjutkan transaksi terakhir (mis. tab tertutup saat sudah bayar).
async function lanjutTrx(){
  const t = bacaTrx(); if (!t) return;
  try {
    const s = await DB.cekPesanan(t.id, t.token);
    if (s.status === "menunggu") {
      if (t.exp > Date.now()) { trxAkhir = null; tampilQris(t.item, { id: t.id, token: t.token, bayar_total: t.total, qris_image: t.img, expires_at: new Date(t.exp).toISOString() }); }
      else simpanTrx(null);
    } else if (s.status === "batal") simpanTrx(null);
    else { tampilHasil(t, s); if (s.status !== "lunas" && s.status !== "tinjau") pantau(t); }
  } catch (e) { if (/tidak ditemukan/i.test(e.message)) simpanTrx(null); }
}
$("hasil").addEventListener("close", () => { if (hasilAkhir) { simpanTrx(null); hasilAkhir = false; } });
$("h-tutup").onclick = () => $("hasil").close();
addEventListener("hashchange", () => $("hasil").close());
$("q-ulang").onclick = () => { if (trxAkhir) bukaQris(...trxAkhir).catch(e => dialog("Gagal", e.message)); else $("bayar-qris").close(); };
function salin(tombol, sumber){
  navigator.clipboard?.writeText($(sumber).textContent).then(() => { tombol.textContent = "Tersalin"; tombol.classList.add("ok"); }, () => {});
}
$("q-salin").onclick = () => salin($("q-salin"), "q-id");
$("h-salin").onclick = () => salin($("h-salin"), "h-key");
$("bayar-qris").addEventListener("close", () => clearInterval(jamQris));
$("q-tutup").onclick = () => $("bayar-qris").close();
addEventListener("hashchange", () => $("bayar-qris").close());
function dialog(title, text, link){
  $("dt").textContent = title; $("dp").textContent = text;
  $("dl").style.display = link ? "" : "none"; if (link) $("dl").href = link;
  $("dlg").showModal();
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-buy]"), s = e.target.closest("[data-soon]");
  if (s) dialog("Segera hadir", s.dataset.soon);
  if (!b) return;
  const pesan = b.dataset.buy ? "Halo ALXITTER, saya mau order " + b.dataset.buy : "Halo ALXITTER, saya mau tanya";
  dialog(b.dataset.buy || "Hubungi Kami",
    WA ? pesan : "Nomor WhatsApp belum diisi. Isi variabel WA di dalam file.",
    WA ? "https://wa.me/" + WA + "?text=" + encodeURIComponent(pesan) : "");
});
