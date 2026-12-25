(() => {
  'use strict';
  const KEY = 'alstore-language';
  const dict = {
    'Selamat datang di':'Welcome to','proses otomatis':'automated processing','langsung gas!':'let’s get started!',
    'Masuk / Daftar':'Sign in / Register','Masuk':'Sign in','Daftar':'Register','Keluar':'Sign out',
    'MENU':'MENU','Tutup menu':'Close menu','Riwayat Broadcast':'Broadcast History','Riwayat Broadcast belum tersedia.':'Broadcast history is not available yet.',
    'Pasang Aplikasi':'Install App','Pasang Aplikasi belum tersedia.':'App installation is not available yet.','Leaderboard':'Leaderboard',
    'Kenapa pilih kami':'Why choose us','KENAPA PILIH KAMI':'WHY CHOOSE US','Dibangun untuk Kecepatan &':'Built for Speed &',
    'Ketenanganmu':'Your Peace of Mind','Proses Kilat Otomatis':'Fast Automated Processing','Sistem bekerja 24/7.':'Our system runs 24/7.',
    'Begitu pembayaran terkonfirmasi, produk langsung dikirim ke WhatsApp kamu.':'Once your payment is confirmed, your product is sent directly to your WhatsApp.',
    'Garansi Penuh':'Full Warranty','Setiap produk bergaransi.':'Every product comes with a warranty.',
    'Kendala? Kami ganti atau refund — tanpa drama, tanpa potongan.':'Having an issue? We’ll replace it or issue a full refund.',
    'Semua Pembayaran':'Multiple Payment Methods','QRIS, e-wallet, hingga transfer bank — deteksi otomatis.':'QRIS, e-wallets, and bank transfers — automatically detected.',
    'Support 24/7':'24/7 Support','Tim support aktif nonstop. Balas cepat, sabar, sampai masalah beres.':'Our support team is available around the clock and ready to help.',
    'Harga Terbaik':'Best Prices','Harga bersahabat dengan kualitas premium. Sering ada promo diskon.':'Great prices with premium quality. Enjoy frequent discounts.',
    'PRODUK UNGGULAN':'FEATURED PRODUCTS','Paling Sering Diburu':'Most Popular','Lihat Semua':'View All',
    'CARA ORDER':'HOW TO ORDER','3 Langkah, Beres.':'Done in 3 Easy Steps.','Pilih Produk':'Choose a Product',
    'Buka katalog, pilih produk favoritmu dan varian yang diinginkan.':'Browse the catalog and choose your preferred product and variant.',
    'Bayar via QRIS':'Pay with QRIS','Scan QRIS pakai e-wallet atau m-banking kesayangan kamu.':'Scan the QR code using your e-wallet or mobile banking app.',
    'Produk Terkirim':'Product Delivered','Detail produk dikirim otomatis. Simpan ID order untuk garansi.':'Your product details are delivered automatically. Keep your order ID for warranty claims.',
    'FAQ':'FAQ','Pertanyaan yang Sering Ditanya':'Frequently Asked Questions','Berapa lama pesanan diproses?':'How long does order processing take?',
    'Umumnya beberapa menit setelah pembayaran terkonfirmasi.':'Usually within a few minutes after payment confirmation.',
    'Metode pembayaran apa saja yang didukung?':'Which payment methods are supported?','QRIS, e-wallet, dan transfer bank.':'QRIS, e-wallets, and bank transfers.',
    'Apakah produk bergaransi?':'Do products come with a warranty?','Ya. Kalau ada kendala, produk diganti atau dana dikembalikan.':'Yes. If there is an issue, the product will be replaced or refunded.',
    'Bagaimana cara melacak pesanan saya?':'How can I track my order?','Kirim ID order ke admin lewat WhatsApp.':'Send your order ID to our admin via WhatsApp.',
    'Kalau ada masalah, harus hubungi siapa?':'Who should I contact if there is a problem?','Klik tombol WhatsApp di kanan bawah.':'Tap the WhatsApp button at the bottom right.',
    'Siap':'Ready to','Gas Order?':'Place Your Order?','Pilih produkmu dan pesan sekarang.':'Choose your product and order now.',
    'Jelajahi Produk':'Browse Products','Cara Order':'How to Order','PEMBAYARAN':'PAYMENTS',
    'Katalog':'Catalog','Produk':'Products','Cari produk...':'Search products...','Produk tidak ditemukan.':'No products found.',
    'Kembali':'Back','Pilih nominal':'Choose an option','Jumlah item':'Quantity','Maksimal 10 per transaksi':'Up to 10 items per order',
    'Metode pembayaran':'Payment method','Saldo':'Balance','Saldo kamu:':'Your balance:','Kode promo':'Promo code',
    'Punya kode promo?':'Have a promo code?','Pakai':'Apply','Beli Sekarang':'Buy Now',
    'Dengan membeli, kamu menyetujui':'By purchasing, you agree to the','Syarat & Ketentuan':'Terms & Conditions',
    'Kebijakan Garansi':'Warranty Policy','Ada pertanyaan? Cek':'Have questions? See','FAQ.':'FAQ.',
    'Masuk untuk lanjut belanja':'Sign in to continue shopping','Password':'Password','Lupa Password?':'Forgot Password?',
    'Masukkan password':'Enter your password','Tampilkan password':'Show password','Lanjutkan dengan Google':'Continue with Google',
    'atau':'or','KIRIM KODE OTP':'SEND OTP CODE','VERIFIKASI KODE':'VERIFY CODE','SIMPAN PASSWORD BARU':'SAVE NEW PASSWORD',
    'Kode Saya':'My Codes','Key lisensi dan kode dari pembelianmu tersimpan di sini.':'Your license keys and purchase codes are saved here.',
    'My Key':'My Keys','Riwayat':'History','Tukar Kode':'Redeem Code','Punya kode dari admin? Masukkan di sini.':'Have a code from the admin? Enter it here.',
    'Masukkan kode':'Enter code','Tukar':'Redeem','Wallet':'Wallet','Profile':'Profile','Home':'Home',
    'Pesanan':'Orders','Semua pesanan produk yang pernah kamu buat.':'All product orders you have placed.',
    'Transaksi':'Transactions','Isi saldo dan pembayaran pesanan.':'Wallet top-ups and order payments.',
    'Bayar dengan QRIS':'Pay with QRIS','ID TRX':'Transaction ID','Salin':'Copy','Sisa waktu':'Time remaining',
    'Gambar QRIS toko belum dipasang.':'The store QRIS image has not been configured.','Waktu habis. Jangan bayar QR ini.':'Time expired. Do not pay this QR code.',
    'Buat transaksi baru':'Create a new transaction','Scan kode QR ini':'Scan this QR code','Tunggu di halaman ini.':'Stay on this page.',
    'Key muncul otomatis setelah pembayaran terdeteksi.':'Your key will appear automatically once payment is detected.',
    'Selesai':'Done','Isi saldo lewat Binance':'Top up balance via Binance','Waktu habis. Jangan transfer lagi.':'Time expired. Do not send another transfer.',
    'Sudah transfer? Tempel ID transaksi dari Binance':'Already transferred? Paste your Binance transaction ID',
    'ID transaksi Binance':'Binance transaction ID','Verifikasi pembayaran':'Verify Payment',
    'Ada kendala? Hubungi admin':'Having trouble? Contact support','Buka WhatsApp':'Open WhatsApp','Tutup':'Close',
    'Belum tersedia.':'Not available yet.','Beranda':'Home','Katalog Produk':'Product Catalog','Daftar Produk Lengkap':'Full Product List',
    'Bantuan':'Help','TOKO':'STORE','BANTUAN':'HELP','Online 24 Jam':'Online 24/7',
    'Top up game, voucher, dan produk digital dengan proses otomatis 24/7.':'Game top-ups, vouchers, and digital products with automated 24/7 processing.',
    'Top up game, voucher, dan berbagai produk digital premium dengan harga terjangkau dan proses otomatis 24/7.':'Affordable game top-ups, vouchers, and premium digital products with automated 24/7 processing.',
    'Pilih produk lalu bayar lewat QRIS.':'Choose a product and pay with QRIS.',
    'Berhasil':'Successful','Gagal':'Failed','Menunggu Pembayaran':'Awaiting Payment','Dibatalkan':'Cancelled',
    'Nama':'Name','Email':'Email','Nomor WhatsApp':'WhatsApp Number','Simpan':'Save','Edit':'Edit',
    'Isi Saldo':'Top Up Balance','Riwayat Transaksi':'Transaction History','Jumlah':'Amount','Total':'Total',
    'Status':'Status','Tanggal':'Date','Detail':'Details','Keterangan':'Description',
    'Hubungi admin':'Contact support','Kebijakan Privasi':'Privacy Policy','Cara melacak pesanan':'How to track an order',
    'Pilih produk favoritmu':'Choose your favorite product','Pembayaran berhasil':'Payment successful',
    'Pembayaran gagal':'Payment failed','Pembayaran kedaluwarsa':'Payment expired'
  };
  const pairs = Object.entries(dict).sort((a,b)=>b[0].length-a[0].length);
  const exact = new Map(pairs);
  const skipTags = new Set(['SCRIPT','STYLE','NOSCRIPT','TEXTAREA','CODE','PRE']);
  let language = localStorage.getItem(KEY) === 'en' ? 'en' : 'id';
  const original = new WeakMap();
  function translateText(node) {
    if (!node || !node.nodeValue || !node.nodeValue.trim()) return;
    if (!original.has(node)) original.set(node, node.nodeValue);
    const source = original.get(node);
    if (language === 'id') { if (node.nodeValue !== source) node.nodeValue = source; return; }
    const trimmed = source.trim();
    let out = exact.get(trimmed);
    if (!out) {
      out = source;
      for (const [id,en] of pairs) {
        if (out.includes(id)) out = out.split(id).join(en);
      }
    }
    if (out !== node.nodeValue) node.nodeValue = out;
  }
  const attrNames = ['placeholder','title','aria-label'];
  function translateElement(el) {
    if (!el || el.nodeType !== 1 || skipTags.has(el.tagName)) return;
    for (const attr of attrNames) {
      if (!el.hasAttribute(attr)) continue;
      const key = 'data-i18n-original-' + attr;
      if (!el.hasAttribute(key)) el.setAttribute(key, el.getAttribute(attr));
      const source = el.getAttribute(key);
      if (language === 'id') el.setAttribute(attr, source);
      else {
        let out = exact.get(source) || source;
        for (const [id,en] of pairs) if (out.includes(id)) out = out.split(id).join(en);
        el.setAttribute(attr,out);
      }
    }
    for (const child of el.childNodes) {
      if (child.nodeType === 3) translateText(child);
      else if (child.nodeType === 1) translateElement(child);
    }
  }
  function apply() {
    document.documentElement.lang = language === 'en' ? 'en' : 'id';
    translateElement(document.body);
    const button = document.getElementById('language-toggle');
    if (button) {
      button.textContent = language === 'en' ? '🇬🇧 English' : '🇮🇩 Indonesia';
      button.setAttribute('aria-label', language === 'en' ? 'Switch to Indonesian' : 'Switch to English');
      button.setAttribute('aria-pressed', language === 'en' ? 'true' : 'false');
    }
  }
  function addControl() {
    if (document.getElementById('language-toggle')) return;
    const headerWrap = document.querySelector('header .wrap');
    if (!headerWrap) return;
    const btn = document.createElement('button');
    btn.id = 'language-toggle';
    btn.type = 'button';
    btn.className = 'language-toggle';
    btn.addEventListener('click', () => {
      language = language === 'id' ? 'en' : 'id';
      localStorage.setItem(KEY, language);
      apply();
    });
    const burger = document.getElementById('burger');
    if (burger) headerWrap.insertBefore(btn, burger); else headerWrap.appendChild(btn);
    apply();
  }
  const style = document.createElement('style');
  style.textContent = '.language-toggle{border:1px solid var(--line,#d3d9e8);background:var(--card,#fff);color:var(--text,inherit);border-radius:999px;padding:8px 11px;font:700 12px Inter,system-ui;white-space:nowrap;cursor:pointer;min-height:36px}.language-toggle:focus-visible{outline:2px solid var(--a,#6b5cff);outline-offset:2px}@media(max-width:360px){.language-toggle{padding:7px 8px;font-size:11px}}';
  document.head.appendChild(style);
  addControl();
  apply();
  new MutationObserver(records => {
    for (const record of records) {
      if (record.type === 'childList') {
        for (const node of record.addedNodes) {
          if (node.nodeType === 3) translateText(node);
          else if (node.nodeType === 1) translateElement(node);
        }
      } else if (record.type === 'characterData') translateText(record.target);
    }
    addControl();
  }).observe(document.body,{subtree:true,childList:true,characterData:true});
})();