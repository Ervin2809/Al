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
  HARGA_MEMBER = await DB.hargaMember(); sesi(); goto("top");
}
async function keluar(){
  try { await DB.keluar(); } catch (e) { dialog("Gagal keluar", e.message); return; }
  SESI = null; HARGA_MEMBER = {}; $("form-akun").reset(); setMode("masuk"); sesi();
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
    $("sandi").value = ""; $("sandi").oninput(); await selesaiMasuk();
  } catch (err) { info(err.message); }
};
$("google").onclick = async () => { try { await DB.masukGoogle(); await selesaiMasuk(); } catch (e) { info(e.message); } };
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
if (sb && location.origin === "https://al-store.biz.id") {
  const skrip = document.createElement("script");
  skrip.src = "https://accounts.google.com/gsi/client";
  skrip.onload = () => pasangGoogle().catch(e => console.error(e));
  document.head.appendChild(skrip);
}
$("lupa").onclick = async () => { try { await DB.lupaSandi($("nama").value.trim()); info("Cek email kamu untuk atur ulang password."); } catch (e) { info(e.message); } };
$("keluar").onclick = keluar;
const menu = buka => { document.body.classList.toggle("buka", buka); $("burger").setAttribute("aria-expanded", buka); };
$("burger").onclick = () => menu(true);
$("tutup-menu").onclick = $("tirai").onclick = () => menu(false);
$("menu").addEventListener("click", e => { if (e.target.closest("a,button")) menu(false); });
if ($("logout")) $("logout").onclick = keluar;
addEventListener("keydown", e => { if (e.key === "Escape") menu(false); });
sesi();
