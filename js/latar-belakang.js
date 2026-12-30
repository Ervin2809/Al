(function(){
"use strict";
const $=id=>document.getElementById(id);
const menu=$("m-latar-bg"),dialog=$("dlg-latar-bg"),video=$("product-bg-video");
if(!menu||!dialog||!video)return;
const repos=["Ervin2809/Al","Ervin2809/Chat"];
const key="product-background-choice-v2";
let files=[],mode="photo",category="donghua",chosen=null;
const ext=p=>(p.split(".").pop()||"").toLowerCase();
const photo=p=>["png","jpg","jpeg","webp","gif","avif"].includes(ext(p));
const movie=p=>["mp4","webm","mov","m4v"].includes(ext(p));
const categoryOf=p=>{const s=p.toLowerCase();return /alam|nature|landscape|forest|sea/.test(s)?"alam":/anime/.test(s)?"anime":"donghua";};
const title=p=>p.split("/").pop().replace(/[-_]/g," ").replace(/\.[^.]+$/,"");
const raw=(repo,path)=>"https://raw.githubusercontent.com/"+repo+"/main/"+path.split("/").map(encodeURIComponent).join("/");
async function scan(){
 const all=[];
 await Promise.all(repos.map(async repo=>{try{
  const r=await fetch("https://api.github.com/repos/"+repo+"/git/trees/main?recursive=1",{headers:{Accept:"application/vnd.github+json"}});
  if(!r.ok)return;const j=await r.json();
  (j.tree||[]).forEach(x=>{if(x.type==="blob"&&(photo(x.path)||movie(x.path)))all.push({repo,path:x.path,type:movie(x.path)?"video":"photo",category:categoryOf(x.path),url:raw(repo,x.path)});});
 }catch(_){}}));
 files=all;render();
}
function load(){try{const x=JSON.parse(localStorage.getItem(key)||"null");if(x){mode=x.mode||"photo";category=x.category||"donghua";chosen=x.chosen||null;}}catch(_){}}
function save(){try{localStorage.setItem(key,JSON.stringify({mode,category,chosen}));}catch(_){}apply();}
function apply(){
 const item=files.find(x=>x.repo+"/"+x.path===chosen);
 const valid=item&&((mode==="photo"&&item.type==="photo")||(mode==="video"&&item.type==="video"));
 document.body.dataset.productBg=valid&&mode==="video"?"video":"photo";
 if(valid&&mode==="photo")document.body.style.setProperty("--product-bg-image","url('"+item.url+"')");
 else document.body.style.removeProperty("--product-bg-image");
 if(valid&&mode==="video"){if(video.src!==item.url){video.src=item.url;video.load();}video.play().catch(()=>{});}
 else{video.pause();video.removeAttribute("src");video.load();}
}
function render(){
 const host=$("bg-media-list");if(!host)return;host.replaceChildren();
 const list=files.filter(x=>mode==="photo"?x.type==="photo":x.type==="video"&&x.category===category);
 if(!list.length){host.textContent=mode==="photo"?"Belum ada foto yang ditemukan di repo Al atau Chat.":"Belum ada video pada kategori ini.";return;}
 list.forEach(item=>{const b=document.createElement("button");b.type="button";b.className="bg-media"+(chosen===item.repo+"/"+item.path?" active":"");
 if(item.type==="photo"){const img=document.createElement("img");img.src=item.url;img.alt=title(item.path);b.append(img);}else{const icon=document.createElement("span");icon.textContent="▶";b.append(icon);}
 const small=document.createElement("small");small.textContent=title(item.path);b.append(small);
 b.addEventListener("click",()=>{mode=item.type;category=item.category;chosen=item.repo+"/"+item.path;save();render();const s=$("bg-status");if(s)s.textContent="Latar belakang dipilih untuk akun/perangkat ini.";});host.append(b);});
}
menu.addEventListener("click",()=>{dialog.showModal();render();});
$("bg-tutup")?.addEventListener("click",()=>dialog.close());
$("bg-foto")?.addEventListener("click",()=>{mode="photo";chosen=null;save();render();});
$("bg-video")?.addEventListener("click",()=>{mode="video";chosen=null;save();render();});
document.querySelectorAll("[data-bg-video]").forEach(b=>b.addEventListener("click",()=>{mode="video";category=b.dataset.bgVideo;chosen=null;render();}));
load();scan();apply();
})();