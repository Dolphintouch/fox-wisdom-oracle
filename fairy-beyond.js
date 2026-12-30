(() => {
"use strict";
const $=id=>document.getElementById(id),game=$("game"),world=$("world"),targets=$("targets"),player=$("player"),action=$("action"),canvas=$("fx"),ctx=canvas.getContext("2d");
const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches,KEY="DolphintouchWakingWoods2",OLD="DolphintouchWakingWoods1";
function oldSave(){try{return JSON.parse(localStorage.getItem(OLD)||"null")}catch(e){return null}}
function fresh(){const o=oldSave();return{stage:0,dew:[],seed:false,garden:0,found:[],round:0,caveRound:0,rotations:[],starRound:0,starCount:0,final:false,guardian:o?.guardian==="elf"?"elf":"fairy",sound:o?.sound===true}}
function safeInt(x,max){return Number.isInteger(x)?Math.max(0,Math.min(max,x)):0}
function read(){const f=fresh();try{const z=JSON.parse(localStorage.getItem(KEY)||"null");if(z&&Number.isInteger(z.stage)&&z.stage>=0&&z.stage<=4)return {...f,...z,stage:safeInt(z.stage,4),dew:[...new Set((Array.isArray(z.dew)?z.dew:[]).filter(i=>Number.isInteger(i)&&i>=0&&i<4))],seed:z.seed===true,garden:safeInt(z.garden,2),found:[...new Set((Array.isArray(z.found)?z.found:[]).filter(i=>Number.isInteger(i)&&i>=0&&i<3))],round:safeInt(z.round,3),caveRound:safeInt(z.caveRound,2),rotations:Array.isArray(z.rotations)?z.rotations.map(i=>safeInt(i,3)):[],starRound:safeInt(z.starRound,2),starCount:safeInt(z.starCount,7),final:z.final===true,guardian:z.guardian==="elf"?"elf":"fairy",sound:z.sound===true}}catch(e){}return f}
let state=read(),sceneVersion=0,busy=false,attempt=[],playing=false,ready=false,toastTimer=0,chapterTimer=0,moveTimer=0,activeLayer=0,bgPath="",px=.5,py=.9,particles=[],ambient=[],W=1,H=1,dpr=1,dragging=false,move=false,ctxSound=null;
const bgNames={moon:"wonder-art/secret.webp",chorus:"beyond-art/chorus.webp",crystal:"beyond-art/cavern.webp",stars:"beyond-art/crossing.webp",final:"beyond-art/starlight.webp"};
const layers=[$("land1"),$("land2")],beings=["fox","moth","tree","water","owl","hare","dragon","stag"].map($);
const music=new Audio("fairy-music.mp3");music.loop=true;music.volume=.08;
function save(){try{localStorage.setItem(KEY,JSON.stringify(state))}catch(e){}}
function setSound(on,gesture=false){state.sound=!!on;save();$("sound").textContent="♪ Forest sound: "+(state.sound?"On":"Off");$("sound").setAttribute("aria-pressed",String(state.sound));if(!on){music.pause();return}if(gesture){music.play().catch(()=>{});try{ctxSound??=new(window.AudioContext||window.webkitAudioContext)();ctxSound.resume().catch(()=>{})}catch(e){}}}
function tone(f=650){if(!state.sound)return;try{ctxSound??=new(window.AudioContext||window.webkitAudioContext)();if(ctxSound.state==="suspended")ctxSound.resume().catch(()=>{});const t=ctxSound.currentTime,o=ctxSound.createOscillator(),g=ctxSound.createGain();o.type="sine";o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.055,t+.035);g.gain.exponentialRampToValueAtTime(.0001,t+.66);o.connect(g).connect(ctxSound.destination);o.start(t);o.stop(t+.7)}catch(e){}}
function changeBg(name,instant=false){const p=bgNames[name];if(p===bgPath)return;bgPath=p;const next=1-activeLayer,L=layers[next],old=layers[activeLayer];L.style.backgroundImage='url("'+p+'")';L.style.zIndex=2;old.style.zIndex=1;if(instant){L.style.transition="none";old.style.transition="none"}L.style.opacity=1;old.style.opacity=0;activeLayer=next;if(instant)requestAnimationFrame(()=>{L.style.transition="";old.style.transition=""})}
Object.values(bgNames).forEach(src=>{const img=new Image();img.src=src});
function clamp(v,a,b){return Math.min(b,Math.max(a,v))}
function at(e,x,y){e.style.left=(x*100)+"%";e.style.top=(y*100)+"%";return e}
function reveal(id,x,y){const e=$(id);e.hidden=false;at(e,x,y);return e}
function react(id){const e=$(id);e.classList.remove("react");void e.offsetWidth;e.classList.add("react");setTimeout(()=>e.classList.remove("react"),700)}
function toast(msg){$("toast").textContent=msg;$("toast").classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>$("toast").classList.remove("show"),2600)}
function chapter(msg){$("chapter").textContent=msg;$("chapter").classList.add("show");clearTimeout(chapterTimer);chapterTimer=setTimeout(()=>$("chapter").classList.remove("show"),2500)}
function story(label,title,hint,button=null,cb=null){$("eyebrow").textContent=label;$("title").textContent=title;$("hint").textContent=hint;action.hidden=!button;action.textContent=button||"";action.onclick=cb;action.disabled=false;action.classList.remove("singing");action.style.removeProperty("--charge")}
function status(text=""){const s=$("puzzleStatus");s.textContent=text;s.classList.toggle("show",!!text)}
function stars(){const c=state.stage+(state.final?1:0);$("stars").replaceChildren();for(let i=0;i<5;i++){const n=document.createElement("span");n.textContent="✦";n.className=i<c?"done":i===c?"current":"";$("stars").append(n)}}
function guardian(moving=false){return "wonder-art/"+state.guardian+(moving?"-fly":"-idle")+".webp"}
function updateGuardian(){$("playerArt").src=guardian(false);$("chooseGuardian").textContent="Guardian: "+(state.guardian==="elf"?"Elf":"Fairy")+" · Change"}
function wander(x,y,glow=true){px=clamp(x,.11,.89);py=clamp(y,.27,.94);at(player,px,py);player.classList.add("moving");if(!move)$("playerArt").src=guardian(true);move=true;game.style.setProperty("--px",((px-.5)*-16).toFixed(1)+"px");game.style.setProperty("--py",((py-.5)*-9).toFixed(1)+"px");clearTimeout(moveTimer);moveTimer=setTimeout(()=>{move=false;player.classList.remove("moving");$("playerArt").src=guardian(false)},750);if(glow)burst(px,py,7,"#f8e6b2",.55)}
function btn(cls,id,x,y,label,html,fn){const b=document.createElement("button");b.type="button";b.id=id;b.className="target "+cls;b.setAttribute("aria-label",label);b.title=label;b.innerHTML=html;at(b,x,y);b.onclick=e=>{e.stopPropagation();fn(e)};targets.append(b);return b}
function clear(){targets.replaceChildren();$("symbols").replaceChildren();$("flow").setAttribute("points","");status("")}
function poly(id,points){const el=document.createElementNS("http://www.w3.org/2000/svg","polyline");el.id=id;el.setAttribute("points",points.map(([x,y])=>x*1000+","+y*1000).join(" "));$("river").append(el);return el}
function clearPaths(){$("river").querySelectorAll("#beamPath,#constellationGuide,#constellationDone").forEach(el=>el.remove())}
function closeMenu(){$("menu").hidden=true;$("menuBtn").setAttribute("aria-expanded","false")}
$("menuBtn").onclick=()=>{const o=$("menu").hidden;$("menu").hidden=!o;$("menuBtn").setAttribute("aria-expanded",String(o))};
$("sound").onclick=()=>setSound(!state.sound,true);
$("chooseGuardian").onclick=()=>{closeMenu();$("choose").hidden=false;$("choose").querySelector("[data-guardian]").focus()};
$("closeChoose").onclick=()=>$("choose").hidden=true;document.querySelectorAll("[data-guardian]").forEach(b=>b.onclick=()=>{state.guardian=b.dataset.guardian;save();updateGuardian();$("choose").hidden=true;toast("Your woodland guardian is ready.")});
$("restart").onclick=()=>{if(confirm("Start Beyond the Sanctuary again? The original Waking Woods and Fairy Garden saves stay safe.")){const keep={guardian:state.guardian,sound:state.sound};state={...fresh(),...keep};save();busy=false;setup(true);closeMenu()}};
document.addEventListener("keydown",e=>{if(e.key==="Escape"){closeMenu();$("choose").hidden=true;$("journal").hidden=true}});
function advance(n){if(busy)return;state.stage=n;save();setup(true);tone(525)}
function setup(announce=false){
 $("smallHint").textContent="❔ Hint";sceneVersion++;busy=false;playing=false;ready=false;attempt=[];clear();clearPaths();clearTimeout(toastTimer);$("toast").classList.remove("show");beings.forEach(e=>{e.hidden=true;e.onclick=null;e.onkeydown=null;e.removeAttribute("tabindex");e.classList.remove("react","awake")});$("rootGarden").replaceChildren();$("doorway").className="";player.classList.remove("singing");particles=[];game.dataset.stage=state.stage;updateGuardian();stars();setSound(state.sound,false);wander(.5,.94,false);
 if(state.stage===0){changeBg("moon",!bgPath);reveal("hare",.79,.90);reveal("moth",.38,.28);if(announce)chapter("The moonseed garden");drawGarden()}
 if(state.stage===1){changeBg("chorus",!bgPath);if(announce)chapter("The whispering hollow");drawChorus()}
 if(state.stage===2){changeBg("crystal",!bgPath);reveal("dragon",.74,.26);if(announce)chapter("The crystal labyrinth");drawCave()}
 if(state.stage===3){changeBg("stars",!bgPath);reveal("stag",.23,.83);if(announce)chapter("The starweaver’s crossing");drawStars()}
 if(state.stage===4){changeBg("final",!bgPath);if(announce)chapter("The realm of living starlight");drawFinal()}
}
const dewPoints=[[.24,.34],[.72,.27],[.31,.69],[.74,.63]];
const flowerPoints=[[.19,.87],[.37,.84],[.62,.84],[.81,.88]];
function moonsGrow(stage){
 $("rootGarden").replaceChildren();flowerPoints.forEach((p,i)=>{const o=document.createElement("img");o.className="rootMoon"+(stage<4?" seedling":"");o.src=(i%2===0?"botanical-daffodil-":"botanical-fern-")+stage+".webp";o.alt="";at(o,...p);o.style.animationDelay=(i*.12)+"s";$("rootGarden").append(o)})
}
function drawGarden(){
 clear();
 if(state.dew.length<4){
  story("Moonseed garden","Gather dew beneath the moon","The hare watches silver drops drifting among the leaves. Collect four drops of moon dew.");status(state.dew.length+" / 4 moon drops");
  dewPoints.forEach((p,i)=>{if(state.dew.includes(i))return;const e=btn("dew","dew-"+i,...p,"Gather moon dew "+(i+1),"❧",()=>{
   if(state.dew.includes(i)||busy)return;state.dew.push(i);save();wander(...p);burst(...p,29,"#b9f4ff",1.15);tone(630+i*85);react("hare");drawGarden()
  });e.innerHTML='<svg viewBox="0 0 35 45" width="29" height="38" aria-hidden="true"><defs><radialGradient id="dewG'+i+'" cx=".3" cy=".25"><stop stop-color="#f6feff"/><stop offset=".55" stop-color="#b9e8ff"/><stop offset="1" stop-color="#517eb8"/></radialGradient></defs><path d="M17 2C12 13 3 21 3 29a14 14 0 0 0 28 0C31 21 23 11 17 2Z" fill="url(#dewG'+i+')" stroke="#d9efff"/><ellipse cx="12" cy="22" rx="4" ry="6" fill="#fff" opacity=".55"/></svg>';e.style.animationDelay=(-i*.7)+"s"});
  return
 }
 if(!state.seed){
  story("Moonseed garden","Which seed belongs to the moon?","The hare has brought three enchanted seeds. The moonseed wears a silver crescent. Choose it to plant the glade.");status("Sun · Moon · Star");
  [["sun","☀",.24],["moon","☾",.5],["star","✦",.76]].forEach(([kind,s,x],i)=>btn("seed "+kind,"seed-"+kind,x,.62,"Choose "+kind+" seed",s,()=>{
   if(kind!=="moon"){toast("The hare twitches its ears. Search for the silver crescent.");react("hare");return}
   state.seed=true;save();wander(.5,.83);burst(.5,.66,55,"#dbecff",1.5);tone(720);moonsGrow(1);drawGarden()
  }));return
 }
 if(state.garden===0){
  moonsGrow(1);story("Moonseed garden","Give life to your moonseed","Four seedlings wait for the dew you gathered. Pour it gently and watch them unfurl.","💧 Pour moon dew",waterGarden);return
 }
 if(state.garden===1){
  moonsGrow(2);story("Moonseed garden","Sing the flowers awake","The leaves are stretching towards the moon. Sing and the garden will bloom with woodland magic.","♪ Sing to the flowers",singGarden);return
 }
 moonsGrow(4);story("Moonseed garden","The night garden comes alive","Golden daffodils and ferns shimmer. The hare shows you a new path to the whispering hollow.","Follow the hare →",()=>advance(1));status("Moon garden awakened");react("hare")
}
function timedMagic(duration,label,each,done){if(busy)return;busy=true;const version=sceneVersion;action.disabled=true;action.classList.add("singing");const t0=performance.now(),d=reduced?120:duration;let tickN=0;const loop=now=>{if(version!==sceneVersion)return;const q=clamp((now-t0)/d,0,1);action.style.setProperty("--charge",q*100+"%");action.textContent=label+" "+Math.round(q*100)+"%";if(Math.floor(q*12)>tickN){tickN++;each(q)}if(q<1)requestAnimationFrame(loop);else{busy=false;action.classList.remove("singing");done()}};requestAnimationFrame(loop)}
function waterGarden(){
 timedMagic(2200,"Dew",q=>{const p=flowerPoints[Math.min(3,Math.floor(q*4))];const d=document.createElement("span");d.className="rain";d.textContent="💧";at(d,p[0],p[1]);$("symbols").append(d);setTimeout(()=>d.remove(),1400);burst(...p,8,"#a3eaff",.8)},()=>{state.garden=1;save();tone(590);drawGarden();chapter("The earth drinks the moon")})
}
function singGarden(){
 player.classList.add("singing");tone(480);timedMagic(3000,"♪ Singing",q=>{burst(.2+q*.6,.8,12,"#ffdf98",1.15);if(q>.5&&q<.65)moonsGrow(3)},()=>{player.classList.remove("singing");state.garden=2;save();drawGarden();chapter("The night garden blooms");flowerPoints.forEach(p=>burst(...p,36,"#ffe6a0",1.8));react("hare");tone(760)})
}
const cluePoints=[[.23,.35],[.75,.62],[.50,.22]],beastPos=[[.23,.35],[.77,.82],[.64,.23]],beastIds=["owl","hare","moth"];
const clueSvg=['<svg viewBox="0 0 35 35"><path d="M6 30C9 14 15 1 31 5c3 13-11 19-25 25Zm2-3L27 9M12 22l-1-8m7 2 8 1" fill="#f4dfba" stroke="#66513b" stroke-width="1.5"/></svg>','<svg viewBox="0 0 35 35"><path d="M5 28C0 11 14 9 30 4c-1 17-4 28-25 24Zm3-1L26 8M13 22l-1-10m6 5 8 2" fill="#bce0a5" stroke="#547047" stroke-width="1.4"/></svg>','☾'];
const clueNames=["a silver feather","a rustling fern","moon-dust"];
const patterns=[[0,1,2],[2,0,1,0],[1,2,0,2,1]];
const notes=["☀","❧","☾"],noteLabels=["Golden owl","Green hare","Silver moth"],freq=[520,680,830];
function showFound(){state.found.forEach(i=>reveal(beastIds[i],...beastPos[i]))}
function drawChorus(){
 clear();showFound();
 if(state.found.length<3){
  story("Whispering hollow","Who is hiding in the trees?","Look around for a feather, a rustling fern and moon-dust. Touch each secret to reveal a woodland being.");status(state.found.length+" / 3 woodland beings");
  cluePoints.forEach((p,i)=>{if(state.found.includes(i))return;btn("clue","clue-"+i,...p,"Discover "+clueNames[i],clueSvg[i],()=>{
    if(state.found.includes(i))return;state.found.push(i);save();wander(p[0],clamp(p[1]+.16,.3,.92));burst(...p,40,"#fff1b5",1.4);tone(freq[i]);drawChorus();react(beastIds[i]);toast(["A golden owl opens its eyes.","A woodland hare rises from the ferns.","The moon moth unfurls its wings."][i])
  })});return
 }
 if(state.round>=3){story("Whispering hollow","The woodland sings together","The owl, hare and moth have recognised your melody. A secret way to the crystal dragon is opening.","Enter the crystal cavern →",()=>advance(2));status("3 / 3 chorus melodies");return}
 const r=state.round;story("Whispering hollow · chorus","Listen to the woodland chorus","Watch the three spirits glow in turn. Then repeat the pattern by touching their symbols. You can hear it again any time.","Listen to the chorus",playChorus);status("Chorus "+(r+1)+" of 3 · "+patterns[r].length+" notes");
 [[.23,.69],[.5,.69],[.77,.69]].forEach((p,i)=>{const e=btn("note","note-"+i,...p,noteLabels[i]+" note",notes[i],()=>answerNote(i));e.dataset.note=i;e.disabled=playing||!ready});
}
function pulseNote(i){const e=$("note-"+i);if(e){e.classList.add("lit");setTimeout(()=>e.classList.remove("lit"),400)}tone(freq[i]);react(beastIds[i]);const p=beastPos[i];burst(...p,12,["#ffe1a0","#d5efaa","#b7eaff"][i],.85)}
async function playChorus(){
 if(playing||state.round>=3)return;playing=true;ready=false;attempt=[];drawChorus();action.disabled=true;action.textContent="Listen…";$("hint").textContent="Watch and listen. The spirits are singing together.";
 const v=sceneVersion,r=state.round,p=patterns[r];for(let i of p){if(v!==sceneVersion)return;pulseNote(i);await new Promise(ok=>setTimeout(ok,reduced?300:760))}
 if(v!==sceneVersion)return;playing=false;ready=true;drawChorus();$("hint").textContent="Your turn. Touch the symbols in the same order.";action.textContent="Hear it again";status("Your turn · 0 / "+p.length)
}
function answerNote(i){
 if(!ready||playing||state.round>=3)return;const p=patterns[state.round];pulseNote(i);
 if(i!==p[attempt.length]){attempt=[];ready=false;toast("The spirits are patient. Listen and try the same melody again.");drawChorus();return}
 attempt.push(i);status("Your turn · "+attempt.length+" / "+p.length);
 if(attempt.length===p.length){state.round++;save();ready=false;attempt=[];burst(.5,.42,65,"#ffe4b2",1.5);tone(880);drawChorus();if(state.round>=3)chapter("The voices become one");else toast("Beautiful! The woodland has another melody.")}
}
const caveLayouts=[
 {path:[[.10,.34],[.31,.34],[.31,.72],[.73,.72],[.73,.34]],initial:[2,2,1]},
 {path:[[.10,.26],[.34,.26],[.34,.55],[.76,.55],[.76,.83],[.51,.83]],initial:[3,0,3,1]}
];
function direction(a,b){return Math.abs(a[0]-b[0])>Math.abs(a[1]-b[1])?(b[0]>a[0]?0:2):(b[1]>a[1]?1:3)}
function cavePuzzle(){return caveLayouts[state.caveRound]}
function currentCave(){const p=cavePuzzle();if(state.rotations.length!==p.initial.length){state.rotations=[...p.initial];save()}return p}
function drawCave(){
 clear();clearPaths();
 if(state.caveRound>=2){story("Crystal labyrinth","The dragon guards a living crystal heart","The light travels through the cavern, revealing a path to the stars.","Follow the crystal dragon →",()=>advance(3));status("Both crystal paths awakened");return}
 const p=currentCave();const path=p.path;const need=path.slice(1,-1).map((a,i)=>direction(a,path[i+2]));
 const source=document.createElement("span");source.className="beamSource";source.textContent="✦";at(source,...path[0]);$("symbols").append(source);
 const heart=document.createElement("img");heart.className="crystalHeart";heart.src="natural-crystal-grove.webp";heart.alt="";at(heart,...path.at(-1));$("symbols").append(heart);
 path.slice(1,-1).forEach((point,i)=>{
  const b=btn("crystal","crystal-"+i,...point,"Rotate crystal "+(i+1)+'; beam points '+["right","down","left","up"][state.rotations[i]],'<img src="natural-crystal-grove.webp" alt=""><i class="crystalRay"></i>',()=>{
   if(busy)return;state.rotations[i]=(state.rotations[i]+1)%4;save();tone(500+state.rotations[i]*100);burst(...point,10,"#c2c4ff",.7);drawCave()
  });
  b.style.setProperty("--angle",state.rotations[i]);b.classList.toggle("aligned",state.rotations[i]===need[i])
 });
 let active=0,trace=[path[0],path[1]];const vectors=[[1,0],[0,1],[-1,0],[0,-1]];
 for(let i=0;i<need.length;i++){const pt=path[i+1],rot=state.rotations[i];if(rot===need[i]){trace.push(path[i+2]);active++}else{const v=vectors[rot];trace.push([clamp(pt[0]+v[0]*.16,.035,.965),clamp(pt[1]+v[1]*.14,.04,.94)]);break}}
 poly("beamPath",trace);status("Crystal path "+(state.caveRound+1)+" / 2 · "+active+" / "+need.length+" connected");
 if(active===need.length){heart.classList.add("awake");story("Crystal labyrinth","Light reaches the heart crystal!","The dragon's crystalline wings shimmer as the cavern illuminates.",state.caveRound===0?"Explore the deeper cavern →":"Release the living crystal heart →",()=>{state.caveRound++;state.rotations=[];save();burst(.50,.4,80,"#eaddff",1.9);tone(790);react("dragon");drawCave();if(state.caveRound===2)chapter("The crystal heart awakens")});return}
 story("Crystal labyrinth","Guide the enchanted beam","Tap a crystal to turn its ray. Connect the light through every crystal to the heart. The glowing path shows where it stops.");
}
const constellations=[
 [[.18,.48],[.32,.32],[.47,.42],[.62,.25],[.79,.40]],
 [[.17,.40],[.30,.22],[.44,.37],[.58,.20],[.72,.37],[.62,.59],[.40,.60]]
];
function drawStars(){
 clear();clearPaths();
 if(state.starRound>=2){story("Starweaver’s crossing","You have woven the stars together","The stag lifts its silver antlers. A bridge made of starlight is opening before you.","Cross the starlight bridge →",()=>advance(4));status("2 / 2 constellations woven");$("doorway").className="reveal";return}
 const p=constellations[state.starRound];state.starCount=Math.min(state.starCount,p.length);poly("constellationGuide",p);poly("constellationDone",p.slice(0,state.starCount));
 p.forEach(([x,y],i)=>{const cls=i<state.starCount?"joined":i===state.starCount?"next":"waiting";btn("starpoint "+cls,"point-"+i,x,y,i<state.starCount?"Connected star":i===state.starCount?"Connect star "+(i+1):"Waiting star "+(i+1),i<state.starCount?"✧":"✦",()=>joinStar(i))});
 status("Constellation "+(state.starRound+1)+" of 2 · "+state.starCount+" / "+p.length+" stars");
 if(state.starCount===p.length){story("Starweaver’s crossing","A constellation comes alive","The newly woven stars illuminate the forest below.",state.starRound===0?"Weave the next constellation →":"Awaken the star bridge →",()=>{state.starRound++;state.starCount=0;save();chapter(state.starRound===2?"A bridge between worlds":"The sky responds");react("stag");burst(.49,.37,100,"#fff0c0",2);drawStars()});return}
 story("Starweaver’s crossing","Weave light into the sky","Follow the faint constellation. Touch or trace the brightest star first, then the next until the pattern shines.");
}
function joinStar(i){
 if(state.stage!==3||busy||state.starRound>=2||i!==state.starCount)return;
 const p=constellations[state.starRound][i];if(!p)return;state.starCount++;save();burst(...p,35,"#fae7ae",1.5);tone(640+(i%4)*90);react("stag");drawStars()
}
const journalData=[
 {id:"fox",file:"wonder-art/fox.webp",name:"Golden fox",message:"Trust the quiet path.",part:1},
 {id:"moth",file:"wonder-art/moth.webp",name:"Moon moth",message:"Even a little light matters.",part:1},
 {id:"tree",file:"wonder-art/tree.webp",name:"Dreaming oak",message:"Everything that grows belongs.",part:1},
 {id:"water",file:"wonder-art/water.webp",name:"Water spirit",message:"What we protect returns to life.",part:1},
 {id:"hare",file:"beyond-art/hare.webp",name:"Moonseed hare",message:"Small beginnings carry great life.",part:2,known:()=>state.stage>0||state.garden>=2},
 {id:"owl",file:"beyond-art/owl.webp",name:"Whispering owl",message:"Listen before you speak.",part:2,known:()=>state.stage>1||state.found.includes(0)},
 {id:"dragon",file:"beyond-art/dragon.webp",name:"Crystal dragon",message:"Patience carries light through darkness.",part:2,known:()=>state.stage>2||state.caveRound>=2},
 {id:"stag",file:"beyond-art/stag.webp",name:"Silver star stag",message:"The stars guide every wandering heart.",part:2,known:()=>state.stage>3||state.starRound>=2}];
