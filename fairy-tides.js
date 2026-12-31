(() => {
"use strict";
const $=id=>document.getElementById(id), game=$("game"), world=$("world"), board=$("puzzleBoard"), targets=$("targets"), player=$("player"), action=$("action"), hintButton=$("smallHint");
const C=+game.dataset.chapter, KEY="DolphintouchWakingWoods"+C, get=(c)=>{try{return JSON.parse(localStorage.getItem("DolphintouchWakingWoods"+c)||"null")}catch{return null}};
const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches, is5=C===5;
const spiritual=["oystercatcher","ray","seadragon","whale","glider","frog","echidna","butterfly"], currentSpirits=spiritual.slice(is5?0:4,is5?4:8);
const art="tide-star-art/", BG={shore:art+"estuary.webp",sea:art+"reef.webp",night:art+"wetland.webp",grove:art+"grove.webp"};
function fresh(){const p=get(C-1)||get(1);return {stage:0,final:false,guardian:p?.guardian==="elf"?"elf":"fairy",sound:p?.sound===true,clean:[],tideRound:0,arrows:[],life:0,nightAnimal:0,nightKnown:false,corridorRound:0,corridorPath:[],weaveRound:0,weavePaths:[],selectedRune:null,lightRound:0,mask:null}}
function load(){const p=get(C),f=fresh();if(!p||!Number.isInteger(p.stage)||p.stage<0||p.stage>4)return f;const s={...f,...p};s.guardian=p.guardian==="elf"?"elf":"fairy";s.sound=p.sound===true;s.final=p.final===true;return s}
let state=load(),busy=false,activeBg="",layer=0,toastID=0,chapterID=0,flyID=0,px=.5,py=.91,particles=[],ambient=[],w=1,h=1,dpr=1,drag=false,ac=null;
function save(){try{localStorage.setItem(KEY,JSON.stringify(state))}catch{}}
function create(tag,cls="",label=""){const e=document.createElement(tag);if(cls)e.className=cls;if(label)e.textContent=label;return e}
function button(id,label,fn,cls=""){const e=create("button",cls,label);e.type="button";e.id=id;e.onclick=fn;return e}
function toast(msg){$("toast").textContent=msg;$("toast").classList.add("show");clearTimeout(toastID);toastID=setTimeout(()=>$("toast").classList.remove("show"),3400)}
function chapter(msg){$("chapter").textContent=msg;$("chapter").classList.add("show");clearTimeout(chapterID);chapterID=setTimeout(()=>$("chapter").classList.remove("show"),2600)}
function status(msg=""){const e=$("puzzleStatus");e.textContent=msg;e.classList.toggle("show",!!msg)}
function story(label,title,desc,next="",fn=null){$("eyebrow").textContent=label;$("title").textContent=title;$("hint").textContent=desc;action.textContent=next;action.hidden=!next;action.onclick=fn;action.disabled=false;fitWorld()}
function stars(){let progress=state.stage+(state.final?1:0);$("stars").replaceChildren();for(let i=0;i<5;i++)$("stars").append(create("span",i<progress?"done":i===progress?"current":"","✦"))}
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function at(e,x,y){e.style.left=x*100+"%";e.style.top=y*100+"%";return e}
function reveal(id,x,y){const e=$(id);e.hidden=false;at(e,x,y);return e}
function react(id){const e=$(id);e.classList.remove("react");void e.offsetWidth;e.classList.add("react");setTimeout(()=>e.classList.remove("react"),750)}
function background(name,instant=false){let file=BG[name];if(file===activeBg)return;activeBg=file;const prior=$("land"+(layer+1));layer=1-layer;const next=$("land"+(layer+1));next.style.backgroundImage='url("'+file+'")';next.style.zIndex=2;prior.style.zIndex=1;if(instant){next.style.transition="none";prior.style.transition="none"}next.style.opacity=1;prior.style.opacity=0;if(instant)requestAnimationFrame(()=>{next.style.transition="";prior.style.transition=""})}
for(const p of Object.values(BG)){const im=new Image();im.src=p}
function playerSrc(flying=false){return "wonder-art/"+state.guardian+(flying?"-fly":"-idle")+".webp"}
function guardian(){$("playerArt").src=playerSrc();$("chooseGuardian").textContent="Guardian: "+(state.guardian==="elf"?"Elf":"Fairy")+" · Change"}
function wander(x,y,glow=true){px=clamp(x,.1,.9);py=clamp(y,.21,.95);at(player,px,py);player.classList.add("moving");$("playerArt").src=playerSrc(true);game.style.setProperty("--px",((px-.5)*-16)+"px");game.style.setProperty("--py",((py-.5)*-9)+"px");clearTimeout(flyID);flyID=setTimeout(()=>{player.classList.remove("moving");$("playerArt").src=playerSrc()},750);if(glow)burst(px,py,10)}
const music=new Audio("fairy-music.mp3");music.loop=true;music.volume=.055;
function sound(on,gesture=false){state.sound=!!on;save();$("sound").textContent="♪ Quiet game sound: "+(on?"On":"Off");$("sound").setAttribute("aria-pressed",String(!!on));if(!on)music.pause();else if(gesture)music.play().catch(()=>{})}
function chime(f=660){if(!state.sound)return;try{ac??=new(window.AudioContext||window.webkitAudioContext)();if(ac.state==="suspended")ac.resume().catch(()=>{});const t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.type="sine";o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.035,t+.04);g.gain.exponentialRampToValueAtTime(.0001,t+.66);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+.7)}catch{}}
function clear(){targets.replaceChildren();board.replaceChildren();board.hidden=true;board.scrollTop=0;$("symbols").replaceChildren();for(const id of spiritual)$(id).hidden=true;status();$("doorway").className="";hintButton.textContent="❔ Hint";$("journalShortcut").hidden=true;$("treasureShortcut").hidden=true}
function initBoard(title,description){board.hidden=false;board.replaceChildren(create("h2","",title),create("p","",description));}
function grid(n){const g=create("div","tilegrid");g.style.setProperty("--n",n);board.append(g);return g}
function controls(){const e=create("div","boardControls");board.append(e);return e}
function label(e,t){e.setAttribute("aria-label",t);return e}
function progress(msg,id){burst(.5,.47,50,"#dfffbc");if(id)react(id);chime(750);toast(msg)}
function nextStage(n){state.stage=n;save();setup(true)}
function setup(announce=false){clear();clearTimeout(toastID);$("toast").classList.remove("show");game.dataset.stage=state.stage;stars();guardian();if(!state.sound)music.pause();$("sound").textContent="♪ Quiet game sound: "+(state.sound?"On":"Off");$("sound").setAttribute("aria-pressed",String(state.sound));$("printIdeas").hidden=!state.final;$("nextChapter").hidden=!(is5&&state.final);if($("natureTrailMenu"))$("natureTrailMenu").hidden=!state.final;background(is5?(state.stage===0?"shore":"sea"):(state.stage<2?"night":"grove"),!activeBg);
 if(announce)chapter((is5?["A river meets the sea","The paths of moving water","A nursery beneath the waves","The reef's secret lanterns","The Tide of Little Miracles"]:["Voices of the night","The hidden wildlife corridor","The woven promises","An ancient tree of light","The Ancient Promise"])[state.stage]);
 if(state.stage===4){drawFinal();return}
 if(is5)[drawShore,drawTides,drawLife,drawLights][state.stage]();else [drawNight,drawCorridor,drawWeave,drawLights][state.stage]();
}
/* Chapter Five: leave natural materials in place; remove only human litter. */
const shore=[
 ["Fishing line","reuse-art/line.webp",.15,.50,true,"Discarded fishing line can entangle wildlife. Never pull line from an entangled animal; tell a trained rescuer."],
 ["Fallen leaves","reuse-art/leaf-litter.webp",.42,.52,false,"Leave natural leaves where they belong. They can nourish the shoreline ecosystem."],
 ["Discarded can","reuse-art/can.webp",.78,.43,true,"Cans are human litter. Sharp or unsafe rubbish needs trained help."],
 ["Fallen branch","reuse-art/logs.webp",.18,.82,false,"Natural fallen wood can shelter tiny animals. Leave it in its habitat."],
 ["Plastic bottle","reuse-art/bottle.webp",.50,.84,true,"Plastic can travel along rivers and into the ocean. Keep it out of waterways."],
 ["Native flowers","reuse-art/native-flowers.webp",.82,.79,false,"Living plants belong here; the guardian protects them."],
 ["Plastic bag","reuse-art/bag.webp",.64,.29,true,"Plastic bags can be mistaken for food by marine animals."],
 ["Clean paper litter","reuse-art/paper.webp",.32,.26,true,"Human paper litter should be taken away, not left on the beach."]
];
function drawShore(){clear();reveal("oystercatcher",.86,.24);const done=state.clean.length===5;status(state.clean.length+" / 5 pieces of human litter");story("The estuary","Leave the natural treasures behind","Choose only the five human-made pieces of rubbish among the natural shoreline plants and wood. The guardian uses magic, not bare hands.",done?"Follow the tides →":"",done?()=>nextStage(1):null);
 shore.forEach((it,i)=>{if(state.clean.includes(i))return;const [name,file,x,y,trash,msg]=it,e=button("shore-"+i,"",()=>{if(busy)return;if(!trash){toast(msg);return}if(state.clean.includes(i))return;state.clean.push(i);save();wander(x,clamp(y+.07,.2,.95));drawShore();burst(x,y,35);react("oystercatcher");chime(680+state.clean.length*32);toast(msg)},"target cleanup"+(!trash?" natural":""));label(e,name);const im=create("img");im.src=file;im.alt="";e.append(im);at(e,x,y);targets.append(e)});
 if(done)chapter("The shore is safe again");
}
/* Mechanic 1: rotate water-current arrows to create a connected path, including a waypoint. */
const tideMaps=[
 {n:3,start:6,end:2,rocks:[4],way:[0],route:[6,3,0,1,2]},
 {n:4,start:12,end:3,rocks:[1,5,6,10],way:[8,14,7],route:[12,8,9,13,14,15,11,7,3]}
];
const dirs=["↑","→","↓","←"],dn=["north","east","south","west"];
function neighbor(i,d,n){let r=Math.floor(i/n),c=i%n;if(d===0)return r>0?i-n:-1;if(d===1)return c<n-1?i+1:-1;if(d===2)return r<n-1?i+n:-1;if(d===3)return c>0?i-1:-1;return -1}
function dirTo(i,j,n){for(let d=0;d<4;d++)if(neighbor(i,d,n)===j)return d;return -1}
let flowing=[];
function resetArrows(m){state.arrows=Array.from({length:m.n*m.n},(_,i)=>(i*3+2)%4);m.route.slice(0,-1).forEach((i,j)=>state.arrows[i]=(dirTo(i,m.route[j+1],m.n)+(j%3+1))%4);save()}
function tideTrace(m){let i=m.start,seen=[];while(i>=0&&!m.rocks.includes(i)&&!seen.includes(i)){seen.push(i);if(i===m.end)return {seen,ok:m.way.every(x=>seen.includes(x))};i=neighbor(i,state.arrows[i],m.n)}return {seen,ok:false}}
function drawTides(){clear();reveal("ray",.86,.68);if(state.tideRound>=tideMaps.length){status("Both tidal paths restored");story("The changing currents","The water finds its way","The magical current carries life through the shallows without washing it into danger.","Dive into the seagrass nursery →",()=>nextStage(2));return}
 let m=tideMaps[state.tideRound];if(state.arrows.length!==m.n*m.n||state.arrows.some(v=>!Number.isInteger(v)||v<0||v>3))resetArrows(m);
 status("Tidal path "+(state.tideRound+1)+" of 2");story("The changing currents","Turn the tiny currents","Rotate arrows to guide the glowing current from the golden spring through every shell to the blue exit. Avoid rock barriers, the edges and loops.");
 initBoard("Guide the living tide","Tap an arrow to turn it clockwise. Test the flow when you're ready.");
 const g=grid(m.n);
 for(let i=0;i<m.n*m.n;i++){const rock=m.rocks.includes(i),end=i===m.end,start=i===m.start,way=m.way.includes(i);
  const e=button("tide-"+i,rock?"◉":end?"✧":dirs[state.arrows[i]],()=>{if(rock||end)return;state.arrows[i]=(state.arrows[i]+1)%4;flowing=[];save();drawTides()},"");
  e.className=[rock?"stone":"",end?"exit":"",start?"source":"",flowing.includes(i)?"flowing":""].join(" ");e.disabled=rock||end;
  if(start||way||end){e.append(create("small","",start?"SPRING":end?"SEA":"SHELL"))}
  label(e,rock?"Rock barrier":end?"Sea exit":(start?"Spring ":way?"Shell ":"Current ")+dn[state.arrows[i]]+" tile "+(i+1));g.append(e)
 }
 const cc=controls();cc.append(button("tide-test","Test flow",()=>{const r=tideTrace(m);flowing=r.seen;if(r.ok){state.tideRound++;state.arrows=[];flowing=[];save();progress("The tide reaches the sea through every shell!","ray");drawTides()}else{drawTides();toast("The water stopped or missed a shell. Trace the lit arrows and turn them again.")}},"gold"),button("tide-reset","Reset arrows",()=>{resetArrows(m);flowing=[];drawTides()}));
}
/* Mechanic 2: habitat knowledge from illustrated spirits, with four plausible alternatives. */
const seaLife=[
 {id:"oystercatcher",q:"Where does a pied oystercatcher look for small shellfish and other prey?",answers:["Dry inland grassland","Intertidal shore and mudflats","Open ocean far from land","High tree canopy"],right:1,note:"Intertidal shorelines provide feeding places for many shorebirds."},
 {id:"ray",q:"What kind of seabed do many stingrays use to rest and seek food?",answers:["Bare sandstone cliff tops","Freshwater mountain creek","Sandy or muddy seabed","Dry dunes"],right:2,note:"Many stingrays spend time near sandy or muddy bottoms."},
 {id:"seadragon",q:"Where can a leafy seadragon camouflage its amazing leaf-like body?",answers:["Kelp and seagrass habitat","Open sand high above tide","Bare desert","Inside tree hollows"],right:0,note:"Leafy seadragons live in coastal habitats including kelp and seagrass."},
 {id:"whale",q:"Which action would help a travelling humpback whale?",answers:["Chase it with boats","Leave floating line behind","Approach closer for photos","Keep sea rubbish out and give whales space"],right:3,note:"Clean oceans and respectful distance help marine animals travel safely."}
];
function questionBox(id,question,answers,right,handle){initBoard("Listen to the spirit","Read the clue and choose the safest, most natural answer.");const item=create("div","puzzleItem"),img=create("img");img.src=art+id+".webp";img.alt=id;item.append(img,create("p","",question));board.append(item);const choices=create("div","choiceList");answers.forEach((s,i)=>choices.append(button("answer-"+i,s,()=>{if(busy)return;if(i!==right){toast("Not quite. Think about the animal's real habitat and what helps it live.");return}handle(i)})));board.append(choices)}
function drawLife(){clear();if(state.life>=seaLife.length){reveal("whale",.72,.48);status("4 / 4 sea spirits helped");story("The seagrass nursery","Every creature has a home","Healthy ocean habitats are connected, from the smallest hiding place to a whale's great voyage.","Visit the reef's lanterns →",()=>nextStage(3));return}
 const q=seaLife[state.life];background(state.life===0?"shore":"sea");reveal(q.id,.86,.64);status(state.life+" / 4 sea spirits helped");story("The living nursery","Choose the habitat of each creature","The sea spirits teach you what a healthy ocean needs. Read carefully; your answers will awaken them.");
 questionBox(q.id,q.q,q.answers,q.right,()=>{state.life++;save();progress(q.note,q.id);drawLife()});
}
/* Chapter Six: the wildlife spirit shows itself, then the player identifies it and acts kindly. */
const nightLife=[
 {id:"glider",q:"Who is this membrane-winged climber of the treetops?",names:["Sugar glider","Flying fox","Possum"],right:0,help:"How can we help this little night traveller?",answers:["Keep connected native trees and hollows","Use sticky traps near branches","Remove every hollow"],safe:0,note:"Connected native trees and hollows offer shelter and routes."},
 {id:"frog",q:"Who is quietly calling from the wetland?",names:["Water dragon","Green tree frog","Turtle"],right:1,help:"Which choice gives frogs a better home?",answers:["Pour garden chemicals near water","Keep wetlands clean and protect vegetation","Release pets into the pond"],safe:1,note:"Protect wetland habitat and keep chemicals out of waterways."},
 {id:"echidna",q:"Which spiny animal has a long snout for finding ants?",names:["Hedgehog","Wombat","Echidna"],right:2,help:"What should we do if it walks across a road?",answers:["Chase it for a closer look","Pick it up alone","Give it space; ask a trained wildlife service if it is in danger"],safe:2,note:"Give wildlife room; trained rescuers can advise about animals in danger."},
 {id:"butterfly",q:"Which butterfly has iridescent blue wings?",names:["Ulysses butterfly","Monarch butterfly","Cabbage white"],right:0,help:"What helps butterflies raise another generation?",answers:["Suitable native host plants and flowers","Plastic ornaments in wilderness","Spray insecticide over flowers"],safe:0,note:"Suitable host plants support caterpillars; flowers feed many adult butterflies."}
];
function drawNight(){clear();if(state.nightAnimal>=nightLife.length){currentSpirits.forEach((id,i)=>reveal(id,[.15,.4,.73,.86][i],[.62,.29,.76,.32][i]));status("4 / 4 woodland spirits met");story("Voices of the night","The woodland sings again","You recognised the forest's hidden animals and gave them safe places to live.","Find the wildlife corridor →",()=>nextStage(1));return}
 const q=nightLife[state.nightAnimal];reveal(q.id,.80,.58);status(state.nightAnimal+" / 4 spirits recognised");
 story("The moonlit wetland",state.nightKnown?"What would help this spirit?":"Recognise the hidden creature",state.nightKnown?"The right nature-friendly action will restore its magic.":"Look closely at the creature. Then answer the clue to discover its name.");
 questionBox(q.id,state.nightKnown?q.help:q.q,state.nightKnown?q.answers:q.names,state.nightKnown?q.safe:q.right,()=>{if(!state.nightKnown){state.nightKnown=true;save();progress("You recognised the spirit!",q.id)}else{state.nightKnown=false;state.nightAnimal++;save();progress(q.note,q.id)}drawNight()});
}
/* Mechanic 3: construct a safe continuous corridor through shelters, with undo. */
const corridors=[
 {n:4,start:12,end:3,rocks:[1,5,6,10],way:[8,14,7],correct:[12,8,9,13,14,15,11,7,3]},
 {n:5,start:20,end:4,rocks:[0,1,7,8,13,16,21,22,24],way:[5,17,9],correct:[20,15,10,5,6,11,12,17,18,19,14,9,4]}
];
function drawCorridor(){clear();reveal("glider",.82,.26);if(state.corridorRound>=corridors.length){status("Both wildlife corridors connected");story("The wildlife corridors","The night has safe passage","The guardians joined shelter, food and safe paths, so animals can move through their home without crossing dangerous barriers.","Enter the forest's woven promises →",()=>nextStage(2));return}
 const m=corridors[state.corridorRound];if(!Array.isArray(state.corridorPath)||state.corridorPath[0]!==m.start)state.corridorPath=[m.start];save();
 status("Woodland corridor "+(state.corridorRound+1)+" of 2");story("The woodland corridors","Make a safe path through the night","Join the golden start to the silver sanctuary, passing every shelter. Move one square at a time, sideways or up and down. Never cross roads or visit a square twice.");
 initBoard("Connect a safe route","Tap neighbouring squares. Reach all three shelters before entering the sanctuary.");const g=grid(m.n),path=state.corridorPath;
 for(let i=0;i<m.n*m.n;i++){let start=i===m.start,end=i===m.end,blocked=m.rocks.includes(i),way=m.way.includes(i),chosen=path.includes(i),last=path.at(-1)===i;
  const txt=blocked?"▧":start?"✦":end?"✧":way?"♧":chosen?"•":"·",e=button("corridor-"+i,txt,()=>{if(blocked||chosen)return;if(dirTo(path.at(-1),i,m.n)<0){toast("Choose a square next to the end of the glowing path.");return}if(end&&!m.way.every(x=>path.includes(x))){toast("Visit every shelter first. You can undo one step or restart the route.");return}path.push(i);if(end){state.corridorRound++;state.corridorPath=[];progress("The woodland corridor is complete!","glider")}save();drawCorridor()},"");
  e.className=[blocked?"stone":"",start?"source":"",end?"exit":"",way?"shelter":"",chosen?"chosen":"",last?"suggest":""].join(" ");if(start||end||way)e.append(create("small","",start?"START":end?"HOME":"SHELTER"));e.disabled=blocked||chosen;label(e,blocked?"Unsafe barrier":start?"Start":end?"Sanctuary":way?"Shelter":"Safe ground tile "+(i+1));g.append(e)
 }
 let c=controls(),undo=button("corridor-undo","Undo step",()=>{if(path.length>1)path.pop();save();drawCorridor()});undo.disabled=path.length<2;c.append(undo,button("corridor-reset","Restart route",()=>{state.corridorPath=[m.start];save();drawCorridor()}));
}
/* Mechanic 4: weave coloured rune paths without crossing; 3 then 4 pairs. */
const runeSymbols=["☀","≈","❧","☾"],runeNames=["sun","water","leaf","moon"];
const weaves=[
 {n:4,pairs:[[0,7],[4,11],[8,15]],solution:[[0,1,2,3,7],[4,5,6,10,11],[8,9,13,14,15]]},
 {n:5,pairs:[[0,9],[5,21],[6,24],[11,22]],solution:[[0,1,2,3,4,9],[5,10,15,20,21],[6,7,8,13,14,19,24],[11,12,17,18,23,22]]}
];
function weaveFinished(paths,m){return m.pairs.every((pair,i)=>paths[i]?.at(-1)===pair[1])}
function drawWeave(){clear();reveal("butterfly",.82,.26);if(state.weaveRound>=weaves.length){status("Seven sacred rune paths woven");story("The woven promises","Every promise has a place","The magic flows between all the living connections without breaking another path.","Wake the ancient tree →",()=>nextStage(3));return}
 const m=weaves[state.weaveRound];if(!Array.isArray(state.weavePaths)||state.weavePaths.length!==m.pairs.length)state.weavePaths=m.pairs.map(([a])=>[a]);
 const paths=state.weavePaths;
 status("Rune tapestry "+(state.weaveRound+1)+" of 2");
 story("The woven promises","Weave the matching rune paths","Start at a rune, then touch neighbouring empty squares to reach its matching symbol. Paths must never cross. Finished paths remain woven.");
 initBoard("Connect the matching runes","Select a starting rune; tap empty neighbours to weave a strand. Do not cross any other strand.");
 const legend=create("div","boardLegend");for(let r=0;r<m.pairs.length;r++)legend.append(create("span","",runeSymbols[r]+" "+runeNames[r]));board.append(legend);const g=grid(m.n);
 for(let i=0;i<m.n*m.n;i++){const endpoint=m.pairs.findIndex(pair=>pair.includes(i)),owner=paths.findIndex(p=>p.includes(i)),color=endpoint>=0?endpoint:owner,start=endpoint>=0&&m.pairs[endpoint][0]===i,finish=endpoint>=0&&m.pairs[endpoint][1]===i,sel=state.selectedRune;
  const e=button("rune-"+i,endpoint>=0?runeSymbols[endpoint]:owner>=0?"•":"·",()=>{
    if(start){state.selectedRune=endpoint;save();drawWeave();return}
    if(sel===null||!paths[sel]){toast("Select a starting rune first.");return}
    let p=paths[sel];if(p.at(-1)===m.pairs[sel][1]){toast("This strand is complete. Choose another starting rune.");return}
    if(owner>=0||endpoint>=0&&(endpoint!==sel||!finish)){toast("Strands mustn't cross each other. Choose an empty square or its matching rune.");return}
    if(dirTo(p.at(-1),i,m.n)<0){toast("Tap a square next to the strand's glowing end.");return}
    p.push(i);if(finish){chime(800);burst(.5,.46,35);state.selectedRune=null}
    if(weaveFinished(paths,m)){state.weaveRound++;state.weavePaths=[];state.selectedRune=null;progress("All living strands are joined!","butterfly")}
    save();drawWeave()
  },"weaveCell"+(endpoint>=0?" endpoint":"")+(sel!==null&&paths[sel]?.at(-1)===i?" active":""));
  if(color>=0)e.dataset.owner=color;label(e,endpoint>=0?(start?"Start ":"Finish ")+runeNames[endpoint]+" rune":owner>=0?runeNames[owner]+" strand":"Empty square "+(i+1));g.append(e)
 }
 const c=controls();c.append(button("weave-undo","Undo strand step",()=>{const p=state.selectedRune!==null?paths[state.selectedRune]:null;if(p?.length>1)p.pop();save();drawWeave()}),button("weave-reset","Start tapestry again",()=>{state.weavePaths=m.pairs.map(([a])=>[a]);state.selectedRune=null;save();drawWeave()}));
}
/* Mechanic 5: an always-solvable lantern puzzle. Each tap toggles itself and its neighbours. */
const lightConfigs=is5?[{n:3,presses:[0,4,8]}]:[{n:4,presses:[0,5,6,11]},{n:4,presses:[1,3,8,10,12,15]}];
function toggles(i,n){let mask=1<<i;for(let d=0;d<4;d++){let j=neighbor(i,d,n);if(j>=0)mask|=1<<j}return mask}
function initialMask(m){let x=(1<<(m.n*m.n))-1;for(let i of m.presses)x^=toggles(i,m.n);return x}
let suggested=-1;
function lightsHint(m,mask){const full=(1<<(m.n*m.n))-1,need=mask^full,N=m.n*m.n;let best=Infinity,out=-1;for(let subset=1;subset<(1<<N);subset++){let bits=0,delta=0,first=-1;for(let i=0;i<N;i++)if(subset&(1<<i)){if(first<0)first=i;bits++;if(bits>=best)break;delta^=toggles(i,m.n)}if(bits<best&&delta===need){best=bits;out=first}}return out}
function drawLights(){clear();reveal(is5?"whale":"echidna",.85,.67);if(state.lightRound>=lightConfigs.length){status(is5?"The reef's lanterns are glowing":"The ancient tree is glowing");story(is5?"The reef's secret lanterns":"The ancient tree of light",is5?"The reef shines with wonder":"The ancient roots awaken","Every little light is connected. Your patience has woven their magic into one living glow.",is5?"Celebrate the living ocean →":"Celebrate the ancient promise →",()=>nextStage(4));return}
 const m=lightConfigs[state.lightRound],full=(1<<(m.n*m.n))-1;if(!Number.isInteger(state.mask)||state.mask<0||state.mask>full){state.mask=initialMask(m);save()}
 status("Lantern puzzle "+(state.lightRound+1)+" of "+lightConfigs.length);
 story(is5?"The reef's secret lanterns":"The ancient tree of light","Awaken every living lantern","Touching a lantern changes its own glow and the lanterns immediately beside it. Plan carefully until every lantern shines.");
 initBoard("Light every lantern","A touch toggles the chosen lantern and its up, down, left and right neighbours. No timer. Take your time.");
 const g=grid(m.n);for(let i=0;i<m.n*m.n;i++){const on=!!(state.mask&(1<<i)),e=button("light-"+i,on?"✦":"✧",()=>{state.mask^=toggles(i,m.n);suggested=-1;chime(on?470:640);if(state.mask===full){state.lightRound++;state.mask=null;progress("Every lantern shines!")}save();drawLights()},(on?"lit":"dim")+(suggested===i?" suggest":""));label(e,"Lantern "+(i+1)+(on?", glowing":", dim"));e.setAttribute("aria-pressed",String(on));g.append(e)}
 const c=controls();c.append(button("lights-reset","Reset lanterns",()=>{state.mask=initialMask(m);suggested=-1;save();drawLights()}),button("lights-hint","One hint",()=>{suggested=lightsHint(m,state.mask);drawLights();toast(suggested<0?"Every lantern is glowing!":"Try the lantern with the dashed outline.")}));
}
/* Existing spirit journal entries retained, followed by the new original spirits. */
const J=[
 ["Golden fox","wonder-art/fox.webp","Trust the quiet path."],["Moon moth","wonder-art/moth.webp","Even a little light matters."],["Dreaming oak","wonder-art/tree.webp","Everything that grows belongs."],["Water spirit","wonder-art/water.webp","What we protect returns to life."],
 ["Moonseed hare","beyond-art/hare.webp","Small beginnings carry great life."],["Whispering owl","beyond-art/owl.webp","Listen before you speak."],["Crystal dragon","beyond-art/dragon.webp","Patience carries light through darkness."],["Silver star stag","beyond-art/stag.webp","The stars guide wandering hearts."],
 ["Golden dragonfly","dream-art/dragonfly.webp","Change can reveal a doorway."],["Pearl dolphin","dream-art/dolphin.webp","Listen to the world beyond what you can see."],["Ancient sea turtle","dream-art/turtle.webp","Carry your home with gentle courage."],["Sunwind phoenix","dream-art/phoenix.webp","An ending can become a beginning."],
 ["Silver creek platypus","reuse-art/platypus.webp","Clean waterways are a gift to every living creature."],["Second-life possum","reuse-art/possum.webp","A useful thing may have another life."],["Blue-banded meadow bee","reuse-art/bee.webp","Give real flowers and safe natural habitats a chance."],["Mending wombat","reuse-art/wombat.webp","Care for what you have; repair before replacing."],
 ["Tidal oystercatcher",art+"oystercatcher.webp","Leave natural shores as they are; keep human litter out."],["Silver current stingray",art+"ray.webp","A calm path carries life safely."],["Leafy seadragon",art+"seadragon.webp","Every small shelter matters."],["Great tide whale",art+"whale.webp","Give the ocean's travellers room and care."],
 ["Moonpath sugar glider",art+"glider.webp","Living trees connect wild homes."],["Wetland frog",art+"frog.webp","Protect clean water and living wetlands."],["Ancient echidna",art+"echidna.webp","Walk softly; give every wild creature space."],["Blue dream butterfly",art+"butterfly.webp","Let the living garden nourish another generation."]
];
function met(i){let a=get(1),b=get(2),c=get(3),d=get(4),e=is5?state:get(5),f=is5?null:state;
 if(i<4)return a?.stage>i||a?.gate===true;
 if(i<8){if(b?.final)return true;return i===4?b?.stage>0||b?.garden>=2:i===5?b?.stage>1||b?.found?.includes(0):i===6?b?.stage>2||b?.caveRound>=2:b?.stage>3||b?.starRound>=2}
 if(i<12){if(c?.final)return true;return i===8?c?.portal:i===9?c?.pearls?.length===4:i===10?c?.shell:c?.route>=2}
 if(i<16){if(d?.final)return true;return i===12?d?.rescued:i===13?d?.reuses?.length===4:i===14?d?.habitat?.length===4:d?.mended}
 if(i<20)return e?.final||(i===16?e?.clean?.length===5:i===17?e?.tideRound>=2:i===18?e?.life>=4:e?.lightRound>=1)
 return f?.final||f?.nightAnimal>i-20;
}
function closeMenu(){$("menu").hidden=true;$("menuBtn").setAttribute("aria-expanded","false")}
function journal(){closeMenu();let g=$("journalGrid"),count=0;g.replaceChildren();const total=is5?20:24;J.slice(0,total).forEach(([title,file,msg],i)=>{const ok=met(i);if(ok)count++;const a=create("article",ok?"":"locked"),im=create("img");im.src=file;im.alt="";a.append(im,create("strong","",ok?title:"Undiscovered spirit"),create("p","",ok?msg:"Discover this being on your travels."));g.append(a)});$("journalProgress").textContent=count+" of "+total+" spirits discovered across "+C+" chapters. Your discoveries are saved.";$("journal").hidden=false;$("closeJournal").focus()}
function drawFinal(){clear();currentSpirits.forEach((id,i)=>{const coords=is5?[[.20,.58],[.35,.79],[.53,.28],[.71,.48]]:[[.24,.34],[.23,.83],[.77,.79],[.76,.28]];let e=reveal(id,...coords[i]);e.tabIndex=0;e.setAttribute("role","button");label(e,"Listen to "+J[(is5?16:20)+i][0]);e.onclick=()=>{react(id);wander(...coords[i]);toast(J[(is5?16:20)+i][0]+": "+J[(is5?16:20)+i][2]);chime(610+i*70)};e.onkeydown=ev=>{if(ev.key==="Enter"||ev.key===" "){ev.preventDefault();e.click()}}});
 const complete=is5?"The ocean remembers you":"The ancient promise is fulfilled";
 status(state.final?"Chapter "+(is5?"Five":"Six")+" is complete":"The spirits gather");
 if(!state.final){$("doorway").className="reveal";story(is5?"The Tide of Little Miracles":"The Ancient Promise",complete,is5?"Magical visions of the shore spirits gather around the great tide whale. Your patient kindness restored the living paths of the sea.":"You protected night creatures, connected their paths, wove the runes, and lit the ancient roots. All the spirits gather for the final promise.","✦ Celebrate and reveal treasure",()=>{if(busy)return;busy=true;$("doorway").className="open";burst(.5,.43,170,"#ffeab1",2.5);chime(850);action.disabled=true;setTimeout(()=>{state.final=true;save();busy=false;clearTimeout(toastID);$("toast").classList.remove("show");stars();drawFinal();chapter("A real-world treasure awaits")},reduce?100:1200)});return}
 $("printIdeas").hidden=false;$("journalShortcut").hidden=false;$("treasureShortcut").hidden=false;$("nextChapter").hidden=!is5;if($("natureTrailMenu"))$("natureTrailMenu").hidden=false;hintButton.textContent="❔ Hint";stars();
 story(is5?"The Tide of Little Miracles":"The Ancient Promise",is5?"The ocean shares a treasure":"All six chapters complete!",is5?"Your fairy colouring and watercolour treasure is unlocked! Touch the spirit visions, open the treasure or follow the next woodland path into Chapter Six.":"The living world thanks you. Your free fairy colouring treasure and spirit journal are ready. Or follow the new nature trail to discover real-world wildlife.",is5?"Continue to Chapter Six →":"❧ Explore the nature trail",()=>location.href=is5?"fairy-stars.html":"fairy-nature.html")
}
hintButton.onclick=()=>{if(state.stage===4){toast(state.final?"Your printable treasure and spirit journal are ready. The spirits also have messages for you.":"Celebrate with the spirits to discover your treasure.");return}
 if(is5){switch(state.stage){
 case 0:toast("Natural leaves, branches and living flowers belong here. Look for human-made items only.");break;
 case 1:{const m=tideMaps[state.tideRound];if(!m){toast("Both tidal paths are connected.");break}const i=m.route.slice(0,-1).find((v,j)=>state.arrows[v]!==dirTo(v,m.route[j+1],m.n));if(i===undefined){toast("Test the flow; it is ready.");break}toast("Try tile "+(i+1)+" in reading order, pointing "+dn[dirTo(i,m.route[m.route.indexOf(i)+1],m.n)]+".");$("tide-"+i)?.classList.add("suggest");break}
 case 2:toast("The clue describes a real habitat or safe behaviour. Read all four answers carefully.");break;
 case 3:$("lights-hint")?.click();break
 }}else {switch(state.stage){case 0:toast("Look carefully at each creature and choose from the names. Then choose a real action that helps it.");break;
 case 1:{let m=corridors[state.corridorRound];if(!m){toast("The corridors are complete.");break}let p=state.corridorPath;if(p.every((x,i)=>x===m.correct[i])){let next=m.correct[p.length];$("corridor-"+next)?.classList.add("suggest");toast("Try the outlined next square.")}else toast("Undo back to the main route or restart. The hint can highlight a next step from the starting route.");break}
 case 2:{const m=weaves[state.weaveRound];if(!m){toast("Both tapestries are complete.");break}let r=state.selectedRune;if(r===null){toast("Choose any starting rune. Connect each pair without crossing.");break}const p=state.weavePaths[r],sol=m.solution[r];if(p.every((x,i)=>x===sol[i])){let next=sol[p.length];$("rune-"+next)?.classList.add("suggest");toast("Try the outlined square; if another strand occupies it, restart the tapestry.")}else toast("Undo your strand or restart the tapestry to follow a hint route.");break}
 case 3:$("lights-hint")?.click();break
 }}};
