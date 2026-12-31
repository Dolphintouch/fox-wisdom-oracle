(()=>{"use strict";
const $=id=>document.getElementById(id),{scenes,observations}=window.NATURE_DATA,photos=window.NATURE_PHOTOS||{},KEY="DolphintouchFairyNature1";
const byId=Object.fromEntries(observations.map((d,i)=>[d.id,{...d,number:i+1}])),list=Object.values(byId);
const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
const read=k=>{try{return JSON.parse(localStorage.getItem(k)||"null")}catch{return null}};
function initial(){const old=read(KEY),previous=read("DolphintouchWakingWoods6")||{};return{scene:Number.isInteger(old?.scene)&&old.scene>=0&&old.scene<scenes.length?old.scene:0,found:[...new Set((Array.isArray(old?.found)?old.found:[]).filter(id=>byId[id]))],guardian:(old?.guardian||previous.guardian)==="elf"?"elf":"fairy",numbers:old?.numbers===true}}
let state=initial(),current=null,walkingX=50,lastX=50,drag=null,suppressClick=0;
const vp=$("viewport"),pan=$("panorama"),things=$("things"),book=$("notebook"),obs=$("observation"),chooser=$("chooseGuardian");
function save(){try{localStorage.setItem(KEY,JSON.stringify(state))}catch{}}
const el=(tag,cls,t)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(t!=null)a.textContent=t;return a};
function link(url,title){const a=el("a","",title);a.href=url;a.target="_blank";a.rel="noopener";return a}
function img(src,alt="",cls=""){const i=el("img",cls);i.src=src;i.alt=alt;i.loading="lazy";return i}
function found(d){return state.found.includes(d.id)}
function locationItems(){return list.filter(d=>d.scene===state.scene)}
function showModal(d){if(!d.open)d.showModal()}
function close(d){if(d.open)d.close()}
function paintGuardian(){const src="wonder-art/"+state.guardian+"-idle.webp";$("guardianArt").src=src;for(const b of chooser.querySelectorAll("[data-guardian]"))b.setAttribute("aria-pressed",b.dataset.guardian===state.guardian)}
function guardian(x,y=86){walkingX=Math.min(94,Math.max(6,x));$("guardian").style.left=walkingX+"%";$("guardian").style.top=Math.min(92,Math.max(66,y))+"%"}
function sceneCounts(){
 $("bookCount").textContent=state.found.length+"/"+list.length;
 const items=locationItems(),n=items.filter(found).length;
 $("sceneCount").textContent=n+" of "+items.length+" observed";
 $("completeMessage").hidden=state.found.length!==list.length;
 for(const d of items){const b=$( "find-"+d.id);if(b){b.classList.toggle("found",found(d));b.setAttribute("aria-label",found(d)?"Revisit "+d.name:"Look closer: "+d.hint);b.querySelector(".number").textContent=found(d)?"✓ "+d.number:d.number}}
 renderMap();renderIndex();
}
function renderMap(){const map=$("map");map.replaceChildren();scenes.forEach((s,i)=>{const b=el("button");b.type="button";b.dataset.scene=i;b.setAttribute("aria-current",String(i===state.scene));b.append(img(s.art,""));const lab=el("span");lab.append(el("strong","",s.name));const set=list.filter(d=>d.scene===i);lab.append(el("small","",set.filter(found).length+" / "+set.length+" observed"));b.append(lab);b.onclick=()=>drawScene(i);map.append(b)})}
function renderIndex(){const index=$("indexList");index.replaceChildren();for(const d of locationItems()){const b=el("button","",d.number+". "+d.name+(found(d)?"  ✓":""));b.type="button";b.onclick=()=>guideTo(d);index.append(b)}}
function drawScene(i,first=false){
 state.scene=i;save();const s=scenes[i];
 $("placeName").textContent=s.name;$("placeNote").textContent=s.note;
 $("worldArt").style.backgroundImage='url("'+s.art+'")';
 $("fieldHint").textContent=s.hint+" Tap the detail to open an observation.";
 things.replaceChildren();$("ambient").replaceChildren();
 for(const d of locationItems()){
  const b=el("button","fieldFind "+d.mode);b.type="button";b.id="find-"+d.id;b.dataset.find=d.id;b.style.left=d.x+"%";b.style.top=d.y+"%";b.style.width=d.size+"%";if(d.mode!=="inspect")b.append(img(d.art,""));
  b.append(el("span","glint"),el("span","number",d.number));if(d.mode==="inspect")b.setAttribute("title","Look closer");
  b.onclick=e=>{e.stopPropagation();if(Date.now()<suppressClick)return;guardian(d.x,d.y+14);openObservation(d)};things.append(b)
 }
 // fireflies and glints are atmosphere, never required collectible markers.
 for(let n=0;n<21;n++){const dot=el("i","spark");dot.style.left=((n*59+17+i*31)%100)+"%";dot.style.top=((n*31+8)%83)+"%";dot.style.setProperty("--dur",(4+n%7)+"s");dot.style.animationDelay=(-n*.47)+"s";$("ambient").append(dot)}
 guardian(first?35:18,88);vp.scrollLeft=0;pan.classList.toggle("showNumbers",state.numbers);$("numberToggle").checked=state.numbers;
 sceneCounts();updatePosition();
}
function maxScroll(){return Math.max(0,vp.scrollWidth-vp.clientWidth)}
function updatePosition(){const total=vp.scrollWidth||1,span=$("viewPosition");span.style.left=(vp.scrollLeft/total*100)+"%";span.style.width=(Math.min(1,vp.clientWidth/total)*100)+"%"}
function walk(dir){const m=maxScroll();if(m>3){vp.scrollBy({left:vp.clientWidth*.68*dir,behavior:reduce?"instant":"smooth"});guardian(Math.max(6,Math.min(94,walkingX+dir*22)),88)}else guardian(Math.max(6,Math.min(94,walkingX+dir*23)),88);updatePosition()}
function guideTo(d){if(state.scene!==d.scene)drawScene(d.scene);const b=$("find-"+d.id);if(!b)return;
 const center=pan.offsetWidth*d.x/100-vp.clientWidth*.5;
 vp.scrollTo({left:Math.max(0,Math.min(maxScroll(),center)),behavior:reduce?"instant":"smooth"});guardian(d.x,d.y+14);
 for(const x of things.querySelectorAll(".highlight"))x.classList.remove("highlight");b.classList.add("highlight");setTimeout(()=>b.classList.remove("highlight"),3300);
 $("fieldHint").textContent="Field clue "+d.number+": "+d.hint+". Touch the highlighted detail to observe it.";
 b.focus({preventScroll:true})
}
function closer(){const open=locationItems().filter(d=>!found(d));if(!open.length){$("fieldHint").textContent="Every observation here is recorded. Revisit them or choose another habitat.";return}
 const c=(vp.scrollLeft+vp.clientWidth/2)/pan.offsetWidth*100;const d=open.sort((a,b)=>Math.abs(a.x-c)-Math.abs(b.x-c))[0];guideTo(d)}
function buildFigure(src,label,alt){const fig=el("figure","obsFigure");fig.append(img(src,alt));fig.append(el("figcaption","",label));return fig}
function photoFigure(d){const p=photos[d.id];if(!p||!p.local){const f=el("figure","obsFigure");const v=el("div","photoFallback");v.append(el("strong","","Real-world reference"),el("p","","Open the trusted natural-history guide for real photographs and information."),link(d.source,d.sourceName+" field guide ↗"));f.append(v);return f}
 const fig=el("figure","obsFigure");const im=img(p.local,"Authentic reference photograph for "+d.name);im.onerror=()=>{im.replaceWith(el("div","photoFallback","The photograph couldn't load. Use the credited source link below."))};fig.append(im);const cap=el("figcaption");cap.append(el("strong","","Real reference photograph"));
 const examples={glider:"Example: sugar glider (Petaurus breviceps).",fern:"Example: soft tree fern (Dicksonia antarctica).",dragonfly:"Example: Australian emperor dragonfly (Anax papuensis).",bee:"Example: Amegilla cingulata, a blue-banded bee.",banksia:"A real Banksia in the Blue Mountains.",ray:"Example photographed in the Red Sea, Egypt.",whale:"Humpback whale photographed off Cabo San Lucas, Mexico."};
 if(examples[d.id])cap.append(el("p","",examples[d.id]));
 cap.append(el("p","",p.author||"Photographer listed on source page"));
 const line=el("div");line.append(link(p.source,"Original image ↗"),document.createTextNode(" · "));if(p.licenseUrl)line.append(link(p.licenseUrl,p.license));else line.append(document.createTextNode(p.license||"Public domain"));
 cap.append(line,el("small","","Resized for this field guide; photograph retains its original licence."));fig.append(cap);return fig;
}
function openObservation(d){current=d;const panel=$("obsPanel");panel.replaceChildren();panel.append(el("p","eyebrow","Field observation "+d.number+" · "+d.type),el("h2","",d.name));
 const h=panel.lastChild;h.id="obsName";panel.append(el("p","",d.sci));
 const pair=el("div","obsPair");pair.append(buildFigure(d.art,"Painted naturalist illustration (AI-assisted)",d.name+" illustrated"),photoFigure(d));panel.append(pair);
 const notes=el("div","noteBody");notes.append(el("h3","","What to notice"),el("p","",d.fact),el("h3","","Care for its home"),el("p","",d.care));
 if(d.stages?.length){const lt=el("h3","","Look even closer");notes.append(lt);const stage=el("div","lifeStages");for(const item of d.stages){const f=el("figure");f.append(img(item.art,item.caption,"stagePic"),el("figcaption","",item.caption));stage.append(f)}notes.append(stage)}
 notes.append(el("p","tiny","Learn more in an authoritative natural-history guide:"),link(d.source,d.sourceName+" ↗"));panel.append(notes);
 $("record").disabled=found(d);$("record").textContent=found(d)?"✓ Recorded in my notebook":"Record in my notebook";
 close(book);showModal(obs)
}
function record(){if(!current||found(current))return;state.found.push(current.id);save();sceneCounts();$("record").textContent="✓ Recorded in my notebook";$("record").disabled=true;$("fieldHint").textContent=current.name+" has been added to your field notebook. Nothing is taken from nature."}
function drawBook(){const blocks=$("bookPages");blocks.replaceChildren();$("notebookProgress").textContent=state.found.length+" of "+list.length+" observations recorded · tap any numbered entry to revisit or find it.";
 for(let n=0;n<scenes.length;n++){const page=el("section","bookPage"),s=scenes[n];page.append(el("h3","",s.name),el("p","",s.note));const grid=el("div","bookGrid");for(const d of list.filter(d=>d.scene===n)){const b=el("button","bookCard "+(found(d)?"":"locked"));b.type="button";b.append(img(d.art,""));const txt=el("span");txt.append(el("strong","",d.number+". "+d.name),el("span","scientific",d.sci),el("span","state",found(d)?"✓ Observed · read note":"Still to observe · find in habitat"));b.append(txt);b.onclick=()=>{close(book);if(found(d))openObservation(d);else guideTo(d)};grid.append(b)}page.append(grid);blocks.append(page)}
 showModal(book)
}
$("walkLeft").onclick=()=>walk(-1);$("walkRight").onclick=()=>walk(1);$("lookCloser").onclick=closer;
$("numberToggle").onchange=()=>{state.numbers=$("numberToggle").checked;pan.classList.toggle("showNumbers",state.numbers);save()};
vp.addEventListener("scroll",updatePosition,{passive:true});vp.addEventListener("keydown",e=>{if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();walk(e.key==="ArrowLeft"?-1:1)}});
vp.addEventListener("pointerdown",e=>{if(e.pointerType==="mouse"&&!e.target.closest("button")&&e.button===0){drag={x:e.clientX,left:vp.scrollLeft,changed:false};vp.setPointerCapture(e.pointerId)}});
vp.addEventListener("pointermove",e=>{if(!drag)return;const dx=e.clientX-drag.x;if(Math.abs(dx)>7)drag.changed=true;if(drag.changed)vp.scrollLeft=drag.left-dx});
function endDrag(e){if(drag?.changed)suppressClick=Date.now()+240;if(drag&&vp.hasPointerCapture(e.pointerId))vp.releasePointerCapture(e.pointerId);drag=null}
vp.addEventListener("pointerup",endDrag);vp.addEventListener("pointercancel",endDrag);
pan.addEventListener("click",e=>{if(e.target.closest("button")||Date.now()<suppressClick)return;const box=pan.getBoundingClientRect();guardian((e.clientX-box.left)/box.width*100,88)});
window.addEventListener("resize",updatePosition,{passive:true});
$("record").onclick=record;$("closeObs").onclick=()=>close(obs);$("openBook").onclick=drawBook;$("closeBook").onclick=()=>close(book);$("backToTrail").onclick=()=>close(book);$("changeGuardian").onclick=()=>{paintGuardian();showModal(chooser)};$("closeChoose").onclick=()=>close(chooser);
for(const b of chooser.querySelectorAll("[data-guardian]"))b.onclick=()=>{state.guardian=b.dataset.guardian;save();paintGuardian();close(chooser)};
paintGuardian();drawScene(state.scene,true);
})();
