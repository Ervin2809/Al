// Muat data awal dari database setelah semua skrip halaman siap.
addEventListener("DOMContentLoaded", async () => {
  try {
    // Dimuat bersamaan supaya halaman siap lebih cepat.
    const [sesiAwal, produk, hargaAwal] = await Promise.all([DB.sesi(), DB.produk(), DB.hargaMember()]);
    SESI = sesiAwal;
    DISKON_RES = SESI ? await DB.diskonReseller().catch(() => 0) : 0;
    PRODUK.splice(0, PRODUK.length, ...produk.map(p => [p.kategori, p.nama, p.harga, p.warna, p.image]));
    produk.forEach(p => { if (p.nominal?.length) NOMINAL[p.nama] = p.nominal; });
    HARGA_MEMBER = hargaAwal;
    // Render ulang setelah data Supabase selesai dimuat.
    tampilPopuler();
    katalog();
  } catch (e) { dialog("Gagal memuat data", e.message); }
  selesaikanRuteProduk();
  SIAP = true; sesi(); dispatchEvent(new Event("hashchange"));
  lanjutTrx();
});
