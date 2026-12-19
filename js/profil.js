(function(){
  const $ = id => document.getElementById(id);
  const bulan = ["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agu","Sep","Okt","Nov","Des"];
  const rp = n => "Rp" + (+n || 0).toLocaleString("id-ID");
  function isi(){
    const u = userNow(); if (!u) return;
    $("p-av").textContent = u.charAt(0).toUpperCase();
    $("p-nama").textContent = "@" + u; $("p-user").value = u;
    $("p-uid").textContent = SESI.uid || "-";
    $("p-admin").hidden = !isAdmin();
    const d = SESI.sejak ? new Date(SESI.sejak) : null;
    $("p-sejak").textContent = d ? String(d.getDate()).padStart(2,"0") + " " + bulan[d.getMonth()] + " " + d.getFullYear() : "-";
    $("p-ref").textContent = "https://al-store.biz.id/?ref=" + encodeURIComponent(u);
    $("p-hp").value = SESI.hp || "";
    $("p-pesanan").textContent = SESI.pesanan || 0;
    $("p-belanja").textContent = rp(SESI.belanja);
    $("p-komisi").textContent = rp(SESI.komisi);
    let b = "id"; try { b = localStorage.getItem("bhs") || "id"; } catch {}
    document.querySelector('input[name=bhs][value=' + b + ']').checked = true;
  }
  function tab(n){
    document.querySelectorAll("#profil [data-tab]").forEach(x => x.classList.toggle("on", x.dataset.tab === n));
    ["info","sec","bhs"].forEach(t => $("tab-" + t).hidden = t !== n);
  }
  document.querySelectorAll("#profil [data-tab]").forEach(x => x.onclick = () => tab(x.dataset.tab));
  $("p-simpan").onclick = async () => {
    try { await DB.simpanProfil({ hp: $("p-hp").value.trim() }); SESI = await DB.sesi(); dialog("Berhasil", "Profil diperbarui."); }
    catch (e) { dialog("Gagal", e.message); }
  };
  $("p-sandi").onclick = async () => {
    try { await DB.gantiSandi({ lama: $("p-lama").value, baru: $("p-baru").value }); $("p-lama").value = $("p-baru").value = ""; dialog("Berhasil", "Password diganti."); }
    catch (e) { dialog("Gagal", e.message); }
  };
  $("p-copy").onclick = () => {
    const t = $("p-ref").textContent;
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => dialog("Tersalin", "Link referral sudah disalin."), () => dialog("Link referral", t));
  };
  $("p-uidcopy").onclick = () => { const t = $("p-uid").textContent; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => dialog("Tersalin", "UID " + t + " sudah disalin."), () => dialog("UID kamu", t)); };
  document.querySelectorAll("input[name=bhs]").forEach(r => r.onchange = () => { try { localStorage.setItem("bhs", r.value); } catch {} });
  $("p-logout").onclick = async () => { await keluar(); goto("top"); };
  document.addEventListener("click", e => {
    const a = e.target.closest('#nav [data-nav=profile]');
    if (a && userNow()) { e.preventDefault(); if (curHash() === "#profil") scrollTo({top:0}); else goto("profil"); }
  });
  addEventListener("hashchange", () => { if (curHash() === "#profil") { isi(); tab("info"); } });
  if (curHash() === "#profil") { isi(); tab("info"); }
})();
