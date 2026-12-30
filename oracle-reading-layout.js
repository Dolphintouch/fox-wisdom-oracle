/* Add keyboard access to existing image-based draws; leave each deck's draw and flip logic intact. */
document.querySelectorAll('#mainDeckCard,#welcomeFlip,#oracleCover').forEach(card=>{
  card.addEventListener('keydown',event=>{
    if(event.key==='Enter'||event.key===' '){
      event.preventDefault(); card.click();
    }
  });
});
document.getElementById('oracleCover')?.addEventListener('click',()=>{
  document.querySelector('[data-spread="one"]')?.click();
});
/* Keep automatic opening rituals; readers can also turn a revealed card back and forth. */
const oracleKeyboardActivate=(element,activate)=>{
  element.setAttribute('role','button');
  element.tabIndex=0;
  element.addEventListener('keydown',event=>{
    if(event.key==='Enter'||event.key===' '){event.preventDefault();activate();}
  });
  element.addEventListener('click',activate);
};
const oracleBindTurnover=()=>{
  document.querySelectorAll('.card-flip.flipped,.flip-card.flipped').forEach(card=>{
    if(card.dataset.oracleFlip) return;
    card.dataset.oracleFlip='true';
    card.setAttribute('aria-pressed','true');
    card.setAttribute('aria-label','Turn the card over');
    oracleKeyboardActivate(card,()=>{
      const revealed=card.classList.toggle('flipped');
      card.setAttribute('aria-pressed',String(revealed));
    });
  });
  document.querySelectorAll('#readingArea img.oracle-card.reveal').forEach(card=>{
    if(card.dataset.oracleFlip) return;
    card.dataset.oracleFlip='true';
    const face=card.getAttribute('src'),faceAlt=card.alt;
    if(face==='card back.jpg')return;
    let revealed=true, turning=false;
    card.setAttribute('aria-pressed','true');
    card.setAttribute('aria-label','Turn the card over');
    oracleKeyboardActivate(card,()=>{
      if(turning)return;
      turning=true; card.classList.add('oracle-turning');
      setTimeout(()=>{
        revealed=!revealed;
        card.src=revealed?face:'card back.jpg';
        card.alt=revealed?faceAlt:'Card back';
        card.setAttribute('aria-pressed',String(revealed));
      },325);
      setTimeout(()=>{card.classList.remove('oracle-turning');turning=false;},650);
    });
  });
};
const oracleResults=document.querySelector('.reading-stage,#cards');
if(oracleResults){
  let scrollQueued=false;
  const observer=new MutationObserver(records=>{
    oracleBindTurnover();
    if(!scrollQueued && records.some(record=>record.type==='childList'&&Array.from(record.addedNodes).some(node=>node.nodeType===1&&(node.matches('.cards-grid,.card-slot,.card-area')||node.querySelector('.cards-grid,.card-slot,.card-area'))))){
      scrollQueued=true;
      requestAnimationFrame(()=>{
        oracleResults.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
        scrollQueued=false;
      });
    }
  });
  observer.observe(oracleResults,{subtree:true,childList:true,attributes:true,attributeFilter:['class']});
}
const oracleHero=document.querySelector('img#mainDeckCard');
if(oracleHero){
  const arrivalObserver=new MutationObserver(()=>{
    oracleHero.classList.remove('oracle-arrival');
    requestAnimationFrame(()=>oracleHero.classList.add('oracle-arrival'));
  });
  arrivalObserver.observe(oracleHero,{attributes:true,attributeFilter:['src']});
}
