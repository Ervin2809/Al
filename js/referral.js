(function(){
  const $ = id => document.getElementById(id);
  document.addEventListener("click", e => { const g = e.target.closest("[data-go]"); if (g) goto(g.dataset.go); });
  function isi(){
    const u = userNow();
    if (!u) return;
    const url = "https://alxitter.web.id/?ref=" + encodeURIComponent(u), tx = "Yuk belanja top up game & voucher digital di ALXITTER: ";
    $("r-url").textContent = url; $("r-kode").textContent = u.toUpperCase().slice(0, 8);
    const q = encodeURIComponent;
    $("s-wa").href = "https://wa.me/?text=" + q(tx + url);
    $("s-tg").href = "https://t.me/share/url?url=" + q(url) + "&text=" + q(tx);
    $("s-fb").href = "https://www.facebook.com/sharer/sharer.php?u=" + q(url);
    $("s-x").href = "https://twitter.com/intent/tweet?text=" + q(tx) + "&url=" + q(url);
    $("s-in").href = "https://www.linkedin.com/sharing/share-offsite/?url=" + q(url);
    $("s-em").href = "mailto:?subject=" + q("Gabung ALXITTER") + "&body=" + q(tx + url);
  }
  const salin = t => (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => dialog("Tersalin", "Link referral sudah disalin."), () => dialog("Link referral", t));
  $("r-copy").onclick = () => salin($("r-url").textContent);
  $("r-share").onclick = () => { const u = $("r-url").textContent; if (navigator.share) navigator.share({title:"ALXITTER", url:u}).catch(()=>{}); else salin(u); };
  addEventListener("hashchange", () => { if (curHash() === "#referral") isi(); });
  if (curHash() === "#referral") isi();
})();
