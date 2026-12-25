(function(){
  const $ = id => document.getElementById(id);
  const bulan = ["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agu","Sep","Okt","Nov","Des"];
  const rp = n => "Rp" + (+n || 0).toLocaleString("id-ID");
  const negaraTel = $("p-negara"), kodeTel = $("p-kode-negara"), nomorTel = $("p-hp");
  function isiNomor(full){
    const digits=String(full||"").replace(/[^0-9]/g,"");
    const opts=[...negaraTel.options].sort((a,b)=>b.value.length-a.value.length);
    const match=opts.find(o=>digits.startsWith(o.value.slice(1)));
    if(match){negaraTel.value=match.value;kodeTel.value=match.value;nomorTel.value=digits.slice(match.value.length-1);}
    else{negaraTel.value="+62";kodeTel.value="+62";nomorTel.value=digits.replace(/^0/,"");}
  }
  function nomorE164(){
    const code=kodeTel.value.replace(/[^0-9]/g,"");
    const local=nomorTel.value.replace(/[^0-9]/g,"").replace(/^0+/,"");
    return local ? "+"+code+local : "";
  }
  negaraTel.addEventListener("change",()=>{kodeTel.value=negaraTel.value;});
  function isi(){
    const u = userNow(); if (!u) return;
    $("p-kontak-admin").hidden = !isAdmin();
    $("p-av").textContent = u.charAt(0).toUpperCase();
    $("p-email").textContent = SESI.email || "";
    $("p-role").textContent = isAdmin() ? "Admin" : "Member";
    $ ("p-nama").textContent = "@" + u; $("p-user").value = u;
    const idAlstore = SESI.alstorePublicId || "";
    const idAlxitter = SESI.alxitterPublicId || "";
    $("p-uid-alstore").textContent = idAlstore ? idAlstore.slice(0, 3) + "****" : "Belum tersinkron";
    $("p-uid-alxitter").textContent = idAlxitter ? idAlxitter.slice(0, 3) + "****" : "Belum tersinkron";
    $("p-uidcopy-alstore").hidden = !idAlstore;
    $("p-uidcopy-alxitter").hidden = !idAlxitter;
    const d = SESI.sejak ? new Date(SESI.sejak) : null;
    $("p-sejak").textContent = d ? String(d.getDate()).padStart(2,"0") + " " + bulan[d.getMonth()] + " " + d.getFullYear() : "-";
    $("p-ref").textContent = "https://al-store.biz.id/?ref=" + encodeURIComponent(u);
    isiNomor(SESI.hp || ""); $("p-promosi").checked = !!SESI.promosi_whatsapp;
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
    try {
      await DB.simpanProfil({ username: $("p-user").value.trim(), hp: nomorE164(), promosi_whatsapp: $("p-promosi").checked });
      SESI = await DB.sesi(); isi(); sesi(); dialog("Berhasil", "Nama profil dan nomor WhatsApp berhasil diperbarui.");
    } catch (e) { dialog("Gagal", e.message); }
  };
  async function muatKontakPromosi(){
    const box = $("p-kontak-list");
    box.innerHTML = '<p class="p-n">Memuat kontak...</p>';
    const list = await DB.kontakPromosi();
    box.innerHTML = list.length ? list.map(x => {
      const nomor = String(x.hp || "").replace(/[^0-9]/g, "");
      return '<div class="p-contact"><b>@' + esc(x.username) + '</b><span>' + esc(x.hp) + '</span><a target="_blank" rel="noopener" href="https://wa.me/' + encodeURIComponent(nomor) + '">Chat WhatsApp</a></div>';
    }).join("") : '<p class="p-n">Belum ada pelanggan yang menyetujui promosi.</p>';
  }
  $("p-kontak-muat").onclick = async () => { try { await muatKontakPromosi(); } catch(e) { dialog("Gagal", e.message); } };
  $("p-sandi").onclick = async () => {
    try { await DB.gantiSandi({ lama: $("p-lama").value, baru: $("p-baru").value }); $("p-lama").value = $("p-baru").value = ""; dialog("Berhasil", "Password diganti."); }
    catch (e) { dialog("Gagal", e.message); }
  };
  $("p-copy").onclick = () => {
    const t = $("p-ref").textContent;
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => dialog("Tersalin", "Link referral sudah disalin."), () => dialog("Link referral", t));
  };
  async function salinID(id, nama) {
    const t = SESI?.[id] || "";
    if (!t) { dialog("Belum tersedia", "ID " + nama + " belum tersedia."); return; }
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(t);
      else throw new Error("Clipboard tidak tersedia");
      dialog("Tersalin", "ID " + nama + " berhasil disalin.");
    } catch {
      const area = document.createElement("textarea");
      area.value = t; area.style.position = "fixed"; area.style.opacity = "0";
      document.body.appendChild(area); area.select();
      const ok = document.execCommand("copy"); area.remove();
      if (ok) dialog("Tersalin", "ID " + nama + " berhasil disalin.");
      else dialog("ID " + nama, t);
    }
  }
  $("p-uidcopy-alstore").onclick = () => salinID("alstorePublicId", "AL-STORE");
  $("p-uidcopy-alxitter").onclick = () => salinID("alxitterPublicId", "ALXITTER");
  document.querySelectorAll("input[name=bhs]").forEach(r => r.onchange = () => { try { localStorage.setItem("bhs", r.value); } catch {} });
  $("p-logout").onclick = async () => { await keluar(); goto("top"); };
  document.addEventListener("click", e => {
    const a = e.target.closest('#nav [data-nav=profile]');
    if (a && userNow()) { e.preventDefault(); if (curHash() === "#profil") scrollTo({top:0}); else goto("profil"); }
  });
  addEventListener("hashchange", () => { if (curHash() === "#profil") { isi(); tab("info"); } });
  if (curHash() === "#profil") { isi(); tab("info"); }
})();
