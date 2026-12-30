(() => {
  const menu = document.getElementById("m-broadcast");
  const page = document.getElementById("broadcast");
  const form = document.getElementById("broadcast-form");
  const list = document.getElementById("broadcast-list");
  const status = document.getElementById("broadcast-status");
  const filters = document.getElementById("broadcast-filters");
  let activeFilter = "all";
  let cachedItems = [];
  if (!menu || !page || !form || !list) return;

  // Tangkap dari document capture: handler ancestor pada drawer tidak boleh mengalihkan ke Home.
  document.addEventListener("click", event => {
    const trigger = event.target instanceof Element ? event.target.closest("#m-broadcast") : null;
    if (!trigger) return;
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    document.body.classList.remove("buka");
    const drawer = document.getElementById("menu");
    if (drawer) drawer.style.visibility = "";
    goto("broadcast");
    requestAnimationFrame(() => muatBroadcast());
  }, true);

  const bukaHalamanBroadcast = event => {
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    document.body.classList.remove("buka");
    const drawer = document.getElementById("menu");
    if (drawer) drawer.style.visibility = "";
    goto("broadcast");
    requestAnimationFrame(() => muatBroadcast());
  };
  menu.addEventListener("click", bukaHalamanBroadcast, true);
  menu.addEventListener("pointerup", event => {
    if (event.pointerType === "touch") {
      event.preventDefault();
      event.stopPropagation();
    }
  }, { capture: true, passive: false });

  const amanUrl = value => {
    if (!value) return "";
    try {
      const u = new URL(value);
      return ["http:", "https:"].includes(u.protocol) ? u.href : "";
    } catch { return ""; }
  };
  const tanggal = value => value ? new Date(value).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" }) : "";
  const elemen = (tag, cls, value) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (value !== undefined) el.textContent = value;
    return el;
  };

  function kartu(item, admin) {
    const card = elemen("article", "broadcast-card");
    const labels = { informasi: "Informasi", telegram: "Telegram", topup: "Top Up", pembelian: "Pembelian", wallet: "Wallet" };
    const meta = elemen("small", "broadcast-meta", (labels[item.category || "informasi"] || "Informasi") + " · " + (item.app === "ALL" ? "Semua web" : item.app) + " · " + tanggal(item.published_at || item.created_at));
    const title = elemen("h3", "", item.title);
    const body = elemen("p", "broadcast-message", item.message);
    card.append(meta, title, body);
    const media = amanUrl(item.media_url);
    if (media) {
      const isVideo = /\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(media);
      const node = document.createElement(isVideo ? "video" : "img");
      node.src = media;
      node.className = "broadcast-media";
      if (isVideo) { node.controls = true; node.playsInline = true; }
      else { node.alt = item.title; node.loading = "lazy"; }
      card.append(node);
    }
    const link = amanUrl(item.link_url);
    if (link) {
      const a = elemen("a", "btn", "Buka tautan →");
      a.href = link; a.target = "_blank"; a.rel = "noopener noreferrer";
      card.append(a);
    }
    if (admin) {
      const del = elemen("button", "btn broadcast-delete", "Hapus");
      del.type = "button";
      del.addEventListener("click", async () => {
        if (!confirm("Hapus broadcast ini?")) return;
        del.disabled = true;
        try { await DB.hapusBroadcast(item.id); await muatBroadcast(); }
        catch (e) { alert(e.message || "Gagal menghapus broadcast."); del.disabled = false; }
      });
      card.append(del);
    }
    return card;
  }

  function renderItems(admin = !!SESI?.admin) {
    const tampil = cachedItems.filter(item => activeFilter === "all" || (item.category || "informasi") === activeFilter);
    list.replaceChildren();
    if (!tampil.length) { list.append(elemen("p", "lead", "Belum ada aktivitas untuk kategori ini.")); return; }
    tampil.forEach(item => list.append(kartu(item, admin)));
  }

  async function muatBroadcast() {
    list.replaceChildren(elemen("p", "lead", "Memuat pengumuman..."));
    const admin = !!SESI?.admin;
    document.getElementById("broadcast-admin").hidden = !admin;
    try {
      const items = admin ? await DB.daftarBroadcastAdmin() : await DB.daftarBroadcast();
      cachedItems = admin ? items : items.filter(x => x.status === "published" && (x.app === APP || x.app === "ALL"));
      renderItems(admin);
    } catch (e) {
      list.replaceChildren(elemen("p", "lead", e.message || "Pengumuman gagal dimuat."));
    }
  }

  if (filters) filters.addEventListener("click", event => {
    const button = event.target.closest("[data-broadcast-filter]");
    if (!button) return;
    activeFilter = button.dataset.broadcastFilter || "all";
    filters.querySelectorAll("[data-broadcast-filter]").forEach(x => x.classList.toggle("on", x === button));
    renderItems();
  });

  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (!SESI?.admin) { status.textContent = "Hanya admin yang dapat mengirim broadcast."; return; }
    const button = document.getElementById("broadcast-send");
    const title = document.getElementById("broadcast-title").value.trim();
    const message = document.getElementById("broadcast-message").value.trim();
    const media = document.getElementById("broadcast-media").value.trim();
    const link = document.getElementById("broadcast-link").value.trim();
    if (!title || !message) { status.textContent = "Judul dan isi wajib diisi."; return; }
    if ((media && !amanUrl(media)) || (link && !amanUrl(link))) { status.textContent = "URL harus menggunakan http:// atau https://."; return; }
    button.disabled = true;
    status.textContent = "Mengirim broadcast...";
    try {
      await DB.buatBroadcast({ app: document.getElementById("broadcast-target").value, category: document.getElementById("broadcast-category").value, title, message, media_url: media, link_url: link });
      form.reset();
      status.textContent = "Broadcast berhasil diterbitkan.";
      await muatBroadcast();
    } catch (e) {
      status.textContent = e.message || "Broadcast gagal dikirim.";
    } finally { button.disabled = false; }
  });

  addEventListener("hashchange", () => {
    if (location.hash === "#broadcast" || (typeof curHash === "function" && curHash() === "#broadcast")) muatBroadcast();
  });
  if (typeof SESI !== "undefined" && location.hash === "#broadcast") muatBroadcast();
  // Sinkronisasi langsung: pesan broadcast baru dari bot/server tampil tanpa refresh.
  if (typeof sb !== "undefined" && sb) {
    sb.channel("broadcast-live-" + APP)
      .on("postgres_changes", { event: "*", schema: "public", table: "broadcasts" }, () => {
        if (location.hash === "#broadcast" || (typeof curHash === "function" && curHash() === "#broadcast")) muatBroadcast();
      })
      .subscribe();
  }

})();