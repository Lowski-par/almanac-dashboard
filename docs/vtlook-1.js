/* ===== VTrac: Look up a number (Marcus, Dec 8 2026: "put it in and it will go to the vtracs it's associated with ...
   even in the all state section it will tell me all vtracs and their info") — Pick 3, Pick 4, Pick 5.
   Lottery Post numbering, same as the VTrac cards: 0&5=1, 1&6=2, 2&7=3, 3&8=4, 4&9=5.
   For a typed number: its straight code and any-order pattern, every number in them, and for EVERY state: how long the
   pattern has been out there, its rank among that state's patterns (top 3 = the VTrac card's "due" rule), last time it came,
   its usual gap, and the last time the exact straight code came. Click a state to open it in the VTrac card below.
   Read-only: changes no VTrac rule. */
(function(){
'use strict';
const C = window.GRID_CFG || window.VT_CFG; if(!C) return;
const N = C.N || 5, P = Math.pow(10, N), $g = id => document.getElementById(id), srt = n => String(n).split('').sort().join('');
const VT = d => (+d % 5) + 1, vtb = n => String(n).split('').map(VT).sort().join(''), vtc = n => String(n).split('').map(VT).join('');
const lab = v => 'v'+v.split('').join('-');
const fact = n => n <= 1 ? 1 : n * fact(n-1);
const ways = b => { const c = {}; for(const ch of b) c[ch] = (c[ch]||0) + 1; return fact(b.length) / Object.values(c).reduce((a,v) => a * fact(v), 1); };
const straights = code => { let out = ['']; for(const g of code){ const a = (+g - 1) % 5; out = out.flatMap(s => [s + a, s + (a + 5)]); } return out.sort(); };
const PATS = (() => { const o = []; const go = (s, m) => { if(s.length === N){ o.push(s); return; } for(let d = m; d <= 5; d++) go(s + d, d); }; go('', 1); return o; })();
const kindOf = v => { const c = {}; for(const ch of v) c[ch] = (c[ch]||0) + 1; const s = Object.values(c).sort((a,b) => b-a).join('');
  return ({'3':'triple','21':'pair','111':'single','4':'quad','31':'triple','22':'two pair','211':'pair','1111':'single','5':'quint','41':'quad','32':'full house','311':'triple','221':'two pair','2111':'pair','11111':'single'})[s] || ''; };
const boxesOf = v => { const set = new Set(); const perm = (rest, pre) => { if(!rest.length){ straights(pre).forEach(n => set.add(srt(n))); return; } const seen = new Set(); for(let i = 0; i < rest.length; i++){ if(seen.has(rest[i])) continue; seen.add(rest[i]); perm(rest.slice(0, i) + rest.slice(i+1), pre + rest[i]); } }; perm(v, ''); return [...set].sort(); };
const seqOf = c => (C.seq()[c] || []).slice().sort((a,b) => a.d < b.d ? -1 : a.d > b.d ? 1 : (a.s === b.s ? 0 : a.s === 'm' ? -1 : 1));
const dd = d => d.slice(5).replace('-','/');
const slotName = (c, x) => { try{ if(window.aoDayDraws){ const o = window.aoDayDraws(c, x.d).find(o => o.x === x || (o.x.n === x.n && o.x.s === x.s)); if(o) return {Morning:'morn', Midday:'mid', Evening:'eve', Night:'night'}[o.name]; } }catch(e){} return x.s === 'm' ? 'mid' : 'eve'; };
if(!window.__vtCopy){ window.__vtCopy = true; document.addEventListener('click', ev => { const b = ev.target.closest && ev.target.closest('[data-copy]'); if(!b) return; const o = b.textContent; const done = () => { b.textContent = 'Copied'; setTimeout(() => b.textContent = o, 1200); }; try{ navigator.clipboard.writeText(b.dataset.copy).then(done, done); }catch(e){} }); }
const isP5 = !!$g('vt5Host') || N === 5, HOST = () => $g(isP5 ? 'vt5Host' : 'vtHost'), SEL = () => $g(isP5 ? 'vt5State' : 'vtState');
function stateRow(c, v, code){
  const q = seqOf(c); if(!q.length) return null; const last = {}, cnt = {}; let lastCode = null;
  q.forEach((x, i) => { const p = vtb(x.n); last[p] = i; cnt[p] = (cnt[p]||0) + 1; if(vtc(x.n) === code) lastCode = x; });
  const outOf = p => last[p] === undefined ? q.length : q.length - 1 - last[p];
  const order = PATS.slice().sort((a, b) => outOf(b) - outOf(a) || (a < b ? -1 : 1)), rank = order.indexOf(v) + 1;
  const seen = last[v] !== undefined ? q[last[v]] : null;
  const m30 = (() => { const t = new Date(q[q.length-1].d+'T12:00:00Z'); t.setUTCDate(t.getUTCDate()-30); const f = t.toISOString().slice(0,10); return q.filter(x => x.d > f && vtb(x.n) === v).length; })();
  return {c, out:outOf(v), rank, seen, gap:cnt[v] ? Math.round(q.length / cnt[v]) : null, n:q.length, lastCode, m30};
}
function lookup(){
  const out = $g('vtLkOut'), raw = ($g('vtLkIn').value || '').replace(/\D/g, ''); if(!out) return;
  if(raw.length !== N){ out.innerHTML = '<div class="note">Type a '+N+'-digit number.</div>'; return; }
  const code = vtc(raw), v = vtb(raw), boxes = boxesOf(v), pw = boxes.reduce((a, b) => a + ways(b), 0), S = C.seq();
  const picked = SEL() ? SEL().value : '';
  const rows = Object.keys(S).filter(c => (S[c]||[]).length).map(c => stateRow(c, v, code)).filter(Boolean).sort((a, b) => a.rank - b.rank || b.out - a.out || C.name(a.c).localeCompare(C.name(b.c)));
  const due = rows.filter(r => r.rank <= 3);
  /* all states: pattern hits last 21 days vs chance */
  let LAST = ''; for(const c in S) for(const x of S[c]) if(x.d > LAST) LAST = x.d;
  const f21 = (() => { const t = new Date(LAST+'T12:00:00Z'); t.setUTCDate(t.getUTCDate()-21); return t.toISOString().slice(0,10); })();
  let n21 = 0; const h21 = []; let anyLast = null;
  for(const c in S) for(const x of S[c]){ if(x.d > f21){ n21++; if(vtb(x.n) === v) h21.push({c, x}); } if(vtb(x.n) === v && (!anyLast || x.d > anyLast.x.d)) anyLast = {c, x}; }
  h21.sort((a, b) => a.x.d > b.x.d ? -1 : 1);
  const txt = a => C.name(a.c)+' '+a.x.n+' '+dd(a.x.d)+' '+slotName(a.c, a.x);
  const mine = boxes.includes(srt(raw));
  let h = '<div class="note" style="border:1px solid var(--line);border-radius:10px;padding:10px 12px;margin:0 0 10px;background:var(--panel)">';
  h += '<div style="font-size:20px;letter-spacing:.08em;margin-bottom:4px"><b>'+raw+'</b> <span style="font-size:13px;letter-spacing:0">VTrac straight code <b>'+lab(code)+'</b> &middot; any-order pattern <b>'+lab(v)+'</b> ('+kindOf(v)+')</span></div>';
  h += '<div>Pattern '+lab(v)+' holds <b>'+boxes.length+'</b> box number'+(boxes.length > 1 ? 's' : '')+' ('+pw.toLocaleString()+' straights): about <b>1 in '+Math.round(P / pw).toLocaleString()+'</b> draws lands in it. '+
    (boxes.length <= 60 ? '<span style="word-break:break-word">'+boxes.map(b => b === srt(raw) ? '<b>'+b+'</b>' : b).join(' ')+'</span>' : 'First 60: '+boxes.slice(0, 60).join(' ')+' &hellip;')+
    ' <button type="button" class="ghost" data-copy="'+boxes.join(' ')+'" style="padding:2px 8px;font-size:12px">Copy all '+boxes.length+'</button></div>';
  h += '<div style="margin-top:4px">Straight code '+lab(code)+' = these '+Math.pow(2, N)+' straights: '+straights(code).map(s => s === raw ? '<b>'+s+'</b>' : s).join(' ')+' <button type="button" class="ghost" data-copy="'+straights(code).join(' ')+'" style="padding:2px 8px;font-size:12px">Copy</button></div>';
  h += '<div class="grh" style="margin:10px 0 4px">Every state &mdash; pattern '+lab(v)+'</div>';
  h += '<div><b>'+due.length+'</b> state'+(due.length === 1 ? '' : 's')+' have it in their 3 longest-out patterns (the VTrac card&rsquo;s due rule)'+(due.length ? ': '+due.map(r => C.name(r.c)+' #'+r.rank).join(', ') : '')+'. '+
    'Last 21 days, all states: <b>'+h21.length+'</b> draws in this pattern (chance about '+(n21 * pw / P).toFixed(1)+')'+(h21.length ? ' &mdash; '+h21.slice(0, 6).map(txt).join(', ')+(h21.length > 6 ? ' +'+(h21.length-6)+' more' : '') : anyLast ? ' &mdash; last anywhere: '+txt(anyLast) : '')+'.</div>';
  h += '<div class="tscroll" style="margin-top:6px;max-height:420px;overflow:auto"><table class="tbl" style="font-size:13px"><tr><th>state</th><th>rank (of '+PATS.length+')</th><th>out (draws)</th><th>usual gap</th><th>last came</th><th>in 30 days</th><th>exact code '+lab(code)+' last</th></tr>'+
    rows.map(r => '<tr data-vtst="'+r.c+'" style="cursor:pointer'+(r.c === picked ? ';outline:2px solid var(--accent)' : '')+'" title="open '+C.name(r.c)+' in the VTrac card below">'+
      '<td><b>'+C.name(r.c)+'</b></td><td>'+(r.rank <= 3 ? '<span class="rpk rp3">#'+r.rank+' due</span>' : '#'+r.rank)+'</td><td>'+r.out+(r.gap && r.out > r.gap ? ' <small>(past its gap)</small>' : '')+'</td><td>'+(r.gap ? 'every ~'+r.gap : 'never came')+'</td>'+
      '<td>'+(r.seen ? r.seen.n+' '+dd(r.seen.d)+' '+slotName(r.c, r.seen) : '&ndash;')+'</td><td>'+r.m30+'</td><td>'+(r.lastCode ? r.lastCode.n+' '+dd(r.lastCode.d) : '&ndash;')+'</td></tr>').join('')+'</table></div>';
  h += '<div style="margin-top:6px;opacity:.8">Click a state to open it in the VTrac card below. VTrac&rsquo;s own test: a state&rsquo;s 3 longest-out patterns ran '+(N === 3 ? '1.07&times; chance (Pick 3)' : N === 4 ? '1.05&times; chance, not proven (Pick 4)' : '1.02&times; chance (Pick 5)')+'. &ldquo;Out&rdquo; and &ldquo;past its gap&rdquo; don&rsquo;t make a pattern due: every draw has the same odds.</div></div>';
  out.innerHTML = h;
  out.querySelectorAll('[data-vtst]').forEach(tr => tr.onclick = () => go(tr.dataset.vtst, code));
}
function go(c, code){
  const host = HOST(); if(!host) return;
  if(host.closest('[hidden]') && typeof window.showTab === 'function'){ try{ window.showTab((host.closest('section[id^="tab-"]') || {id:'tab-vt'}).id.slice(4)); }catch(e){} }
  let el = host; while(el){ if(el.tagName === 'DETAILS' && !el.open) el.open = true; el = el.parentElement; }
  if(!SEL() && typeof window.renderVTrac5 === 'function'){ try{ window.renderVTrac5(); }catch(e){} }
  let n = 0; const wait = () => { const sel = SEL(); if(!sel && ++n < 40){ setTimeout(wait, 100); return; }
    if(sel && [...sel.options].some(o => o.value === c)){ sel.value = c; sel.dispatchEvent(new Event('change')); }
    if(isP5) setTimeout(() => { const el = $g('vt5Code'); if(el){ el.value = code; el.dispatchEvent(new Event('input')); } }, 80);
    lookup(); setTimeout(() => ($g('vtLk') || host).scrollIntoView({behavior:'smooth', block:'start'}), 120); };
  wait();
}
function mount(){
  const host = HOST(); if(!host || $g('vtLk')) return;
  const d = document.createElement('div'); d.id = 'vtLk';
  d.innerHTML = '<div class="controls ctl" style="margin:0 0 10px;display:flex;flex-wrap:wrap;gap:8px;align-items:center"><label><b>Look up a number</b> <input id="vtLkIn" inputmode="numeric" maxlength="'+N+'" placeholder="'+'0123456789'.slice(0, N)+'" style="width:'+(N+3)+'ch;letter-spacing:.08em"></label>'+
    '<button type="button" class="ghost" id="vtLkBtn">Look up</button><span class="note" style="margin:0">shows its VTracs in every state</span></div><div id="vtLkOut"></div>';
  host.parentNode.insertBefore(d, host);
  $g('vtLkBtn').onclick = lookup; $g('vtLkIn').onkeydown = e => { if(e.key === 'Enter') lookup(); };
}
let tries = 0; const t = setInterval(() => { const S = C.seq ? C.seq() : null; if((HOST() && S && Object.keys(S).length) || ++tries > 120){ clearInterval(t); mount(); } }, 500);
})();
