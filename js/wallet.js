(function(){
  const $ = id => document.getElementById(id);
  const rp = n => "Rp" + n.toLocaleString("id-ID"), usd = n => n.toFixed(2) + " USDT";
  const ATURAN = {
    QRIS: { min: 1000, max: 5000000, mata: "Rp", tulis: rp, pilihan: [1000, 10000, 20000, 50000, 100000, 200000, 500000] },
    Binance: { min: 0.10, max: 300, mata: "$", tulis: usd, pilihan: [0.1, 1, 5, 10, 20, 50] }
  };
  let aturan = ATURAN.QRIS;
  const nilai = () => aturan === ATURAN.QRIS
    ? parseInt($("w-in").value.replace(/\D/g, "") || "0", 10)
    : Math.round((parseFloat($("w-in").value.replace(",", ".")) || 0) * 100) / 100;
  function hitung(){
    const rupiah = aturan === ATURAN.QRIS;
    if (!rupiah) $("w-in").value = $("w-in").value.replace(",", ".").replace(/[^\d.]/g, "").replace(/^(\d*\.?\d{0,2}).*$/, "$1");
    const n = nilai();
    if (rupiah) $("w-in").value = n ? n.toLocaleString("id-ID") : "";
    $("w-nominal").textContent = $("w-total").textContent = aturan.tulis(n);
    document.querySelectorAll("#w-pre button").forEach(b => b.classList.toggle("on", +b.dataset.n === n));
    $("w-err").textContent = "";
  }
  function pakaiAturan(m){
    aturan = ATURAN[m];
    $("w-mata").textContent = aturan.mata;
    $("w-in").inputMode = m === "QRIS" ? "numeric" : "decimal";
    $("w-in").value = "";
    $("w-batas").textContent = "Minimal " + aturan.tulis(aturan.min) + ", maksimal " + aturan.tulis(aturan.max) + " per isi saldo.";
    $("w-pre").innerHTML = aturan.pilihan.map(v => `<button data-n="${v}">${m === "QRIS" ? v.toLocaleString("id-ID") : "$" + v.toFixed(2)}</button>`).join("");
    hitung();
  }
  $("w-in").oninput = hitung;
  $("w-pre").onclick = e => { const b = e.target.closest("[data-n]"); if (b) { $("w-in").value = b.dataset.n; hitung(); } };
  let metode = "QRIS", bnNominal = 0, bnJam = null;
  function bukaBinance(r){
    const batas = Date.parse(r.expires_at);
    bnNominal = Number(r.usd);
    $("bn-txid").value = $("bn-err").textContent = "";
    $("bn-total").textContent = usd(bnNominal);
    $("bn-id").textContent = BINANCE_ID || "Belum diisi";
    $("bn-trx").textContent = r.id;
    $("bn-salin").hidden = !BINANCE_ID;
    ["bn-salin", "bn-salin-trx"].forEach(i => { $(i).textContent = "Salin"; $(i).classList.remove("ok"); });
    $("bn-wa").style.display = WA ? "" : "none";
    if (WA) $("bn-wa").href = "https://wa.me/" + WA + "?text=" + encodeURIComponent(`Halo AL-STORE, saya sudah isi saldo ${usd(bnNominal)} via Binance. Username: ${userNow()}. ID TRX: ${r.id}. Ini buktinya:`);
    const detik = () => {
      const sisa = Math.max(0, Math.ceil((batas - Date.now()) / 1000));
      $("bn-waktu").textContent = String(Math.floor(sisa / 60)).padStart(2, "0") + ":" + String(sisa % 60).padStart(2, "0");
      $("bn-qr").hidden = !sisa;
      $("bn-habis").hidden = $("bn-ulang").hidden = !!sisa;
      if (!sisa) clearInterval(bnJam);
    };
    clearInterval(bnJam); bnJam = setInterval(detik, 1000); detik();
    if (!$("binance").open) $("binance").showModal();
  }
  async function buatBinance(n){
    const tombol = $("w-go"); tombol.disabled = true;
    try { bukaBinance(await DB.buatIsiBinance(n)); riwayatIsi(); }
    catch (e) { $("binance").close(); dialog("Gagal", e.message); }
    finally { tombol.disabled = false; }
  }
  $("bn-ulang").onclick = () => buatBinance(bnNominal);
  $("binance").addEventListener("close", () => clearInterval(bnJam));
  $("w-riwayat").addEventListener("click", e => {
    const b = e.target.closest("[data-bn]"); if (b) bukaBinance({ id: b.dataset.bn, usd: b.dataset.usd, expires_at: b.dataset.exp });
  });
  document.querySelectorAll(".w-met").forEach(m => m.onclick = () => {
    if (metode !== m.dataset.m) pakaiAturan(m.dataset.m);
    metode = m.dataset.m;
    document.querySelectorAll(".w-met").forEach(x => { x.classList.toggle("on", x === m); x.querySelector("em").textContent = x === m ? "DIPILIH" : ""; });
  });
  $("bn-cek").onclick = async () => {
    const txid = $("bn-txid").value.trim();
    const err = $("bn-err"), btn = $("bn-cek");
    err.textContent = "";
    if (!userNow()) { err.textContent = "Masuk dulu untuk verifikasi pembayaran."; return; }
    if (!/^[A-Za-z0-9_-]{8,100}$/.test(txid)) { err.textContent = "ID transaksi belum benar. Salin ulang dari riwayat Binance."; return; }
    btn.disabled = true; btn.textContent = "Memeriksa Binance...";
    try {
      const result = await DB.verifikasiBinance({ txid, usd: bnNominal });
      SESI = await DB.sesi(); sesi();
      if ($("w-saldo")) $("w-saldo").textContent = rp(SESI?.saldo || 0);
      if ($("saldo-bayar")) $("saldo-bayar").textContent = rp(SESI?.saldo || 0);
      $("binance").close();
      dialog("Pembayaran berhasil", "Transaksi Binance Pay terverifikasi. Saldo " + rp(result.rupiah) + " sudah ditambahkan.");
      addEventListener("isi-saldo", riwayatIsi, { once: true });
      riwayatIsi();
    } catch (e) {
      err.textContent = e.message || "Verifikasi gagal. Pastikan TXID dan nominal benar.";
    } finally {
      btn.disabled = false; btn.textContent = "Verifikasi pembayaran";
    }
  };
  $("bn-salin").onclick = () => salin($("bn-salin"), "bn-id");
  $("bn-salin-trx").onclick = () => salin($("bn-salin-trx"), "bn-trx");
  $("bn-tutup").onclick = () => $("binance").close();
  addEventListener("hashchange", () => $("binance").close());
  const STATUS_ISI = { menunggu: ["Menunggu pembayaran", "#f0b90b"], lunas: ["Berhasil", "#2ee59d"], batal: ["Dibatalkan", "#8e6da8"], tinjau: ["Dicek admin", "#ff8a8a"] };
  async function riwayatIsi(){
    const el = $("w-riwayat");
    if (curHash() !== "#wallet" || !userNow()) return;
    try {
      const d = await DB.riwayatIsiSaldo();
      if (!d.length) { el.innerHTML = '<div class="r-empty"><b>Belum ada riwayat</b>Isi saldo pertamamu akan muncul di sini.</div>'; return; }
      el.innerHTML = d.map(x => {
        const bn = x.metode === "BINANCE", habis = x.status === "menunggu" && x.expires_at && Date.parse(x.expires_at) < Date.now();
        const [t, w] = habis ? ["Kedaluwarsa", "#ff8a8a"] : STATUS_ISI[x.status] || [x.status, "#8e6da8"];
        const lanjut = bn && x.status === "menunggu" && !habis ? `<button type="button" class="btn p" data-bn="${esc(x.id)}" data-usd="${esc(x.usd)}" data-exp="${esc(x.expires_at)}" style="margin-top:6px;padding:6px 14px;font-size:12px">Buka</button>` : "";
        return `<div style="display:flex;justify-content:space-between;gap:10px;padding:10px 0;border-top:1px solid #492366;font-size:13px"><div><b>${rp(x.nominal)}</b><div style="font-size:11px;color:#8e6da8">${bn ? "Binance " + usd(Number(x.usd)) : "QRIS"} &middot; ${esc(tanggal(x.created_at))} &middot; ${esc(x.id)}</div></div><div style="color:${w};font-weight:600;text-align:right">${esc(t)}<br>${lanjut}</div></div>`; }).join("");
    } catch (e) { console.error(e); }
  }
  addEventListener("hashchange", riwayatIsi);
  addEventListener("isi-saldo", riwayatIsi);
  $("w-go").onclick = () => {
    const n = nilai();
    if (n < aturan.min) { $("w-err").textContent = "Minimal isi saldo " + aturan.tulis(aturan.min) + "."; return; }
    if (n > aturan.max) { $("w-err").textContent = "Maksimal isi saldo " + aturan.tulis(aturan.max) + "."; return; }
    if (!SALDO_AKTIF) { dialog("Belum tersedia", "Isi saldo belum dibuka. Silakan bayar pesanan langsung lewat QRIS."); return; }
    if (metode === "QRIS") {
      if (!userNow()) { dialog("Masuk dulu", "Masuk ke akunmu untuk isi saldo."); return; }
      const tombol = $("w-go"); tombol.disabled = true; tombol.classList.add("memuat");
      new Promise(r => setTimeout(r, 700)).then(() => bukaQris("Isi saldo", { nominal: n })).catch(e => dialog("Gagal", e.message)).finally(() => { tombol.disabled = false; tombol.classList.remove("memuat"); });
      return;
    }
    if (metode === "Binance" && !BINANCE_ID) { dialog("Belum tersedia", "ID Binance Pay belum dikonfigurasi."); return; }
    if (metode === "Binance" && !userNow()) { dialog("Masuk dulu", "Masuk ke akunmu untuk isi saldo lewat Binance."); return; }
    if (metode === "Binance") { buatBinance(n); return; }
    dialog("Belum tersedia", "Metode ini belum tersedia untuk isi saldo.");
  };
  async function muatRiwayatTransfer(){
    const halaman = curHash();
    const diWallet = halaman === "#wallet";
    const diTransfer = halaman === "#transfer";
    const el = $(diWallet ? "w-transfer-riwayat" : "tf-riwayat");
    if ((!diWallet && !diTransfer) || !userNow() || !el) return;
    try {
      const rows = await DB.riwayatTransfer();
      if (!rows.length) { el.innerHTML = '<div class="r-empty">Belum ada transfer.</div>'; return; }
      el.innerHTML = rows.map(x => {
        const keluar = x.is_sender;
        const label = keluar ? "Transfer keluar" : "Transfer masuk";
        return '<div style="padding:10px 0;border-top:1px solid #492366;font-size:13px"><b>' + (keluar ? "−" : "+") + rp(x.amount) + '</b><div style="font-size:11px;color:#8e6da8">' + esc(label) + ' · ' + esc(tanggal(x.created_at)) + '</div></div>';
      }).join("");
    } catch(e) { console.error(e); if (el) el.innerHTML = '<div class="r-empty">Riwayat transfer gagal dimuat.</div>'; }
  }
  addEventListener("hashchange", muatRiwayatTransfer);
  muatRiwayatTransfer();
  $("tf-tempel").onclick = async () => {
    const field = $("tf-id"), err = $("tf-err");
    err.textContent = "";
    try {
      if (!navigator.clipboard || !navigator.clipboard.readText) throw new Error("Fitur tempel tidak didukung browser ini. Tekan dan tahan kolom ID, lalu pilih Tempel.");
      const pasted = (await navigator.clipboard.readText()).trim().toUpperCase();
      if (!pasted) throw new Error("Clipboard kosong. Salin ID penerima terlebih dahulu.");
      field.value = pasted.replace(/\s+/g, "");
      field.dispatchEvent(new Event("input", { bubbles: true }));
      field.focus();
    } catch(e) {
      err.textContent = e.message || "Tidak bisa membaca clipboard. Tekan dan tahan kolom ID, lalu pilih Tempel.";
    }
  };
  $("tf-go").onclick = async () => {
    const id = $("tf-id").value.trim().toUpperCase();
    const amount = parseInt($("tf-nominal").value.replace(/\D/g, ""), 10) || 0;
    const err = $("tf-err"), btn = $("tf-go");
    err.textContent = "";
    if (!userNow()) { err.textContent = "Masuk dulu untuk transfer."; return; }
    if (!/^ALX\d{6}$/.test(id)) { err.textContent = "ID tujuan ALXITTER harus diawali ALX dan diikuti 6 angka (contoh: ALX123456)."; $("tf-id").focus(); return; }
    if (amount < 1) { err.textContent = "Minimal transfer Rp1."; return; }
    if (!confirm("Kirim Rp" + amount.toLocaleString("id-ID") + " ke " + id + "? Transfer tidak dapat dibatalkan.")) return;
    btn.disabled = true; btn.textContent = "Memproses...";
    try {
      await DB.transferirSaldo({ recipient_public_id: id, amount, target_app: "ALXITTER" });
      $("tf-id").value = $("tf-nominal").value = "";
      SESI = await DB.sesi(); sesi();
      $("w-saldo").textContent = rp(SESI?.saldo || 0);
      $("saldo-bayar").textContent = rp(SESI?.saldo || 0);
      dialog("Transfer berhasil", "Saldo berhasil dikirim ke " + id + ".");
      await muatRiwayatTransfer();
    } catch(e) { err.textContent = e.message || "Transfer gagal."; }
    finally { btn.disabled = false; btn.textContent = "Kirim Saldo"; }
  };

})();
