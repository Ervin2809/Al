(function(){
  const T = ["faq","syarat","garansi","privasi"];
  const JUDUL = { faq:"FAQ", syarat:"Syarat & Ketentuan", garansi:"Kebijakan Garansi", privasi:"Kebijakan Privasi" };
  let sekarang = "";
  function tampil(h){
    h = h || curHash().slice(1); if (!T.includes(h)) return;
    sekarang = h;
    document.title = JUDUL[h] + " - ALXITTER";
    T.forEach(t => document.getElementById("b-" + t).hidden = t !== h);
    document.querySelectorAll("#bantuan [data-b]").forEach(x => x.classList.toggle("on", x.dataset.b === h));
    const on = document.querySelector("#bantuan [data-b].on"); if (on && on.scrollIntoView) on.scrollIntoView({inline:"center", block:"nearest"});
  }
  // Pindah antar tab di halaman bantuan = satu halaman, jadi riwayat browser DIGANTI (bukan ditambah).
  // Dengan begitu tombol kembali langsung keluar dari halaman bantuan.
  // Tab ditampilkan langsung, alamat hanya DIGANTI lewat replaceState (tidak menambah riwayat).
  // Kalau browser/pratinjau menolak replaceState, tab tetap berpindah, hanya alamatnya yang tidak ikut berubah.
  function pindah(t){
    setHal(t, true);
    tampil(t);
  }
  const bantuan = document.getElementById("bantuan");
  bantuan.addEventListener("click", e => {
    const b = e.target.closest("[data-b]");
    const a = e.target.closest("a[data-h], a[href^='#']");
    const t = b ? b.dataset.b : a ? (a.dataset.h || a.getAttribute("href").slice(1)) : "";
    if (!T.includes(t)) return;
    e.preventDefault(); e.stopPropagation();
    if (sekarang !== t) pindah(t);
  }, true);
  addEventListener("hashchange", tampil);
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", tampil); else tampil();
})();
