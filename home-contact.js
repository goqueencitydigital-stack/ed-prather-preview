(() => {
  const card=document.querySelector('#home-contact'), first=card?.querySelector('#home-property-start');
  if(!first)return;
  const mount=card.querySelector('#home-agent-fields'),fallback=card.querySelector('#home-agent-fallback');
  const hero=document.querySelector('main > .platform-hero');
  const heroWrap=hero?.querySelector(':scope > .wrap');
  const wide=matchMedia('(min-width:1100px)');
  if(heroWrap){
    const anchor=document.createComment('Below-hero inquiry position');
    card.before(anchor);
    const position=()=>{
      if(wide.matches){
        heroWrap.append(card);
        card.setAttribute('aria-labelledby','agent-form-heading');
      }else{
        anchor.after(card);
        card.setAttribute('aria-labelledby','home-contact-title');
      }
    };
    position();wide.addEventListener('change',position);
  }
  first.hidden=false;fallback.hidden=true;
  first.addEventListener('submit',async e=>{
    e.preventDefault();
    if(first.hidden||!first.reportValidity())return;
    const data=new FormData(first);
    const fields=[['Property address','address'],['Area','area'],['Type of inquiry','inquiry'],['Property type','property'],['Price range','price']];
    const message=fields.map(([label,key])=>[label,String(data.get(key)||'').trim()]).filter(([,v])=>v).map(([k,v])=>k+': '+v).join('\n');
    mount.dataset.prefill=JSON.stringify({inquiry:data.get('inquiry'),message});
    mount.dataset.funnel='contact';first.hidden=true;
    card.dataset.stage='details';
    card.querySelector('#agent-step').textContent='02';
    const heading=card.querySelector('#agent-form-heading');heading.textContent='How can we reach you?';heading.tabIndex=-1;
    card.querySelector('.home-contact-intro').textContent='Review the details, add your contact information, then send your request.';
    fallback.hidden=false;
    const ob=new MutationObserver(()=>{if(mount.querySelector('form')){ob.disconnect();fallback.hidden=true;heading.focus();}});
    ob.observe(mount,{childList:true,subtree:true});
    try { await import('./funnel-app.js?v=7e65b6c4185f'); }
    catch { ob.disconnect();fallback.hidden=false; }
  });
})();
