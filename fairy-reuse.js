(() => {
"use strict";
const $=id=>document.getElementById(id),game=$("game"),world=$("world"),targets=$("targets"),player=$("player"),action=$("action"),craft=$("craftBoard"),repair=$("repairBoard"),canvas=$("fx"),ctx=canvas.getContext("2d");
const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches,K1="DolphintouchWakingWoods1",K2="DolphintouchWakingWoods2",K3="DolphintouchWakingWoods3",KEY="DolphintouchWakingWoods4";
function get(k){try{return JSON.parse(localStorage.getItem(k)||"null")}catch(e){return null}}
function fresh(){const p=get(K3)||get(K2)||get(K1);return{stage:0,clean:[],rescued:false,reuses:[],reuseResult:false,habitat:[],habitatChoice:null,patched:[],mended:false,final:false,guardian:p?.guardian==="elf"?"elf":"fairy",sound:p?.sound===true}}
function list(x,len){return [...new Set((Array.isArray(x)?x:[]).filter(i=>Number.isInteger(i)&&i>=0&&i<len))]}
function read(){const z=get(KEY),f=fresh();if(!z||!Number.isInteger(z.stage)||z.stage<0||z.stage>4)return f;return {...f,...z,clean:list(z.clean,6),rescued:z.rescued===true,reuses:list(z.reuses,4),reuseResult:z.reuseResult===true,habitat:list(z.habitat,4),habitatChoice:Number.isInteger(z.habitatChoice)&&z.habitatChoice>=0&&z.habitatChoice<4?z.habitatChoice:null,patched:list(z.patched,3),mended:z.mended===true,final:z.final===true,guardian:z.guardian==="elf"?"elf":"fairy",sound:z.sound===true}}
let state=read(),busy=false,sceneVersion=0,toastId=0,chapterId=0,moveId=0,layer=0,bgCurrent="",px=.5,py=.94,moving=false,drag=false,selectedPatch=null,patchPointer=null,particles=[],ambient=[],W=1,H=1,dpr=1,ac=null;
const BG={sick:"reuse-art/sick-creek.webp",healthy:"reuse-art/healthy-creek.webp",hollow:"reuse-art/hollow.webp",meadow:"reuse-art/meadow.webp"};
const layers=[$("land1"),$("land2")],beings=["fox","moth","tree","water","owl","hare","dragon","stag","dragonfly","dolphin","turtle","phoenix","platypus","possum","bee","wombat"].map($);
const music=new Audio("fairy-music.mp3");music.loop=true;music.volume=.075;
const veil=document.createElement("div");veil.id="removeVeil";$("scene").append(veil);
function save(){try{localStorage.setItem(KEY,JSON.stringify(state))}catch(e){}}
function sound(on,gesture=false){state.sound=!!on;save();$("sound").textContent="♪ Forest sound: "+(state.sound?"On":"Off");$("sound").setAttribute("aria-pressed",String(state.sound));if(!on){music.pause();return}if(gesture){music.play().catch(()=>{});try{ac??=new(window.AudioContext||window.webkitAudioContext)();ac.resume().catch(()=>{})}catch(e){}}}
function chime(f=630){if(!state.sound)return;try{ac??=new(window.AudioContext||window.webkitAudioContext)();if(ac.state==="suspended")ac.resume().catch(()=>{});const t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.type="sine";o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.05,t+.035);g.gain.exponentialRampToValueAtTime(.0001,t+.73);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+.78)}catch(e){}}
function background(name,instant=false){const p=BG[name];if(p===bgCurrent)return;bgCurrent=p;const next=1-layer,L=layers[next],prior=layers[layer];L.style.backgroundImage='url("'+p+'")';L.style.zIndex=2;prior.style.zIndex=1;if(instant){L.style.transition="none";prior.style.transition="none"}L.style.opacity=1;prior.style.opacity=0;layer=next;if(instant)requestAnimationFrame(()=>{L.style.transition="";prior.style.transition=""})}
Object.values(BG).forEach(p=>{const i=new Image();i.src=p});
function clamp(x,a,b){return Math.max(a,Math.min(b,x))}
function at(e,x,y){e.style.left=x*100+"%";e.style.top=y*100+"%";return e}
function reveal(id,x,y){const e=$(id);e.hidden=false;at(e,x,y);return e}
function react(id){const e=$(id);e.classList.remove("react");void e.offsetWidth;e.classList.add("react");setTimeout(()=>e.classList.remove("react"),750)}
function toast(t){$("toast").textContent=t;$("toast").classList.add("show");clearTimeout(toastId);toastId=setTimeout(()=>$("toast").classList.remove("show"),3100)}
function chapter(t){$("chapter").textContent=t;$("chapter").classList.add("show");clearTimeout(chapterId);chapterId=setTimeout(()=>$("chapter").classList.remove("show"),2600)}
function story(label,title,hint,button=null,fn=null){$("eyebrow").textContent=label;$("title").textContent=title;$("hint").textContent=hint;action.hidden=!button;action.textContent=button||"";action.onclick=fn;action.disabled=false}
function status(t=""){const e=$("puzzleStatus");e.textContent=t;e.classList.toggle("show",!!t)}
function stars(){const c=state.stage+(state.final?1:0);$("stars").replaceChildren();for(let i=0;i<5;i++){const x=document.createElement("span");x.textContent="✦";x.className=i<c?"done":i===c?"current":"";$("stars").append(x)}}
function src(m=false){return "wonder-art/"+state.guardian+(m?"-fly":"-idle")+".webp"}
function updateGuardian(){$("playerArt").src=src();$("chooseGuardian").textContent="Guardian: "+(state.guardian==="elf"?"Elf":"Fairy")+" · Change"}
function wander(x,y,glow=true){px=clamp(x,.10,.90);py=clamp(y,.23,.95);at(player,px,py);player.classList.add("moving");if(!moving)$("playerArt").src=src(true);moving=true;game.style.setProperty("--px",((px-.5)*-16).toFixed(1)+"px");game.style.setProperty("--py",((py-.5)*-9).toFixed(1)+"px");clearTimeout(moveId);moveId=setTimeout(()=>{moving=false;player.classList.remove("moving");$("playerArt").src=src()},750);if(glow)burst(px,py,8,"#ffe8b0",.6)}
function btn(cls,id,x,y,label,html,fn){const e=document.createElement("button");e.className="target "+cls;e.id=id;e.type="button";e.setAttribute("aria-label",label);e.title=label;e.innerHTML=html;at(e,x,y);e.onclick=ev=>{ev.stopPropagation();fn(ev)};targets.append(e);return e}
function clear(){targets.replaceChildren();$("symbols").replaceChildren();$("flow").setAttribute("points","");status("");craft.hidden=true;craft.replaceChildren();repair.hidden=true;repair.replaceChildren()}
function closeMenu(){$("menu").hidden=true;$("menuBtn").setAttribute("aria-expanded","false")}
$("menuBtn").onclick=()=>{const o=$("menu").hidden;$("menu").hidden=!o;$("menuBtn").setAttribute("aria-expanded",String(o))};$("sound").onclick=()=>sound(!state.sound,true);
$("chooseGuardian").onclick=()=>{closeMenu();$("choose").hidden=false;$("choose").querySelector("[data-guardian]").focus()};$("closeChoose").onclick=()=>$("choose").hidden=true;
document.querySelectorAll("[data-guardian]").forEach(b=>b.onclick=()=>{state.guardian=b.dataset.guardian;save();updateGuardian();$("choose").hidden=true;toast("Your woodland guardian is ready.")});
$("restart").onclick=()=>{if(confirm("Begin The Forest of Second Chances again? Your original garden and the first three chapters stay safe.")){const keep={guardian:state.guardian,sound:state.sound};state={...fresh(),...keep};save();busy=false;setup(true);closeMenu()}};
document.addEventListener("keydown",e=>{if(e.key==="Escape"){closeMenu();$("choose").hidden=true;$("journal").hidden=true}});
function advance(n){if(busy)return;state.stage=n;save();setup(true);chime(520)}
function setup(announce=false){sceneVersion++;busy=false;selectedPatch=null;patchPointer=null;clear();clearTimeout(toastId);$("toast").classList.remove("show");beings.forEach(e=>{e.hidden=true;e.onclick=null;e.onkeydown=null;e.removeAttribute("tabindex");e.classList.remove("react","awake")});$("rootGarden").replaceChildren();$("doorway").className="";particles=[];game.dataset.stage=state.stage;game.style.setProperty("--sick",state.stage===0&&!state.rescued?Math.max(.02,.34-state.clean.length*.05):0);updateGuardian();stars();sound(state.sound,false);wander(.5,.94,false);$("printIdeas").hidden=!state.final;$("nextChapter").hidden=!state.final;$("smallHint").textContent="❔ Hint";
 if(state.stage===0){background(state.rescued?"healthy":"sick",!bgCurrent);reveal("platypus",.71,.65);if(announce)chapter("The wounded creek");drawClean()}
 if(state.stage===1){background("hollow",!bgCurrent);reveal("possum",.78,.91);if(announce)chapter("The hollow of second lives");drawReuse()}
 if(state.stage===2){background("meadow",!bgCurrent);reveal("bee",.65,.26);if(announce)chapter("The living pollinator meadow");drawHabitat()}
 if(state.stage===3){background("hollow",!bgCurrent);reveal("possum",.18,.33);reveal("wombat",.82,.86);if(announce)chapter("The keeper of repaired things");drawRepair()}
 if(state.stage===4){background("healthy",!bgCurrent);if(announce)chapter("The forest of second chances");drawFinal()}
}
const trash=[
 {name:"discarded fishing line",file:"reuse-art/line.webp",p:[.19,.50],msg:"Fishing line can entangle animals. In real life, tell an adult or wildlife rescue service about trapped wildlife."},
 {name:"dented drink can",file:"reuse-art/can.webp",p:[.50,.50],msg:"A used can belongs in suitable recycling or disposal, not the creek."},
 {name:"discarded plastic bottle",file:"reuse-art/bottle.webp",p:[.81,.50],msg:"Refilling a sturdy reusable bottle can reduce single-use waste."},
 {name:"plastic bag",file:"reuse-art/bag.webp",p:[.18,.77],msg:"Loose plastic bags can harm wildlife. Reusable shopping bags can prevent some of this waste."},
 {name:"broken glass",file:"natural-litter-glass.webp",p:[.50,.77],msg:"Broken glass is sharp. Never pick it up with bare hands; get an adult to arrange safe collection."},
 {name:"discarded paper",file:"natural-litter-paper.webp",p:[.81,.77],msg:"Clean paper may be reused or recycled locally; dirty or contaminated litter needs safe disposal."}
];
function drawClean(){
 clear();game.style.setProperty("--sick",state.rescued?0:Math.max(0,.34-state.clean.length*.05));status(state.clean.length+" / 6 litter pieces removed");
 if(state.rescued){story("The wounded creek","The river can breathe again","The platypus is safe in its restored creek. Follow the woodland path to discover another enchanted friend.","Continue to the next hollow →",()=>advance(1));return}
 if(state.clean.length===trash.length){
  story("The wounded creek","All the human litter is gone","Release the restored stream. The guardian's magic carries rubbish away safely, not into any natural hollow.","✦ Restore the creek",()=>{if(busy)return;busy=true;action.disabled=true;burst(.5,.5,135,"#bff4df",2.6);chime(790);const v=sceneVersion;setTimeout(()=>{if(v!==sceneVersion)return;state.rescued=true;save();busy=false;background("healthy");reveal("platypus",.51,.65);react("platypus");drawClean();chapter("Life returns to the stream")},reduce?100:1000)});return
 }
 story("The wounded creek","Find the things people left behind","Human litter is hurting the creek. Touch or sweep your magical light across each piece; the guardian will return it for safe human collection.");
 trash.forEach((t,i)=>{if(state.clean.includes(i))return;btn("cleanup "+(i===0?"line":""),"cleanup-"+i,...t.p,"Remove "+t.name,'<img src="'+t.file+'" alt="">',()=>collectTrash(i))})
}
function collectTrash(i){
 if(state.stage!==0||state.clean.includes(i)||busy)return;
 const t=trash[i];state.clean.push(i);save();wander(t.p[0],clamp(t.p[1]+.1,.26,.94));burst(...t.p,28,"#ffe0a9",1.1);chime(630+i*50);react("platypus");drawClean();const im=document.createElement("img");im.src=t.file;im.alt="";im.className="scrapFlight";at(im,...t.p);world.append(im);setTimeout(()=>im.remove(),1150);toast(t.msg)
}
const reuses=[
 {before:"jar",original:"An intact clean jar",after:"buttons",result:"A button and thread jar",hint:"Use a clean intact jar to hold sewing buttons or thread. Never reuse broken glass."},
 {before:"cardboard",original:"Clean scrap cardboard",after:"bookmarks",result:"Two handmade bookmarks",hint:"Turn strong clean cardboard into bookmarks for people to reuse."},
 {before:"cloth",original:"A clean fabric offcut",after:"pouch",result:"A patchwork cloth pouch",hint:"Save suitable clean cloth to sew a useful pouch or repair another item."},
 {before:"paper",original:"Clean scrap paper",after:"notepad",result:"A little reuse notepad",hint:"Bind usable sheets into a notepad for sketches or lists."}
];
function nextReuse(){return reuses.findIndex((_,i)=>!state.reuses.includes(i))}
function image(name){const im=document.createElement("img");im.src="reuse-art/"+name+".webp";im.alt="";return im}
function workPanel(){craft.hidden=false;craft.classList.remove("habitatChoiceBox");const work=document.createElement("div");work.className="workScene";craft.append(work);return work}
function reuseSummary(){
 craft.hidden=false;craft.classList.remove("habitatChoiceBox");const grid=document.createElement("div");grid.className="reuseSummary";reuses.forEach(r=>{const a=document.createElement("article");a.append(image(r.after));const t=document.createElement("strong");t.textContent=r.result;a.append(t);grid.append(a)});craft.append(grid)
}
function drawReuse(){
 clear();status(state.reuses.length+" / 4 second lives");
 if(state.reuseResult){
  const i=state.reuses.at(-1);const r=reuses[i];if(!r){state.reuseResult=false;save();drawReuse();return}const work=workPanel(),orig=image(r.before),after=image(r.after),arrow=document.createElement("span"),label=document.createElement("span");arrow.className="craftArrow";arrow.textContent="✧ →";after.className="result";label.className="workLabel";label.textContent=r.result;work.append(orig,arrow,after,label);
  story("The hollow of second lives","A new life for something old",r.hint,state.reuses.length===4?"See your four second lives →":"Try another clean material →",()=>{state.reuseResult=false;save();drawReuse()});return
 }
 if(state.reuses.length===4){reuseSummary();story("The hollow of second lives","Nothing useful needs to be wasted","These clean objects can be used again in people's homes. The forest itself stays natural and free of rubbish.","Visit the pollinator meadow →",()=>advance(2));return}
 const i=nextReuse(),r=reuses[i],w=workPanel();const label=document.createElement("span");label.className="workLabel";label.textContent=r.original;w.append(image(r.before),label);
 const choices=document.createElement("div");choices.className="craftOptions";const order=[(i+1)%4,i,(i+3)%4];if(i%2)order.reverse();
 order.forEach(n=>{const b=document.createElement("button");b.className="craftChoice";b.id="reuse-choice-"+n;b.type="button";b.append(image(reuses[n].after));const t=document.createElement("span");t.textContent=reuses[n].result;b.append(t);b.onclick=()=>chooseReuse(i,n);choices.append(b)});craft.append(choices);
 story("The hollow of second lives",r.original,"The brushtail possum has rescued this clean material from the human world. Which useful second life belongs to it?")
}
function chooseReuse(i,n){
 if(busy||state.reuses.includes(i))return;
 if(i!==n){toast("That is a lovely idea for another material. Choose a second life made from this one.");react("possum");return}
 busy=true;const b=$("reuse-choice-"+n);b.classList.add("correct");burst(.5,.43,65,"#ffe5b0",1.7);react("possum");chime(735+i*70);const v=sceneVersion;setTimeout(()=>{if(v!==sceneVersion)return;state.reuses.push(i);state.reuseResult=true;save();busy=false;drawReuse()},reduce?80:650)
}
const habitats=[
 {title:"Homes for tiny insects",p:[.18,.72],art:"reuse-art/leaf-litter.webp",choices:["Clear every fallen leaf","Keep some fallen leaves where safe"],right:1,lesson:"Natural leaf litter gives insects and decomposers places to live."},
 {title:"Shelter for wildlife",p:[.78,.70],art:"reuse-art/logs.webp",choices:["Keep natural fallen branches where safe","Leave plastic ribbons for nests"],right:0,lesson:"Natural logs, hollows and branches shelter wildlife. Plastic ribbon can entangle animals."},
 {title:"Food for native pollinators",p:[.33,.5],art:"reuse-art/native-flowers.webp",choices:["Put plastic flowers in the meadow","Grow suitable local native flowering plants"],right:1,lesson:"Real native flowers provide nectar and pollen. Choose species suited to your area."},
 {title:"A little water for garden insects",p:[.69,.47],art:"reuse-art/water-dish.webp",choices:["A clean shallow dish with landing pebbles in a tended garden","A deep uncovered bucket"],right:0,lesson:"In a tended garden, clean shallow water with landing stones is safer for insects. Refresh regularly."}
];
function growingHabitat(){state.habitat.forEach(i=>{const item=habitats[i],im=document.createElement("img");im.className="habitatSprite";im.src=item.art;im.alt="";at(im,...item.p);$("symbols").append(im)})}
function drawHabitat(){
 clear();growingHabitat();status(state.habitat.length+" / 4 living habitats");
 if(state.habitat.length===4){story("The living pollinator meadow","The insects remember where to come","The bee returns to flowers, water and natural shelter. Keep litter out of natural habitats and reuse clean human items at home.","Visit the wombat's repair nook →",()=>advance(3));react("bee");return}
 if(state.habitatChoice!==null&&!state.habitat.includes(state.habitatChoice)){
  const i=state.habitatChoice,h=habitats[i];craft.hidden=false;craft.className="habitatChoiceBox";const q=document.createElement("p");q.textContent=h.title;craft.append(q);h.choices.forEach((c,n)=>{const b=document.createElement("button");b.id="habitat-option-"+n;b.type="button";b.textContent=c;b.onclick=()=>chooseHabitat(i,n);craft.append(b)});
  story("The living pollinator meadow","Choose what helps nature thrive","The bee is waiting for a safe, living place. Choose the kinder action.");return
 }
 craft.classList.remove("habitatChoiceBox");story("The living pollinator meadow","Bring life back to the meadow","Touch the four glowing patches. Choose what genuinely helps wildlife rather than leaving human litter behind.");
 habitats.forEach((h,i)=>{if(state.habitat.includes(i))return;btn("habitat","habitat-"+i,...h.p,"Help "+h.title,"✧",()=>{state.habitatChoice=i;save();wander(...h.p);drawHabitat()})})
}
function chooseHabitat(i,n){if(busy||state.habitat.includes(i))return;const h=habitats[i];if(n!==h.right){toast("Think of what grows, shelters or safely nourishes living creatures.");react("bee");return}busy=true;burst(...h.p,48,"#d0efac",1.4);react("bee");chime(670+i*60);const v=sceneVersion;setTimeout(()=>{if(v!==sceneVersion)return;state.habitat.push(i);state.habitatChoice=null;save();busy=false;drawHabitat();toast(h.lesson);if(state.habitat.length===4)chapter("The meadow awakens")},reduce?80:500)}
const patchNames=["circle","diamond","heart"],patchSymbols=["●","◆","♥"],positions=[.30,.50,.71];
function drawRepair(){
 clear();
 if(state.mended){story("Keeper of repaired things","A useful satchel lives again","Instead of throwing away fabric, a small repair gives a useful bag a longer life. Let the human owner use it again.","Return to the healed creek →",()=>advance(4));status("A bag repaired and ready to reuse");repair.hidden=false;repair.replaceChildren();const sc=document.createElement("div");sc.className="repairScene";sc.append(image("satchel-after"));repair.append(sc);return}
 repair.hidden=false;const scene=document.createElement("div");scene.className="repairScene";const bag=document.createElement("div");bag.className="bagWrap";bag.append(image("satchel-before"));scene.append(bag);repair.append(scene);
 patchNames.forEach((shape,i)=>{const e=document.createElement("button");e.id="socket-"+i;e.type="button";e.className="repairSocket"+(state.patched.includes(i)?" filled":"");e.dataset.shape=shape;e.setAttribute("aria-label","Repair "+shape+" patch position");e.textContent=patchSymbols[i];e.style.left=positions[i]*100+"%";e.onclick=()=>applyPatch(i);e.disabled=state.patched.includes(i);bag.append(e)});
 const tray=document.createElement("div");tray.className="patchTray";patchNames.forEach((shape,i)=>{const b=document.createElement("button");b.id="patch-"+i;b.type="button";b.className="patchPiece"+(selectedPatch===i?" selected":"")+(state.patched.includes(i)?" used":"");b.dataset.shape=shape;b.textContent=patchSymbols[i];b.setAttribute("aria-label","Choose "+shape+" fabric patch");b.disabled=state.patched.includes(i);b.onclick=()=>{if(state.patched.includes(i))return;selectedPatch=i;tray.querySelectorAll(".patchPiece").forEach(e=>e.classList.toggle("selected",e===b));toast("Now place the "+shape+" patch on its matching worn spot.")};b.onpointerdown=e=>{if(state.patched.includes(i))return;selectedPatch=i;patchPointer={id:e.pointerId,shape:i,button:b,startX:e.clientX,startY:e.clientY};b.classList.add("selected");try{b.setPointerCapture(e.pointerId)}catch(err){}};b.onpointermove=e=>{if(patchPointer?.id===e.pointerId&&Math.hypot(e.clientX-patchPointer.startX,e.clientY-patchPointer.startY)>12)b.classList.add("dragging")};b.onpointerup=e=>{if(patchPointer?.id!==e.pointerId)return;const moved=Math.hypot(e.clientX-patchPointer.startX,e.clientY-patchPointer.startY)>12;patchPointer=null;b.classList.remove("dragging");if(moved){const hit=document.elementFromPoint(e.clientX,e.clientY)?.closest(".repairSocket");if(hit){const j=Number(hit.id.split("-")[1]);applyPatch(j)}}};tray.append(b)});repair.append(tray);
 status(state.patched.length+" / 3 fabric patches");
 if(state.patched.length===3){story("Keeper of repaired things","The patches fit perfectly","The wombat will finish the magical stitching. Repairing clean fabric keeps useful things in use.","✧ Stitch the bag",finishRepair)}
 else story("Keeper of repaired things","Give tired fabric a new life","Choose a fabric shape and touch its matching worn spot, or drag it onto the bag. The wombat helps you repair it.")
}
function applyPatch(i){
 if(busy||state.patched.includes(i))return;if(selectedPatch===null){toast("Choose a patch from the tray first.");return}
 if(selectedPatch!==i){toast("Try the same shape as the worn spot. Every piece has a place.");return}
 state.patched.push(i);selectedPatch=null;save();burst(.35+i*.15,.52,45,"#ffe6ae",1.15);react("wombat");tonePatch(i);drawRepair()
}
function tonePatch(i){chime(590+i*85)}
function finishRepair(){if(busy||state.patched.length<3)return;busy=true;action.disabled=true;action.textContent="Stitching with magic…";const v=sceneVersion;for(let i=0;i<6;i++){setTimeout(()=>{if(v===sceneVersion)burst(.35+(i%3)*.15,.52,16,"#ffe3a4",.8)},i*160)}setTimeout(()=>{if(v!==sceneVersion)return;state.mended=true;save();busy=false;drawRepair();chapter("The satchel has a second life");chime(820)},reduce?120:1350)}
const journalData=[
 ["fox","Golden fox","wonder-art/fox.webp","Trust the quiet path.",1],["moth","Moon moth","wonder-art/moth.webp","Even a little light matters.",1],["tree","Dreaming oak","wonder-art/tree.webp","Everything that grows belongs.",1],["water","Water spirit","wonder-art/water.webp","What we protect returns to life.",1],
 ["hare","Moonseed hare","beyond-art/hare.webp","Small beginnings carry great life.",2],["owl","Whispering owl","beyond-art/owl.webp","Listen before you speak.",2],["dragon","Crystal dragon","beyond-art/dragon.webp","Patience carries light through darkness.",2],["stag","Silver star stag","beyond-art/stag.webp","The stars guide wandering hearts.",2],
 ["dragonfly","Golden dragonfly","dream-art/dragonfly.webp","Change can reveal a doorway.",3],["dolphin","Pearl dolphin","dream-art/dolphin.webp","Listen to the world beyond what you can see.",3],["turtle","Ancient sea turtle","dream-art/turtle.webp","Carry your home with gentle courage.",3],["phoenix","Sunwind phoenix","dream-art/phoenix.webp","An ending can become a beginning.",3],
 ["platypus","Silver creek platypus","reuse-art/platypus.webp","Clean waterways are a gift to every living creature.",4],["possum","Second-life possum","reuse-art/possum.webp","A useful thing may have another life.",4],["bee","Blue-banded meadow bee","reuse-art/bee.webp","Give real flowers and safe natural habitats a chance.",4],["wombat","Mending wombat","reuse-art/wombat.webp","Care for what you have; repair before replacing.",4]];
