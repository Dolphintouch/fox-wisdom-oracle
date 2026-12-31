(() => {
 "use strict";
 const ROOT="year-of-little-wonders/",url="https://dolphintouch.github.io/fox-wisdom-oracle/year-of-little-wonders.html";
 const choices=[...document.querySelectorAll("[data-edition]")];
 for(const b of choices)b.addEventListener("click",()=>{
  const edition=b.dataset.edition;
  for(const c of choices)c.setAttribute("aria-pressed",String(c===b));
  for(const im of document.querySelectorAll("[data-month]")){
   im.src=ROOT+im.dataset.month+"-"+edition+".webp";
   im.closest("a.page-preview").href=im.src;
   im.alt=im.dataset.title+" · "+(edition==="watercolour"?"Watercolour":"Colour-your-own")+" journal page";
  }
 });
 const dialog=document.getElementById("journal-preview"),large=document.getElementById("preview-image"),previewTitle=document.getElementById("preview-title"),download=document.getElementById("preview-download");
 let opener=null;
 for(const a of document.querySelectorAll(".page-preview"))a.addEventListener("click",e=>{
  if(!dialog.showModal||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  e.preventDefault();const im=a.querySelector("img"),edition=choices.find(b=>b.getAttribute("aria-pressed")==="true").dataset.edition;
  opener=a;previewTitle.textContent=im.dataset.title+(edition==="watercolour"?" · Watercolour":" · Colour yourself");large.src=im.src;large.alt=im.alt;download.href=ROOT+im.dataset.month+"-"+edition+".pdf";dialog.showModal();
 });
 document.getElementById("preview-close").onclick=()=>dialog.close();
 dialog.addEventListener("close",()=>{opener?.focus({preventScroll:true});large.removeAttribute("src");large.alt="";opener=null;});
 const status=document.getElementById("share-status"),link=document.getElementById("gift-link");
 async function copy(){
  try{await navigator.clipboard.writeText(url);status.textContent="Gift link copied. Share it with someone you love!"}
  catch{link.focus();link.select();status.textContent="Select and copy the gift link above."}
 }
 document.getElementById("copy-button").onclick=copy;
 document.getElementById("share-button").onclick=async()=>{
  if(navigator.share){try{await navigator.share({title:"A Year of Little Wonders",text:"A free 2027 gift from Dolphintouch: nature journals, colouring, music, oracle readings and enchanted adventures.",url});status.textContent="Thank you for sharing a little wonder."}catch(e){if(e.name!=="AbortError")await copy()}}
  else await copy();
 };
})();
