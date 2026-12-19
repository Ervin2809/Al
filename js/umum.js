$("dx").onclick = () => $("dlg").close();
addEventListener("scroll", () => {
  const max = document.documentElement.scrollHeight - innerHeight;
  $("bar").style.width = (max > 0 ? scrollY / max * 100 : 0) + "%";
}, {passive:true});
const io = new IntersectionObserver(es => es.forEach(x => x.isIntersecting && x.target.classList.add("in")));
document.querySelectorAll(".rv").forEach(el => io.observe(el));
