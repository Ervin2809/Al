// ===== ROUTER: semua halaman memakai satu alamat yang sama. Halaman aktif disimpan di HAL dan history.state. =====
const slug = t => t.toLowerCase().replace(/&/g, "dan").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const RUTE = { katalog:"/produk", codes:"/codes", pesanan:"/pesanan", transaksi:"/transaksi", masuk:"/masuk", profil:"/profil", referral:"/referral", wallet:"/wallet", leaderboard:"/leaderboard", admin:"/admin", faq:"/faq", syarat:"/syarat-dan-ketentuan", garansi:"/garansi", privasi:"/privasi" };
// Link lama (/faq, /produk.01/nama, #faq) tetap membuka halaman yang benar, lalu alamatnya dibersihkan.
function dariAlamat(){
  if (location.hash.length > 1) return location.hash.slice(1);
  const p = location.pathname.replace(/\/+$/, "");
  for (const k in RUTE) if (RUTE[k] === p) return k;
  const m = p.match(/^\/produk\.(\d+)(\/|$)/);
  return m ? "item-" + (+m[1] - 1) : "";
}
function bersihkan(){
  if (!/^https?:$/.test(location.protocol)) return;
  const lama = dariAlamat() || /^\/(home|index\.html)$/.test(location.pathname);
  try { history.replaceState({hal:HAL}, "", lama ? "/" + location.search : location.href); } catch {}
}
let HAL = (history.state && history.state.hal) || dariAlamat() || "top";
bersihkan();
function curHash(){ return "#" + HAL; }
function setHal(t, ganti){
  HAL = t;
  try { history[ganti ? "replaceState" : "pushState"]({hal:t}, ""); } catch {}
}
function goto(t, ganti){
  t = String(t).replace(/^#/, "") || "top";
  setHal(t, ganti || t === HAL);
  dispatchEvent(new Event("hashchange"));
  if (!RUTE[t] && !/^item-/.test(t)) setTimeout(() => t === "top" ? scrollTo({top:0, behavior:"smooth"}) : document.getElementById(t)?.scrollIntoView({behavior:"smooth"}), 30);
}
addEventListener("popstate", e => {
  HAL = (e.state && e.state.hal) || dariAlamat() || "top";
  bersihkan();
  dispatchEvent(new Event("hashchange"));
});
