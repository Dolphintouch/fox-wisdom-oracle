(() => {
"use strict";
const $=id=>document.getElementById(id),game=$("game"),world=$("world"),targets=$("targets"),player=$("player"),action=$("action"),canvas=$("fx"),ctx=canvas.getContext("2d"),board=$("mirrorBoard");
const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches,K1="DolphintouchWakingWoods1",K2="DolphintouchWakingWoods2",KEY="DolphintouchWakingWoods3";
function get(k){try{return JSON.parse(localStorage.getItem(k)||"null")}catch(e){return null}}
function fresh(){const p=get(K2)||get(K1);return{stage:0,portal:false,pearls:[],shell:false,route:0,ring:0,mirrorRound:0,deck:[],matched:[],final:false,guardian:p?.guardian==="elf"?"elf":"fairy",sound:p?.sound===true}}
function n(x,max){return Number.isInteger(x)?Math.min(max,Math.max(0,x)):0}
function read(){const z=get(KEY),f=fresh();if(!z||!Number.isInteger(z.stage)||z.stage<0||z.stage>4)return f;return {...f,...z,stage:n(z.stage,4),portal:z.portal===true,pearls:[...new Set((Array.isArray(z.pearls)?z.pearls:[]).filter(i=>[0,2,5,7].includes(i)))],shell:z.shell===true,route:n(z.route,2),ring:n(z.ring,6),mirrorRound:n(z.mirrorRound,2),deck:Array.isArray(z.deck)?z.deck.filter(i=>Number.isInteger(i)&&i>=0&&i<12):[],matched:[...new Set((Array.isArray(z.matched)?z.matched:[]).filter(i=>Number.isInteger(i)&&i>=0&&i<12))],final:z.final===true,guardian:z.guardian==="elf"?"elf":"fairy",sound:z.sound===true}}
let state=read();let sceneVersion=0,busy=false,echoVisible=false,echoBusy=false,chosen=[],mirrorLock=false,toastId=0,chapterId=0,flyTimer=0,layer=0,bgCurrent="",px=.5,py=.9,move=false,dragging=false,particles=[],ambient=[],W=1,H=1,dpr=1,ac=null;
const BG={door:"beyond-art/starlight.webp",tide:"dream-art/tide.webp",sky:"dream-art/sky.webp",mirror:"dream-art/mirror.webp",final:"dream-art/dream-sanctuary.webp"};
const layers=[$("land1"),$("land2")],beings=["fox","moth","tree","water","owl","hare","dragon","stag","dragonfly","dolphin","turtle","phoenix"].map($);
const music=new Audio("fairy-music.mp3");music.loop=true;music.volume=.075;
function save(){try{localStorage.setItem(KEY,JSON.stringify(state))}catch(e){}}
function sound(on,gesture=false){state.sound=!!on;save();$("sound").textContent="♪ Forest sound: "+(state.sound?"On":"Off");$("sound").setAttribute("aria-pressed",String(state.sound));if(!on){music.pause();return}if(gesture){music.play().catch(()=>{});try{ac??=new(window.AudioContext||window.webkitAudioContext)();ac.resume().catch(()=>{})}catch(e){}}}
function chime(f=630){if(!state.sound)return;try{ac??=new(window.AudioContext||window.webkitAudioContext)();if(ac.state==="suspended")ac.resume().catch(()=>{});const t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.type="sine";o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.055,t+.04);g.gain.exponentialRampToValueAtTime(.0001,t+.7);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+.76)}catch(e){}}
function background(name,instant=false){const p=BG[name];if(p===bgCurrent)return;bgCurrent=p;const next=1-layer,L=layers[next],prior=layers[layer];L.style.backgroundImage='url("'+p+'")';L.style.zIndex=2;prior.style.zIndex=1;if(instant){L.style.transition="none";prior.style.transition="none"}L.style.opacity=1;prior.style.opacity=0;layer=next;if(instant)requestAnimationFrame(()=>{L.style.transition="";prior.style.transition=""})}
Object.values(BG).forEach(p=>{const i=new Image();i.src=p});
function clamp(x,a,b){return Math.max(a,Math.min(b,x))}
function at(e,x,y){e.style.left=x*100+"%";e.style.top=y*100+"%";return e}
function reveal(id,x,y){const e=$(id);e.hidden=false;at(e,x,y);return e}
function react(id){const e=$(id);e.classList.remove("react");void e.offsetWidth;e.classList.add("react");setTimeout(()=>e.classList.remove("react"),750)}
function toast(t){$("toast").textContent=t;$("toast").classList.add("show");clearTimeout(toastId);toastId=setTimeout(()=>$("toast").classList.remove("show"),2700)}
function chapter(t){$("chapter").textContent=t;$("chapter").classList.add("show");clearTimeout(chapterId);chapterId=setTimeout(()=>$("chapter").classList.remove("show"),2600)}
function story(label,title,hint,button=null,fn=null){$("eyebrow").textContent=label;$("title").textContent=title;$("hint").textContent=hint;action.hidden=!button;action.textContent=button||"";action.onclick=fn;action.disabled=false}
function status(t=""){const e=$("puzzleStatus");e.textContent=t;e.classList.toggle("show",!!t)}
function stars(){const c=state.stage+(state.final?1:0);$("stars").replaceChildren();for(let i=0;i<5;i++){const x=document.createElement("span");x.textContent="✦";x.className=i<c?"done":i===c?"current":"";$("stars").append(x)}}
function src(moving=false){return "wonder-art/"+state.guardian+(moving?"-fly":"-idle")+".webp"}
function updateGuardian(){$("playerArt").src=src();$("chooseGuardian").textContent="Guardian: "+(state.guardian==="elf"?"Elf":"Fairy")+" · Change"}
function wander(x,y,glow=true){px=clamp(x,.10,.90);py=clamp(y,.23,.95);at(player,px,py);player.classList.add("moving");if(!move)$("playerArt").src=src(true);move=true;game.style.setProperty("--px",((px-.5)*-16).toFixed(1)+"px");game.style.setProperty("--py",((py-.5)*-9).toFixed(1)+"px");clearTimeout(flyTimer);flyTimer=setTimeout(()=>{move=false;player.classList.remove("moving");$("playerArt").src=src()},750);if(glow)burst(px,py,8,"#ffe8b0",.6)}
function btn(cls,id,x,y,label,html,fn){const b=document.createElement("button");b.className="target "+cls;b.id=id;b.type="button";b.setAttribute("aria-label",label);b.title=label;b.innerHTML=html;at(b,x,y);b.onclick=e=>{e.stopPropagation();fn(e)};targets.append(b);return b}
function clear(){targets.replaceChildren();$("symbols").replaceChildren();$("flow").setAttribute("points","");status("")}
function closeMenu(){$("menu").hidden=true;$("menuBtn").setAttribute("aria-expanded","false")}
$("menuBtn").onclick=()=>{const o=$("menu").hidden;$("menu").hidden=!o;$("menuBtn").setAttribute("aria-expanded",String(o))};
$("sound").onclick=()=>sound(!state.sound,true);$("chooseGuardian").onclick=()=>{closeMenu();$("choose").hidden=false;$("choose").querySelector("[data-guardian]").focus()};$("closeChoose").onclick=()=>$("choose").hidden=true;
document.querySelectorAll("[data-guardian]").forEach(b=>b.onclick=()=>{state.guardian=b.dataset.guardian;save();updateGuardian();$("choose").hidden=true;toast("Your guardian is ready.")});
$("restart").onclick=()=>{if(confirm("Start The River of Dreams again? Your first two chapters and original garden stay safe.")){const keep={guardian:state.guardian,sound:state.sound};state={...fresh(),...keep};save();busy=false;setup(true);closeMenu()}};
document.addEventListener("keydown",e=>{if(e.key==="Escape"){closeMenu();$("choose").hidden=true;$("journal").hidden=true}});
function advance(s){if(busy)return;state.stage=s;save();setup(true);chime(530)}
function setup(announce=false){$("smallHint").textContent="❔ Hint";sceneVersion++;busy=false;echoVisible=false;echoBusy=false;chosen=[];mirrorLock=false;clear();board.hidden=true;board.replaceChildren();clearTimeout(toastId);$("toast").classList.remove("show");beings.forEach(e=>{e.hidden=true;e.onclick=null;e.onkeydown=null;e.removeAttribute("tabindex");e.classList.remove("react","awake")});$("rootGarden").replaceChildren();$("doorway").className="";particles=[];game.dataset.stage=state.stage;updateGuardian();stars();sound(state.sound,false);wander(.5,.94,false);
 if(state.stage===0){background("door",!bgCurrent);reveal("dragonfly",.55,.33);if(announce)chapter("The doorway in the living tree");drawDoor()}
 if(state.stage===1){background("tide",!bgCurrent);reveal("dolphin",.38,.35);reveal("turtle",.77,.72);if(announce)chapter("The hidden ocean");drawTide()}
 if(state.stage===2){background("sky",!bgCurrent);reveal("phoenix",.30,.29);if(announce)chapter("The kingdom of wind");drawSky()}
 if(state.stage===3){background("mirror",!bgCurrent);if(announce)chapter("The moon mirror grotto");drawMirrors()}
 if(state.stage===4){background("final",!bgCurrent);if(announce)chapter("The sanctuary of dreams");drawFinal()}
}
function drawDoor(){
 clear();
 if(state.portal){$("doorway").className="reveal";story("The living tree","The dragonfly has opened a doorway","The roots shine with a turquoise light. Beyond them lies a hidden world beneath the water.","Dive through the living doorway →",()=>advance(1));status("A new world is opened");return}
 story("The living tree","A golden dragonfly knows the way","Touch the golden light beneath the dragonfly. It will open the ancient tree’s hidden doorway.");
 const e=btn("doorkey","door-key",.52,.58,"Touch the dragonfly’s golden light","✦",openLivingDoor);
 $("dragonfly").onclick=openLivingDoor;$("dragonfly").style.pointerEvents="auto";
}
function openLivingDoor(){if(state.portal||busy)return;busy=true;clear();wander(.52,.72);$("doorway").className="open";burst(.5,.49,115,"#ffe9b0",2);react("dragonfly");chime(785);const v=sceneVersion;setTimeout(()=>{if(v!==sceneVersion)return;state.portal=true;save();busy=false;chapter("The roots part in golden light");drawDoor()},reduce?90:1150)}
const shellSites=[[.18,.25],[.44,.24],[.75,.25],[.22,.47],[.48,.48],[.78,.49],[.30,.73],[.68,.75]];
const pearlSet=[0,2,5,7];
const pearlSvg='<svg viewBox="0 0 40 40" width="33" height="33" aria-hidden="true"><path d="M4 23C4 11 13 4 20 4c9 0 16 9 16 19 0 8-9 10-16 10S4 31 4 23Z" fill="#c8e9ec" stroke="#e8fdff"/><path d="M20 7v22M10 11l8 18M30 11l-8 18M5 22l29 0" stroke="#89aebb" stroke-width="1.4" fill="none"/><circle cx="20" cy="22" r="7" fill="#fff8e5" stroke="#f7d497" stroke-width="1.3"/></svg>';
function drawTide(){
 clear();
 if(state.shell){story("The hidden ocean","The ocean spirits are free","The dolphin sings across the water and the turtle rises on a silver current. Follow their light to the sky kingdom.","Rise into the sky kingdom →",()=>advance(2));status("The ocean spirits awakened");reveal("dolphin",.37,.38);reveal("turtle",.72,.70);return}
 if(state.pearls.length===4){
  story("The hidden ocean","The turtle remembers the tides","Choose the shell with a spiral, the shape that curls like a gentle wave, to open the silver current.");status("4 / 4 pearl lights");
  [["fan","◒",.22],["spiral","🌀",.5],["star","✧",.78]].forEach(([id,icon,x])=>btn("shell","shell-"+id,x,.62,"Choose "+id+" shell",icon,()=>{if(id!=="spiral"){toast("The turtle looks towards the curl of the flowing tide.");react("turtle");return}state.shell=true;save();burst(.5,.60,110,"#c2f5ff",2);reveal("turtle",.65,.44);react("dolphin");chime(790);chapter("The silver current awakens");drawTide()}));return
 }
 status(state.pearls.length+" / 4 pearl lights");
 if(!echoVisible)story("The hidden ocean","Listen with the dolphin","The dolphin's magical echo will reveal hidden pearl lights beneath the water. Select its call, then look for the shining shells.","◉ Send an echo",callEcho);
 else story("The hidden ocean","Follow the echoes","Touch the shells that glow with a pearl. The dolphin is showing you which ones hold the lost lights.","◉ Echo again",callEcho);
 shellSites.forEach((p,i)=>{if(state.pearls.includes(i))return;const shining=echoVisible&&pearlSet.includes(i),empty=echoVisible&&!pearlSet.includes(i);const e=btn("echo "+(shining?"shining":empty?"empty":""),"pearl-"+i,...p,shining?"Gather glowing pearl "+(i+1):"Hidden shell "+(i+1),shining?pearlSvg:empty?"◒":"❧",()=>{
   if(echoBusy)return;if(!echoVisible){toast("Ask the dolphin to send its echo first.");return}
   if(!pearlSet.includes(i)){toast("Just an empty shell. The pearl shines more brightly.");return}
   if(state.pearls.includes(i))return;state.pearls.push(i);save();wander(p[0],p[1]);burst(...p,33,"#d1f5ff",1.4);reveal("dolphin",clamp(p[0],.28,.70),clamp(p[1]-.12,.24,.64));react("turtle");chime(660+i*40);drawTide()
  });e.setAttribute("data-shines",String(shining))});
}
function callEcho(){
 if(echoBusy||state.pearls.length>=4)return;echoBusy=true;action.disabled=true;action.textContent="Listening…";const v=sceneVersion;react("dolphin");chime(860);for(let i=0;i<3;i++)setTimeout(()=>{
  if(v!==sceneVersion)return;const w=document.createElement("span");w.id="echoWave";const d=$("dolphin");at(w,parseFloat(d.style.left)/100||.4,parseFloat(d.style.top)/100||.35);$("symbols").append(w);setTimeout(()=>w.remove(),1700)
 },i*160);setTimeout(()=>{if(v!==sceneVersion)return;echoBusy=false;echoVisible=true;drawTide();toast("The hidden pearl lights sparkle in response.")},reduce?100:1020)
}
const routes=[[[.20,.74],[.45,.57],[.72,.37],[.49,.20],[.80,.18]],[[.77,.75],[.52,.59],[.23,.45],[.46,.26],[.22,.18],[.72,.15]]];
function drawSky(){
 clear();
 if(state.route>=2){story("The kingdom of wind","You have ridden the dawn and moon winds","The phoenix carries your light toward a grotto of enchanted moon mirrors.","Follow the phoenix to the moon mirrors →",()=>advance(3));status("2 / 2 wind paths completed");return}
 const p=routes[state.route];state.ring=Math.min(state.ring,p.length);
 if(state.ring===p.length){
  story("The kingdom of wind",state.route===0?"The dawn wind is singing":"The moon wind has found you","The phoenix celebrates as your flight paints the sky in shimmering gold.",state.route===0?"Ride the moon wind →":"Unlock the way to the mirrors →",()=>{state.route++;state.ring=0;save();burst(.5,.36,100,"#ffd8a0",2);chapter(state.route===1?"The moon wind awakens":"The sky remembers your flight");drawSky()});return
 }
 story("The kingdom of wind",state.route===0?"Fly the golden dawn wind":"Ride the silver moon wind","Touch the moving wind ring to fly through it, or drag your guardian into the ring. No rush; follow the phoenix.");status("Wind path "+(state.route+1)+" / 2 · "+state.ring+" / "+p.length+" rings");
 for(let i=0;i<state.ring;i++){const m=document.createElement("i");m.className="trailRing";at(m,...p[i]);$("symbols").append(m)}
 const next=p[state.ring];const r=document.createElement("button");r.className="windRing"+(state.route?" moonRing":"");r.id="wind-ring";r.type="button";r.setAttribute("aria-label","Fly through moving ring "+(state.ring+1));r.textContent="✧";at(r,...next);r.onclick=e=>{e.stopPropagation();joinRing()};targets.append(r)
}
function joinRing(){
 if(state.stage!==2||state.route>=2||busy)return;
 const path=routes[state.route],p=path[state.ring];if(!p)return;const v=sceneVersion;busy=true;const actual=$("wind-ring")?.getBoundingClientRect(),w=world.getBoundingClientRect(),q=actual?[(actual.x+actual.width/2-w.x)/w.width,(actual.y+actual.height/2-w.y)/w.height]:p;
 wander(...q);reveal("phoenix",clamp(q[0]-.10,.24,.76),clamp(q[1]-.10,.18,.74));burst(...q,42,state.route?"#b9f0ff":"#ffe0a0",1.5);chime(630+state.ring*45);
 state.ring++;save();targets.replaceChildren();
 setTimeout(()=>{if(v!==sceneVersion)return;busy=false;drawSky();if(state.ring===path.length){chapter("The wind path glows behind you");burst(.52,.38,70,"#ffe9b1",1.8)}},reduce?30:620)
}
const spirits=[
 {id:"fox",name:"Golden fox",file:"wonder-art/fox.webp",message:"Trust the quiet path.",part:1},
 {id:"moth",name:"Moon moth",file:"wonder-art/moth.webp",message:"Even a little light matters.",part:1},
 {id:"tree",name:"Dreaming oak",file:"wonder-art/tree.webp",message:"Everything that grows belongs.",part:1},
 {id:"water",name:"Water spirit",file:"wonder-art/water.webp",message:"What we protect returns to life.",part:1},
 {id:"hare",name:"Moonseed hare",file:"beyond-art/hare.webp",message:"Small beginnings carry great life.",part:2},
 {id:"owl",name:"Whispering owl",file:"beyond-art/owl.webp",message:"Listen before you speak.",part:2},
 {id:"dragon",name:"Crystal dragon",file:"beyond-art/dragon.webp",message:"Patience carries light through darkness.",part:2},
 {id:"stag",name:"Silver star stag",file:"beyond-art/stag.webp",message:"The stars guide wandering hearts.",part:2},
 {id:"dragonfly",name:"Golden dragonfly",file:"dream-art/dragonfly.webp",message:"Change can reveal a doorway.",part:3},
 {id:"dolphin",name:"Pearl dolphin",file:"dream-art/dolphin.webp",message:"Listen to the world beyond what you can see.",part:3},
 {id:"turtle",name:"Ancient sea turtle",file:"dream-art/turtle.webp",message:"Carry your home with gentle courage.",part:3},
 {id:"phoenix",name:"Sunwind phoenix",file:"dream-art/phoenix.webp",message:"Every ending can become a beginning.",part:3}];
