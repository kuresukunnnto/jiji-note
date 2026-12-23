/* ===== 再生の速さ（ふつう・ゆっくり・とてもゆっくり） ===== */
(function(){
const S=[["normal","ふつう",1],["slow","ゆっくり",.5],["vslow","とてもゆっくり",.2]],KEY="wmap-speed";
let i=0;try{i=Math.max(0,S.findIndex(s=>s[0]===localStorage.getItem(KEY)));}catch(e){}
const svg_=document.getElementById("map"),stamp=document.querySelector(".stamp");
const chip=document.createElement("button");chip.type="button";chip.className="spd";chip.hidden=true;stamp.after(chip);
/* 設定シート */
const seg=document.createElement("div");seg.innerHTML=`<h4>再生の速さ</h4><div class="mseg2" data-spd>${S.map((s,k)=>`<button type="button" data-s="${k}">${s[1]}</button>`).join("")}</div><p class="hint">「とてもゆっくり」は、ふつうの5分の1の速さです。再生中は、年の下のボタンでも切り替えられます。</p>`;
const at=document.querySelector(".msheet h4");if(at)at.before(seg);
function set(k){i=k;window.PLAY_SPEED=S[i][2];try{localStorage.setItem(KEY,S[i][0]);}catch(e){}
  chip.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 17a8.5 8.5 0 1 1 15 0M12 14l3.6-5"/></svg><span>${S[i][1]}</span>`;chip.setAttribute("aria-label","再生の速さ："+S[i][1]+"。押すと切り替え");
  seg.querySelectorAll("[data-s]").forEach(b=>b.setAttribute("aria-pressed",String(+b.dataset.s===i)));}
seg.addEventListener("click",e=>{const b=e.target.closest("[data-s]");if(b){e.stopPropagation();set(+b.dataset.s);}});
let hideT=0;
chip.addEventListener("click",()=>{set((i+1)%S.length);if(!svg_.classList.contains("playing"))later();});
const later=()=>{clearTimeout(hideT);hideT=setTimeout(()=>{if(!svg_.classList.contains("playing"))chip.hidden=true;},5000);};
const place=()=>{chip.style.top=(stamp.offsetTop+stamp.offsetHeight+8)+"px";chip.style.left=stamp.offsetLeft+"px";};
new MutationObserver(()=>{if(svg_.classList.contains("playing")){clearTimeout(hideT);chip.hidden=false;place();}else if(!chip.hidden)later();}).observe(svg_,{attributes:true,attributeFilter:["class"]});
if(window.ResizeObserver)new ResizeObserver(()=>{if(!chip.hidden)place();}).observe(stamp);
set(i);
})();
