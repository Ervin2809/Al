(function(){
  document.addEventListener("click", e => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const a = e.target.closest("a[href^='#']"); if (!a) return;
    const h = a.getAttribute("href").slice(1);
    if (!h) return;
    e.preventDefault(); goto(h);
  });
})();