function seen(j,i){const o=oldSave();return j.part===1?(o?.stage>i||o?.gate===true):j.known()}
function openJournal(){closeMenu();const box=$("journalGrid");box.replaceChildren();let count=0;journalData.forEach((j,i)=>{const found=seen(j,i);if(found)count++;const art=document.createElement("article");art.className=found?"":"locked";const im=document.createElement("img");im.src=j.file;im.alt="";const name=document.createElement("strong");name.textContent=found?j.name:"Undiscovered spirit";const desc=document.createElement("p");desc.textContent=found?j.message:"Find this being on your travels.";art.append(im,name,desc);box.append(art)});$("journalProgress").textContent=count+" of 8 woodland spirits discovered across both chapters. New discoveries are saved automatically.";$("journal").hidden=false;$("closeJournal").focus()}
$("journalBtn").onclick=openJournal;$("closeJournal").onclick=()=>$("journal").hidden=true;
function drawFinal(){
 clear();clearPaths();reveal("stag",.22,.84);reveal("dragon",.79,.77);reveal("owl",.30,.24);reveal("hare",.70,.92);
 if(!state.final){$("doorway").className="reveal";story("Realm of living starlight","An ancient light awaits you","Your four new spirits have joined together. Awaken the living stars and see what the woods remembers.","✦ Awaken the living stars",()=>{
  if(busy)return;busy=true;action.disabled=true;$("doorway").className="open";burst(.5,.46,190,"#e6f8d9",2.2);tone(850);const v=sceneVersion;setTimeout(()=>{if(v!==sceneVersion)return;state.final=true;save();busy=false;stars();drawFinal();chapter("The woods are full of life");burst(.5,.36,190,"#fff1b2",2.9)},reduced?100:1300)
 });return}
 $("doorway").className="";moonsGrow(4);stars();status("The second chapter is complete");story("Realm of living starlight","The woods remember your kindness","Touch the beings, open your spirit journal, or follow the golden dragonfly through the living tree.","✦ Continue to Chapter Three →",()=>location.href="fairy-dream.html");$("smallHint").textContent="✧ Spirit journal";
 ["owl","hare","dragon","stag"].forEach((id,i)=>{const e=$(id),j=journalData.find(x=>x.id===id);e.tabIndex=0;e.setAttribute("role","button");e.setAttribute("aria-label","Listen to "+j.name);e.onclick=()=>{react(id);const x=parseFloat(e.style.left)/100,y=parseFloat(e.style.top)/100;wander(x,clamp(y+.12,.3,.94));burst(x,y,35,["#ffe1ad","#c5e9b2","#d7cbff","#c8f4ff"][i],1.3);toast(j.name+": "+j.message);tone(600+i*75)};e.onkeydown=ev=>{if(ev.key==="Enter"||ev.key===" "){ev.preventDefault();e.click()}}})
}
function point(e){const r=world.getBoundingClientRect();return [(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]}
function traceStar(e){if(state.stage!==3||state.starRound>=2)return;const p=constellations[state.starRound][state.starCount];if(!p)return;const xy=point(e),r=world.getBoundingClientRect();if(Math.hypot((xy[0]-p[0])*r.width,(xy[1]-p[1])*r.height)<30)joinStar(state.starCount)}
world.addEventListener("pointerdown",e=>{dragging=true;if(state.stage===3){try{world.setPointerCapture(e.pointerId)}catch(err){}traceStar(e)}});
world.addEventListener("pointermove",e=>{if(!dragging)return;if(state.stage===3)traceStar(e);else if(!e.target.closest(".target,.creature")){const p=point(e);if(Math.hypot(p[0]-px,p[1]-py)>.075)wander(...p,false)}});
window.addEventListener("pointerup",()=>dragging=false);world.addEventListener("pointercancel",()=>dragging=false);
world.addEventListener("click",e=>{if(!e.target.closest(".target,.creature"))wander(...point(e),false)});
world.addEventListener("keydown",e=>{if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key))return;e.preventDefault();wander(px+(e.key==="ArrowRight"?.075:e.key==="ArrowLeft"?-.075:0),py+(e.key==="ArrowDown"?.075:e.key==="ArrowUp"?-.075:0),false)});
$("smallHint").onclick=()=>{
 if(state.stage===4&&state.final){openJournal();return}
 if(state.stage===0)toast(state.dew.length<4?"Touch the floating silver water drops.":!state.seed?"Choose the seed with the crescent moon.":state.garden===0?"Pour the dew over the planted seeds.":state.garden===1?"Sing once to awaken the flowers.":"Follow the hare deeper into the woods.");
 else if(state.stage===1)toast(state.found.length<3?"Search the glowing feather, fern and crescent for hidden spirits.":state.round<3?"Listen to the chorus. Watch the symbols light in order, then repeat them.":"Enter the crystal cavern.");
 else if(state.stage===2){if(state.caveRound>=2){toast("Follow the dragon towards the stars.");return}const p=currentCave(),need=p.path.slice(1,-1).map((a,i)=>direction(a,p.path[i+2])),i=need.findIndex((n,i)=>state.rotations[i]!==n);toast(i<0?"The light is connected. Continue deeper.":"Crystal "+(i+1)+" needs to point "+["right","down","left","up"][need[i]]+".") }
 else if(state.stage===3)toast(state.starRound>=2?"Cross the bridge of light.":"Connect the brightest star, then follow the ghostly path to the next.");
 else toast(state.final?"Touch the new spirits or open your journal.":"Awaken the living stars.")
};
/* Living magic particles are decorative, bounded and frame-rate independent. */
function resize(){const r=world.getBoundingClientRect();W=Math.max(1,r.width);H=Math.max(1,r.height);dpr=Math.min(2,devicePixelRatio||1);canvas.width=W*dpr;canvas.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);ambient=Array.from({length:reduced?12:40},(_,i)=>({x:Math.random(),y:Math.random(),seed:Math.random()*6.28,r:.8+Math.random()*2.2,kind:i%9===0?"leaf":"light"}))}
new ResizeObserver(resize).observe(world);resize();
function burst(x,y,n,color="#ffe8a5",duration=1){const amount=reduced?Math.min(n,8):n;for(let i=0;i<amount;i++){const a=Math.random()*6.283,s=.035+Math.random()*.22;particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-.05,age:0,max:duration*(.6+Math.random()*.6),r:1+Math.random()*2.8,color})}if(particles.length>460)particles.splice(0,particles.length-460)}
let last=performance.now();
function animate(now){const dt=Math.min(.033,(now-last)/1000);last=now;ctx.clearRect(0,0,W,H);const t=now/1000,color=state.stage===2?"#d7cdff":state.stage===3?"#c5eafa":state.stage===4?"#ddffd6":"#ffeab6";
 for(const p of ambient){const x=(p.x+(reduced?0:Math.sin(t*.15+p.seed)*.045))*W,y=((p.y+(reduced?0:t*.006))%1)*H;ctx.globalAlpha=.15+.43*(Math.sin(t*1.1+p.seed)*.5+.5);ctx.fillStyle=color;ctx.shadowColor=color;ctx.shadowBlur=p.kind==="leaf"?0:11;ctx.beginPath();if(p.kind==="leaf"){ctx.ellipse(x,y,4,1.6,t*.6+p.seed,0,Math.PI*2)}else ctx.arc(x,y,p.r,0,Math.PI*2);ctx.fill()}
 for(let i=particles.length-1;i>=0;i--){const p=particles[i];p.age+=dt;if(p.age>=p.max){particles.splice(i,1);continue}p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=.04*dt;ctx.globalAlpha=1-p.age/p.max;ctx.fillStyle=p.color;ctx.shadowColor=p.color;ctx.shadowBlur=9;ctx.beginPath();ctx.arc(p.x*W,p.y*H,p.r,0,6.283);ctx.fill()}ctx.globalAlpha=1;ctx.shadowBlur=0;requestAnimationFrame(animate)}
requestAnimationFrame(animate);
setInterval(()=>{if(reduced||document.hidden)return;if(!$("moth").hidden){const t=performance.now()/1000;at($("moth"),.52+.20*Math.sin(t*.62),.28+.09*Math.cos(t*.75))}if(state.stage===4&&state.final)burst(.22+Math.random()*.56,.32+Math.random()*.38,10,"#d0ffcb",1.3)},2900);
document.addEventListener("visibilitychange",()=>{if(document.hidden)music.pause();else if(state.sound&&ctxSound)music.play().catch(()=>{})});
setup(false);
})();
