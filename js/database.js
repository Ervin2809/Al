// ===== DATABASE (Supabase) =====
// Kunci "publishable" memang aman ada di browser; yang melindungi data adalah RLS dan function di Supabase.
const SB_URL = "https://ajtlmaltpzxduqzgfvum.supabase.co", SB_KUNCI = "sb_publishable_VCtPBt4n_NOgVYmhe-4bYw_E-TOQhu3";
const APP = "ALSTORE", FN_TOKO = "toko-alstore";
const sb = window.supabase ? window.supabase.createClient(SB_URL, SB_KUNCI, { auth: { flowType: "pkce" } }) : null;
// Fungsi server toko: buat QRIS (Mutasiku) dan cek pesanan. Key Drip & Mutasiku hanya ada di server.
const fn = async (rute, body) => {
  const ss = sb ? (await sb.auth.getSession()).data.session : null;
  const r = await fetch(SB_URL + "/functions/v1/" + FN_TOKO + "/" + rute, { method: "POST", headers: { "Content-Type": "application/json", apikey: SB_KUNCI, ...(ss ? { Authorization: "Bearer " + ss.access_token } : {}) }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || "Terjadi gangguan, coba lagi.");
  return j;
};
const klien = () => { if (!sb) throw new Error("Database tidak bisa dihubungi. Cek koneksi lalu muat ulang."); return sb; };
const PESAN = { "Invalid login credentials": "Email atau password salah.", "Email not confirmed": "Email belum dikonfirmasi. Cek kotak masuk kamu.", "User already registered": "Email sudah terdaftar." };
const cek = ({ data, error }) => { if (error) { if (error.code === "23505" && /username/i.test((error.message || "") + " " + (error.details || "") + " " + (error.hint || ""))) throw new Error("Username sudah dipakai di AL-STORE atau ALXITTER. Gunakan username lain."); throw new Error(PESAN[error.message] || error.message); } return data; };
const rpc = async (nama, arg) => cek(await klien().rpc(nama, arg));
const emailSaya = async () => (await klien().auth.getSession()).data.session?.user.email;
const balik = () => location.origin + location.pathname;
const tanggal = t => t ? new Date(t).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }) : "";
window.DB = {
  masukAdmin: async ({ email, password }) => {
    cek(await klien().auth.signInWithPassword({ email, password }));
    const p = await klien().from("profiles").select("is_admin").eq("id", (await klien().auth.getSession()).data.session?.user.id).single();
    if (p.error || p.data?.is_admin !== true) {
      await klien().auth.signOut();
      throw new Error("Akun ini bukan admin.");
    }
  },
  maintenance: async () => {
    const d = cek(await klien().from("site_maintenance").select("enabled,message").eq("app", APP).maybeSingle());
    return d || { enabled: false, message: "" };
  },
  // --- akun ---
  sesi: async () => {
    if (!sb) return null;
    const s = cek(await sb.auth.getSession()).session;
    if (!s) return null;
    const p = cek(await sb.from("profiles").select("*").eq("id", s.user.id).single());
    const o = cek(await sb.from("orders").select("total").eq("user_id", s.user.id).eq("status", "lunas"));
    return { username: p.username, email: s.user.email, uid: p.uid, foto: p.foto_url || "", latar: p.latar_url || "", hp: p.hp, promosi_whatsapp: !!p.promosi_whatsapp, sejak: p.created_at, saldo: p.saldo_alstore, publicId: p.alstore_user_id, alstorePublicId: p.alstore_user_id, alxitterPublicId: p.alxitter_user_id, admin: p.is_admin,
      pesanan: o.length, belanja: o.reduce((a, x) => a + x.total, 0), komisi: 0 };
  },
  masuk: async ({ login, password }) => {
    if (!login.includes("@")) throw new Error("Masuk memakai email, ya.");
    cek(await klien().auth.signInWithPassword({ email: login, password }));
  },
  daftar: async ({ username, email, password }) => {
    if (!/^[A-Za-z0-9_]{3,18}$/.test(username)) throw new Error("Username 3-18 karakter: huruf, angka, atau _.");
    if (!await rpc("username_tersedia", { p_nama: username })) throw new Error("Username sudah dipakai.");
    const d = cek(await klien().auth.signUp({ email, password, options: { data: { username }, emailRedirectTo: balik() } }));
    if (!d.session) {
      const l = await klien().auth.signInWithPassword({ email, password });
      if (l.error) throw new Error("Akun sudah dibuat. Silakan masuk dengan email dan password tadi.");
    }
  },
  masukGoogle: async () => { cek(await klien().auth.signInWithOAuth({ provider: "google", options: { redirectTo: balik() } })); },
  keluar: async () => { if (sb) cek(await sb.auth.signOut()); },
  lupaSandi: async email => {
    if (!email.includes("@")) throw new Error("Masukkan email yang valid.");
    cek(await klien().auth.resetPasswordForEmail(email, { redirectTo: balik() }));
  },
  verifikasiPemulihan: async ({ email, token }) => {
    cek(await klien().auth.verifyOtp({ email, token, type: "recovery" }));
  },
  simpanSandiPemulihan: async password => {
    if (password.length < 6) throw new Error("Password baru minimal 6 karakter.");
    cek(await klien().auth.updateUser({ password }));
  },
  gantiSandi: async ({ lama, baru }) => {
    if (baru.length < 6) throw new Error("Password baru minimal 6 karakter.");
    cek(await klien().auth.signInWithPassword({ email: await emailSaya(), password: lama }));
    cek(await klien().auth.updateUser({ password: baru }));
  },
  simpanProfil: async ({ username, hp, promosi_whatsapp }) => {
    const id = (await klien().auth.getSession()).data.session?.user.id;
    if (!id) throw new Error("Sesi login habis. Silakan masuk lagi.");
    if (!/^[A-Za-z0-9_]{3,18}$/.test(username)) throw new Error("Nama profil 3–18 karakter: huruf, angka, atau _.");
    const saatIni = SESI?.username || "";
    if (username.toLowerCase() !== saatIni.toLowerCase() && !await rpc("username_tersedia", { p_nama: username })) {
      throw new Error("Nama profil sudah dipakai.");
    }
    const nomor = String(hp || "").replace(/[\s()-]/g, "");
    if (nomor && !/^\+?[0-9]{8,15}$/.test(nomor)) throw new Error("Nomor WhatsApp tidak valid. Gunakan kode negara, contoh +628123456789.");
    cek(await klien().from("profiles").update({ username, hp: nomor || null, promosi_whatsapp: !!promosi_whatsapp }).eq("id", id).select("id").single());
  },
  // jenis: "foto" atau "latar". blob null = hapus gambar.
  simpanGambarProfil: async (jenis, blob) => {
    const id = (await klien().auth.getSession()).data.session?.user.id;
    if (!id) throw new Error("Masuk ke akun dulu.");
    const gudang = klien().storage.from("profil");
    const lama = cek(await gudang.list(id)).filter(f => f.name.startsWith(jenis + "-")).map(f => id + "/" + f.name);
    let url = null;
    if (blob) {
      const tipe = blob.type;
      const ext = { "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov" }[tipe] || "jpg";
      const path = id + "/" + jenis + "-" + Date.now() + "." + ext;
      cek(await gudang.upload(path, blob, { contentType: tipe, cacheControl: "31536000" }));
      url = gudang.getPublicUrl(path).data.publicUrl;
    }
    cek(await klien().from("profiles").update({ [jenis + "_url"]: url }).eq("id", id).select("id").single());
    if (lama.length) await gudang.remove(lama);
  },
  kontakPromosi: async () => cek(await klien().from("profiles").select("username,hp").eq("promosi_whatsapp", true).not("hp", "is", null).order("username")),
  // --- Authenticator TOTP / MFA (berlaku untuk akun Supabase yang sama di kedua website) ---
  mfaStatus: async () => {
    const d = cek(await klien().auth.mfa.listFactors());
    return (d.totp || []).filter(x => x.factor_type === "totp");
  },
  mfaMulai: async (nama) => cek(await klien().auth.mfa.enroll({ factorType: "totp", friendlyName: nama || "Authenticator AL Store" })),
  mfaChallenge: async (factorId) => cek(await klien().auth.mfa.challenge({ factorId })),
  mfaVerifikasi: async ({ factorId, challengeId, code }) => cek(await klien().auth.mfa.verify({ factorId, challengeId, code: String(code).replace(/\s/g, "") })),
  mfaLoginCheck: async () => {
    const assurance = cek(await klien().auth.mfa.getAuthenticatorAssuranceLevel());
    if (assurance.currentLevel === "aal2" || assurance.nextLevel !== "aal2") return null;
    const factors = await DB.mfaStatus();
    const verified = factors.find(x => x.status === "verified");
    if (!verified) throw new Error("Akun memiliki MFA yang belum siap. Hubungi admin untuk memulihkan akses.");
    return { factorId: verified.id, friendlyName: verified.friendly_name };
  },
  mfaHapus: async (factorId) => cek(await klien().auth.mfa.unenroll({ factorId })),
  // --- produk & pesanan ---
  produk: async () => {
    if (!sb) klien();
    const d = cek(await sb.from("products").select("kategori,nama,harga,warna,image,product_packages(label,harga,urutan,stok)").eq("aktif", true).order("urutan").order("id"));
    return d.map(p => ({ ...p, nominal: p.product_packages.sort((a, b) => a.urutan - b.urutan || a.harga - b.harga).map(x => [x.label, x.harga, x.stok]) }));
  },
  hargaMember: async () => Object.fromEntries(cek(await klien().from("member_prices").select("kunci,harga")).map(x => [x.kunci, x.harga])),
  diskonReseller: async () => +(await rpc("reseller_saya")) || 0,
  cekPromo: kode => rpc("cek_promo", { p_kode: kode }),
  buatPesanan: ({ produk, paket, jumlah, promo, cara }) => fn("buat", { produk, paket, jumlah, promo, cara }),
  cekPesanan: (id, token) => fn("cek", { id, token }),
  buatIsiSaldo: nominal => fn("isi", { nominal }),
  buatIsiBinance: usd => rpc("buat_isi_binance", { p_usd: usd, p_app: APP }),
  verifikasiBinance: ({ txid, usd }) => fn("binance-verify", { txid, usd }),
  transferirSaldo: ({ recipient_public_id, amount, target_app }) => rpc("transfer_wallet_by_public_id", { p_recipient_public_id: recipient_public_id, p_amount: amount, p_source_app: APP, p_target_app: target_app }),
  riwayatTransfer: async () => {
    const id = (await klien().auth.getSession()).data.session?.user.id;
    if (!id) return [];
    return cek(await klien().from("wallet_transfers").select("id,sender_id,recipient_id,source_app,target_app,amount,created_at").or("sender_id.eq." + id + ",recipient_id.eq." + id).order("created_at", { ascending: false }).limit(20)).map(x => ({ ...x, is_sender: x.sender_id === id }));
  },
  riwayatIsiSaldo: async () => {
    const id = (await klien().auth.getSession()).data.session?.user.id;
    if (!id) return [];
    return cek(await klien().from("topups").select("id,nominal,status,created_at,expires_at,token,qris_image,bayar_total,metode,usd").eq("app", APP).eq("user_id", id).order("created_at", { ascending: false }).limit(20));
  },
  // --- halaman member ---
  kodeSaya: async () => cek(await klien().from("user_keys").select("produk,kode,status,created_at").order("id", { ascending: false }))
    .map(x => ({ ...x, tanggal: tanggal(x.created_at) })),
  riwayatPesananSaya: async () => cek(await klien().from("orders")
    .select("id,produk,paket,jumlah,total,cara,status,catatan,created_at,paid_at,expires_at,token,qris_image,bayar_total")
    .eq("app", APP).order("created_at", { ascending: false }))
    .map(x => ({ ...x, tanggal: tanggal(x.created_at) })),
  tukarKode: kode => rpc("tukar_kode", { p_kode: kode, p_app: APP }),
  leaderboard: periode => rpc("leaderboard", { p_periode: periode }),
  leaderboardBackgrounds: async usernames => {
    const names = [...new Set((usernames || []).filter(Boolean))];
    if (!names.length) return {};
    const rows = cek(await klien().from("profiles").select("username,latar_url").in("username", names));
    return Object.fromEntries(rows.map(x => [x.username, x.latar_url || ""]));
  },
  hadiah: async () => cek(await klien().from("prizes").select("*")).reduce((o, x) => { (o[x.periode] = o[x.periode] || {})[x.juara] = x.hadiah; return o; }, {}),
  // --- preferensi latar belakang pribadi per akun ---
  latarBelakangSaya: async () => {
    const id = (await klien().auth.getSession()).data.session?.user.id;
    if (!id) return null;
    const d = cek(await klien().from("user_product_background_settings").select("mode,video_category").eq("user_id", id).maybeSingle());
    return d || { mode: "photo", video_category: "donghua" };
  },
  simpanLatarBelakangSaya: async ({ mode, video_category }) => {
    const id = (await klien().auth.getSession()).data.session?.user.id;
    if (!id) throw new Error("Masuk ke akun untuk menyimpan pilihan latar belakang.");
    cek(await klien().from("user_product_background_settings").upsert({ user_id: id, mode, video_category, updated_at: new Date().toISOString() }, { onConflict: "user_id" }));
  },
  // --- admin (dibatasi oleh RLS di server) ---
  simpanHargaMember: harga => rpc("simpan_harga_member", { p_harga: harga }),
  daftarPromo: async () => cek(await klien().from("promos").select("*").order("created_at", { ascending: false })),
  buatPromo: async p => cek(await klien().from("promos").insert({ ...p, sampai: p.sampai || null })),
  hapusPromo: async kode => cek(await klien().from("promos").delete().eq("kode", kode)),
  daftarTukar: async () => cek(await klien().from("redeem_codes").select("*,profiles(username)").eq("app", APP).order("created_at"))
    .map(x => ({ ...x, dipakai: x.profiles?.username || (x.waktu ? "akun terhapus" : ""), waktu: tanggal(x.waktu) })),
  buatTukar: async o => cek(await klien().from("redeem_codes").insert({ ...o, app: APP, sampai: o.sampai || null })),
  hapusTukar: async kode => cek(await klien().from("redeem_codes").delete().eq("app", APP).eq("kode", kode)),
  daftarBroadcast: async () => cek(await klien().from("broadcasts").select("id,app,category,title,message,media_url,link_url,status,created_at,published_at").in("app", [APP, "ALL"]).eq("status", "published").order("created_at", { ascending: false }).limit(50)),
  daftarBroadcastAdmin: async () => cek(await klien().from("broadcasts").select("id,app,category,title,message,media_url,link_url,status,created_at,published_at").order("created_at", { ascending: false }).limit(100)),
  buatBroadcast: async ({ app, category = "informasi", title, message, media_url, link_url }) => {
    const id = (await klien().auth.getSession()).data.session?.user.id;
    if (!id) throw new Error("Sesi admin tidak ditemukan. Silakan masuk ulang.");
    return cek(await klien().from("broadcasts").insert({ app, category, title: title.trim(), message: message.trim(), media_url: media_url || null, link_url: link_url || null, status: "published", created_by: id, published_at: new Date().toISOString() }).select("id").single());
  },
  hapusBroadcast: async id => cek(await klien().from("broadcasts").delete().eq("id", id)),
  simpanHadiah: hadiah => rpc("simpan_hadiah", { p_hadiah: hadiah })
};
// Pemulihan password memakai OTP yang diverifikasi melalui verifyOtp({ type: "recovery" }).

const KATEGORI = ["SEMUA","NON ROOT","PROXY","IOS","ROOT","PC"];
// Diisi dari DB.produk(): ["KATEGORI", "Nama produk", harga_mulai, warna_0_360]
const PRODUK = [
];
