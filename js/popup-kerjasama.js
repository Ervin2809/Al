/* Pop up kerja sama AlSTORE x ALXITTER. Shadow DOM: tidak diubah brand-domain.js dan CSS situs. */
(() => {
  if (window.bukaPopupKerjasama) return;
  const PROMO = { teks: '', sampai: '2027-01-07T23:59:59+07:00' }; // isi teks untuk memunculkan promo
  const AL = 'https://al-store.biz.id', AX = 'https://alxitter.web.id';
  const la = `<img alt="" src="${AL}/assets/logo-ikon.webp">`, lx = `<img alt="" src="${AX}/assets/logo-ikon.webp">`;
  const host = document.createElement('div');
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>
*{box-sizing:border-box;margin:0;padding:0}
.axp{position:fixed;inset:0;z-index:999999;display:none;overflow:auto;padding:10px;background:radial-gradient(circle at 50% 40%,rgba(76,29,149,.55),rgba(3,1,8,.95) 65%);font-family:system-ui,sans-serif;line-height:1.4;color:#fff;text-align:center}
.on{display:flex}
canvas{position:fixed;inset:0;width:100%;height:100%;pointer-events:none}
.fx{z-index:2}
.frame{position:relative;z-index:1;width:100%;max-width:390px;margin:auto;padding:1px;border-radius:28px;overflow:hidden;background:rgba(168,85,247,.55);box-shadow:0 0 70px rgba(147,51,234,.5)}
.frame:before{content:"";position:absolute;left:50%;top:50%;width:170%;aspect-ratio:1;background:conic-gradient(transparent 0 18%,#a855f7 28%,#f0abfc 33%,transparent 44% 68%,#22f54a 80%,transparent 92%);translate:-50% -50%;animation:putar 4s linear infinite}
.box{position:relative;padding:16px 16px 10px;border-radius:27px;background:radial-gradient(circle at 50% 0,#2e1065,#10071f 48%,#090412)}
.kilap{position:absolute;inset:0;overflow:hidden;border-radius:inherit;pointer-events:none}
.kilap:before{content:"";position:absolute;top:0;bottom:0;left:-60%;width:30%;background:linear-gradient(90deg,transparent,rgba(233,213,255,.14),transparent);transform:skewX(-18deg);animation:sapu 4.5s infinite}
.x{position:absolute;top:12px;right:12px;z-index:3;width:32px;height:32px;border:1px solid #ffffff22;border-radius:50%;background:#ffffff10;color:#fff;font-size:19px;cursor:pointer}
.tag{display:inline-block;padding:6px 14px;border:1px solid #d8b4fe55;border-radius:99px;background:#a855f724;font-size:10.5px;font-weight:700;letter-spacing:2px}
.duo{display:flex;align-items:center;margin:18px 0 12px}
.toko{position:relative;width:80px;flex:none}
.orb{width:62px;height:62px;margin:0 auto 7px;border-radius:19px;background:#000;border:1px solid #d8b4fe;box-shadow:0 0 26px #9333ea99}
.orb.g{border-color:#22f54a;box-shadow:0 0 26px #22f54a88}
img{width:100%;height:100%;object-fit:cover;border-radius:inherit;display:block}
.toko b{font-size:12px;padding:3px 9px;border-radius:99px;background:#a855f733}
.toko .g+b{background:#22f54a24;color:#86ff9d}
.alir{position:relative;flex:1;height:40px;margin:0 6px 22px}
.alir svg{width:100%;height:40px;overflow:visible;fill:none;stroke:#f5e8ff;stroke-width:2;filter:drop-shadow(0 0 5px #a855f7) drop-shadow(0 0 9px #22f54a)}
.alir span{position:absolute;top:10px;width:19px;height:19px;border-radius:50%;background:#fbbf24;color:#713f12;font-size:9px;font-weight:900;line-height:19px;animation:jalan 2s linear infinite}
.alir span+span{animation-direction:reverse;animation-delay:-1s}
h2{font-size:22px;font-weight:900;line-height:1.2;color:#fff;font-family:inherit}
.sub{margin:6px 0 12px;font-size:12.5px;color:#c4b5da}
.item{display:flex;align-items:center;gap:13px;margin-bottom:8px;padding:8px 10px;border-radius:16px;border:1px solid #a855f755;background:#170c2a;text-align:left}
.item b{display:block;font-size:14px}
.item small{display:block;font-size:12px;color:#b3a4cc}
.gbr{position:relative;flex:none;width:76px;height:50px;border-radius:12px;background:radial-gradient(circle,#3b1178,#0b0614);overflow:hidden}
.gbr i{position:absolute;top:12px;left:5px;width:26px;height:26px;border-radius:8px}
.gbr i+i{left:auto;right:5px}
.gbr u{position:absolute;left:8px;top:16px;width:19px;height:19px;border-radius:50%;background:#fbbf24;color:#713f12;font:900 9px/19px system-ui;text-align:center;text-decoration:none;animation:lempar 1.8s ease-in-out infinite}
.gbr em{position:absolute;left:12px;top:8px;width:50px;height:33px;border-radius:7px;background:linear-gradient(135deg,#c084fc,#6d28d9 55%,#a21caf);animation:goyang 3s ease-in-out infinite}
.gbr em:before{content:"";position:absolute;left:0;right:0;top:6px;height:6px;background:#0007}
.gbr .cek{left:50px;top:25px;background:#4ade80;animation:cek 3s infinite}
.promo{margin-top:8px;padding:8px;border-radius:16px;border:1px dashed #c084fc;font-size:13px}
.promo div{display:flex;justify-content:center;gap:7px;margin-top:6px}
.promo span{width:56px;border-radius:10px;background:#000;font-size:10px}
.promo i{display:block;font:800 17px system-ui}
.links{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin-top:10px}
.links a{padding:9px 6px;border-radius:14px;color:#fff;font-size:13px;font-weight:800;text-decoration:none;background:linear-gradient(100deg,#6d28d9,#a855f7)}
.links a+a{background:linear-gradient(100deg,#15a82f,#39f45a);color:#031a07}
.links small{display:block;font-size:10px;font-weight:500}
.nanti{margin-top:6px;border:0;background:none;color:#8f81a8;font-size:12px;text-decoration:underline;cursor:pointer}
[hidden]{display:none!important}
.intro{position:fixed;inset:0;z-index:4;display:none;overflow:hidden;cursor:pointer}
.tabrak .intro,.rakit .intro{display:block}
.tabrak .frame{display:none}
.rakit .frame{visibility:hidden}
.rakit .intro{pointer-events:none}
.rakit .intro>:not(.bola){display:none}
.intro>*{position:absolute;left:50%;top:42%}
.bola{width:96px;height:96px;margin:-48px 0 0 -48px;border-radius:28px;background:#000;box-shadow:0 0 50px #9333ea;animation:kiri 1.5s cubic-bezier(.7,0,.3,1) both}
.bola+.bola{box-shadow:0 0 50px #16e03c;animation-name:kanan}
.kilat{width:40px;height:40px;margin:-20px 0 0 -20px;border-radius:50%;background:#fff;box-shadow:0 0 60px 30px #e9d5ff;opacity:0;animation:kilat .8s 1.05s ease-out both}
.ombak{width:100px;height:100px;margin:-50px 0 0 -50px;border-radius:50%;border:3px solid #d8b4fe;opacity:0;animation:ombak .9s 1.1s ease-out both}
.ombak+.ombak{animation-delay:1.3s;border-color:#4ade80}
.intro p{left:0;right:0;top:58%;font-size:22px;font-weight:900;letter-spacing:6px;animation:naik .5s 1.2s both}
.lahir .frame{animation:nyala .7s ease-out both}
@keyframes putar{to{rotate:360deg}}
@keyframes sapu{55%,100%{left:140%}}
@keyframes jalan{from{left:0;opacity:0}15%,85%{opacity:1}to{left:calc(100% - 19px);opacity:0}}
@keyframes lempar{0%{transform:none;opacity:0}15%,85%{opacity:1}50%{transform:translate(20px,-14px) rotate(180deg)}100%{transform:translate(42px,0) rotate(360deg);opacity:0}}
@keyframes goyang{50%{transform:rotate(-8deg) translateY(-3px)}}
@keyframes cek{0%,30%,100%{transform:scale(0)}45%{transform:scale(1.35)}55%,90%{transform:scale(1)}}
@keyframes kiri{0%{transform:translateX(-60vw) rotate(-200deg)}75%{transform:translateX(-24px)}100%{transform:translateX(-58px) scale(1.08)}}
@keyframes kanan{0%{transform:translateX(60vw) rotate(200deg)}75%{transform:translateX(24px)}100%{transform:translateX(58px) scale(1.08)}}
@keyframes kilat{15%{opacity:1;transform:scale(2.5)}100%{opacity:0;transform:scale(5)}}
@keyframes ombak{10%{opacity:1}100%{opacity:0;transform:scale(5)}}
@keyframes naik{from{opacity:0;transform:translateY(14px)}}
@keyframes nyala{from{filter:brightness(3.5) saturate(.4);transform:scale(1.02)}}
@media (prefers-reduced-motion:reduce){*,*:before{animation:none!important}}
</style>
<div class="axp" role="dialog" aria-modal="true" aria-label="Kerja sama AlSTORE dan ALXITTER">
<div class="intro"><i class="ombak"></i><i class="ombak"></i><div class="bola">${la}</div><div class="bola">${lx}</div><i class="kilat"></i><p>BERGABUNG</p></div>
<canvas class="bintang"></canvas><canvas class="fx"></canvas>
<div class="frame"><div class="box"><div class="kilap"></div><button class="x" type="button" aria-label="Tutup">&times;</button><div style="position:relative">
<div class="tag">KERJA SAMA RESMI</div>
<div class="duo"><div class="toko"><div class="orb">${la}</div><b>AlSTORE</b></div>
<div class="alir"><svg viewBox="0 0 100 40" preserveAspectRatio="none"><path vector-effect="non-scaling-stroke"/></svg><span>Rp</span><span>Rp</span></div>
<div class="toko"><div class="orb g">${lx}</div><b>ALXITTER</b></div></div>
<h2>Dua Toko,<br>Sekarang Satu Jalan</h2>
<p class="sub">AlSTORE dan ALXITTER resmi bekerja sama. Urus saldo dan belanja jadi lebih gampang.</p>
<div class="item"><div class="gbr"><i>${la}</i><i>${lx}</i><u>Rp</u></div><div><b>Kirim Saldo</b><small>Kirim saldo antara AlSTORE dan ALXITTER.</small></div></div>
<div class="item"><div class="gbr"><em></em><u class="cek">&#10003;</u></div><div><b>Satu Pembayaran</b><small>Dua toko pakai satu sistem pembayaran.</small></div></div>
<div class="promo" hidden><b></b><div><span><i></i>hari</span><span><i></i>jam</span><span><i></i>menit</span><span><i></i>detik</span></div></div>
<div class="links"><a href="${AL}">Buka AlSTORE<small>al-store.biz.id</small></a><a href="${AX}">Buka ALXITTER<small>alxitter.web.id</small></a></div>
<button class="nanti" type="button">Jangan tampilkan lagi hari ini</button>
</div></div></div></div>`;
  document.body.appendChild(host);

  const $ = s => root.querySelector(s), $$ = s => [...root.querySelectorAll(s)];
  const pop = $('.axp'), frame = $('.frame'), fx = $('.fx'), sky = $('.bintang');
  const tenang = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const KEY = 'axp_tutup', today = new Date().toDateString();
  let tunggu = 0, jalan = 0, putar = 0, laju = 1, terbang = [];

  const petir = $('.alir path');
  const sambar = () => {
    let d = 'M0 20';
    for (let x = 10; x < 100; x += 10) d += ` L${x} ${(12 + Math.random() * 16).toFixed(1)}`;
    petir.setAttribute('d', d + ' L100 20');
  };

  const promo = $('.promo');
  promo.querySelector('b').textContent = PROMO.teks;
  const hitung = () => {
    const d = Math.floor((new Date(PROMO.sampai) - Date.now()) / 1000);
    promo.hidden = !PROMO.teks || !(d > 0);
    [d / 86400, d / 3600 % 24, d / 60 % 60, d % 60].forEach((v, i) => promo.querySelectorAll('i')[i].textContent = String(Math.floor(v)).padStart(2, '0'));
  };

  const bintang = Array.from({ length: 130 }, () => ({ a: Math.random() * 6.283, r: Math.random() }));
  function langit() {
    const c = sky.getContext('2d'), w = innerWidth, h = innerHeight, R = Math.hypot(w, h) / 2;
    if (sky.width !== w || sky.height !== h) { sky.width = w; sky.height = h; }
    c.clearRect(0, 0, w, h);
    laju += (1 - laju) * .04;
    for (const b of bintang) {
      let lama = b.r;
      b.r += (.0008 + b.r * .004) * laju;
      if (b.r > 1) { b.r = lama = .05; }
      const x = Math.cos(b.a) * R, y = Math.sin(b.a) * R;
      c.strokeStyle = `rgba(221,190,255,${Math.min(1, b.r * 1.6)})`;
      c.lineWidth = .5 + b.r * 2;
      c.beginPath(); c.moveTo(w / 2 + x * lama, h * .42 + y * lama); c.lineTo(w / 2 + x * b.r + .5, h * .42 + y * b.r); c.stroke();
    }
    putar = requestAnimationFrame(langit);
  }

  function percik(k) {
    const c = fx.getContext('2d'), w = fx.width = innerWidth, h = fx.height = innerHeight, mulai = performance.now();
    const warna = ['#c084fc', '#a855f7', '#4ade80', '#22f54a'], keliling = 2 * (k.width + k.height);
    const p = Array.from({ length: 180 }, (_, i) => {
      let d = i / 180 * keliling, x, y;
      if (d < k.width) { x = k.left + d; y = k.top; }
      else if ((d -= k.width) < k.height) { x = k.right; y = k.top + d; }
      else if ((d -= k.height) < k.width) { x = k.right - d; y = k.bottom; }
      else { x = k.left; y = k.bottom - (d - k.width); }
      const a = Math.random() * 6.283, r = 80 + Math.random() * w * .55;
      return { mx: w / 2 + Math.cos(a) * r, my: h * .42 + Math.sin(a) * r, x, y, c: warna[i % 4] };
    });
    const posisi = (o, t) => {
      if (t < .35) { const u = 1 - (1 - t / .35) ** 3; return [w / 2 + (o.mx - w / 2) * u, h * .42 + (o.my - h * .42) * u]; }
      let v = Math.min(1, (t - .35) / .65); v = v * v * (3 - 2 * v);
      return [o.mx + (o.x - o.mx) * v, o.my + (o.y - o.my) * v];
    };
    (function gerak() {
      const t = (performance.now() - mulai) / 1000;
      c.clearRect(0, 0, w, h);
      if (t > 1.4) return;
      c.globalAlpha = t > 1 ? (1.4 - t) / .4 : 1;
      c.lineWidth = 2.5; c.lineCap = 'round';
      for (const o of p) {
        const n = posisi(o, Math.min(t, 1)), l = posisi(o, Math.max(0, Math.min(t, 1) - .06));
        c.strokeStyle = o.c; c.beginPath(); c.moveTo(...l); c.lineTo(n[0] + .1, n[1]); c.stroke();
      }
      jalan = requestAnimationFrame(gerak);
    })();
  }

  function bersih() {
    clearTimeout(tunggu); cancelAnimationFrame(jalan);
    terbang.forEach(a => a.cancel()); terbang = [];
    fx.getContext('2d').clearRect(0, 0, fx.width, fx.height);
    pop.classList.remove('tabrak', 'rakit', 'lahir');
  }
  function kartu() {
    if (!pop.classList.contains('tabrak')) return;
    clearTimeout(tunggu);
    const bola = $$('.bola'), asal = bola.map(el => el.getBoundingClientRect());
    pop.classList.replace('tabrak', 'rakit');
    pop.scrollTop = 0;
    const k = frame.getBoundingClientRect(), orb = $$('.orb');
    bola.forEach((el, i) => {
      const t = orb[i].getBoundingClientRect(), f = asal[i], awal = i ? 58 : -58;
      const dx = t.left + t.width / 2 - (f.left + f.width / 2), dy = t.top + t.height / 2 - (f.top + f.height / 2);
      terbang.push(el.animate([
        { transform: `translateX(${awal}px) scale(1.08)` },
        { transform: `translate(${awal * 1.9}px,-30px) scale(1.2)`, offset: .35 },
        { transform: `translate(${awal + dx}px,${dy}px) scale(${t.width / 96})` }
      ], { duration: 1000, easing: 'ease-in-out', fill: 'forwards' }));
    });
    percik(k); laju = 14;
    tunggu = setTimeout(() => pop.classList.replace('rakit', 'lahir'), 1000);
  }
  function buka() {
    bersih(); pop.classList.add('on'); sambar(); hitung();
    if (tenang) return;
    if (!putar) langit();
    pop.classList.add('tabrak');
    tunggu = setTimeout(kartu, 1650);
  }
  function tutup() { bersih(); pop.classList.remove('on'); cancelAnimationFrame(putar); putar = 0; }

  setInterval(() => { if (pop.classList.contains('on')) { if (!tenang) sambar(); hitung(); } }, 100);
  $('.intro').onclick = e => { e.stopPropagation(); kartu(); };
  $('.x').onclick = tutup;
  $('.nanti').onclick = () => { try { localStorage.setItem(KEY, today); } catch (e) {} tutup(); };
  pop.onclick = e => { if (e.target === pop) tutup(); };
  addEventListener('keydown', e => { if (e.key === 'Escape') tutup(); });

  // hanya muncul otomatis di beranda, supaya tidak mengganggu pembayaran atau login
  const beranda = () => ['/', '/index.html'].includes(location.pathname) && ['', '#', '#top'].includes(location.hash);
  addEventListener('hashchange', () => { if (!beranda()) tutup(); });
  let sudah = false;
  try { sudah = localStorage.getItem(KEY) === today; } catch (e) {}
  if (!sudah) setTimeout(() => { if (beranda()) buka(); }, 600);
  window.bukaPopupKerjasama = buka;
})();