$("menuBtn").onclick=()=>{const menu=$("menu");menu.hidden=!menu.hidden;$("menuBtn").setAttribute("aria-expanded",String(!menu.hidden))};
$("sound").onclick=()=>sound(!state.sound,true);
$("chooseGuardian").onclick=()=>{closeMenu();$("choose").hidden=false};
$("closeChoose").onclick=()=>$("choose").hidden=true;
document.querySelectorAll("[data-guardian]").forEach(e=>e.onclick=()=>{state.guardian=e.dataset.guardian==="elf"?"elf":"fairy";save();guardian();$("choose").hidden=true;toast("Your chosen guardian joins you.")});
$("journalShortcut").onclick=journal;$("journalBtn").onclick=journal;$("closeJournal").onclick=()=>$("journal").hidden=true;
$("restart").onclick=()=>{if(!confirm("Restart only Chapter "+C+"? Your other chapters will stay saved."))return;const g=state.guardian,s=state.sound;state=fresh();state.guardian=g;state.sound=s;save();closeMenu();setup(true)};
document.addEventListener("keydown",e=>{if(e.key==="Escape"){closeMenu();$("choose").hidden=true;$("journal").hidden=true}});
function point(e){const r=world.getBoundingClientRect();return[(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]}
world.addEventListener("pointerdown",e=>{if(e.target.closest("#puzzleBoard,.target,.creature"))return;drag=true;wander(...point(e),false)});world.addEventListener("pointermove",e=>{if(drag&&!e.target.closest("#puzzleBoard,.target,.creature"))wander(...point(e),false)});window.addEventListener("pointerup",()=>drag=false);window.addEventListener("pointercancel",()=>drag=false);
world.addEventListener("keydown",e=>{if(e.target!==world)return;let dx=e.key==="ArrowRight"?.08:e.key==="ArrowLeft"?-.08:0,dy=e.key==="ArrowDown"?.08:e.key==="ArrowUp"?-.08:0;if(dx||dy){e.preventDefault();wander(px+dx,py+dy,false)}});
const canvas=$("fx"),ctx=canvas.getContext("2d");
function fitWorld(){const r=$("story").getBoundingClientRect();world.style.bottom=Math.max(110,innerHeight-r.top+8)+"px"}
function layout(){fitWorld();const box=world.getBoundingClientRect();w=Math.max(1,box.width);h=Math.max(1,box.height);dpr=Math.min(2,devicePixelRatio||1);canvas.width=w*dpr;canvas.height=h*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);ambient=Array.from({length:reduce?8:50},()=>({x:Math.random(),y:Math.random(),seed:Math.random()*6.28,r:.8+Math.random()*2}))}
new ResizeObserver(layout).observe($("story"));window.addEventListener("resize",layout);layout();
function burst(x,y,n,color="#ffe7a5",duration=1.2){for(let i=0;i<(reduce?Math.min(8,n):n);i++){const a=Math.random()*6.28,v=.035+Math.random()*.17;particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-.04,r:1+Math.random()*2.6,age:0,max:duration*(.8+Math.random()*.5),color})}if(particles.length>400)particles.splice(0,particles.length-400)}
let last=performance.now();function anim(t){const dt=Math.min(.04,(t-last)/1000);last=t;ctx.clearRect(0,0,w,h);const now=t/1000,color=is5?"#b7f5f9":"#f4e3aa";for(const p of ambient){let x=(p.x+(reduce?0:Math.sin(now*.21+p.seed)*.04))*w,y=((p.y+(reduce?0:now*.006))%1)*h;ctx.globalAlpha=.12+.5*(.5+.5*Math.sin(now+p.seed));ctx.shadowColor=color;ctx.shadowBlur=9;ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,p.r,0,6.3);ctx.fill()}for(let i=particles.length-1;i>=0;i--){let p=particles[i];p.age+=dt;if(p.age>=p.max){particles.splice(i,1);continue}p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=.02*dt;ctx.globalAlpha=1-p.age/p.max;ctx.shadowColor=p.color;ctx.shadowBlur=10;ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x*w,p.y*h,p.r,0,6.3);ctx.fill()}ctx.globalAlpha=1;ctx.shadowBlur=0;requestAnimationFrame(anim)}
requestAnimationFrame(anim);
setInterval(()=>{if(reduce||document.hidden)return;const id=is5?(state.stage===0?"oystercatcher":state.stage===1?"ray":"whale"):(state.stage===1?"glider":"butterfly"),e=$(id);if(!e.hidden&&state.stage!==4){const t=performance.now()/1000;at(e,.76+.065*Math.sin(t*.52),.31+.04*Math.sin(t*.65))}if(state.stage===4&&state.final)burst(.25+Math.random()*.5,.25+Math.random()*.48,10,is5?"#c9fff8":"#ffeca8")},2500);
document.addEventListener("visibilitychange",()=>{if(document.hidden)music.pause();else if(state.sound&&ac)music.play().catch(()=>{})});
setup(false);save();
})();