function met(i){const a=get(K1),b=get(K2),c=get(K3);if(i<4)return a?.stage>i||a?.gate===true;if(i<8){if(b?.final)return true;return i===4?b?.stage>0||b?.garden>=2:i===5?b?.stage>1||b?.found?.includes(0):i===6?b?.stage>2||b?.caveRound>=2:b?.stage>3||b?.starRound>=2}if(i<12){if(c?.final)return true;return i===8?c?.portal:i===9?c?.pearls?.length===4:i===10?c?.shell:c?.route>=2}return i===12?state.rescued:i===13?state.reuses.length===4:i===14?state.habitat.length===4:state.mended}
function journal(){closeMenu();const grid=$("journalGrid");grid.replaceChildren();let count=0;journalData.forEach(([id,name,file,msg],i)=>{const yes=met(i);if(yes)count++;const a=document.createElement("article");a.className=yes?"":"locked";const im=document.createElement("img");im.src=file;im.alt="";const title=document.createElement("strong");title.textContent=yes?name:"Undiscovered spirit";const desc=document.createElement("p");desc.textContent=yes?msg:"Discover this being on your travels.";a.append(im,title,desc);grid.append(a)});$("journalProgress").textContent=count+" of 16 spirits discovered across the four chapters. Your discoveries are saved.";$("journal").hidden=false;$("closeJournal").focus()}
$("journalBtn").onclick=journal;$("closeJournal").onclick=()=>$("journal").hidden=true;
function drawFinal(){
 clear();$("smallHint").textContent="❔ Hint";$("nextChapter").hidden=!state.final;reveal("platypus",.26,.67);reveal("possum",.70,.31);reveal("bee",.46,.33);reveal("wombat",.78,.91);
 if(!state.final){$("doorway").className="reveal";story("The forest of second chances","The woodland remembers your care","You removed litter, gave clean materials new lives, sheltered insects and repaired a satchel. Let the spirits bring the restored world to life.","✦ Celebrate the healed forest",()=>{if(busy)return;busy=true;action.disabled=true;$("doorway").className="open";burst(.5,.45,170,"#e5ffd4",2.6);chime(835);const v=sceneVersion;setTimeout(()=>{if(v!==sceneVersion)return;state.final=true;save();busy=false;stars();drawFinal();chapter("The forest is alive again");burst(.5,.45,170,"#ffedab",2.9)},reduce?120:1400)});return}
 $("doorway").className="";$("printIdeas").hidden=false;stars();status("Chapter Four is complete");story("The forest of second chances","Small acts can change the world","The forest has healed, but the river carries its magic all the way to the sea. Follow it to Chapter Five. Your spirit journal and printable reuse ideas are still here.","Continue to Chapter Five →",()=>location.href="fairy-tides.html");$("smallHint").textContent="✧ Spirit journal";
 ["platypus","possum","bee","wombat"].forEach((id,i)=>{const e=$(id),j=journalData[12+i];e.tabIndex=0;e.setAttribute("role","button");e.setAttribute("aria-label","Listen to "+j[1]);e.onclick=()=>{react(id);const x=parseFloat(e.style.left)/100,y=parseFloat(e.style.top)/100;wander(x,clamp(y+.12,.3,.94));burst(x,y,37,["#b9f9ff","#ffeac0","#d3efa8","#ffe0af"][i],1.4);toast(j[1]+": "+j[3]);chime(610+i*70)};e.onkeydown=ev=>{if(ev.key==="Enter"||ev.key===" "){ev.preventDefault();e.click()}}})
}
function point(e){const r=world.getBoundingClientRect();return [(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]}
function checkCleanup(e){if(state.stage!==0||busy||state.clean.length===6)return;for(let i=0;i<trash.length;i++){if(state.clean.includes(i))continue;const t=$("cleanup-"+i);if(!t)continue;const r=t.getBoundingClientRect();if(Math.hypot(e.clientX-r.x-r.width/2,e.clientY-r.y-r.height/2)<r.width*.45){collectTrash(i);break}}}
world.addEventListener("pointerdown",e=>{if(e.target.closest("#craftBoard,#repairBoard"))return;drag=true;if(state.stage===0){try{world.setPointerCapture(e.pointerId)}catch(err){}checkCleanup(e)}});
world.addEventListener("pointermove",e=>{if(!drag||e.target.closest("#craftBoard,#repairBoard"))return;if(state.stage===0)checkCleanup(e);else if(!e.target.closest(".target,.creature")){const xy=point(e);if(Math.hypot(xy[0]-px,xy[1]-py)>.075)wander(...xy,false)}});
window.addEventListener("pointerup",()=>drag=false);world.addEventListener("pointercancel",()=>drag=false);
world.addEventListener("click",e=>{if(!e.target.closest(".target,.creature,#craftBoard,#repairBoard"))wander(...point(e),false)});
world.addEventListener("keydown",e=>{if(e.target.closest("#craftBoard,#repairBoard"))return;if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key))return;e.preventDefault();wander(px+(e.key==="ArrowRight"?.075:e.key==="ArrowLeft"?-.075:0),py+(e.key==="ArrowDown"?.075:e.key==="ArrowUp"?-.075:0),false)});
$("smallHint").onclick=()=>{if(state.stage===4&&state.final){journal();return}if(state.stage===0)toast(state.rescued?"The platypus stays here in the clean creek. Continue to the next hollow.":"Touch or sweep over each piece of discarded litter. The guardian handles it with magic.");else if(state.stage===1)toast(state.reuses.length===4?"Visit the meadow.":state.reuseResult?"Look at the new useful object, then continue.":"Choose the new object made from the clean material shown above.");else if(state.stage===2)toast(state.habitat.length===4?"Visit the repair nook.":state.habitatChoice===null?"Touch a glowing habitat patch.":"Choose real living habitat, not human litter.");else if(state.stage===3)toast(state.mended?"Return to the healed creek.":state.patched.length===3?"Finish the magical stitches.":"Select a fabric shape, then tap its matching place on the satchel.");else toast(state.final?"Open the spirit journal or find the printable reuse ideas in the menu.":"Celebrate the healed forest.")};
function resize(){const r=world.getBoundingClientRect();W=Math.max(1,r.width);H=Math.max(1,r.height);dpr=Math.min(2,devicePixelRatio||1);canvas.width=W*dpr;canvas.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);ambient=Array.from({length:reduce?10:42},(_,i)=>({x:Math.random(),y:Math.random(),seed:Math.random()*6.28,r:.8+Math.random()*2.1,kind:i%8===0?"leaf":"light"}))}
new ResizeObserver(resize).observe(world);resize();
function burst(x,y,n,color="#ffe8b1",duration=1){const count=reduce?Math.min(n,8):n;for(let i=0;i<count;i++){const a=Math.random()*Math.PI*2,s=.04+Math.random()*.21;particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-.05,age:0,max:duration*(.6+Math.random()*.6),r:1+Math.random()*2.8,color})}if(particles.length>460)particles.splice(0,particles.length-460)}
let last=performance.now();function animate(now){const dt=Math.min(.033,(now-last)/1000);last=now;ctx.clearRect(0,0,W,H);const t=now/1000,color=state.stage===0&&!state.rescued?"#b0d7c1":state.stage===2?"#d9f5ad":"#ffe5b0";for(const p of ambient){const x=(p.x+(reduce?0:Math.sin(t*.15+p.seed)*.045))*W,y=((p.y+(reduce?0:t*.006))%1)*H;ctx.globalAlpha=.12+.42*(Math.sin(t*1.1+p.seed)*.5+.5);ctx.fillStyle=color;ctx.shadowColor=color;ctx.shadowBlur=p.kind==="leaf"?0:10;ctx.beginPath();if(p.kind==="leaf")ctx.ellipse(x,y,4,1.6,t*.6+p.seed,0,Math.PI*2);else ctx.arc(x,y,p.r,0,Math.PI*2);ctx.fill()}
 for(let i=particles.length-1;i>=0;i--){const p=particles[i];p.age+=dt;if(p.age>=p.max){particles.splice(i,1);continue}p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=.04*dt;ctx.globalAlpha=1-p.age/p.max;ctx.fillStyle=p.color;ctx.shadowColor=p.color;ctx.shadowBlur=10;ctx.beginPath();ctx.arc(p.x*W,p.y*H,p.r,0,6.283);ctx.fill()}ctx.globalAlpha=1;ctx.shadowBlur=0;requestAnimationFrame(animate)}
requestAnimationFrame(animate);
setInterval(()=>{if(reduce||document.hidden)return;if(!$("bee").hidden){const t=performance.now()/1000;at($("bee"),.52+.20*Math.sin(t*.65),.25+.09*Math.cos(t*.73))}if(state.stage===4&&state.final)burst(.22+Math.random()*.56,.32+Math.random()*.38,10,"#d0ffcb",1.3)},2900);
document.addEventListener("visibilitychange",()=>{if(document.hidden)music.pause();else if(state.sound&&ac)music.play().catch(()=>{})});
setup(false);
})();
