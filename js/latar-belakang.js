(function () {
  "use strict";
  const el = id => document.getElementById(id);
  const menu = el("m-latar-bg");
  const dialog = el("dlg-latar-bg");
  const video = el("product-bg-video");
  if (!menu || !dialog || !video) return;

  const videos = { donghua: "/Donghua2.mp4" };
  const labels = { donghua: "Donghua", alam: "Alam Asli", anime: "Anime" };
  const defaults = { mode: "photo", video_category: "donghua" };
  let setting = { ...defaults };
  let signedIn = false;

  function localKey() { return "alstore-background-guest"; }
  function saveLocal() {
    try { localStorage.setItem(localKey(), JSON.stringify(setting)); } catch (_) {}
  }
  function paint() {
    const file = setting.mode === "video" ? videos[setting.video_category] : null;
    const available = !!file;
    document.body.dataset.productBg = setting.mode === "video" && available ? "video" : "photo";
    if (available) {
      if (video.getAttribute("src") !== file) video.setAttribute("src", file);
      video.load();
      const p = video.play();
      if (p && typeof p.catch === "function") p.catch(() => {});
    } else {
      video.pause();
      video.removeAttribute("src");
      video.load();
    }
    const foto = el("bg-foto"), vid = el("bg-video");
    if (foto) foto.classList.toggle("active", setting.mode === "photo");
    if (vid) vid.classList.toggle("active", setting.mode === "video");
    document.querySelectorAll("[data-bg-video]").forEach(button => {
      button.classList.toggle("active", button.dataset.bgVideo === setting.video_category);
    });
    const section = el("bg-video-kategori");
    if (section) section.hidden = setting.mode !== "video";
    const info = el("bg-video-info");
    if (info) info.textContent = available
      ? labels[setting.video_category] + " — video tersedia."
      : labels[setting.video_category] + " — video belum tersedia.";
    const status = el("bg-status");
    if (status) status.textContent = setting.mode === "video" && !available
      ? "Video kategori ini belum tersedia. Pilih Donghua untuk melihat video yang sudah ada."
      : "Latar belakang aktif: " + (setting.mode === "photo" ? "Foto" : labels[setting.video_category]) + ".";
  }

  async function loadChoice() {
    try {
      const session = await window.DB?.latarBelakangSaya?.();
      signedIn = !!session || !!(await window.DB?.sesi?.());
      if (session) setting = { ...defaults, ...session };
      else {
        try {
          const saved = JSON.parse(localStorage.getItem(localKey()) || "null");
          if (saved && ["photo", "video"].includes(saved.mode) && labels[saved.video_category]) setting = { ...defaults, ...saved };
        } catch (_) {}
      }
    } catch (_) {
      try {
        const saved = JSON.parse(localStorage.getItem(localKey()) || "null");
        if (saved) setting = { ...defaults, ...saved };
      } catch (_) {}
    }
    paint();
  }

  async function persist() {
    paint();
    try {
      if (signedIn && window.DB?.simpanLatarBelakangSaya) {
        await window.DB.simpanLatarBelakangSaya(setting);
      } else {
        saveLocal();
      }
      const status = el("bg-status");
      if (status && !(setting.mode === "video" && !videos[setting.video_category])) {
        status.textContent = "Pilihan latar belakang berhasil disimpan.";
      }
    } catch (error) {
      const status = el("bg-status");
      if (status) status.textContent = error?.message || "Gagal menyimpan pilihan.";
    }
  }

  menu.addEventListener("click", async () => {
    await loadChoice();
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
  });
  el("bg-foto")?.addEventListener("click", () => { setting.mode = "photo"; persist(); });
  el("bg-video")?.addEventListener("click", () => { setting.mode = "video"; persist(); });
  document.querySelectorAll("[data-bg-video]").forEach(button => {
    button.addEventListener("click", () => {
      setting.video_category = button.dataset.bgVideo;
      setting.mode = "video";
      persist();
    });
  });
  el("bg-tutup")?.addEventListener("click", () => dialog.close?.());
  dialog.addEventListener("click", event => {
    if (event.target === dialog) dialog.close?.();
  });
  loadChoice();
})();