(function(){
  const $ = id => document.getElementById(id);
  const label = { lunas:"SUKSES", dibayar:"DIBAYAR", diproses:"DIPROSES", menunggu:"MENUNGGU", gagal:"GAGAL", menunggu_pesanan:"MENUNGGU PESANAN", batal:"DIBATALKAN", kedaluwarsa:"KEDALUWARSA", expired:"KEDALUWARSA", tinjau:"DITINJAU" };
  const kelas = { lunas:"c-aktif", dibayar:"c-aktif", diproses:"c-menunggu", menunggu:"c-menunggu", gagal:"c-gagal", menunggu_pesanan:"c-menunggu", batal:"c-gagal", kedaluwarsa:"c-gagal", expired:"c-gagal", tinjau:"c-menunggu" };
  const kadaluarsa = x => x.status === "menunggu" && x.expires_at && Date.parse(x.expires_at) < Date.now();
  const stat = x => kadaluarsa(x) ? "kedaluwarsa" : (x.status === "gagal" && /saldo drip admin kurang/i.test(String(x.catatan || "")) ? "menunggu_pesanan" : x.status);
  const pill = st => '<em class="' + (kelas[st] || "c-pakai") + '">' + esc(label[st] || String(st || "DIPROSES").toUpperCase()) + '</em>';
  const buka = {};
  const tombolQris = (x, judul) => {
    if (x.status !== "menunggu" || kadaluarsa(x) || !x.qris_image || !x.token) return "";
    buka[x.id] = { judul, x };
    return '<button class="r-btn p" data-qris="' + esc(x.id) + '" style="margin-top:10px;padding:10px">Buka QRIS &amp; bayar</button>';
  };
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-qris]"); if (!b) return;
    const d = buka[b.dataset.qris]; if (!d) return;
    tampilQris(d.judul, { id: d.x.id, token: d.x.token, bayar_total: d.x.bayar_total || d.x.total || d.x.nominal, qris_image: d.x.qris_image, expires_at: d.x.expires_at });
  });
  const detailOrder = {};
  const tombolDetail = x => {
    const st = stat(x);
    detailOrder[x.id] = x;
    if (st === "lunas") return '<button class="r-btn p" data-order-codes="' + esc(x.id) + '" style="margin-top:10px;padding:10px">Ambil Key / Lihat Codes</button>';
    if (st === "menunggu_pesanan") return '<button class="r-btn p" data-order-detail="' + esc(x.id) + '" style="margin-top:10px;padding:10px">Lihat Detail Pesanan</button>';
    return "";
  };
  document.addEventListener("click", e => {
    const key = e.target.closest("[data-order-codes]");
    if (key) { goto("codes"); return; }
    const detail = e.target.closest("[data-order-detail]");
    if (!detail) return;
    const x = detailOrder[detail.dataset.orderDetail];
    if (!x) return;
    dialog("Detail Pesanan", "ID: " + x.id + "\\nProduk: " + (x.produk || "-") + "\\nPaket: " + (x.paket || "-") + "\\nStatus: MENUNGGU PESANAN\\n\\nPesanan sudah tercatat. Admin sedang menyiapkan/mengirim produk secara manual. Setelah status SUKSES, tekan tombol Ambil Key / Lihat Codes. Key yang sudah masuk ke akun akan tersedia di menu Codes.");
  });
  const gagalMuat = (el, e) => { console.error(e); el.innerHTML = '<div class="r-empty"><b>Gagal dimuat</b>' + esc(e.message || "Coba muat ulang halaman.") + '</div>'; };
  async function muatPesanan(){
    const el = $("ps-list");
    el.innerHTML = '<div class="r-empty">Memuat pesanan...</div>';
    try {
      const d = await DB.riwayatPesananSaya();
      el.innerHTML = d.length ? d.map(x =>
        '<div class="c-item"><div class="c-top"><b>' + esc(x.produk || "Produk") + '</b>' + pill(stat(x)) + '</div>' +
        '<div class="c-order-detail">' + (x.paket ? '<span>Paket: ' + esc(x.paket) + '</span>' : '') +
        '<span>Jumlah: ' + esc(x.jumlah ?? 1) + '</span><b>' + rp(Number(x.total) || 0) + '</b></div>' +
        '<small>ID: ' + esc(x.id) + '</small><small>' + esc(x.tanggal || "") + (x.cara ? ' · ' + esc(String(x.cara).toUpperCase()) : '') + '</small>' + tombolQris(x, (x.produk || "Produk") + (x.paket ? " - " + x.paket : "")) + tombolDetail(x) + '</div>'
      ).join("") : '<div class="r-empty"><b>Belum ada pesanan</b>Pesanan yang kamu buat akan muncul di sini.</div>';
    } catch (e) { gagalMuat(el, e); }
  }
  async function muatTransaksi(){
    const el = $("tr-list");
    el.innerHTML = '<div class="r-empty">Memuat transaksi...</div>';
    try {
      const [isi, psn, tf] = await Promise.all([DB.riwayatIsiSaldo(), DB.riwayatPesananSaya(), DB.riwayatTransfer()]);
      const baris = [
        ...isi.map(x => ({ t: x.created_at, judul: "Isi saldo", id: x.id, status: stat(x), nominal: Number(x.nominal) || 0, plus: true, info: x.metode === "BINANCE" ? "BINANCE " + Number(x.usd).toFixed(2) + " USDT" : "QRIS", qris: tombolQris(x, "Isi saldo") })),
        ...psn.filter(x => ["dibayar","lunas","diproses","gagal","menunggu"].includes(x.status)).map(x => ({ t: x.paid_at || x.created_at, judul: "Bayar " + (x.produk || "pesanan"), id: x.id, status: stat(x), nominal: Number(x.total) || 0, plus: false, info: String(x.cara || "").toUpperCase(), qris: tombolQris(x, (x.produk || "Produk") + (x.paket ? " - " + x.paket : "")) })),
        ...tf.map(x => ({ t: x.created_at, judul: x.is_sender ? "Transfer keluar" : "Transfer masuk", id: x.id, status: "lunas", nominal: Number(x.amount) || 0, plus: !x.is_sender, info: x.is_sender ? "Ke " + x.target_app : "Dari " + x.source_app, qris: "" }))
      ].sort((a, b) => new Date(b.t) - new Date(a.t));
      el.innerHTML = baris.length ? baris.map(x =>
        '<div class="c-item"><div class="c-top"><b>' + esc(x.judul) + '</b>' + pill(x.status) + '</div>' +
        '<div class="c-order-detail"><span>' + esc(x.info) + '</span><b class="' + (x.plus ? 'c-plus' : 'c-min') + '">' + (x.plus ? '+' : '-') + rp(x.nominal) + '</b></div>' +
        '<small>ID: ' + esc(x.id) + '</small><small>' + esc(tanggal(x.t)) + '</small>' + (x.qris || '') + '</div>'
      ).join("") : '<div class="r-empty"><b>Belum ada transaksi</b>Isi saldo dan pembayaran akan muncul di sini.</div>';
    } catch (e) { gagalMuat(el, e); }
  }
  function cekHalaman(){ if (!userNow()) return; if (curHash() === "#pesanan") muatPesanan(); else if (curHash() === "#transaksi") muatTransaksi(); }
  addEventListener("hashchange", cekHalaman);
  cekHalaman();
  setTimeout(cekHalaman, 800);
})();
