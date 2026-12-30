/* Dolphintouch anonymous daily counts. The server receives only a coarse website
   or category label, never the visited URL, browser ID, or personal information. */
(() => {
 "use strict";
 if (window.top !== window.self) return;
 const parts=location.pathname.split("/").filter(Boolean);
 const site=parts[0]==="kevin-bacon-challenge"?"kevin":parts[0]==="fox-wisdom-oracle"?"cards":null;
 if (!site) return;
 const key="dolphintouch-visit-v1:"+site;
 const server="https://lanternwood-trail-lobby.gleamingknoll128.chatgpt.site";
 const skip=()=>navigator.globalPrivacyControl===true||navigator.doNotTrack==="1"||window.doNotTrack==="1";
 const settings=()=>{try{return localStorage.getItem(key+":optout")==="1"}catch{return true}};
 const canCount=()=>document.visibilityState==="visible"&&!document.prerendering&&!skip()&&!settings();
 const dayKey=()=>new Intl.DateTimeFormat("en-CA",{timeZone:"Australia/Brisbane",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
 // Separate local calendar-day markers are never transmitted.
 function countOnce(metricKey,endpoint,body){
  if(!canCount())return;
  const send=async()=>{
   try{
    const day=dayKey();
    if(!canCount()||localStorage.getItem(metricKey+":day")===day)return;
    localStorage.setItem(metricKey+":day",day);
   }catch{return}
   try{await fetch(server+endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),credentials:"omit",referrerPolicy:"no-referrer",keepalive:true})}catch{}
  };
  if(navigator.locks?.request)void navigator.locks.request(metricKey,send).catch(()=>{});
  else void send();
 }
 function addPrivacyNote(){
  const footer=document.querySelector("footer");
  if (!footer||footer.querySelector("[data-visit-privacy]"))return;
  const p=document.createElement("p");p.dataset.visitPrivacy="true";
  p.style.fontSize=".85rem";p.style.margin=".5rem 0";p.style.lineHeight="1.5";
  p.append("Anonymous daily website and section counts (no names, browser IDs or page histories). ");
  const b=document.createElement("button");b.type="button";b.style.font="inherit";b.style.cursor="pointer";
  const update=()=>{b.disabled=skip();b.textContent=skip()?"Privacy setting honoured":settings()?"Enable anonymous counting":"Disable anonymous counting";};
  b.addEventListener("click",()=>{try{localStorage.setItem(key+":optout",settings()?"0":"1")}catch{}update();});
  update();p.append(b);footer.append(p);
 }
 const relative=parts.slice(1).join("/")||"index.html";
 const readingPages=new Set(["index.html","between-you-and-them.html","cottage-garden","cottage-garden/index.html","fungal-realms.html","in-between-moments.html","whispers-of-nature.html","songs-beneath-the-tide","songs-beneath-the-tide/index.html"]);
 const directCategory=relative==="music.html"?"music":["mythical-creatures.html","wildlife-journals.html","field-journal-printables.html","herb-field-books.html","crystal-journal-printables.html","other-nature-journals.html","herb-field-books-vol2.html","crystal-journal-printables-vol2.html"].includes(relative)?"printables":readingPages.has(relative)?"readings":null;
 let printablesVisible=false;
 function countCategory(category){
  if(site!=="cards"||!["printables","music","readings"].includes(category))return;
  countOnce(key+":category:"+category,"/api/site-category-visit",{category});
 }
 function count(){
  countOnce(key,"/api/site-visit",{site});
  if(site==="cards"){
   if(directCategory)countCategory(directCategory);
   if(relative==="collection.html"&&(location.hash==="#printables"||printablesVisible))countCategory("printables");
  }
 }
 // This is a section visit (not a count of downloads). Merely opening the
 // general books collection above the printable gallery is not attributed.
 if(site==="cards"&&relative==="collection.html"){
  const section=document.getElementById("printables");
  if(section&&"IntersectionObserver" in window){
   const o=new IntersectionObserver(entries=>{
    for(const e of entries){printablesVisible=e.isIntersecting;if(e.isIntersecting)countCategory("printables");}
   },{threshold:0});
   o.observe(section);
  }
  if(section)section.addEventListener("click",e=>{
   if(e.target instanceof Element&&e.target.closest("a[href]"))countCategory("printables");
  });
  window.addEventListener("hashchange",count,{passive:true});
 }
 addPrivacyNote();count();
 document.addEventListener("visibilitychange",count,{passive:true});
 document.addEventListener("prerenderingchange",count,{once:true});
 window.addEventListener("pageshow",count,{passive:true});
})();
