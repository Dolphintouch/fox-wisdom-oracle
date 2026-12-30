(() => {
"use strict";
const $=id=>document.getElementById(id);
const game=$("game"),world=$("world"),targets=$("targets"),player=$("player"),action=$("action"),canvas=$("fx"),ctx=canvas.getContext("2d");
const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
const KEY="DolphintouchWakingWoods1";
const fresh=()=>({stage:0,step:0,lights:[],tree:0,water:0,gate:false,guardian:"fairy",sound:false});
function read(){try{const z=JSON.parse(localStorage.getItem(KEY)||"null");if(z&&Number.isInteger(z.stage)&&z.stage>=0&&z.stage<=4){
 return {...fresh(),...z,step:Math.min(3,Math.max(0,Number(z.step)||0)),lights:[...new Set(Array.isArray(z.lights)?z.lights.filter(n=>[0,1,2,3].includes(n)):[])],tree:Math.min(3,Math.max(0,Number(z.tree)||0)),water:Math.min(4,Math.max(0,Number(z.water)||0)),guardian:z.guardian==="elf"?"elf":"fairy",gate:z.gate===true,sound:z.sound===true};
 }}catch(e){}return fresh()}
let state=read();
function save(){try{localStorage.setItem(KEY,JSON.stringify(state))}catch(e){}}
let tId=0,moveId=0,sceneVersion=0,chapterId=0,busy=false,activeLayer=0,showed=false,currentBg="";
const layers=[$("land1"),$("land2")],creatures=[$("fox"),$("moth"),$("tree"),$("water")];
let px=.50,py=.86,playMove=false;
let soundContext=null;
const forestMusic=new Audio("fairy-music.mp3");forestMusic.loop=true;forestMusic.volume=.08;
function setSound(on,fromUser=false){
 state.sound=!!on;save();$("sound").textContent="♪ Forest sound: "+(state.sound?"On":"Off");$("sound").setAttribute("aria-pressed",String(state.sound));
 if(!on){forestMusic.pause();return}
 if(fromUser){forestMusic.play().catch(()=>{});try{soundContext??=new (window.AudioContext||window.webkitAudioContext)();soundContext.resume().catch(()=>{})}catch(e){}}
}
function chime(freq=660){
 if(!state.sound)return;try{soundContext??=new (window.AudioContext||window.webkitAudioContext)();if(soundContext.state==="suspended")soundContext.resume().catch(()=>{});const t=soundContext.currentTime,o=soundContext.createOscillator(),g=soundContext.createGain();o.type="sine";o.frequency.setValueAtTime(freq,t);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.062,t+.04);g.gain.exponentialRampToValueAtTime(.0001,t+.75);o.connect(g).connect(soundContext.destination);o.start(t);o.stop(t+.8)}catch(e){}
}
const imgs={sanctuary:"wonder-art/sanctuary.webp",moth:"level1-whispering-meadow.png",grove:"natural-planting-grove.webp",sick:"natural-sick-forest.webp",healthy:"level1-forest-full.png",secret:"wonder-art/secret.webp"};
Object.values(imgs).forEach(src=>{const i=new Image();i.src=src});
function bg(name,instant=false){
 const path=imgs[name];if(currentBg===path)return;currentBg=path;
 const next=1-activeLayer,l=layers[next],prior=layers[activeLayer];
 l.style.backgroundImage='url("'+path+'")';l.style.zIndex=2;prior.style.zIndex=1;
 if(instant){l.style.transition="none";prior.style.transition="none"}
 l.style.opacity=1;prior.style.opacity=0;activeLayer=next;
 if(instant)requestAnimationFrame(()=>{l.style.transition="";prior.style.transition=""})
}
function at(el,x,y){el.style.left=x*100+"%";el.style.top=y*100+"%";return el}
function reveal(el,x,y){el.hidden=false;at(el,x,y);return el}
function toast(text){$("toast").textContent=text;$("toast").classList.add("show");clearTimeout(tId);tId=setTimeout(()=>$("toast").classList.remove("show"),2700)}
function chapter(title){clearTimeout(chapterId);$("chapter").textContent=title;$("chapter").classList.add("show");chapterId=setTimeout(()=>$("chapter").classList.remove("show"),2600)}
function story(label,title,hint,buttonText=null,cb=null){
 $("eyebrow").textContent=label;$("title").textContent=title;$("hint").textContent=hint;
 action.hidden=!buttonText;action.textContent=buttonText||"";action.onclick=cb;action.disabled=false;action.classList.remove("singing");action.style.removeProperty("--charge");
}
function clamp(v,a,b){return Math.min(b,Math.max(a,v))}
function guardianSrc(moving=false){return "wonder-art/"+state.guardian+(moving?"-fly":"-idle")+".webp"}
function markGuardian(){const im=$("playerArt");im.src=guardianSrc();$("chooseGuardian").textContent="Guardian: "+(state.guardian==="fairy"?"Fairy":"Elf")+" · Change";}
function wander(x,y,withGlow=true){
 px=clamp(x,.11,.89);py=clamp(y,.27,.94);
 at(player,px,py);player.classList.add("moving");if(!playMove)$("playerArt").src=guardianSrc(true);playMove=true;
 game.style.setProperty("--px",((px-.5)*-16).toFixed(1)+"px");game.style.setProperty("--py",((py-.5)*-9).toFixed(1)+"px");
 clearTimeout(moveId);moveId=setTimeout(()=>{playMove=false;player.classList.remove("moving");$("playerArt").src=guardianSrc(false)},780);
 if(withGlow)burst(px,py,8,"#ffe1a0",.54)
}
function stars(){const n=state.stage+(state.gate?1:0);$("stars").replaceChildren();for(let i=0;i<5;i++){const s=document.createElement("span");s.textContent="✦";s.className=i<n?"done":i===n?"current":"";s.setAttribute("aria-label",i<n?"Awakened":i===n?"Current":"Not yet awakened");$("stars").append(s)}}
function enter(next){if(busy)return;state.stage=next;save();setup(true);chime(523)}
function restart(){if(!confirm("Begin The Waking Woods again? Your original Fairy Garden save and other games will not change."))return;const keep={guardian:state.guardian,sound:state.sound};state={...fresh(),...keep};save();busy=false;setup(true);closeMenu()}
function closeMenu(){$("menu").hidden=true;$("menuBtn").setAttribute("aria-expanded","false")}
$("menuBtn").onclick=()=>{const open=$("menu").hidden;$("menu").hidden=!open;$("menuBtn").setAttribute("aria-expanded",String(open))};
$("restart").onclick=restart;$("sound").onclick=()=>setSound(!state.sound,true);
$("chooseGuardian").onclick=()=>{closeMenu();$("choose").hidden=false;$("choose").querySelector("[data-guardian]").focus()};
$("closeChoose").onclick=()=>$("choose").hidden=true;
document.querySelectorAll("[data-guardian]").forEach(b=>b.onclick=()=>{state.guardian=b.dataset.guardian;save();markGuardian();$("choose").hidden=true;toast("A new guardian joins the woodland.")});
const pawSvg='<svg class="pawIcon" viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="10" cy="13" rx="5" ry="7" transform="rotate(-23 10 13)"/><ellipse cx="19" cy="8" rx="5" ry="7"/><ellipse cx="29" cy="10" rx="5" ry="7" transform="rotate(20 29 10)"/><ellipse cx="35" cy="19" rx="4" ry="6" transform="rotate(32 35 19)"/><path d="M9 29C9 22 16 17 21 18c6 0 14 9 14 14 0 5-5 7-10 4-4-2-6-2-9 0-5 3-9-1-7-7Z"/></svg>';
function obj(cls,id,x,y,label,html,fn){
 const e=document.createElement("button");e.className="target "+cls;e.id=id;e.type="button";e.setAttribute("aria-label",label);e.title=label;e.innerHTML=html;at(e,x,y);
 e.addEventListener("click",ev=>{ev.stopPropagation();fn(ev)});targets.append(e);return e
}
function clearTargets(){targets.replaceChildren()}
function setup(announce=false){
 sceneVersion++;busy=false;clearTimeout(tId);$("toast").classList.remove("show");clearTargets();creatures.forEach(c=>{c.hidden=true;c.classList.remove("awake");c.onkeydown=null;if(c.id!=="tree"){c.onclick=null;c.removeAttribute("tabindex");c.removeAttribute("role");c.removeAttribute("aria-label");}});$("tree").onclick=null;$("rootGarden").replaceChildren();world.querySelectorAll(".litter").forEach(e=>e.remove());$("flow").setAttribute("points","");$("doorway").className="";player.classList.remove("singing","moving");action.classList.remove("singing");particles=[];game.dataset.stage=state.stage;
 markGuardian();stars();setSound(state.sound,false);
 if(state.stage===0)foxScene(announce);
 else if(state.stage===1)mothScene(announce);
 else if(state.stage===2)treeScene(announce);
 else if(state.stage===3)waterScene(announce);
 else finalScene(announce);
}
const foxStops=[[.20,.80],[.72,.64],[.53,.40]],foxPositions=[[.39,.59],[.60,.43],[.46,.27],[.67,.48]];
function foxScene(announce=false){
 bg("sanctuary",!showed);showed=true;reveal($("fox"),...foxPositions[state.step]);wander(.50,.92,false);
 if(announce)chapter("The secret path");
 drawPaw();
}
function drawPaw(){
 clearTargets();
 if(state.step>=3){
 story("One mystery awakens","The golden fox welcomes you","It has found a hidden path. Follow it deeper into the woods.","Follow the fox →",()=>enter(1));
 $("doorway").className="reveal";return
 }
 const stop=foxStops[state.step];
 story("The secret path","A fox made of sunlight",["The spirit leaves a glowing pawprint. Touch it and follow.","It slips between the ancient roots. Find the next footprint.","One more pawprint, and the hidden trail will reveal itself."][state.step]);
 obj("paw","paw-"+state.step,...stop,"Follow glowing pawprint "+(state.step+1),pawSvg,()=>{
  if(state.stage!==0||busy)return;const v=sceneVersion;busy=true;wander(...stop);burst(...stop,28,"#ffcf77",1.1);chime(620+state.step*85);
  state.step++;save();at($("fox"),...foxPositions[state.step]);clearTargets();
  setTimeout(()=>{if(sceneVersion!==v)return;busy=false;drawPaw();if(state.step===3){burst(.53,.37,55,"#ffeab1",1.6);toast("The secret path is revealed!")}},reduced?0:850)
 })
}
const moonSpots=[[.23,.57],[.72,.40],[.46,.75],[.78,.75]];
function mothScene(announce=false){
 bg("moth",!showed);showed=true;reveal($("moth"),.50,.3);wander(.50,.91,false);if(announce)chapter("The moon moth");drawLights();
}
function drawLights(){
 clearTargets();
 if(state.lights.length>=4){story("Moonlight restored","The moon moth is glowing","The woodland carries your light to the dreaming oak.","Visit the dreaming oak →",()=>enter(2));reveal($("moth"),.52,.42);return}
 story("The moon moth","Catch the drifting moonlights",state.lights.length?state.lights.length+" of 4 safely returned. The moth is growing brighter.":"Touch the drifting stars, in any order. Let them return to the moon moth.");
 moonSpots.forEach((p,i)=>{if(state.lights.includes(i))return;const e=obj("lightorb","moon-"+i,...p,"Collect moonlight "+(i+1),"✦",ev=>{
  if(state.stage!==1||state.lights.includes(i))return;
  const rect=e.getBoundingClientRect(),w=world.getBoundingClientRect(),x=(rect.left+rect.width/2-w.left)/w.width,y=(rect.top+rect.height/2-w.top)/w.height;
  state.lights.push(i);save();wander(x,y);e.remove();at($("moth"),clamp(x,.22,.78),clamp(y-.15,.17,.62));burst(x,y,24,"#a1eaff",1.2);chime(750+i*110);$("moth").style.filter="drop-shadow(0 0 "+(10+state.lights.length*6)+"px #b0eaff)";
  if(state.lights.length===4){burst(.50,.40,70,"#ccf6ff",2);chapter("Light returns to the forest");drawLights()}else $("hint").textContent=state.lights.length+" of 4 safely returned. The moth is growing brighter."
 });e.style.animationDelay=(-1.1*i)+"s";});
}
function flowerGarden(){
 $("rootGarden").replaceChildren();const f=[[.20,.86],[.33,.86],[.67,.86],[.80,.86],[.15,.71],[.85,.71]];
 f.forEach((p,i)=>{const im=document.createElement("img");im.className="bloom";im.src=i<4?"botanical-daffodil-4.webp":"botanical-fern-4.webp";im.alt="";at(im,...p);im.style.animationDelay=(i*.18)+"s";$("rootGarden").append(im)});
}
function treeScene(announce=false){
 bg("grove",!showed);showed=true;reveal($("tree"),.50,.71);wander(.5,.94,false);if(announce)chapter("The dreaming oak");drawTree();
}
function drawTree(){
 clearTargets();const tr=$("tree");tr.classList.toggle("awake",state.tree>=3);
 if(state.tree===0){
 story("The dreaming oak","The ancient tree is asleep","Touch the sleeping guardian. Listen to what it needs.");
 tr.tabIndex=0;tr.onclick=()=>{if(state.tree!==0)return;state.tree=1;save();wander(.50,.75);burst(.5,.48,24,"#ffe5ab",1);chime(390);drawTree();toast("The tree whispers: a seed of light, a song of life.")};return
 }
 tr.onclick=null;tr.tabIndex=-1;
 if(state.tree===1){
 story("The dreaming oak","A tiny heartseed appears","Touch the seed glowing beside the roots. Plant it with your guardian.");
 obj("heartseed","heartseed",.37,.78,"Plant the magical heartseed",'<img src="botanical-oak-1.webp" alt="">',()=>{
  if(state.tree!==1)return;state.tree=2;save();wander(.37,.82);burst(.37,.78,40,"#ffe0ab",1.2);chime(520);drawTree()
 });return
 }
 if(state.tree===2){
 story("The dreaming oak","Sing to the living roots","Your heartseed is planted. Sing a woodland blessing and watch the tree wake.","♪ Sing to awaken",singTree);
 const s=document.createElement("img");s.className="bloom";s.src="botanical-oak-2.webp";s.alt="";at(s,.37,.84);$("rootGarden").append(s);return
 }
 flowerGarden();story("The dreaming oak","The guardian has awakened","The roots shine; daffodils and ferns unfurl. The tree opens the way to the wounded spring.","Follow the tree’s light →",()=>enter(3));
}
function singTree(){
 if(busy||state.tree!==2)return;busy=true;const version=sceneVersion;action.disabled=true;action.classList.add("singing");player.classList.add("singing");wander(.5,.84,false);chime(480);
 const start=performance.now(),duration=reduced?250:2550;
 const tick=t=>{
  if(sceneVersion!==version)return;
  const pct=clamp((t-start)/duration,0,1);action.style.setProperty("--charge",pct*100+"%");action.textContent="♪ Singing "+Math.floor(pct*100)+"%";
  if(Math.random()<.22)burst(.5,.69,3,"#ffda90",1);
  if(pct<1)requestAnimationFrame(tick);else{
   state.tree=3;save();busy=false;player.classList.remove("singing");$("tree").classList.add("awake");burst(.5,.46,115,"#fff0a9",2.3);chapter("The oak remembers its song");chime(775);drawTree()
  }
 };requestAnimationFrame(tick)
}
const waterSpots=[[.23,.43],[.68,.31],[.43,.61],[.78,.75]];
const litterSpots=[[.31,.51],[.68,.48],[.56,.78]];
function waterScene(announce=false){
 bg(state.water>=4?"healthy":"sick",!showed);showed=true;reveal($("water"),.52,.43);wander(.5,.91,false);if(announce)chapter("The wounded spring");
 ["glass","paper","shadow"].forEach((name,i)=>{const im=document.createElement("img");im.className="litter"+(state.water>i?" gone":"");im.id="litter-"+i;im.src="natural-litter-"+name+".webp";im.alt="";at(im,...litterSpots[i]);world.insertBefore(im,targets)});
 drawRipples();
}
function drawRipples(){
 clearTargets();
 $("flow").setAttribute("points",waterSpots.slice(0,state.water).map(([x,y])=>x*1000+","+y*1000).join(" "));
 if(state.water>=4){
  bg("healthy");$("doorway").className="reveal";story("The wounded spring","The forest can breathe again","The stream carries the human litter safely out of the woodland. A doorway of light is opening.","Open the hidden doorway →",()=>enter(4));return
 }
 story("The wounded spring","Guide the silver stream",state.water?"Continue to the next glowing ripple. The woods are changing.":"Touch or trace the luminous ripples in order to guide the water spirit. The first ripple shines brightest.");
 waterSpots.forEach(([x,y],i)=>{
  const cls=i<state.water?"joined":i===state.water?"next":"waiting";
  obj("ripple "+cls,"ripple-"+i,x,y,i<state.water?"Joined ripple":i===state.water?"Join ripple "+(i+1):"Dormant ripple "+(i+1),i<state.water?"✦":i===state.water?"◈":"◌",()=>joinRipple(i));
 })
}
function joinRipple(i){
 if(state.stage!==3||state.water!==i||busy)return;
 const p=waterSpots[i];state.water++;save();wander(p[0],clamp(p[1]+.12,.3,.92));at($("water"),p[0],Math.max(.3,p[1]-.14));burst(...p,32,"#9bebff",1.4);chime(590+i*85);
 if(i<3)$("litter-"+i)?.classList.add("gone");
 if(state.water===4){burst(.5,.46,120,"#b4fce6",2);chapter("The stream remembers the stars");toast("In our world, take litter to proper waste collection.")}
 drawRipples()
}
function finalScene(announce=false){
 bg(state.gate?"secret":"sanctuary",!showed);showed=true;wander(.5,.94,false);
 reveal($("fox"),.19,.70);reveal($("tree"),.52,.70);$("tree").classList.add("awake");reveal($("moth"),.32,.30);reveal($("water"),.83,.73);
 if(state.gate){
  $("doorway").className="";at($("tree"),.19,.92);at($("fox"),.79,.89);at($("water"),.76,.61);at($("moth"),.30,.29);flowerGarden();
  story("The waking woods","The Hidden Sanctuary","The beings are alive. Touch them to hear their messages, or journey beyond the sanctuary into four new magical realms.","✦ Continue the adventure →",()=>location.href="fairy-beyond.html");stars();
  const lines=["The fox: Trust the quiet path.","The moth: Even a little light makes a difference.","The tree: Everything that grows belongs.","The water spirit: What we protect returns to life."];
  [$("fox"),$("moth"),$("tree"),$("water")].forEach((c,i)=>{c.onclick=()=>{const left=parseFloat(c.style.left)/100||.5,top=parseFloat(c.style.top)/100||.5;wander(left,clamp(top+.1,.3,.93));burst(left,top,40,["#ffd998","#a7eafa","#ffe4ac","#b0eaff"][i],1.5);toast(lines[i]);chime(610+i*70)};c.tabIndex=0;c.setAttribute("role","button");c.setAttribute("aria-label","Speak with "+["golden fox","moon moth","ancient tree","water spirit"][i]);c.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();c.click()}}})
 }else{
  $("doorway").className="reveal";
  if(announce)chapter("The doorway between worlds");
  story("Four spirits reunited","The hidden doorway trembles","All four spirits have returned. Together you can open the forest’s secret.","✦ Awaken the doorway",openDoor)
 }
}
function openDoor(){
 if(busy||state.gate)return;busy=true;action.disabled=true;action.textContent="Awakening…";$("doorway").className="open";burst(.5,.39,190,"#fff1c0",2.6);chime(795);setTimeout(()=>{
 state.gate=true;save();stars();busy=false;finalScene(false);chapter("Welcome to the Hidden Sanctuary");burst(.5,.5,190,"#bbf4e3",2.9)
 },reduced?80:1250)
}
let drag=false,prevPos=null;
function pointerPosition(e){const b=world.getBoundingClientRect();return [(e.clientX-b.left)/b.width,(e.clientY-b.top)/b.height]}
function tryTrace(e){if(state.stage!==3||state.water>=4)return;const p=pointerPosition(e),goal=waterSpots[state.water];const b=world.getBoundingClientRect();if(Math.hypot((p[0]-goal[0])*b.width,(p[1]-goal[1])*b.height)<31)joinRipple(state.water)}
world.addEventListener("pointerdown",e=>{drag=true;prevPos=pointerPosition(e);if(state.stage===3){try{world.setPointerCapture(e.pointerId)}catch(err){}tryTrace(e)}});
world.addEventListener("pointermove",e=>{if(!drag)return;if(state.stage===3)tryTrace(e);else if(!e.target.closest(".target,.creature")){const p=pointerPosition(e);if(!prevPos||Math.hypot(p[0]-prevPos[0],p[1]-prevPos[1])>.07){wander(...p,false);prevPos=p}}});
world.addEventListener("pointerup",()=>{drag=false;prevPos=null});world.addEventListener("pointercancel",()=>{drag=false;prevPos=null});window.addEventListener("pointerup",()=>{drag=false;prevPos=null});
world.addEventListener("click",e=>{if(e.target.closest(".target,.creature"))return;wander(...pointerPosition(e),false)});
world.addEventListener("keydown",e=>{if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key))return;e.preventDefault();wander(px+(e.key==="ArrowRight"?.075:e.key==="ArrowLeft"?-.075:0),py+(e.key==="ArrowDown"?.075:e.key==="ArrowUp"?-.075:0),false)});
$("smallHint").onclick=()=>{
 const clues=[
 ["Look near the left side of the path for the glowing pawprint.","A pawprint glows on the right.","The secret is ahead in the centre.","Follow the fox to the next woodland."],
 ["The blue lights drift across the scene; you can tap them in any order."],
 ["Touch the large sleeping tree.","Touch the small glowing acorn beside its roots.","Select Sing to awaken and let the magic finish.","Follow the tree’s light to the spring."],
 ["The brightest ripple comes first. Trace to it or touch it. Then find the next, until all four glow."],
 [state.gate?"Touch a spirit to listen to it, or wander around the hidden realm.":"Select Awaken the doorway to reveal the sanctuary."]
 ];toast(clues[state.stage][state.stage===0?state.step:state.stage===2?state.tree:0]||clues[state.stage][0])
};
document.addEventListener("keydown",e=>{if(e.key==="Escape"){closeMenu();$("choose").hidden=true}});
/* Airborne magic, drifting leaves and soft fireflies follow the story. The canvas is decorative only. */
let particles=[],ambient=[],W=1,H=1,dpr=1;
function resize(){const r=world.getBoundingClientRect();W=Math.max(1,r.width);H=Math.max(1,r.height);dpr=Math.min(2,devicePixelRatio||1);canvas.width=W*dpr;canvas.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);ambient=Array.from({length:reduced?10:33},(_,i)=>({x:Math.random(),y:Math.random(),seed:Math.random()*6.28,r:.8+Math.random()*2.2,kind:i%9===0?"leaf":"light"}))}
new ResizeObserver(resize).observe(world);resize();
function burst(x,y,n,color="#ffe8a5",duration=1.0){const amount=reduced?Math.min(n,8):n;for(let i=0;i<amount;i++){const a=Math.random()*Math.PI*2,s=.03+Math.random()*.19;particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-.045,age:0,max:duration*(.6+Math.random()*.65),r:1+Math.random()*2.5,color});}if(particles.length>420)particles.splice(0,particles.length-420)}
let last=performance.now();
function animate(now){const dt=Math.min(.033,(now-last)/1000);last=now;ctx.clearRect(0,0,W,H);const time=now/1000;
 const color=state.stage===1||state.stage===3?"#b5eeff":state.stage===4&&state.gate?"#cbf5ca":"#ffe5a7";
 for(const p of ambient){const x=(p.x+(reduced?0:Math.sin(time*.15+p.seed)*.045))*W,y=((p.y+(reduced?0:time*.006))%1)*H;ctx.globalAlpha=.15+.42*(Math.sin(time*1.1+p.seed)*.5+.5);ctx.fillStyle=color;ctx.shadowColor=color;ctx.shadowBlur=p.kind==="leaf"?0:10;ctx.beginPath();if(p.kind==="leaf"){ctx.ellipse(x,y,4,1.6,time*.6+p.seed,0,Math.PI*2)}else ctx.arc(x,y,p.r,0,Math.PI*2);ctx.fill()}
 for(let i=particles.length-1;i>=0;i--){const p=particles[i];p.age+=dt;if(p.age>=p.max){particles.splice(i,1);continue}p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=.04*dt;ctx.globalAlpha=1-p.age/p.max;ctx.fillStyle=p.color;ctx.shadowColor=p.color;ctx.shadowBlur=9;ctx.beginPath();ctx.arc(p.x*W,p.y*H,p.r,0,6.283);ctx.fill()}ctx.globalAlpha=1;ctx.shadowBlur=0;
 requestAnimationFrame(animate)
}
requestAnimationFrame(animate);
setInterval(()=>{
 if(reduced||document.hidden)return;
 if((state.stage===1||state.stage===4)&&!$("moth").hidden){const t=performance.now()/1000;at($("moth"),.50+.23*Math.sin(t*.62),.27+.12*Math.cos(t*.73))}
 if(state.stage===4&&state.gate){burst(.22+Math.random()*.56,.37+Math.random()*.32,6,"#e5ffd3",1.2)}
},3100);
document.addEventListener("visibilitychange",()=>{if(document.hidden)forestMusic.pause();else if(state.sound&&soundContext)forestMusic.play().catch(()=>{})});
setup(false);
})();
