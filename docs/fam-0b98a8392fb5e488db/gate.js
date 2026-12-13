/* Pick 345 Fam team gate. The dashboard files in this folder are locked (AES-256); a personal code unlocks them on this device.
   Loaded by each index.html as <script src="…/gate.js" data-root="…/" data-data="/almanac-dashboard/…/" data-name="Pick 3">. */
(function(){
const me=document.currentScript, ROOT=me.dataset.root||'./', DATA=me.dataset.data||'./', LS='p345code';
const b64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)), te=new TextEncoder(), td=new TextDecoder();
const norm=c=>String(c||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
const hex=buf=>[...new Uint8Array(buf)].map(x=>x.toString(16).padStart(2,'0')).join('');
const dec=async(key,buf)=>crypto.subtle.decrypt({name:'AES-GCM',iv:buf.slice(0,12)},key,buf.slice(12));
async function unlock(code){
  code=norm(code); if(code.length<10) throw new Error('short');
  const K=await (await fetch(ROOT+'keys.json?t='+Date.now(),{cache:'no-store'})).json();
  const id=hex(await crypto.subtle.digest('SHA-256',te.encode('id:'+code))).slice(0,12), e=K.keys[id]; if(!e) throw new Error('nocode');
  const base=await crypto.subtle.importKey('raw',te.encode(code),'PBKDF2',false,['deriveKey']);
  const kek=await crypto.subtle.deriveKey({name:'PBKDF2',salt:b64(e.s),iterations:200000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['decrypt']);
  const o=JSON.parse(td.decode(await dec(kek,b64(e.w))));
  const mk=await crypto.subtle.importKey('raw',b64(o.k),'AES-GCM',false,['decrypt']);
  const sealed=await (await fetch('p.bin?t='+Date.now(),{cache:'no-store'})).text();
  return {name:o.n, pack:JSON.parse(td.decode(await dec(mk,b64(sealed.trim()))))};
}
function run(name,pack){
  const files=pack.files, doc=new DOMParser().parseFromString(pack.html,'text/html'), base=n=>String(n).split('?')[0].split('#')[0];
  /* data files: sealed ones come from the pack; draw results come from the public results folder */
  const realFetch=window.fetch.bind(window);
  window.fetch=function(u,opt){ try{ if(typeof u==='string' && !/^([a-z]+:)?\/\//i.test(u) && u[0]!=='/'){ const n=base(u);
      if(n in files) return Promise.resolve(new Response(files[n],{status:200,headers:{'Content-Type':/\.json$/.test(n)?'application/json':'text/plain'}}));
      if(/\.json$/.test(n)) return realFetch(DATA+u,opt); } }catch(e){} return realFetch(u,opt); };
  document.title=doc.title||document.title;
  const scripts=[...doc.querySelectorAll('script')]; scripts.forEach(s=>s.remove());
  [...doc.querySelectorAll('link[rel="stylesheet"]')].forEach(l=>{ const h=l.getAttribute('href')||''; if(base(h) in files){ const st=doc.createElement('style'); st.textContent=files[base(h)]; l.replaceWith(st); } });
  [...doc.head.querySelectorAll('style,link')].forEach(n=>document.head.appendChild(document.importNode(n,true)));
  document.body.innerHTML=''; [...doc.body.childNodes].forEach(n=>document.body.appendChild(document.importNode(n,true)));
  const bar=document.createElement('div'); bar.id='p345bar';
  bar.innerHTML='<b>Pick 345 Fam</b> &middot; <span></span> &nbsp; <a href="'+ROOT+'">Pick 3</a> <a href="'+ROOT+'pick4/">Pick 4</a> <a href="'+ROOT+'pick5/">Pick 5</a> <button type="button">Lock this device</button>';
  bar.querySelector('span').textContent=name; bar.querySelector('button').onclick=()=>{ try{localStorage.removeItem(LS);}catch(e){} location.reload(); };
  const css=document.createElement('style'); css.textContent='#p345bar{font:12px/1.4 -apple-system,Segoe UI,sans-serif;background:#111827;color:#fff;padding:6px 12px;display:flex;flex-wrap:wrap;gap:4px 10px;align-items:center}#p345bar a{color:#FFD84D;text-decoration:none;font-weight:600}#p345bar button{margin-left:auto;font:inherit;background:none;border:1px solid #6b7280;color:#d1d5db;border-radius:4px;padding:2px 8px;cursor:pointer}';
  document.head.appendChild(css); document.body.insertBefore(bar,document.body.firstChild);
  for(const s of scripts){ const src=s.getAttribute('src'), el=document.createElement('script');
    if(src && !(base(src) in files)){ el.src=src; el.async=false; document.body.appendChild(el); continue; }
    el.textContent=(src?files[base(src)]:s.textContent)+'\n//# sourceURL=sealed/'+(src?base(src):'inline')+'.js'; document.body.appendChild(el); }
}
function ask(msg){
  document.body.innerHTML='<div style="min-height:100vh;display:flex;align-items:center;justify-content:center;background:#111827;font:16px/1.5 -apple-system,Segoe UI,sans-serif;color:#fff;padding:16px;box-sizing:border-box"><form id="g" style="width:100%;max-width:360px"><div style="font-size:26px;font-weight:700;letter-spacing:.02em">Pick 345 Fam</div><div style="opacity:.75;font-size:14px;margin:2px 0 16px">'+(me.dataset.name||'Dashboard')+' &middot; team access</div><label for="c" style="font-size:13px;opacity:.85">Your personal code</label><input id="c" autocomplete="off" autocapitalize="characters" spellcheck="false" style="display:block;width:100%;box-sizing:border-box;margin:6px 0 10px;padding:12px;font:18px ui-monospace,Menlo,monospace;border-radius:8px;border:1px solid #4b5563;background:#1f2937;color:#fff"><button style="width:100%;padding:12px;font:inherit;font-weight:700;border:0;border-radius:8px;background:#FFD84D;color:#111827;cursor:pointer">Open dashboard</button><div id="m" style="min-height:22px;margin-top:10px;font-size:14px;color:#fca5a5"></div><div style="font-size:12px;opacity:.6;margin-top:8px">This device remembers your code. Your code is yours alone; please don&rsquo;t pass it on.</div><div style="font-size:12px;opacity:.6;margin-top:8px">Tip: add this page to your Home Screen to open it like an app.</div></form></div>';
  document.getElementById('m').textContent=msg||'';
  document.getElementById('g').onsubmit=ev=>{ ev.preventDefault(); go(document.getElementById('c').value,true); };
}
async function go(code,typed){
  if(typed) document.getElementById('m').textContent='Checking…';
  try{ const r=await unlock(code); try{localStorage.setItem(LS,norm(code));}catch(e){} run(r.name,r.pack); }
  catch(e){ if(!typed){ try{localStorage.removeItem(LS);}catch(_){} } ask(typed ? (e.message==='short'||e.message==='nocode'||e.name==='OperationError' ? 'That code didn’t work. Check it and try again.' : 'Could not load the dashboard. Check your connection and try again.') : 'Your saved code no longer works. Enter your current code.'); }
}
let saved=null; try{ saved=localStorage.getItem(LS); }catch(e){}
if(saved) go(saved,false); else ask('');
})();
