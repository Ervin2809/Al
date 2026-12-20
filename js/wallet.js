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
  let metode = "QRIS", bnNominal = 0;
  document.querySelectorAll(".w-met").forEach(m => m.onclick = () => {
    if (metode !== m.dataset.m) pakaiAturan(m.dataset.m);
    metode = m.dataset.m;
    document.querySelectorAll(".w-met").forEach(x => { x.classList.toggle("on", x === m); x.querySelector("em").textContent = x === m ? "DIPILIH" : ""; });
  });
  $("bn-cek").onclick = () => {
    const txid = $("bn-txid").value.trim();
    if (!/^[A-Za-z0-9_-]{8,80}$/.test(txid)) { $("bn-err").textContent = "ID transaksi belum benar. Salin ulang dari riwayat Binance."; return; }
    if (!WA) { $("bn-err").textContent = "Kontak admin belum tersedia."; return; }
    window.open("https://wa.me/" + WA + "?text=" + encodeURIComponent(`Halo ALXITTER, cek pembayaran Binance saya. Nominal: ${usd(bnNominal)}. Username: ${userNow()}. ID TRX: ${$("bn-trx").textContent}. ID transaksi Binance: ${txid}`), "_blank", "noopener");
    trxAkhir = ["Isi saldo via Binance", bnNominal];
    $("q-id").textContent = $("bn-trx").textContent;
    $("binance").close();
    dialog("Terkirim", "Admin akan mengecek pembayaranmu.");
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
      el.innerHTML = d.map(x => { const [t, w] = STATUS_ISI[x.status] || [x.status, "#8e6da8"];
        return `<div style="display:flex;justify-content:space-between;gap:10px;padding:10px 0;border-top:1px solid #492366;font-size:13px"><div><b>${rp(x.nominal)}</b><div style="font-size:11px;color:#8e6da8">${esc(tanggal(x.created_at))} &middot; ${esc(x.id)}</div></div><span style="color:${w};font-weight:600;text-align:right">${esc(t)}</span></div>`; }).join("");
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
      const tombol = $("w-go"); tombol.disabled = true;
      bukaQris("Isi saldo", { nominal: n }).catch(e => dialog("Gagal", e.message)).finally(() => { tombol.disabled = false; });
      return;
    }
    if (metode === "Binance" && !(BINANCE_ID && WA)) { dialog("Belum tersedia", "Isi saldo lewat Binance belum tersedia. Silakan pakai QRIS."); return; }
    if (metode === "Binance") {
      const trx = idTrx();
      bnNominal = n;
      $("bn-txid").value = $("bn-err").textContent = "";
      $("bn-total").textContent = usd(n);
      $("bn-id").textContent = BINANCE_ID || "Belum diisi";
      $("bn-trx").textContent = trx;
      $("bn-salin").hidden = !BINANCE_ID;
      ["bn-salin", "bn-salin-trx"].forEach(i => { $(i).textContent = "Salin"; $(i).classList.remove("ok"); });
      $("bn-wa").style.display = WA && BINANCE_ID ? "" : "none";
      if (WA) $("bn-wa").href = "https://wa.me/" + WA + "?text=" + encodeURIComponent(`Halo ALXITTER, saya sudah isi saldo ${usd(n)} via Binance. Username: ${userNow()}. ID TRX: ${trx}. Ini buktinya:`);
      $("binance").showModal();
      return;
    }
    dialog("Belum tersedia", "Metode ini belum tersedia untuk isi saldo.");
  };
})();
