// Halaman akun
let mode = "masuk";
let user = "";
const info = t => $("info-akun").textContent = t;
function sesi(){
  user = userNow();
  const labelRole = SESI?.admin ? "Admin" : "Member";
  $("m-role").textContent = labelRole;
  $("p-role").textContent = labelRole;
  if (typeof katalog === "function") { $("list").innerHTML = PRODUK.slice(0,4).map(kartu).join(""); katalog(); }
  $("m-tamu").hidden = !!user;
  $("m-user").hidden = !user;
  $("m-nama").textContent = "@" + user;
  $("avatar").textContent = user.charAt(0).toUpperCase();
  $("opsi-saldo").hidden = !user;
  if (!user) document.querySelector("input[name=bayar][value=QRIS]").checked = true;
  segarSaldo();
  $("belum").hidden = !!user;
  $("sudah").hidden = !user;
  $("sub").hidden = !!user;
  $("siapa").textContent = user;
  // Sebelum sesi selesai dipulihkan dari Supabase, jangan tampilkan keadaan "belum masuk" (menghindari kedipan logout saat refresh).
  if (!SIAP) { $("m-tamu").hidden = $("m-user").hidden = $("belum").hidden = $("sudah").hidden = $("sub").hidden = true; }
}
async function selesaiMasuk(){
  SESI = await DB.sesi();
  if (!SESI) return;
  HARGA_MEMBER = await DB.hargaMember(); DISKON_RES = await DB.diskonReseller().catch(() => 0); tampilPopuler(); katalog(); sesi(); goto("top");
}
async function lanjutSetelahLogin(){
  const faktor = await DB.mfaLoginCheck();
  if (!faktor) return selesaiMasuk();
  const challenge = await DB.mfaChallenge(faktor.factorId);
  const dialogMfa = $("mfa-login");
  $("mfa-login-code").value = "";
  $("mfa-login-info").textContent = "";
  dialogMfa.showModal();
  $("mfa-login-verify").onclick = async () => {
    const code = $("mfa-login-code").value.trim();
    if (!/^\\d{6}$/.test(code)) { $("mfa-login-info").textContent = "Masukkan kode 6 digit."; return; }
    const button = $("mfa-login-verify"); button.disabled = true;
    $("mfa-login-info").textContent = "Memeriksa kode…";
    try {
      await DB.mfaVerifikasi({ factorId: faktor.factorId, challengeId: challenge.id, code });
      dialogMfa.close(); await selesaiMasuk();
    } catch (e) { $("mfa-login-info").textContent = e.message || "Kode salah atau kedaluwarsa."; }
    finally { button.disabled = false; }
  };
}
async function keluar(){
  try { await DB.keluar(); } catch (e) { dialog("Gagal keluar", e.message); return; }
  SESI = null; HARGA_MEMBER = {}; DISKON_RES = 0; tampilPopuler(); katalog(); $("form-akun").reset(); setMode("masuk"); sesi();
}
function setMode(m){
  mode = m; const d = m === "daftar";
  document.querySelectorAll(".tab button").forEach(b => b.setAttribute("aria-pressed", b.dataset.mode === m));
  document.querySelector(".tab").classList.toggle("daftar", d);
  $("sub").textContent = d ? "Buat akun gratis & mulai belanja" : "Masuk untuk lanjut belanja";
  $("baris-email").hidden = $("kuat").hidden = $("setuju").hidden = !d;
  $("email").required = d;
  $("lupa").hidden = d;
  $("l-nama").textContent = d ? "Username" : "Email";
  $("nama").placeholder = d ? "pilih username unik" : "email@contoh.com";
  $("sandi").placeholder = d ? "minimal 6 karakter" : "Masukkan password";
  $("sandi").autocomplete = d ? "new-password" : "current-password";
  $("sandi").minLength = d ? 6 : 0;
  $("kirim").textContent = d ? "BUAT AKUN →" : "MASUK →";
  $("tanya").textContent = d ? "Sudah punya akun?" : "Belum punya akun?";
  $("ganti").textContent = d ? "Masuk" : "Daftar gratis";
  $("info-akun").textContent = "";
}
document.querySelector(".tab").onclick = e => { if (e.target.dataset.mode) setMode(e.target.dataset.mode); };
$("ganti").onclick = () => setMode(mode === "masuk" ? "daftar" : "masuk");
$("lihat").onclick = () => $("sandi").type = $("sandi").type === "password" ? "text" : "password";
$("sandi").oninput = () => {
  const v = $("sandi").value;
  const n = [v.length >= 6, v.length >= 10, /\d/.test(v), /[^a-zA-Z0-9]/.test(v)].filter(Boolean).length;
  [...$("kuat").children].forEach((el,i) => el.style.background = i < n ? "#bd71ff" : "");
};
$("form-akun").onsubmit = async e => { e.preventDefault();
  const login = $("nama").value.trim(), password = $("sandi").value;
  if (!login) return;
  info("");
  try {
    if (mode === "daftar") await DB.daftar({ username: login, email: $("email").value.trim(), password });
    else await DB.masuk({ login, password });
    $("sandi").value = ""; $("sandi").oninput(); await lanjutSetelahLogin();
  } catch (err) { info(err.message); }
};
$("google").onclick = async () => { try { await DB.masukGoogle(); await lanjutSetelahLogin(); } catch (e) { info(e.message); } };
// Login Google langsung di web, supaya layar Google menampilkan domain toko, bukan domain Supabase.
// Hanya di domain yang terdaftar di "Authorized JavaScript origins"; selain itu tombol lama (redirect) tetap dipakai.
const GOOGLE_ID = "344366471605-1sepon7gsrvurcfiie64jct5p4eivtgb.apps.googleusercontent.com";
async function pasangGoogle(){
  const hex = b => Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, "0")).join("");
  const nonce = hex(crypto.getRandomValues(new Uint8Array(32)));
  google.accounts.id.initialize({
    client_id: GOOGLE_ID,
    nonce: hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(nonce))),
    callback: async ({ credential }) => {
      info("");
      try { cek(await klien().auth.signInWithIdToken({ provider: "google", token: credential, nonce })); await selesaiMasuk(); }
      catch (e) { info(e.message); }
    }
  });
  const wadah = $("google-gsi");
  let lebar = 0;
  // Tombol baru digambar saat halaman masuk terlihat (lebarnya sudah ada).
  new ResizeObserver(() => {
    const w = Math.min(400, wadah.clientWidth);
    if (!w || w === lebar) return;
    lebar = w;
    google.accounts.id.renderButton(wadah, { theme: "outline", size: "large", shape: "pill", text: "continue_with", locale: "id", width: w });
    $("google").hidden = true;
  }).observe(wadah);
}
if (sb && ["https://alxitter.web.id", "https://al-store.biz.id"].includes(location.origin)) {
  const skrip = document.createElement("script");
  skrip.src = "https://accounts.google.com/gsi/client";
  skrip.onload = () => pasangGoogle().catch(e => console.error(e));
  document.head.appendChild(skrip);
}
let langkahPemulihan = 1;
function tampilPemulihan(langkah){
  langkahPemulihan = langkah;
  $("belum").hidden = false;
  $("pemulihan").hidden = false;
  $("form-akun").hidden = true;
  $("google").hidden = true;
  document.querySelector(".tab").hidden = true;
  $("ganti").hidden = $("tanya").hidden = true;
  $("sub").textContent = "Pulihkan akses akun ALXITTER";
  $("otp-email-wrap").hidden = langkah !== 1;
  $("otp-kode-wrap").hidden = langkah !== 2;
  $("otp-sandi-wrap").hidden = langkah !== 3;
  $("otp-kirim").hidden = langkah !== 1;
  $("otp-verifikasi").hidden = langkah !== 2;
  $("otp-simpan").hidden = langkah !== 3;
  $("pemulihan-judul").textContent = langkah === 1 ? "Lupa Password?" : langkah === 2 ? "Verifikasi Email" : "Buat Password Baru";
  $("pemulihan-ket").textContent = langkah === 1 ? "Masukkan email yang terdaftar di ALXITTER." : langkah === 2 ? "Masukkan kode OTP yang dikirim ke email kamu." : "Buat password baru minimal 6 karakter.";
  $("otp-info").textContent = "";
}
$("lupa").onclick = () => {
  const email = $("nama").value.trim();
  if (email.includes("@")) $("otp-email").value = email;
  tampilPemulihan(1);
};
$("otp-kembali").onclick = () => {
  $("pemulihan").hidden = true; $("belum").hidden = false;
  $("form-akun").hidden = false;
  $("google").hidden = false;
  document.querySelector(".tab").hidden = false;
  $("ganti").hidden = $("tanya").hidden = false;
  $("sub").textContent = "Masuk untuk lanjut belanja";
  $("otp-info").textContent = ""; info("");
};
$("otp-kirim").onclick = async () => {
  const email = $("otp-email").value.trim();
  if (!email.includes("@")) { $("otp-info").textContent = "Masukkan alamat email yang valid."; return; }
  $("otp-kirim").disabled = true; $("otp-info").textContent = "Mengirim kode OTP...";
  try {
    await DB.lupaSandi(email);
    $("otp-email").value = email;
    tampilPemulihan(2);
    $("otp-info").textContent = "Jika email terdaftar, kode pemulihan akan dikirim. Periksa Inbox dan Spam.";
  } catch (e) { $("otp-info").textContent = e.message; }
  finally { $("otp-kirim").disabled = false; }
};
$("otp-verifikasi").onclick = async () => {
  const email = $("otp-email").value.trim(), token = $("otp-kode").value.trim();
  if (!/^\d{6,8}$/.test(token)) { $("otp-info").textContent = "Masukkan kode OTP angka 6–8 digit."; return; }
  $("otp-verifikasi").disabled = true; $("otp-info").textContent = "Memverifikasi kode...";
  try {
    await DB.verifikasiPemulihan({ email, token });
    tampilPemulihan(3);
    $("otp-info").textContent = "Email berhasil diverifikasi. Silakan buat password baru.";
  } catch (e) { $("otp-info").textContent = e.message; }
  finally { $("otp-verifikasi").disabled = false; }
};
$("otp-simpan").onclick = async () => {
  const baru = $("otp-sandi").value, ulang = $("otp-konfirmasi").value;
  if (baru.length < 6) { $("otp-info").textContent = "Password minimal 6 karakter."; return; }
  if (baru !== ulang) { $("otp-info").textContent = "Konfirmasi password tidak sama."; return; }
  $("otp-simpan").disabled = true; $("otp-info").textContent = "Menyimpan password baru...";
  try {
    await DB.simpanSandiPemulihan(baru);
    $("otp-sandi").value = $("otp-konfirmasi").value = $("otp-kode").value = "";
    $("pemulihan").hidden = true; $("belum").hidden = false;
    setMode("masuk");
    $("sub").textContent = "Password berhasil diubah. Silakan masuk.";
    info("Password berhasil diubah. Silakan masuk dengan password baru.");
  } catch (e) { $("otp-info").textContent = e.message; }
  finally { $("otp-simpan").disabled = false; }
};
$("keluar").onclick = keluar;
const menu = buka => { document.body.classList.toggle("buka", buka); $("burger").setAttribute("aria-expanded", buka); };
$("burger").onclick = () => menu(true);
$("tutup-menu").onclick = $("tirai").onclick = () => menu(false);
$("menu").addEventListener("click", e => { if (e.target.closest("a,button")) menu(false); });
if ($("logout")) $("logout").onclick = keluar;
addEventListener("keydown", e => { if (e.key === "Escape") menu(false); });
sesi();
