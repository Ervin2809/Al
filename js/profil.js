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
    gambar(u);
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
  function pasang(el, url){
    const video = /\.(mp4|webm|mov)$/i.test(url || "") || (url || "").startsWith("blob:video");
    el.querySelector("video")?.remove();
    el.style.backgroundImage = url && !video ? 'url("' + encodeURI(url) + '")' : "";
    if (!video) return;
    const v = document.createElement("video");
    v.muted = v.loop = v.autoplay = v.playsInline = true; v.src = url;
    el.append(v); v.play().catch(() => {});
  }
  function gambar(u){
    for (const el of [$("p-av"), $("p-pra-foto")]) { el.textContent = SESI.foto ? "" : u.charAt(0).toUpperCase(); pasang(el, SESI.foto); }
    pasang($("p-latar"), SESI.latar); $("p-latar").hidden = !SESI.latar; pasang($("p-pra-latar"), SESI.latar);
    document.querySelector('[data-hapus=foto]').hidden = !SESI.foto;
    document.querySelector('[data-hapus=latar]').hidden = !SESI.latar;
  }
  // Perkecil di HP sebelum diunggah supaya hemat kuota dan di bawah 2 MB.
  async function kecilkan(file, maks){
    const src = URL.createObjectURL(file);
    try {
      const img = new Image(); img.src = src;
      await img.decode().catch(() => { throw new Error("File itu bukan gambar yang bisa dibuka."); });
      const k = Math.min(1, maks / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement("canvas");
      c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
      const x = c.getContext("2d"); x.fillStyle = "#210e30"; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
      return await new Promise((ok, gagal) => c.toBlob(b => b ? ok(b) : gagal(new Error("Gambar gagal diproses.")), "image/jpeg", .85));
    } finally { URL.revokeObjectURL(src); }
  }
  const MAKS_DETIK = 10, MAKS_MB = 20;
  async function cekVideo(file){
    if (!["video/mp4","video/webm","video/quicktime"].includes(file.type)) throw new Error("Format video harus MP4, WEBM, atau MOV.");
    if (file.size > MAKS_MB * 1024 * 1024) throw new Error("Ukuran video maksimal " + MAKS_MB + " MB.");
    const src = URL.createObjectURL(file), v = document.createElement("video");
    try {
      await new Promise((ok, gagal) => { v.preload = "metadata"; v.onloadedmetadata = ok; v.onerror = () => gagal(new Error("Video tidak bisa dibuka.")); v.src = src; });
      // toleransi kecil karena rekaman "10 detik" sering terbaca 10,0x detik
      if (!(v.duration <= MAKS_DETIK + .5)) throw new Error("Durasi video maksimal " + MAKS_DETIK + " detik.");
      return file;
    } finally { URL.revokeObjectURL(src); }
  }
  async function simpanGambar(jenis, file){
    const status = $("p-edit-status"), tombol = $("p-edit-box").querySelectorAll("input,[data-hapus]");
    tombol.forEach(x => x.disabled = true);
    status.textContent = file ? "Mengunggah…" : "Menghapus…";
    try {
      await DB.simpanGambarProfil(jenis, !file ? null : file.type.startsWith("video/") ? await cekVideo(file) : await kecilkan(file, jenis === "foto" ? 512 : 1440));
      SESI = await DB.sesi(); gambar(userNow());
      status.textContent = file ? "Tersimpan." : "Sudah dihapus.";
    } catch (e) { status.textContent = "Gagal: " + e.message; }
    finally { tombol.forEach(x => x.disabled = false); }
  }
  $("p-edit").onclick = () => { $("p-edit-status").textContent = ""; $("p-edit-box").showModal(); };
  $("p-edit-tutup").onclick = () => $("p-edit-box").close();
  $("p-edit-box").querySelectorAll("input[type=file]").forEach(i => i.onchange = () => { const f = i.files[0]; i.value = ""; if (f) simpanGambar(i.dataset.jenis, f); });
  $("p-edit-box").querySelectorAll("[data-hapus]").forEach(b => b.onclick = () => simpanGambar(b.dataset.hapus, null));
  addEventListener("hashchange", () => { if (curHash() !== "#profil" && $("p-edit-box").open) $("p-edit-box").close(); });
  function tab(n){
    document.querySelectorAll("#profil [data-tab]").forEach(x => x.classList.toggle("on", x.dataset.tab === n));
    ["info","sec","bhs"].forEach(t => $("tab-" + t).hidden = t !== n);
  }
  document.querySelectorAll("#profil [data-tab]").forEach(x => x.onclick = () => tab(x.dataset.tab));
  // Pengelolaan Authenticator TOTP melalui Supabase Auth MFA.
  let mfaPending = null;
  async function muatMFA(){
    const badge = $("p-mfa-badge"), list = $("p-mfa-factors"), tombol = $("p-mfa-enable");
    // Halaman profil dapat dibuka sebelum login. Jangan panggil endpoint MFA
    // tanpa sesi karena Supabase dapat membalas permission denied.
    if (!userNow()) {
      badge.textContent = "Login untuk melihat";
      badge.classList.remove("on");
      list.innerHTML = "";
      tombol.hidden = true;
      tombol.disabled = false;
      return;
    }
    tombol.disabled = false;
    try {
      const factors = await DB.mfaStatus();
      const verified = factors.filter(x => x.status === "verified");
      badge.textContent = verified.length ? "Aktif" : "Tidak aktif";
      badge.classList.toggle("on", verified.length > 0);
      list.innerHTML = verified.map((x,i) => '<div class="p-mfa-factor"><span>Authenticator ' + (i+1) + ' · ' + esc(x.friendly_name || "TOTP") + '</span><button type="button" data-mfa-remove="' + esc(x.id) + '">Nonaktifkan</button></div>').join("");
      tombol.hidden = verified.length > 0;
      list.querySelectorAll("[data-mfa-remove]").forEach(b => b.onclick = () => nonaktifkanMFA(b.dataset.mfaRemove));
    } catch(e) { badge.textContent = "Gagal memuat"; $("p-mfa-desc").textContent = e.message; tombol.disabled = true; }
  }
  $("p-mfa-enable").onclick = async () => {
    const button = $("p-mfa-enable"); button.disabled = true;
    try {
      const d = await DB.mfaMulai("Authenticator " + (userNow() || "Akun"));
      mfaPending = { id: d.id };
      $("mfa-qr").src = d.totp.qr_code.startsWith("data:") ? d.totp.qr_code : "data:image/svg+xml;charset=utf-8," + encodeURIComponent(d.totp.qr_code); $("mfa-qr").hidden = false;
      $("mfa-secret").textContent = d.totp.secret;
      $("mfa-setup-code").value = ""; $("mfa-setup-info").textContent = "Scan QR atau salin setup key, lalu masukkan kode 6 digit.";
      $("mfa-setup").showModal();
    } catch(e) { dialog("Gagal", e.message); }
    finally { button.disabled = false; }
  };
  $("mfa-copy-secret").onclick = async () => {
    try { await navigator.clipboard.writeText($("mfa-secret").textContent); $("mfa-setup-info").textContent = "Setup key disalin. Simpan dengan aman."; }
    catch { $("mfa-setup-info").textContent = "Salin setup key secara manual."; }
  };
  $("mfa-setup-cancel").onclick = async () => {
    if (mfaPending?.id) { try { await DB.mfaHapus(mfaPending.id); } catch {} }
    mfaPending = null; $("mfa-setup").close(); $("mfa-qr").removeAttribute("src"); $("mfa-secret").textContent = "";
  };
  $("mfa-setup-verify").onclick = async () => {
    const code = $("mfa-setup-code").value.trim();
    if (!mfaPending?.id || !/^\d{6}$/.test(code)) { $("mfa-setup-info").textContent = "Masukkan kode 6 digit dari aplikasi Authenticator."; return; }
    const b = $("mfa-setup-verify"); b.disabled = true; $("mfa-setup-info").textContent = "Memverifikasi…";
    try {
      const ch = await DB.mfaChallenge(mfaPending.id);
      await DB.mfaVerifikasi({ factorId: mfaPending.id, challengeId: ch.id, code });
      mfaPending = null; $("mfa-setup").close(); $("mfa-secret").textContent = ""; $("mfa-qr").removeAttribute("src");
      await muatMFA();
      dialog("Authenticator aktif", "Verifikasi dua langkah aktif untuk akun ini di AL-STORE dan ALXITTER. Simpan authenticator di perangkat cadangan agar tidak kehilangan akses.");
    } catch(e) { $("mfa-setup-info").textContent = e.message || "Kode salah atau kedaluwarsa."; }
    finally { b.disabled = false; }
  };
  async function nonaktifkanMFA(factorId){
    if (!confirm("Nonaktifkan Authenticator? Kamu perlu membuktikan akses ke aplikasi Authenticator.")) return;
    const code = prompt("Masukkan kode 6 digit Authenticator untuk menonaktifkan:");
    if (!/^\d{6}$/.test(String(code || "").trim())) { dialog("Dibatalkan", "Kode 6 digit diperlukan."); return; }
    try {
      const ch = await DB.mfaChallenge(factorId);
      await DB.mfaVerifikasi({ factorId, challengeId: ch.id, code: String(code).trim() });
      await DB.mfaHapus(factorId);
      await klien().auth.refreshSession();
      await muatMFA();
      dialog("Berhasil", "Authenticator sudah dinonaktifkan.");
    } catch(e) { dialog("Gagal", e.message); }
  }
  if (curHash() === "#profil") muatMFA();
  addEventListener("hashchange", () => { if (curHash() === "#profil") muatMFA(); });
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
