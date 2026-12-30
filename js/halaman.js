function halaman(){
  const infoBar = document.getElementById("top");
  if (infoBar) infoBar.hidden = curHash() !== "#top";
  const m = curHash().match(/^#item-(\d+)$/);
  const item = m && PRODUK[+m[1]] ? +m[1] : null;
  const kat = curHash() === "#katalog";
  const akun = curHash() === "#masuk";
  const punya = userNow();
  const halamanPrivat = ["#profil", "#referral", "#wallet", "#codes", "#pesanan", "#transaksi", "#transfer"].includes(curHash());
  // Jangan tampilkan konten akun sebelum sesi Supabase selesai dipastikan.
  // Ini mencegah profil lama/default berkedip saat login Google atau pemulihan sesi.
  // Ada sesi tersimpan di browser tapi data akun belum selesai dimuat: jangan tampilkan halaman #masuk dulu (nanti dialihkan ke profil).
  const tungguSesi = akun && !SIAP && (() => { try { return Object.keys(localStorage).some(k => /^sb-.+-auth-token$/.test(k)); } catch { return false; } })();
  if ((halamanPrivat || tungguSesi) && !SIAP) {
    // Footer hanya boleh terlihat di beranda, katalog, dan detail produk.
    const footer = document.querySelector("footer");
    if (footer) footer.hidden = true;
    $("profil").hidden = true;
    $("referral").hidden = true;
    $("wallet").hidden = true;
    $("codes").hidden = true;
    $("pesanan").hidden = true;
    $("transaksi").hidden = true;
    $("transfer").hidden = true;
    $("akun").hidden = true;
    $("home").hidden = true;
    $("katalog").hidden = true;
    $("detail").hidden = true;
    return;
  }
  if (halamanPrivat && SIAP && !punya) { goto("masuk", true); return; }
  // Sudah masuk tapi terbuka halaman #masuk (mis. tombol Profile ditekan sebelum sesi selesai dipulihkan): langsung ke profil.
  if (akun && SIAP && punya) { goto("profil", true); return; }
  const refp = curHash() === "#referral";
  const wal = curHash() === "#wallet";
  const lb = curHash() === "#leaderboard";
  const cod = curHash() === "#codes";
  const prof = curHash() === "#profil";
  const psn = curHash() === "#pesanan";
  const trx = curHash() === "#transaksi";
  const tf = curHash() === "#transfer";
  const br = curHash() === "#broadcast";
  const bt = ["#faq","#syarat","#garansi","#privasi"].includes(curHash());
  const dalam = kat || akun || prof || refp || wal || lb || cod || psn || trx || tf || br || bt || item !== null;
  const footer = document.querySelector("footer");
  if (footer) footer.hidden = !(curHash() === "#top" || kat || item !== null);
  $("bantuan").hidden = !bt;
  $("referral").hidden = !refp;
  $("wallet").hidden = !wal;
  $("leaderboard").hidden = !lb;
  $("codes").hidden = !cod;
  $("pesanan").hidden = !psn;
  $("transaksi").hidden = !trx;
  $("transfer").hidden = !tf;
  $("broadcast").hidden = !br;
  $("profil").hidden = !prof;
  $("akun").hidden = !akun;
  document.title = (item !== null ? PRODUK[item][1] : kat ? "Produk" : akun ? "Masuk" : prof ? "Profil" : refp ? "Referral" : wal ? "Wallet" : lb ? "Leaderboard" : cod ? "Kode Saya" : psn ? "Pesanan" : trx ? "Transaksi" : tf ? "Transfer Saldo" : br ? "Broadcast" :  bt ? ({"#faq":"FAQ","#syarat":"Syarat & Ketentuan","#garansi":"Kebijakan Garansi","#privasi":"Kebijakan Privasi"})[curHash()] : "Beranda") + " - ALXITTER";
  const pindah = $("home").hidden && !dalam;
  $("katalog").hidden = !kat;
  $("detail").hidden = item === null;
  $("home").hidden = dalam;
  if (item !== null) detail(item);
  const tab = cod ? "codes" : (lb || bt) ? "" : wal ? "wallet" : (akun || prof || refp || psn || trx || tf) ? "profile" : (kat || item !== null) ? "produk" : "home";
  document.querySelectorAll("#nav [data-nav]").forEach(x => x.classList.toggle("on", x.dataset.nav === tab));
  if (dalam) scrollTo({top:0, behavior:"instant"});
  else if (pindah && curHash()) document.getElementById(curHash().slice(1))?.scrollIntoView({behavior:"instant"});
}
// Efek masuk halaman: isi memudar naik, dan halaman produk menampilkan kerangka loading sebentar.
function efekMasuk(){
  const h = [...document.querySelectorAll("main.wrap:not([hidden])")].pop(); if (!h) return;
  h.classList.remove("masuk", "skel"); void h.offsetWidth; h.classList.add("masuk");
  if (h.id === "detail") { h.classList.add("skel"); setTimeout(() => h.classList.remove("skel"), 800); }
  setTimeout(() => h.classList.remove("masuk"), 400);
}
addEventListener("hashchange", () => { halaman(); efekMasuk(); });
document.querySelector('#nav [data-nav="home"]').addEventListener("click", () => { if (curHash() === "#top") scrollTo({top:0, behavior:"smooth"}); });
halaman();
