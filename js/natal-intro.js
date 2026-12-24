(function(){
  var layer=document.getElementById('xmas-intro');
  if(!layer)return;
  var key='xmas-curtain-intro-2026';
  var seen=false;
  try{seen=sessionStorage.getItem(key)==='1';}catch(e){}
  function close(){
    layer.classList.add('opening');
    window.setTimeout(function(){layer.remove();},2100);
    try{sessionStorage.setItem(key,'1');}catch(e){}
  }
  if(seen){layer.remove();return;}
  var skip=layer.querySelector('[data-xmas-skip]');
  if(skip)skip.addEventListener('click',close,{once:true});
  if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches){
    window.setTimeout(close,500);
  }else{
    window.setTimeout(close,3600);
  }
})();