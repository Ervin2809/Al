(function(){
  const $ = id => document.getElementById(id);
  const PER = [["minggu","Minggu Ini"],["bulan","Bulan Ini"],["semua","Semua Waktu"]];
  const aman = async f => { try { await f(); } catch (e) { dialog("Gagal", e.message); } };
  function tabA(n){
    document.querySelectorAll("#adm-tabs [data-a]").forEach(x => x.classList.toggle("on", x.dataset.a === n));
    ["harga","modal","promo","tukar","hadiah"].forEach(t => $("a-" + t).hidden = t !== n);
    if (n === "modal") aman(gambarModalDrip);
  }
  document.querySelectorAll("#adm-tabs [data-a]").forEach(x => x.onclick = () => tabA(x.dataset.a));
  async function gambarModalDrip(){
    const box = $("a-modal-list");
    box.innerHTML = '<p style="color:var(--mute);font-size:13px">Mengambil harga modal langsung dari Drip...</p>';
    const session = (await sb.auth.getSession()).data.session;
    if (!session) throw new Error("Sesi login habis. Keluar lalu masuk lagi.");
    const r = await fetch("https://dripervin.al-store.biz.id/admin/catalog", {
      method: "POST",
      headers: { "Authorization": "Bearer " + session.access_token, "Content-Type": "application/json" },
      body: "{}"
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(data.error || "Gagal mengambil katalog harga Drip.");
    const products = data.products || [];
    if (!products.length) { box.innerHTML = '<p style="color:var(--mute)">Katalog Drip kosong.</p>'; return; }
    box.innerHTML = '<p style="font-size:12px;color:var(--mute)">Kurs modal: Rp' + 20000 .toLocaleString("id-ID") + ' per USD · Pembulatan Rp200</p>' +
      products.map(p => '<details class="ak2" style="margin-top:8px"><summary style="cursor:pointer;font-weight:700">' + esc(p.title) + ' <small style="color:var(--mute);font-weight:400">(' + (p.items || []).length + ' paket)</small></summary>' +
        (p.items || []).map(i => '<div class="a-row" style="align-items:flex-start"><span style="flex:1">' + esc(i.label) +
          '<small>Modal Drip: <b style="color:#2ee59d">Rp' + Number(i.cost || 0).toLocaleString("id-ID") + '</b></small>' +
          '<small>Harga jual: Rp' + Number(i.price || 0).toLocaleString("id-ID") + (i.manual ? ' · manual' : ' · otomatis') + '</small>' +
          '<small style="color:' + (Number(i.price || 0) - Number(i.cost || 0) >= 0 ? '#2ee59d' : '#ff7777') + ';font-weight:700">Perkiraan untung: ' + (Number(i.price || 0) - Number(i.cost || 0) < 0 ? '-Rp' : 'Rp') + Math.abs(Number(i.price || 0) - Number(i.cost || 0)).toLocaleString("id-ID") + '</small></span></div>').join("") +
        '</details>').join("");
  }
  $("a-modal-muat").onclick = () => aman(gambarModalDrip);
  function gambarHarga(){
    const o = HARGA_MEMBER;
    $("a-harga-list").innerHTML = PRODUK.map(([k, n, h]) =>
      '<div class="ak2 a-pr"><b class="n">' + esc(n) + ' <small style="color:var(--mute);font-weight:400">' + esc(k) + '</small></b>' +
      (NOMINAL[n] || [["Paket standar", h]]).map(([l, v]) =>
        '<div class="a-row"><span>' + esc(l) + '<small>Normal ' + rp(v) + '</small></span><input inputmode="numeric" placeholder="sama" data-k="' + esc(n + "|" + l) + '" value="' + (o[n + "|" + l] || "") + '"></div>').join("") + '</div>').join("");
  }
  $("a-harga-simpan").onclick = () => {
    const o = {};
    document.querySelectorAll("#a-harga-list input").forEach(i => { const v = parseInt(i.value.replace(/\D/g, ""), 10); if (v > 0) o[i.dataset.k] = v; });
    aman(async () => { await DB.simpanHargaMember(o); HARGA_MEMBER = await DB.hargaMember(); sesi(); dialog("Tersimpan", Object.keys(o).length + " harga member disimpan."); });
  };
  $("a-harga-reset").onclick = () => aman(async () => { await DB.simpanHargaMember({}); HARGA_MEMBER = {}; gambarHarga(); sesi(); dialog("Selesai", "Semua harga member dihapus, harga kembali normal."); });
  async function gambarPromo(){
    const ps = await DB.daftarPromo();
    $("pr-list").innerHTML = ps.length ? ps.map(p =>
      '<div class="a-promo"><div><b>' + esc(p.kode) + '</b><small>' + (p.jenis === "persen" ? +p.nilai + "%" : rp(+p.nilai)) + ' &middot; dipakai ' + (+p.terpakai || 0) + "/" + (+p.kuota || "&infin;") + (p.sampai ? " &middot; s/d " + esc(p.sampai) : "") + '</small></div><button data-hapus="' + esc(p.kode) + '">Hapus</button></div>').join("")
      : '<p style="font-size:13px;color:var(--mute);margin-top:10px">Belum ada kode promo.</p>';
  }
  $("pr-list").onclick = e => { const b = e.target.closest("[data-hapus]"); if (b) aman(async () => { await DB.hapusPromo(b.dataset.hapus); await gambarPromo(); }); };
  $("pr-buat").onclick = () => {
    const kode = $("pr-kode").value.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, ""), jenis = $("pr-jenis").value;
    const nilai = parseInt($("pr-nilai").value.replace(/\D/g, ""), 10) || 0, kuota = parseInt($("pr-kuota").value.replace(/\D/g, ""), 10) || 0;
    const er = $("pr-err");
    if (kode.length < 3) { er.textContent = "Kode minimal 3 huruf atau angka."; return; }
    if (nilai <= 0 || (jenis === "persen" && nilai > 100)) { er.textContent = jenis === "persen" ? "Persen harus 1 sampai 100." : "Isi nilai potongan."; return; }
    er.textContent = "";
    aman(async () => {
      await DB.buatPromo({ kode, jenis, nilai, kuota, sampai: $("pr-sampai").value });
      $("pr-kode").value = $("pr-nilai").value = $("pr-sampai").value = ""; $("pr-kuota").value = "0";
      await gambarPromo();
    });
  };
  async function gambarHadiah(){
    const o = await DB.hadiah();
    $("hd-box").innerHTML = PER.map(([k, nama]) =>
      '<h2 style="font:700 15px \'Space Grotesk\';text-align:left;margin-top:' + (k === "minggu" ? 0 : 18) + 'px">' + nama + '</h2>' +
      [1, 2, 3].map(i => '<label class="a-f">' + ["🥇 Juara 1", "🥈 Juara 2", "🥉 Juara 3"][i - 1] + '<input data-p="' + k + '" data-i="' + i + '" placeholder="Contoh: Saldo Rp50.000" value="' + esc((o[k] || {})[i] || "") + '"></label>').join("")).join("");
  }
  $("hd-simpan").onclick = () => {
    const o = {};
    document.querySelectorAll("#hd-box input").forEach(i => { const v = i.value.trim(); if (v) (o[i.dataset.p] = o[i.dataset.p] || {})[i.dataset.i] = v; });
    aman(async () => { await DB.simpanHadiah(o); dialog("Tersimpan", "Hadiah tampil di halaman Leaderboard."); });
  };
  // ===== Tukar Kode: admin membuat kode, member menukar di halaman Kode Saya =====
  const BLN = ["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agu","Sep","Okt","Nov","Des"];

  const tkJenis = () => { const k = $("tk-jenis").value === "key"; $("tk-key-box").classList.toggle("a-hide", !k); $("tk-saldo-box").classList.toggle("a-hide", k); };
  $("tk-jenis").onchange = tkJenis;
  $("tk-acak").onclick = () => {
    const A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", b = new Uint32Array(8); crypto.getRandomValues(b);
    const c = Array.from(b, v => A[v % A.length]).join("");
    $("tk-kode").value = "TKR-" + c.slice(0, 4) + "-" + c.slice(4);
  };
  async function gambarTukar(){
    const ls = await DB.daftarTukar();
    $("tk-list").innerHTML = ls.length ? ls.slice().reverse().map(x =>
      '<div class="a-promo"><div><b>' + esc(x.kode) + '</b><small>' +
      (x.jenis === "saldo" ? "Saldo " + rp(+x.nilai) : "Key: " + esc(x.produk) + (x.paket ? " - " + esc(x.paket) : "")) +
      (x.sampai ? " &middot; s/d " + esc(x.sampai) : "") + '</small><small style="color:' + (x.dipakai ? "#ffb86b" : "#2ee59d") + '">' +
      (x.dipakai ? "Sudah ditukar oleh @" + esc(x.dipakai) + (x.waktu ? " &middot; " + esc(x.waktu) : "") : "Belum ditukar") + '</small></div>' +
      '<div style="margin-left:auto;display:flex;gap:6px"><button data-tsalin="' + esc(x.kode) + '" style="margin-left:0;color:#cd8eff;border-color:#492366">Salin</button><button data-thapus="' + esc(x.kode) + '" style="margin-left:0">Hapus</button></div></div>').join("")
      : '<p style="font-size:13px;color:var(--mute);margin-top:10px">Belum ada kode tukar.</p>';
  }
  $("tk-list").onclick = e => {
    const h = e.target.closest("[data-thapus]"), c = e.target.closest("[data-tsalin]");
    if (h) aman(async () => { await DB.hapusTukar(h.dataset.thapus); await gambarTukar(); });
    if (c) (navigator.clipboard ? navigator.clipboard.writeText(c.dataset.tsalin) : Promise.reject()).then(() => dialog("Tersalin", "Kode sudah disalin."), () => dialog("Kode tukar", c.dataset.tsalin));
  };
  $("tk-buat").onclick = () => {
    const er = $("tk-err"), jenis = $("tk-jenis").value;
    const kode = $("tk-kode").value.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
    if (kode.length < 8) { er.textContent = "Kode minimal 8 karakter. Bisa klik Acak."; return; }
    const o = { kode, jenis, sampai: $("tk-sampai").value };
    if (jenis === "saldo") {
      const n = parseInt($("tk-nilai").value.replace(/\D/g, ""), 10) || 0;
      if (n < 1000 || n > 10000000) { er.textContent = "Nominal saldo antara Rp1.000 dan Rp10.000.000."; return; }
      o.nilai = n;
    } else {
      const key = $("tk-key").value.trim();
      if (!key) { er.textContent = "Isi key produk dulu."; return; }
      o.produk = $("tk-produk").value; o.paket = $("tk-paket").value.trim(); o.key = key;
    }
    er.textContent = "";
    aman(async () => {
      await DB.buatTukar(o);
      $("tk-kode").value = $("tk-nilai").value = $("tk-paket").value = $("tk-key").value = $("tk-sampai").value = "";
      await gambarTukar();
      dialog("Kode dibuat", "Kode " + kode + " siap dibagikan. Member bisa menukarnya di halaman Kode Saya.");
    });
  };
  function buka(){ if (!isAdmin()) return; $("tk-produk").innerHTML = PRODUK.map(x => '<option>' + esc(x[1]) + '</option>').join(""); gambarHarga(); tkJenis(); tabA("harga"); aman(async () => { await Promise.all([gambarPromo(), gambarTukar(), gambarHadiah()]); }); }
  addEventListener("hashchange", () => { if (curHash() === "#admin") buka(); });
  if (curHash() === "#admin") buka();
})();
