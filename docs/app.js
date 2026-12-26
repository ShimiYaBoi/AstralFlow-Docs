(()=>{'use strict';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const pages=$$('.doc-page'),sidebar=$('#sidebar'),menu=$('#menu'),scrim=$('#scrim'),toc=$('#toc'),dialog=$('#search-dialog'),input=$('#query'),results=$('#results');
let current=null,selected=0,matches=[],toastTimer;
function setNav(open){sidebar.classList.toggle('open',open);menu.setAttribute('aria-expanded',String(open));menu.setAttribute('aria-label',open?'Close navigation':'Open navigation');scrim.hidden=!open;}
menu.addEventListener('click',()=>setNav(!sidebar.classList.contains('open')));scrim.addEventListener('click',()=>setNav(false));window.addEventListener('resize',()=>{if(innerWidth>720)setNav(false)});
function hashId(){try{return decodeURIComponent(location.hash.slice(1))||'overview'}catch{return 'overview'}}
function route(){const id=hashId();if(id==='main')return;const target=document.getElementById(id),page=target?.closest('.doc-page')||pages[0],changed=current!==page;
  pages.forEach(p=>p.hidden=p!==page);current=page;
  $$('#sidebar a[data-page]').forEach(a=>{if(a.dataset.page===page.id)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
  document.title=page.dataset.title+' · AstralFlow UI Preview';
  toc.replaceChildren();
  const nodes=$$('h2[id],h3[id]',page);
  if(!nodes.length){const span=document.createElement('span');span.className='empty';span.textContent='Page reference';toc.append(span)}
  nodes.forEach(h=>{const a=document.createElement('a');a.href='#'+h.id;a.textContent=h.textContent;a.className=h.tagName==='H3'?'sub':'';if(h.id===id)a.classList.add('current');toc.append(a)});
  setNav(false);
  requestAnimationFrame(()=>{if(target&&target!==page&&page.contains(target)){target.scrollIntoView({block:'start',behavior:'instant'})}else if(changed||target===page){window.scrollTo({top:0,behavior:'instant'})}});
}
window.addEventListener('hashchange',route);
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(a&&a.hash===location.hash){setNav(false);if(a.hash==='#'+current?.id)scrollTo({top:0,behavior:'instant'})}});
$('#theme').addEventListener('click',()=>{const t=document.documentElement.dataset.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=t;try{localStorage.setItem('astral-docs-theme',t)}catch{} $('#theme').setAttribute('aria-label','Switch to '+(t==='dark'?'light':'dark')+' theme')});
function notify(t){$('#toast').textContent=t;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),1800)}
async function copy(text){try{await navigator.clipboard.writeText(text)}catch{const el=document.createElement('textarea');el.value=text;el.style.cssText='position:fixed;opacity:0;pointer-events:none';document.body.append(el);el.select();const ok=document.execCommand('copy');el.remove();if(!ok)throw Error('copy unavailable')}}
document.addEventListener('click',async e=>{const b=e.target.closest('.copy');if(!b)return;const label=$('span',b);try{await copy($('pre code',b.closest('.code-block')).textContent);label.textContent='Copied!';notify('Code copied');setTimeout(()=>label.textContent='Copy',1500)}catch{notify('Copy unavailable; select the code manually.')}});
const clean=t=>t.replace(/\s+/g,' ').trim();
const index=[];
pages.forEach(p=>{index.push({id:p.id,page:p.dataset.title,group:p.dataset.group,title:p.dataset.title,body:clean($('p',p)?.textContent||''),kind:'page'});
  $$('h2[id],h3[id]',p).forEach(h=>{let texts=[],n=h.nextElementSibling;while(n&&!['H2','H3'].includes(n.tagName)){texts.push(n.textContent);n=n.nextElementSibling}index.push({id:h.id,page:p.dataset.title,group:p.dataset.group,title:h.textContent,body:clean(texts.join(' ')),kind:'heading'})});
  $$('tbody tr[id]',p).forEach(tr=>{const cells=$$('td',tr);index.push({id:tr.id,page:p.dataset.title,group:p.dataset.group,title:clean(cells[0]?.textContent||''),body:clean(cells.slice(1).map(td=>td.textContent).join(' · ')),kind:'row'})});
});
function selectResult(i){selected=Math.min(Math.max(0,i),Math.max(0,matches.length-1));$$('.result',results).forEach((a,j)=>a.classList.toggle('selected',j===selected));$$('.result',results)[selected]?.scrollIntoView({block:'nearest'})}
function render(){const q=clean(input.value).toLowerCase(),terms=q.split(' ').filter(Boolean);results.replaceChildren();selected=0;
  if(!q){matches=index.filter(d=>d.kind==='page'&&['Overview','Getting started','Window','Components','Notifications'].includes(d.title))}
  else{matches=index.map(item=>{const title=item.title.toLowerCase(),page=item.page.toLowerCase(),body=item.body.toLowerCase(),all=title+' '+page+' '+body;if(!terms.every(term=>all.includes(term)))return null;let score=terms.reduce((s,t)=>s+(title.includes(t)?15:0)+(page.includes(t)?4:0)+(body.includes(t)?1:0),0);if(title===q)score+=45;if(title.startsWith(q))score+=10;if(item.kind==='page')score+=3;return{...item,score}}).filter(Boolean).sort((a,b)=>b.score-a.score).slice(0,40)}
  if(!matches.length){let p=document.createElement('p');p.className='empty';p.textContent='No matches. Try a component or method name.';results.append(p);return}
  matches.forEach((m,i)=>{const a=document.createElement('a');a.href='#'+m.id;a.className='result'+(i===0?' selected':'');const small=document.createElement('small');small.textContent=m.group+(m.kind==='page'?'':' / '+m.page);const title=document.createElement('strong');title.textContent=m.title;const p=document.createElement('p');p.textContent=m.body.slice(0,220)||'Open reference page';a.append(small,title,p);a.addEventListener('click',()=>dialog.close());results.append(a)})
}
function openSearch(){if(!dialog.open)dialog.showModal();input.value='';render();requestAnimationFrame(()=>input.focus())}
$('#search-trigger').addEventListener('click',openSearch);$('#close-search').addEventListener('click',()=>dialog.close());input.addEventListener('input',render);
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();openSearch()}else if(e.key==='Escape'&&!dialog.open){setNav(false)}else if(dialog.open&&['ArrowDown','ArrowUp','Enter'].includes(e.key)){e.preventDefault();if(e.key==='ArrowDown')selectResult(selected+1);if(e.key==='ArrowUp')selectResult(selected-1);if(e.key==='Enter'&&matches[selected]){$$('.result',results)[selected]?.click()}}});
dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
route();
})();
