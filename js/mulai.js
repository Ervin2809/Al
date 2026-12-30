// Muat data awal dari database setelah semua skrip halaman siap.
function tampilkanMaintenance(pesan, nama) {
  const style = document.createElement("style");
  style.textContent = "html,body{margin:0;min-height:100%;background:#0b1020;color:#f5f7ff;font-family:Inter,system-ui,sans-serif}body{min-height:100vh;display:grid;place-items:center;padding:24px;box-sizing:border-box}.maintenance{width:min(560px,100%);text-align:center;padding:34px 24px;border:1px solid #29334b;border-radius:22px;background:#121a2d;box-sizing:border-box}.maintenance .gear{font-size:52px;margin-bottom:12px}.maintenance h1{font-size:clamp(25px,6vw,36px);margin:0 0 12px}.maintenance p{color:#b7c2d8;line-height:1.7;margin:0}.maintenance small{display:block;color:#8390aa;margin-top:24px}.maintenance form{display:grid;gap:9px;margin:24px auto 0;max-width:340px;text-align:left}.maintenance input,.maintenance button{width:100%;padding:12px;border-radius:9px;box-sizing:border-box;font:inherit}.maintenance input{border:1px solid #394663;background:#0b1020;color:#fff}.maintenance button{border:0;background:#3978ff;color:#fff;font-weight:700}.maintenance .admin-error{color:#ff9b9b;font-size:13px;min-height:18px;margin:0}";
  const main = document.createElement("main");
  main.className = "maintenance";
  main.innerHTML = '<div class="gear" aria-hidden="true">🛠️</div><h1>Website Sedang Maintenance</h1><p class="maintenance-message"></p><small>' + nama + '</small>';
  main.querySelector(".maintenance-message").textContent = pesan || "Website sedang dalam perbaikan. Silakan kembali beberapa saat lagi.";
  const form = document.createElement("form");
  form.setAttribute("aria-label", "Login admin");
  form.innerHTML = '<input type="email" name="email" autocomplete="username" placeholder="Email admin" required><input type="password" name="password" autocomplete="current-password" placeholder="Password admin" required><button type="submit">Masuk sebagai admin</button><p class="admin-error" role="alert"></p>';
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = form.querySelector("button");
    const error = form.querySelector(".admin-error");
    button.disabled = true;
    button.textContent = "Memeriksa…";
    error.textContent = "";
    try {
      await DB.masukAdmin({ email: form.elements.email.value.trim(), password: form.elements.password.value });
      location.reload();
    } catch (e) {
      error.textContent = e.message || "Login admin gagal.";
      button.disabled = false;
      button.textContent = "Masuk sebagai admin";
    }
  });
  main.append(form);
  document.title = "Maintenance | " + nama;
  document.body.style.visibility = "visible";
  document.body.replaceChildren(style, main);
}

// Muat data awal dari database setelah semua skrip halaman siap.
addEventListener("DOMContentLoaded", async () => {
  try {
    const [maintenance, sesiAwal] = await Promise.all([DB.maintenance(), DB.sesi()]);
    if (maintenance.enabled && !sesiAwal?.admin) {
      tampilkanMaintenance(maintenance.message, "AL-STORE");
      return;
    }
    document.body.style.visibility = "visible";
    // Dimuat bersamaan supaya halaman siap lebih cepat.
    const [produk, hargaAwal] = await Promise.all([DB.produk(), DB.hargaMember()]);
    SESI = sesiAwal;
    DISKON_RES = SESI ? await DB.diskonReseller().catch(() => 0) : 0;
    PRODUK.splice(0, PRODUK.length, ...produk.map(p => [p.kategori, p.nama, p.harga, p.warna, p.image]));
    produk.forEach(p => { if (p.nominal?.length) NOMINAL[p.nama] = p.nominal; });
    HARGA_MEMBER = hargaAwal;
    // Render ulang setelah data Supabase selesai dimuat.
    tampilPopuler();
    katalog();
  } catch (e) { document.body.style.visibility = "visible"; dialog("Gagal memuat data", e.message); }
  selesaikanRuteProduk();
  SIAP = true; sesi(); dispatchEvent(new Event("hashchange"));
  lanjutTrx();
});
