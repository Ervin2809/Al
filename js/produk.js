// Semua paket stoknya 0 (habis atau maintenance di Drip).
const kosong = n => !!NOMINAL[n]?.length && NOMINAL[n].every(x => !ada(x[2]));
const statusProduk = n => { const p = NOMINAL[n] || []; if (p.some(x => ada(x[2]))) return ""; return p.some(x => x[2] < 0) ? "MAINTENANCE" : "HABIS"; };
const kartu = ([k,n,h,hue,img]) => { const status = statusProduk(n); return `<article class="card prod${status ? " off" : ""}" data-open="${PRODUK.findIndex(p => p[1] === n)}" style="--h:${hue};cursor:pointer"><div class="thumb">${n.split(" ").slice(0,2).map(w=>w[0]).join("")}${gambar(img)}${status ? `<em class="label-off">${status}</em>` : ""}</div><small class="mono">${k}</small><b>${n}</b>${DISKON_RES ? `<i class="label-res">Diskon ${DISKON_RES}%</i>` : ""}<div class="row"><span class="g">${rp(daftarHarga(n,h)[0][1])}</span><button class="go" aria-label="Lihat ${n}">→</button></div></article>`; };
const POPULER = ["DRIP WIRE ANDROID+IOS","REZZX MODS ANDROID+IOS","SILENT CHEATS ROOT","ANGRY MOD ROOT"];
const urutProduk = (a,b) => Number(!!statusProduk(a[1])) - Number(!!statusProduk(b[1]));
function tampilPopuler(){ const pilihan = POPULER.map(n => PRODUK.find(p => p[1] === n)).filter(Boolean); $("list").innerHTML = pilihan.map(kartu).join("") || "<p>Produk segera hadir.</p>"; }
tampilPopuler();
$("all").onclick = () => goto("katalog");
let kategori = "SEMUA";
function katalog(){
  const q = $("cari").value.trim().toLowerCase();
  const hasil = PRODUK.filter(([k,n]) => (kategori === "SEMUA" || k === kategori) && n.toLowerCase().includes(q)).sort(urutProduk);
  $("semua").innerHTML = hasil.map(kartu).join("");
  $("kosong").hidden = hasil.length > 0;
  $("filter").innerHTML = KATEGORI.map(k => `<button data-k="${k}" aria-pressed="${k === kategori}">${k}</button>`).join("");
}
$("cari").oninput = katalog;
$("filter").onclick = e => { if (e.target.dataset.k) { kategori = e.target.dataset.k; katalog(); } };
katalog();
const MAKS = 10;
let aktif = null, pilih = 0, qty = 1, promoAktif = "";
function diskon(sub){
  const p = PROMO;
  if (!p || p.kode !== promoAktif) return 0;
  return p.jenis === "persen" ? Math.floor(sub * Math.min(p.nilai, 100) / 100) : Math.min(p.nilai, sub);
}
function detail(i){
  const [k,n,h,hue,img] = PRODUK[i];
  const daftar = daftarHarga(n, h);
  if (aktif !== i) { aktif = i; pilih = Math.max(0, daftar.findIndex(x => ada(x[2]))); qty = 1; promoAktif = ""; $("promo-in").value = ""; $("promo-info").textContent = ""; }
  $("salah").textContent = "";
  $("saldo-bayar").textContent = rp(saldoNow());
  $("d-thumb").style.setProperty("--h", hue);
  $("d-thumb").textContent = n.split(" ").slice(0,2).map(w=>w[0]).join("");
  $("d-thumb").insertAdjacentHTML("beforeend", gambar(img));
  $("d-kat").textContent = k;
  $("d-nama").textContent = n;
  $("d-nama").insertAdjacentHTML("beforeend", DISKON_RES ? ` <i class="label-res">Diskon ${DISKON_RES}%</i>` : "");
  $("varian").innerHTML = daftar.map(([l,v,st],j) => `<button data-v="${j}" aria-pressed="${j === pilih}"${ada(st) ? "" : ' disabled style="opacity:.45"'}>${l}<b>${rp(v)}</b><span>${ada(st) ? "● Stok Tersedia" : "● Stok Habis"}</span></button>`).join("");
  $("pesan").disabled = !ada(daftar[pilih][2]);
  $("jumlah").textContent = qty;
  $("kurang").disabled = qty <= 1;
  $("tambah").disabled = qty >= MAKS;
  $("d-hitung").textContent = `Total bayar (${qty} item)`;
  const sub = potong(daftar[pilih][3] * qty), dk = diskon(sub);
  $("total").textContent = rp(sub - dk);
  $("promo-info").style.color = dk ? "#2ee59d" : "#ff8a8a";
  $("promo").classList.toggle("aktif", !!dk);
  $("promo-in").readOnly = !!dk;
  $("promo-pakai").textContent = dk ? "Hapus" : "Pakai";
  if (dk) $("promo-info").textContent = "Kode " + promoAktif + " dipakai, hemat " + rp(dk) + ".";
}
$("promo-pakai").onclick = async () => {
  if ($("promo").classList.contains("aktif")) { promoAktif = ""; PROMO = null; $("promo-in").value = $("promo-info").textContent = ""; detail(aktif); return; }
  const k = $("promo-in").value.trim().toUpperCase(); if (!k) { $("promo-in").focus(); return; }
  try { PROMO = await DB.cekPromo(k); promoAktif = PROMO.kode; detail(aktif); }
  catch (e) { PROMO = null; promoAktif = ""; detail(aktif); $("promo-info").style.color = "#ff8a8a"; $("promo-info").textContent = e.message; }
};
$("promo-in").onkeydown = e => { if (e.key === "Enter" && !e.target.readOnly) $("promo-pakai").click(); };
$("kurang").onclick = () => { qty = Math.max(1, qty - 1); detail(aktif); };
$("tambah").onclick = () => { const st = daftarHarga(PRODUK[aktif][1], PRODUK[aktif][2])[pilih][2]; qty = Math.min(MAKS, st === undefined ? MAKS : Math.max(1, st), qty + 1); detail(aktif); };
$("varian").onclick = e => { const b = e.target.closest("[data-v]"); if (b) { pilih = +b.dataset.v; detail(aktif); } };
$("pesan").onclick = async () => {
  const [,n,h] = PRODUK[aktif], [l,,st] = daftarHarga(n, h)[pilih];
  if (!ada(st)) { $("salah").textContent = "Stok paket ini sedang habis."; return; }
  $("salah").textContent = "";
  $("pesan").disabled = true; $("pesan").classList.add("memuat"); await new Promise(r => setTimeout(r, 700));
  const cara = document.querySelector("input[name=bayar]:checked")?.value === "Saldo" && userNow() ? "Saldo" : "QRIS";
  const sub = potong(daftarHarga(n, h)[pilih][3] * qty), bayar = sub - diskon(sub);
  const item = `${n} - ${l} x${qty}`, rinci = { produk: n, paket: l, jumlah: qty, promo: promoAktif };
  try {
    if (cara === "Saldo") {
      if (saldoNow() < bayar) throw new Error("Saldo tidak cukup. Isi saldo dulu atau pilih QRIS.");
      await bayarSaldo(item, rinci);
    } else await bukaQris(item, rinci);
  }
  catch (e) { $("salah").textContent = e.message; }
  finally { $("pesan").classList.remove("memuat"); $("pesan").disabled = !ada(daftarHarga(n, h)[pilih][2]); }
};
document.addEventListener("click", e => { const c = e.target.closest("[data-open]"); if (c) goto("item-" + c.dataset.open); });
