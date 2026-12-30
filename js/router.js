// Router AL-STORE: URL produk unik /produk/<id>/<slug>/.
const RUTE = { katalog:"/produk", codes:"/codes", pesanan:"/pesanan", transaksi:"/transaksi", transfer:"/transfer", masuk:"/masuk", profil:"/profil", referral:"/referral", wallet:"/wallet", leaderboard:"/leaderboard", faq:"/faq", syarat:"/syarat-dan-ketentuan", garansi:"/garansi", privasi:"/privasi", broadcast:"/broadcast" };
const PRODUCT_IDS = {"abcd-panel-apkmod":"657ec4cc3b2ba2a8ab0dfe4c","aim-hack-android-ios":"5c8f2e87c325abe39bf2f1d1","alpha-regedit-ios":"e6c422b3487e4bffd082488f","angry-mod-root":"79e7e51f6ee5d463c1276c7d","br-mods-apkmod":"adf46ea7c19082c3a7020023","br-mods-pc-panel":"c172bdc7dac9d97bbc31cbcf","br-mods-root":"f647d1110334911d75189931","cheats-gpt-root":"8cbe8fa3792583af739d277f","delta-mod-root":"dee1061a0492f3d6902bbaaa","delta-proxy-ios":"ebc0563fef5416434cf77983","drip-client-apkmod":"406e3ffe342cbad249fff264","drip-client-root":"bdf436cc9674fd00ed9ba59e","drip-proxy-apkmod":"b27b0d2f654db673bb93e969","drip-wire-android-ios":"b589d8bd992f6f514df42543","elite-haxx-root":"bee6f528499946341626697c","fluorite-magic-ios":"c27702ea6c05a93644326ac8","g-box-dan-e-sing-certificate":"bdc0fd75514e07e95a6a0ddd","haxx-chek-pro-root":"56e94dee9d2c15e2534c171c","haxx-cker-pro-apkmod":"ba1153aafcb2580e4a7f1554","hex-blade-root":"94e4c7fd002fd979b966885b","hg-cheats-apkmod":"e0f018f1fc52999d51feef61","hg-cheats-prime-proxy":"783dff1712119e53ecbe9a5f","hg-proxy-apkmod":"1f87de1d02a5f3591d4c9145","hiji-didi-kernel-root":"55999d8409d04bb867562450","lunox-aimkill-pc":"502a5e1e1d4dc0021e21465e","migul-ios-ipa-panel":"5504c514346f2c18df913a4a","myth-panel-android-ios":"68998d3b1a70907f74c0bcbf","pato-team-apkmod":"6bd50f95cdd3cbe15112a0e1","pato-team-regedit":"51663ae7777dbc3374800d9d","phantom-mod-android-ios":"3538d21ef7590a3aee5084a6","prime-hook-apkmod":"f274e11e571cd08acf02c046","rapid-core-root":"a3d273e12d66c8850316f401","rezzx-mods-android-ios":"615ba2f5ad475bd9a3aad31f","silent-cheats-apkmod":"59720e45ea704281b6b7c023","silent-cheats-proxy":"d018e461f3b31505627ea243","silent-cheats-root":"d1f74a9b3ba432b78f2c5931","spider-mod-root":"86340d9b43572aef58dbc483","titan-mod-root":"3bec8fe644424d82e6330628","vexnex-ios-ipa":"d59e3e57c04673eb7f85eb1f","vintage-external-ios":"9e18797e777b18aadf1dbb98","void-abstral-rage-pc":"1a4b1fd0c9921ee4aa7b91e6","vyrtx-wire-android-ios":"f9609b87d074892ba9b8da6d","zenreg-external-ios":"c4e9bdcf4b73ced3ec4d385b","zrex-panel-apkmod":"3bb3e49b78b2a0af79ab8041","zyro-panel-android-ios":"98dc03a3ee3e9257e52a891d","zytron-pro-root":"1f5c43077c21dadbdbc255c9"};
const slug = t => String(t||"").toLowerCase().replace(/&/g,"dan").replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"");
function slugProduk(p){ return slug(p?.[1]); }
function indexProdukBySlug(s){ return (typeof PRODUK!=="undefined" ? PRODUK.findIndex(p=>slugProduk(p)===s) : -1); }
function dariAlamat(){
  if(location.hash.length>1) return location.hash.slice(1);
  const p=location.pathname.replace(/\/+$/,"");
  for(const k in RUTE) if(RUTE[k]===p) return k;
  const m=p.match(/^\/produk\/([a-f0-9]{24})\/([^/]+)$/i);
  if(m) return PRODUCT_IDS[slug(m[2])]===m[1] ? "item-slug-"+slug(m[2]) : "not-found-product";
  const old=p.match(/^\/produk\.(\d+)(\/|$)/);
  return old ? "item-"+(+old[1]-1) : "";
}
function alamatHal(t){
  if(RUTE[t]) return RUTE[t];
  const m=/^item-(\d+)$/.exec(t);
  if(m && typeof PRODUK!=="undefined" && PRODUK[+m[1]]){
    const s=slugProduk(PRODUK[+m[1]]), id=PRODUCT_IDS[s];
    if(id) return "/produk/"+id+"/"+s.replace(/-/g,"_")+"/";
  }
  return "/";
}
function bersihkan(){
  if(!/^https?:$/.test(location.protocol) || /^item-slug-/.test(HAL)) return;
  try{history.replaceState({hal:HAL},"",alamatHal(HAL)+location.search);}catch{}
}
let HAL=dariAlamat()||(history.state&&history.state.hal)||(()=>{try{return localStorage.getItem("al-last-page-v1")||"top";}catch{return "top";}})();
bersihkan();
function simpanHalTerakhir(){
  try{if(HAL) localStorage.setItem("al-last-page-v1",HAL);}catch{}
}
addEventListener("hashchange",simpanHalTerakhir);
addEventListener("pagehide",simpanHalTerakhir);
addEventListener("beforeunload",simpanHalTerakhir);
function curHash(){return "#"+HAL;}
function setHal(t,ganti){
  HAL=t;
  try{localStorage.setItem("al-last-page-v1",t);}catch{}
  try{history[ganti?"replaceState":"pushState"]({hal:t},"",/^https?:$/.test(location.protocol)?alamatHal(t)+location.search:undefined);}catch{}
}
function goto(t,ganti){
  t=String(t).replace(/^#/,"")||"top";
  setHal(t,ganti||t===HAL);
  dispatchEvent(new Event("hashchange"));
  if(!RUTE[t]&&!/^item-/.test(t)) setTimeout(()=>t==="top"?scrollTo({top:0,behavior:"smooth"}):document.getElementById(t)?.scrollIntoView({behavior:"smooth"}),30);
}
function selesaikanRuteProduk(){
  if(!HAL.startsWith("item-slug-")) return;
  const s=HAL.slice("item-slug-".length), i=indexProdukBySlug(s);
  if(i<0){HAL="not-found-product";history.replaceState({hal:HAL},"","/produk");}
  else {HAL="item-"+i;history.replaceState({hal:HAL},"",alamatHal(HAL)+location.search);}
  dispatchEvent(new Event("hashchange"));
}
addEventListener("popstate",e=>{
  HAL=dariAlamat()||(e.state&&e.state.hal)||(()=>{try{return localStorage.getItem("al-last-page-v1")||"top";}catch{return "top";}})();
  if(HAL.startsWith("item-slug-")) selesaikanRuteProduk(); else bersihkan();
  dispatchEvent(new Event("hashchange"));
});
