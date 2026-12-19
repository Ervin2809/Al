(function(){
  const $ = id => document.getElementById(id);
  let f = "aktif";
  const samar = k => k.length <= 8 ? "••••••••" : k.slice(0, 4) + "••••••••" + k.slice(-4);
  async function gambar(){
    const tabDiminta = f;
    if (tabDiminta === "terpakai") {
      $("c-list").innerHTML = '<div class="r-empty">Memuat riwayat pembelian...</div>';
      if (!userNow()) { $("c-list").innerHTML = '<div class="r-empty"><b>Masuk dulu</b>Masuk ke akunmu untuk melihat riwayat pembelian.</div>'; return; }
      try {
        const semua = await DB.riwayatPesananSaya();
        if (f !== tabDiminta) return;
        const label = { lunas:"SUKSES", menunggu:"MENUNGGU", gagal:"GAGAL", batal:"DIBATALKAN", kedaluwarsa:"KEDALUWARSA", expired:"KEDALUWARSA" };
        const kelas = { lunas:"c-aktif", menunggu:"c-menunggu", gagal:"c-gagal", batal:"c-gagal", kedaluwarsa:"c-gagal", expired:"c-gagal" };
        $("c-list").innerHTML = semua.length ? semua.map(x =>
          '<div class="c-item"><div class="c-top"><b>' + esc(x.produk || "Produk") + '</b><em class="' + (kelas[x.status] || "c-pakai") + '">' + esc(label[x.status] || String(x.status || "DIPROSES").toUpperCase()) + '</em></div>' +
          '<div class="c-order-detail">' + (x.paket ? '<span>Paket: ' + esc(x.paket) + '</span>' : '') +
          '<span>Jumlah: ' + esc(x.jumlah ?? 1) + '</span><b>' + rp(Number(x.total) || 0) + '</b></div>' +
          '<small>ID: ' + esc(x.id) + '</small><small>' + esc(x.tanggal || "") + (x.cara ? ' · ' + esc(x.cara.toUpperCase()) : '') + '</small></div>'
        ).join("") : '<div class="r-empty"><b>Belum ada riwayat pembelian</b>Semua transaksi produk akan muncul di sini.</div>';
      } catch(e) {
        console.error(e);
        $("c-list").innerHTML = '<div class="r-empty"><b>Riwayat gagal dimuat</b>' + esc(e.message || "Coba muat ulang halaman.") + '</div>';
      }
      return;
    }
    let semua = [];
    if (userNow()) try { semua = await DB.kodeSaya(); } catch (e) { console.error(e); }
    if (f !== tabDiminta) return;
    const d = semua.filter(x => x.status === f);
    $("c-list").innerHTML = d.length ? d.map((x, i) =>
      '<div class="c-item"><div class="c-top"><b>' + esc(x.produk) + '</b><em class="' + (x.status === "aktif" ? "c-aktif" : "c-pakai") + '">' + (x.status === "aktif" ? "AKTIF" : "TERPAKAI") + '</em></div>' +
      '<div class="c-key"><code data-k="' + esc(x.kode) + '" data-s="1">' + esc(samar(x.kode)) + '</code><button data-lihat>LIHAT</button><button data-salin="' + esc(x.kode) + '">SALIN</button></div><small>' + esc(x.tanggal || "") + '</small></div>').join("")
      : '<div class="r-empty"><b>Belum ada key</b>Key dari pembelianmu yang berhasil akan muncul di sini.</div>';
  }
  window.gambarCodes = gambar;
  function tabC(n){ f = n; document.querySelectorAll("#codes [data-c]").forEach(x => x.classList.toggle("on", x.dataset.c === n)); gambar(); }
  document.querySelectorAll("#codes [data-c]").forEach(b => b.onclick = () => tabC(b.dataset.c));
  $("c-list").onclick = e => {
    const l = e.target.closest("[data-lihat]"), s = e.target.closest("[data-salin]");
    if (l) { const c = l.previousElementSibling, tutup = c.dataset.s === "1"; c.dataset.s = tutup ? "0" : "1"; c.textContent = tutup ? c.dataset.k : samar(c.dataset.k); l.textContent = tutup ? "SEMBUNYI" : "LIHAT"; }
    if (s) (navigator.clipboard ? navigator.clipboard.writeText(s.dataset.salin) : Promise.reject()).then(() => dialog("Tersalin", "Kode sudah disalin."), () => dialog("Kode kamu", s.dataset.salin));
  };
  $("c-tukar").onclick = async () => {
    const k = $("c-in").value.trim();
    if (!k) { dialog("Isi kode dulu", "Masukkan kode yang mau ditukar."); return; }
    if (!userNow()) { dialog("Masuk dulu", "Masuk ke akunmu dulu untuk menukar kode."); return; }
    try {
      const h = await DB.tukarKode(k.toUpperCase());
      SESI = await DB.sesi(); segarSaldo(); tabC("aktif");
      $("c-in").value = ""; dialog("Berhasil", h.pesan);
    } catch (e) { dialog("Gagal", e.message); }
  };
  addEventListener("hashchange", () => { segarSaldo(); if (curHash() === "#codes") gambar(); });
  segarSaldo();
  if (curHash() === "#codes") gambar();
})();
