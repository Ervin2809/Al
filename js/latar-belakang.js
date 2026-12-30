(function(){
"use strict";
const $=id=>document.getElementById(id),menu=$("m-latar-bg"),page=$("dlg-latar-bg"),video=$("product-bg-video");
if(video){
  // Keep the video in the document root so mobile browsers don't bind it to a scrolling ancestor.
  if(video.parentElement!==document.body)document.body.insertBefore(video,document.body.firstChild);
  Object.assign(video.style,{position:"fixed",top:"0",left:"0",right:"0",bottom:"0",width:"100vw",height:"100dvh",maxWidth:"none",maxHeight:"none",objectFit:"cover",pointerEvents:"none",zIndex:"-1"});
  document.body.style.isolation="isolate";
}

const bgLayer=document.createElement("div");bgLayer.id="global-user-background";bgLayer.setAttribute("aria-hidden","true");document.body.insertBefore(bgLayer,document.body.firstChild);
const repos=["Ervin2809/Al","Ervin2809/Chat"];let key="product-background-choice-v2:guest",files=[],mode="photo",category="donghua",chosen=null,selectedMedia=null,muted=false;
const ext=p=>(p.split(".").pop()||"").toLowerCase(),photo=p=>["png","jpg","jpeg","webp","gif","avif"].includes(ext(p)),movie=p=>["mp4","webm","mov","m4v"].includes(ext(p));
const categoryOf=p=>{const s=p.toLowerCase();return /alam|nature|landscape|forest|sea/.test(s)?"alam":/anime/.test(s)?"anime":"donghua";};
const title=p=>p.split("/").pop().replace(/[-_]/g," ").replace(/\.[^.]+$/,"");
const raw=(repo,path)=>"https://raw.githubusercontent.com/"+repo+"/main/"+path.split("/").map(encodeURIComponent).join("/");
function open(){if(!page)return;try{page.hidden=false;page.style.display="block";page.setAttribute("aria-hidden","false");document.body.classList.add("bg-page-open");document.body.classList.remove("buka");const drawer=document.getElementById("menu");if(drawer)drawer.style.visibility="hidden";render();}catch(err){page.hidden=false;page.style.display="block";const st=$("bg-status");if(st)st.textContent="Halaman latar belakang dibuka. Muat ulang jika daftar media belum tampil.";}}
function close(){if(!page)return;page.hidden=true;page.setAttribute("aria-hidden","true");page.style.display="none";document.body.classList.remove("bg-page-open");const drawer=document.getElementById("menu");if(drawer)drawer.style.visibility="";}
async function scan(){const all=[];await Promise.all(repos.map(async repo=>{try{const r=await fetch("https://api.github.com/repos/"+repo+"/git/trees/main?recursive=1",{headers:{Accept:"application/vnd.github+json"}});if(!r.ok)return;const j=await r.json();(j.tree||[]).forEach(x=>{if(x.type==="blob"&&(photo(x.path)||movie(x.path))&&(x.path.toLowerCase().includes("backgrounds/")||/background|donghua|anime|alam|nature/i.test(x.path.split("/").pop())))all.push({repo,path:x.path,type:movie(x.path)?"video":"photo",category:categoryOf(x.path),url:raw(repo,x.path)});});}catch(_){}}));files=all;render();apply();}
function load(){try{const x=JSON.parse(localStorage.getItem(key)||"null");if(x){mode=x.mode||"photo";category=x.category||"donghua";chosen=x.chosen||null;selectedMedia=x.url&&x.type?{repo:(x.chosen||"").split("/")[0],path:(x.chosen||"").split("/").slice(1).join("/"),url:x.url,type:x.type,category:x.category||"donghua"}:null;}}catch(_){}}
function save(){const item=files.find(x=>x.repo+"/"+x.path===chosen)||selectedMedia;try{localStorage.setItem(key,JSON.stringify({mode,category,chosen,url:item?.url||null,type:item?.type||null}));}catch(_){}if(item)selectedMedia=item;apply();}
function soundUI(){const b=$("product-sound-toggle");if(!b)return;b.classList.toggle("is-muted",muted);b.setAttribute("aria-pressed",String(muted));b.setAttribute("aria-label",muted?"Nyalakan suara":"Matikan suara");b.title=muted?"Nyalakan suara":"Matikan suara";}
function setMuted(value){muted=!!value;try{localStorage.setItem("product-background-muted-v1",muted?"1":"0");}catch(_){}if(video)video.muted=muted;soundUI();if(!muted)syncVideo();}
function syncVideo(){if(!video)return;const item=files.find(x=>x.repo+"/"+x.path===chosen)||selectedMedia,valid=mode==="video"&&item&&item.type==="video";if(!valid){video.pause();return;}if(document.hidden){video.pause();return;}if(video.src!==item.url){video.src=item.url;video.load();}video.muted=muted;video.volume=1;video.play().catch(()=>{const st=$("bg-status");if(st)st.textContent="Tekan layar di halaman produk untuk mengaktifkan suara video.";});}
function apply(){
 const item=files.find(x=>x.repo+"/"+x.path===chosen)||selectedMedia;
 const onProduct=!!document.querySelector("#katalog:not([hidden]),#detail:not([hidden])");
 const valid=!!(onProduct&&item&&((mode==="photo"&&item.type==="photo")||(mode==="video"&&item.type==="video")));
 document.documentElement.style.background="";
 document.body.style.background="";
 if(valid)document.body.dataset.productBg=mode==="video"?"video":"photo";else delete document.body.dataset.productBg;
 bgLayer.style.backgroundImage=valid&&mode==="photo"?"linear-gradient(rgba(8,10,20,.35),rgba(8,10,20,.45)),url('"+item.url+"')":"none";
 bgLayer.style.display=valid&&mode==="photo"?"block":"none";
 if(valid&&mode==="video"){
  if(video){video.style.display="block";video.style.position="fixed";video.style.inset="0";video.style.width="100vw";video.style.height="100vh";video.style.height="100dvh";video.style.objectFit="cover";video.style.zIndex="-1";}
 }else if(video){video.pause();video.style.display="none";}
 syncVideo();
}
function render(){const host=$("bg-media-list");if(!host)return;const section=$("bg-video-kategori");if(section)section.hidden=mode!=="video";$("bg-foto")?.classList.toggle("active",mode==="photo");$("bg-video")?.classList.toggle("active",mode==="video");document.querySelectorAll("[data-bg-video]").forEach(b=>b.classList.toggle("active",b.dataset.bgVideo===category));host.textContent="";const list=files.filter(x=>mode==="photo"?x.type==="photo":x.type==="video"&&x.category===category);if(!list.length){host.textContent=mode==="photo"?"Belum ada foto yang ditemukan di repo Al atau Chat.":"Belum ada video pada kategori ini.";return;}list.forEach(item=>{const b=document.createElement("button");b.type="button";b.className="bg-media"+(chosen===item.repo+"/"+item.path?" active":"");if(item.type==="photo"){const img=document.createElement("img");img.src=item.url;img.alt=title(item.path);b.append(img);}else{const icon=document.createElement("span");icon.textContent="▶";b.append(icon);}const small=document.createElement("small");small.textContent=title(item.path);b.append(small);b.addEventListener("click",()=>{mode=item.type;category=item.category;chosen=item.repo+"/"+item.path;selectedMedia=item;save();render();const st=$("bg-status");if(st)st.textContent="Latar belakang dipilih untuk akun/perangkat ini.";});host.append(b);});}
menu?.addEventListener("click",function(e){e.preventDefault();e.stopImmediatePropagation();open();},true);menu?.addEventListener("touchend",function(e){e.preventDefault();e.stopPropagation();open();},{capture:true,passive:false});menu?.addEventListener("pointerup",function(e){if(e.pointerType==="touch"){e.preventDefault();e.stopPropagation();open();}},{capture:true});$("bg-tutup")?.addEventListener("click",close);$("bg-foto")?.addEventListener("click",()=>{mode="photo";chosen=null;save();render();});$("bg-video")?.addEventListener("click",()=>{mode="video";chosen=null;save();render();});document.querySelectorAll("[data-bg-video]").forEach(b=>b.addEventListener("click",()=>{mode="video";category=b.dataset.bgVideo;chosen=null;render();}));try{muted=localStorage.getItem("product-background-muted-v1")==="1";}catch(_){}soundUI();$("product-sound-toggle")?.addEventListener("click",()=>setMuted(!muted));load();apply();scan();
const routeObserver=new MutationObserver(syncVideo);routeObserver.observe(document.body,{subtree:true,attributes:true,attributeFilter:["hidden"]});
window.addEventListener("hashchange",syncVideo);window.addEventListener("popstate",syncVideo);document.addEventListener("visibilitychange",()=>{if(document.hidden)video.pause();else syncVideo();});window.addEventListener("pagehide",()=>video.pause());window.addEventListener("blur",()=>video.pause());window.addEventListener("pageshow",syncVideo);
})();