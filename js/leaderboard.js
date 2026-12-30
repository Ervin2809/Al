(function(){
  const $ = id => document.getElementById(id);
  const rp = n => "Rp" + n.toLocaleString("id-ID");
  let per = "minggu";
  async function gambar(){
    const me = userNow(), p = per;
    let data = [], semuaHadiah = {}, latar = {};
    try {
      [data, semuaHadiah] = await Promise.all([DB.leaderboard(p), DB.hadiah()]);
      latar = await DB.leaderboardBackgrounds(data.map(x => x.nama)).catch(() => ({}));
    } catch (e) { console.error(e); }
    if (p !== per) return;
    const d = data.slice().sort((a, b) => b.total - a.total).slice(0, 10);
    const medali = ["🥇", "🥈", "🥉"], urut = [1, 0, 2];
    const hd = semuaHadiah[p] || {};
    const media = x => { const u = x ? latar[x.nama] : ""; return u ? ( /\\.(mp4|webm|mov)(?:\\?|$)/i.test(u) ? '<video class="l-bg-video" src="' + esc(u) + '" autoplay muted loop playsinline></video>' : '<span class="l-bg-photo" style="background-image:url(&quot;' + esc(u) + '&quot;)"></span>') : ""; };
    const brs = [1, 2, 3].filter(i => hd[i]).map(i => medali[i - 1] + " " + esc(hd[i]));
    $("l-hadiah").innerHTML = brs.length ? "<b>HADIAH</b><br>" + brs.join("<br>") : "";
    $("l-pod").innerHTML = urut.map(i => {
      const x = d[i];
      return '<div class="p l-card' + (i + 1) + (x ? "" : " kosong") + '">' + media(x) + '<span class="l-card-content"><span class="md">' + medali[i] + '</span><b>' + (x ? esc(x.nama) : "Kosong") + '</b><small>' + (x ? rp(x.total) : "-") + '</small></span></div>';
    }).join("");
    $("l-list").innerHTML = d.length > 3
      ? d.slice(3).map((x, i) => '<div class="l-row l-card">' + media(x) + '<span class="l-card-content"><span class="no">' + (i + 4) + '</span><b>' + esc(x.nama) + '<small>' + x.pesanan + ' pesanan</small></b><span class="t">' + rp(x.total) + '</span></span></div>').join("")
      : '<div class="l-empty"><b>' + (d.length ? "Baru " + d.length + " peringkat" : "Belum ada peringkat") + '</b>Peringkat muncul setelah ada pembelian.</div>';
    const idx = d.findIndex(x => x.saya);
    $("l-me").innerHTML = me
      ? '<span class="no" style="font:700 18px Space Grotesk;color:#cd8eff">' + (idx >= 0 ? "#" + (idx + 1) : "-") + '</span><div><b>@' + esc(me) + '</b><small>' + (idx >= 0 ? rp(d[idx].total) : "Belum masuk peringkat, ayo belanja!") + '</small></div>'
      : '<div><b>Masuk untuk lihat peringkatmu</b><small><a href="#masuk" style="color:#bd71ff">Masuk / Daftar</a></small></div>';
  }
  window.gambarLeaderboard = gambar;
  document.querySelectorAll("#leaderboard [data-p]").forEach(b => b.onclick = () => {
    per = b.dataset.p;
    document.querySelectorAll("#leaderboard [data-p]").forEach(x => x.classList.toggle("on", x === b));
    gambar();
  });
  addEventListener("hashchange", () => { if (curHash() === "#leaderboard") gambar(); });
  if (curHash() === "#leaderboard") gambar();
})();
