// Muat data awal dari database setelah semua skrip halaman siap.
async function tampilkanMaintenance(pesan, nama) {
  const response = await fetch("/maintenance.html?v=20261230-modal1", { cache: "no-store" });
  if (!response.ok) throw new Error("Halaman maintenance gagal dimuat.");
  const source = await response.text();
  const parsed = new DOMParser().parseFromString(source, "text/html");
  document.title = "Maintenance | " + nama;
  parsed.head.querySelectorAll("style").forEach((node) => {
    const style = document.createElement("style");
    style.textContent = node.textContent;
    document.head.append(style);
  });
  document.body.innerHTML = parsed.body.innerHTML;
  document.body.style.visibility = "visible";
  const message = document.getElementById("maintenance-message");
  if (message) message.textContent = pesan || "Website sedang dalam perbaikan. Silakan kembali beberapa saat lagi.";
  const contact = document.getElementById("kontak");
  if (contact) contact.href = "https://t.me/AlSTORE28";
  const login = document.getElementById("login");
  const kotak = document.getElementById("kotak");
  const bukaLogin = () => { if (login && !login.open) login.showModal(); };
  kotak?.addEventListener("click", bukaLogin);
  kotak?.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") { event.preventDefault(); bukaLogin(); }
  });
  document.getElementById("batal")?.addEventListener("click", () => login?.close());
  const form = document.getElementById("form");
  form?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = form.querySelector(".tombol");
    const error = document.getElementById("login-error");
    button.disabled = true;
    button.textContent = "Memeriksa…";
    error.textContent = "";
    try {
      await DB.masukAdmin({ email: form.elements.email.value.trim(), password: form.elements.password.value });
      location.reload();
    } catch (e) {
      error.textContent = e.message || "Login admin gagal.";
      button.disabled = false;
      button.textContent = "Masuk";
    }
  });
}

// Muat data awal dari database setelah semua skrip halaman siap.
addEventListener("DOMContentLoaded", async () => {
  try {
    const [maintenance, sesiAwal] = await Promise.all([DB.maintenance(), DB.sesi()]);
    if (maintenance.enabled && !sesiAwal?.admin) {
      await tampilkanMaintenance(maintenance.message, "AL-STORE");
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