const mirrorSets=[[8,9,10,11],[0,1,2,4,6,7]];
function newDeck(round){const list=[...mirrorSets[round],...mirrorSets[round]];for(let i=list.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]]}return list}
function ensureDeck(){const set=mirrorSets[state.mirrorRound];if(!set)return;const correct=state.deck.length===set.length*2&&set.every(i=>state.deck.filter(x=>x===i).length===2);if(!correct){state.deck=newDeck(state.mirrorRound);state.matched=[];save()}}
function drawMirrors(){
 clear();
 if(state.mirrorRound>=2){board.hidden=true;story("The moon mirror grotto","The spirits' memories are reunited","Every mirror carries a different woodland memory. The moonlit portal is opening.","Enter the sanctuary of dreams →",()=>advance(4));status("10 pairs of enchanted memories");$("doorway").className="reveal";return}
 ensureDeck();const set=mirrorSets[state.mirrorRound];board.hidden=false;board.classList.toggle("small",set.length===4);board.replaceChildren();
 story("The moon mirror grotto","Rediscover the spirits in the mirrors","Turn over two enchanted mirrors at a time to find matching spirits. No timer, just a little magic and memory.");
 status("Mirror ritual "+(state.mirrorRound+1)+" / 2 · "+state.matched.length+" / "+set.length+" pairs");
 state.deck.forEach((sid,i)=>{const spirit=spirits[sid],b=document.createElement("button");b.type="button";b.className="mirrorCard";b.id="mirror-"+i;const isMatch=state.matched.includes(sid),flipped=chosen.includes(i);b.classList.toggle("matched",isMatch);b.classList.toggle("flipped",flipped);b.disabled=isMatch;b.setAttribute("aria-label",isMatch?"Matched "+spirit.name:flipped?spirit.name:"Turn over enchanted mirror "+(i+1));b.innerHTML='<span class="inner"><span class="face back">✧</span><span class="face front"><img src="'+spirit.file+'" alt=""><strong>'+spirit.name+'</strong></span></span>';b.onclick=()=>flipMirror(i);board.append(b)});
 if(state.matched.length===set.length){story("The moon mirror grotto","The mirrors glow together","All the pairs have been reunited.",state.mirrorRound===0?"Reveal six more spirit memories →":"Open the moonlit portal →",()=>{state.mirrorRound++;state.deck=[];state.matched=[];chosen=[];save();burst(.5,.40,100,"#ebdeff",2);chapter(state.mirrorRound===2?"The moonlit portal opens":"More spirit memories appear");drawMirrors()})}
}
function flipMirror(i){
 if(state.mirrorRound>=2||mirrorLock||chosen.includes(i)||state.matched.includes(state.deck[i]))return;
 chosen.push(i);const b=$("mirror-"+i);b.classList.add("flipped");b.setAttribute("aria-label",spirits[state.deck[i]].name);chime(640+chosen.length*80);
 if(chosen.length<2)return;mirrorLock=true;const v=sceneVersion,[a,c]=chosen,sid=state.deck[a];
 if(sid===state.deck[c]){
  state.matched.push(sid);save();$("mirror-"+a).classList.add("matched");$("mirror-"+c).classList.add("matched");$("mirror-"+a).disabled=true;$("mirror-"+c).disabled=true;burst(.5,.42,28,"#e5f4b7",1.05);toast("A memory returns: "+spirits[sid].name);chime(860)
 }else toast("Two different spirits. Let the mirrors turn back, then try again.");
 setTimeout(()=>{if(v!==sceneVersion)return;chosen=[];mirrorLock=false;drawMirrors()},reduce?120:850)
}
function met(s,i){const a=get(K1),b=get(K2);if(s.part===1)return a?.stage>i||a?.gate===true;if(s.part===2){if(b?.final)return true;return i===4?b?.stage>0||b?.garden>=2:i===5?b?.stage>1||b?.found?.includes(0):i===6?b?.stage>2||b?.caveRound>=2:b?.stage>3||b?.starRound>=2}return i===8?state.portal:i===9?state.pearls.length===4:i===10?state.shell:state.route>=2}
function journal(){closeMenu();const grid=$("journalGrid");grid.replaceChildren();let count=0;spirits.forEach((s,i)=>{const yes=met(s,i);if(yes)count++;const a=document.createElement("article");a.className=yes?"":"locked";const img=document.createElement("img");img.src=s.file;img.alt="";const name=document.createElement("strong");name.textContent=yes?s.name:"Undiscovered spirit";const p=document.createElement("p");p.textContent=yes?s.message:"Discover this being on your travels.";a.append(img,name,p);grid.append(a)});$("journalProgress").textContent=count+" of 12 spirits discovered across all three chapters. Your discoveries are saved.";$("journal").hidden=false;$("closeJournal").focus()}
$("journalBtn").onclick=journal;$("closeJournal").onclick=()=>$("journal").hidden=true;
function drawFinal(){
 clear();board.hidden=true;reveal("dragonfly",.24,.27);reveal("phoenix",.76,.25);reveal("dolphin",.62,.54);reveal("turtle",.23,.64);
 if(!state.final){$("doorway").className="reveal";story("Sanctuary of dreams","Sea, sky and woodland meet","The four spirits have opened the Dream Sanctuary. Release all the moonlit memories into the living tree.","✦ Awaken the Dream Sanctuary",()=>{if(busy)return;busy=true;action.disabled=true;$("doorway").className="open";burst(.5,.42,180,"#e2ffd8",2.5);chime(845);const v=sceneVersion;setTimeout(()=>{if(v!==sceneVersion)return;state.final=true;save();busy=false;stars();drawFinal();chapter("The dream sanctuary comes alive");burst(.5,.39,200,"#e7f4f9",2.9)},reduce?100:1250)});return}
 $("doorway").className="";status("Chapter Three is complete");stars();story("Sanctuary of dreams","All the worlds are connected","Touch the spirits, open your journal, or journey into a wounded forest that needs a second chance.","✦ Continue to Chapter Four →",()=>location.href="fairy-reuse.html");$("smallHint").textContent="✧ Spirit journal";
 ["dragonfly","dolphin","turtle","phoenix"].forEach((id,i)=>{const e=$(id),s=spirits[8+i];e.tabIndex=0;e.setAttribute("role","button");e.setAttribute("aria-label","Listen to "+s.name);e.onclick=()=>{react(id);const x=parseFloat(e.style.left)/100,y=parseFloat(e.style.top)/100;wander(x,clamp(y+.13,.3,.94));burst(x,y,42,["#ffe3a6","#bff6ff","#c0f2db","#ffde91"][i],1.4);toast(s.name+": "+s.message);chime(610+i*70)};e.onkeydown=ev=>{if(ev.key==="Enter"||ev.key===" "){ev.preventDefault();e.click()}}})
}
function point(e){const r=world.getBoundingClientRect();return[(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]}
function checkRing(e){if(state.stage!==2||busy||state.route>=2||!$("wind-ring"))return;const r=$("wind-ring").getBoundingClientRect();if(Math.hypot(e.clientX-r.x-r.width/2,e.clientY-r.y-r.height/2)<Math.max(27,r.width*.48))joinRing()}
world.addEventListener("pointerdown",e=>{if(state.stage===3)return;dragging=true;if(state.stage===2){try{world.setPointerCapture(e.pointerId)}catch(err){}checkRing(e)}});
world.addEventListener("pointermove",e=>{if(!dragging||state.stage===3)return;if(state.stage===2){const xy=point(e);if(!busy&&Math.hypot(xy[0]-px,xy[1]-py)>.045)wander(...xy,false);checkRing(e)}else if(!e.target.closest(".target,.creature")){const xy=point(e);if(Math.hypot(xy[0]-px,xy[1]-py)>.075)wander(...xy,false)}});
window.addEventListener("pointerup",()=>dragging=false);world.addEventListener("pointercancel",()=>dragging=false);
world.addEventListener("click",e=>{if(state.stage===3||e.target.closest(".target,.creature,.mirrorCard"))return;wander(...point(e),false)});
world.addEventListener("keydown",e=>{if(state.stage===3||!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key))return;e.preventDefault();wander(px+(e.key==="ArrowRight"?.075:e.key==="ArrowLeft"?-.075:0),py+(e.key==="ArrowDown"?.075:e.key==="ArrowUp"?-.075:0),false)});
$("smallHint").onclick=()=>{if(state.stage===4&&state.final){journal();return}if(state.stage===0)toast(state.portal?"Dive through the doorway.":"Touch the golden light beneath the dragonfly.");else if(state.stage===1)toast(state.shell?"Rise into the sky kingdom.":state.pearls.length===4?"Choose the shell with the spiral.":echoVisible?"Touch the shells that glow with a pearl.":"Send the dolphin's echo to reveal the pearls.");else if(state.stage===2)toast(state.route>=2?"Follow the phoenix to the moon mirrors.":"Tap the moving ring or drag your fairy through its centre. All rings will wait for you.");else if(state.stage===3)toast(state.mirrorRound>=2?"Open the moonlit portal.":"Tap two mirrors to reveal spirits. If they are different, they turn over again. Remember their positions.");else toast(state.final?"Your journal contains the spirits you have discovered.":"Awaken the sanctuary.")};
/* Particles, bubbles and stars: decorative and bounded. */
function resize(){const r=world.getBoundingClientRect();W=Math.max(1,r.width);H=Math.max(1,r.height);dpr=Math.min(2,devicePixelRatio||1);canvas.width=W*dpr;canvas.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);ambient=Array.from({length:reduce?10:42},(_,i)=>({x:Math.random(),y:Math.random(),seed:Math.random()*6.28,r:.8+Math.random()*2.1,kind:i%7===0?"bubble":"light"}))}
new ResizeObserver(resize).observe(world);resize();
function burst(x,y,n,color="#ffe8b1",duration=1){const count=reduce?Math.min(n,8):n;for(let i=0;i<count;i++){const a=Math.random()*Math.PI*2,s=.04+Math.random()*.22;particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-.05,age:0,max:duration*(.6+Math.random()*.6),r:1+Math.random()*2.8,color})}if(particles.length>460)particles.splice(0,particles.length-460)}
let last=performance.now();function animate(now){const dt=Math.min(.033,(now-last)/1000);last=now;ctx.clearRect(0,0,W,H);const t=now/1000,color=state.stage===1?"#bcefff":state.stage===2?"#ffe4ae":state.stage===3?"#ded6ff":state.stage===4?"#ddffd6":"#ffeab6";for(const p of ambient){const x=(p.x+(reduce?0:Math.sin(t*.18+p.seed)*.052))*W;const y=((p.y+(reduce?0:(state.stage===1?-t*.014:t*.006)))%1+1)%1*H;ctx.globalAlpha=.12+.44*(Math.sin(t*1.1+p.seed)*.5+.5);ctx.fillStyle=color;ctx.strokeStyle=color;ctx.shadowColor=color;ctx.shadowBlur=p.kind==="bubble"?5:11;ctx.beginPath();ctx.arc(x,y,state.stage===1&&p.kind==="bubble"?p.r*2.2:p.r,0,Math.PI*2);if(state.stage===1&&p.kind==="bubble"){ctx.lineWidth=.8;ctx.stroke()}else ctx.fill()}
 for(let i=particles.length-1;i>=0;i--){const p=particles[i];p.age+=dt;if(p.age>=p.max){particles.splice(i,1);continue}p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=.04*dt;ctx.globalAlpha=1-p.age/p.max;ctx.fillStyle=p.color;ctx.shadowColor=p.color;ctx.shadowBlur=10;ctx.beginPath();ctx.arc(p.x*W,p.y*H,p.r,0,6.283);ctx.fill()}ctx.globalAlpha=1;ctx.shadowBlur=0;requestAnimationFrame(animate)}
requestAnimationFrame(animate);
setInterval(()=>{if(reduce||document.hidden)return;if(!$("dragonfly").hidden){const t=performance.now()/1000;at($("dragonfly"),.30+.16*Math.sin(t*.6),.25+.09*Math.cos(t*.75))}if(state.stage===1&&state.shell)at($("dolphin"),.48+.18*Math.sin(performance.now()/1500),.35);if(state.stage===4&&state.final)burst(.22+Math.random()*.56,.32+Math.random()*.38,10,"#d0ffcb",1.3)},2900);
document.addEventListener("visibilitychange",()=>{if(document.hidden)music.pause();else if(state.sound&&ac)music.play().catch(()=>{})});
setup(false);
})();
