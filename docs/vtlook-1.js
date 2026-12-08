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
  const L = v => 'v' + v, nums = boxes.map(b => (b === srt(raw) ? '<b style="text-decoration:underline">'+b+'</b>' : b)).join(' ');
  const byOut = rows.slice().sort((a, b) => b.out - a.out || C.name(a.c).localeCompare(C.name(b.c)));
  let h = '<div class="note" style="margin:0 0 6px"><b>'+raw+'</b> is in VTrac <b>'+L(v)+'</b> (any order) &mdash; '+boxes.length+' numbers in the set, about 1 in '+Math.round(P / pw).toLocaleString()+' draws lands in it. '+
    '<button type="button" class="ghost" data-copy="'+boxes.join(' ')+'" style="padding:2px 8px;font-size:12px">Copy the '+boxes.length+' numbers</button> '+
    '<button type="button" class="ghost" data-copy="'+straights(code).join(' ')+'" style="padding:2px 8px;font-size:12px" title="straight code '+L(code)+': '+straights(code).join(' ')+'">Copy the '+Math.pow(2, N)+' straights of '+L(code)+'</button></div>';
  h += '<div class="tscroll"><table class="tbl"><tr><th>State</th><th>VTrac</th><th>Out</th><th>Usual wait</th><th>Its numbers (any order)</th></tr>'+
    byOut.map(r => '<tr data-vtst="'+r.c+'" style="cursor:pointer'+(r.c === picked ? ';background:rgba(11,110,121,.10)' : '')+'" title="last came '+(r.seen ? r.seen.n+' '+dd(r.seen.d) : 'never')+' &middot; click to open '+C.name(r.c)+' in the VTrac card">'+
      '<td class="stname">'+C.name(r.c)+'</td><td><b>'+L(v)+'</b>'+(r.rank <= 3 ? ' <span class="rpk rp3" title="one of this state&rsquo;s 3 longest-out VTracs">due #'+r.rank+'</span>' : '')+'</td><td>'+r.out+' draws</td><td>~'+(r.gap || '&mdash;')+'</td><td>'+nums+'</td></tr>').join('')+'</table></div>';
  h += '<div class="note" style="margin-top:6px">Longest out first. <b>'+due.length+'</b> state'+(due.length === 1 ? ' has' : 's have')+' it in their 3 longest-out VTracs (marked due). Last 21 days, all states: '+h21.length+' draws in this VTrac (chance about '+(n21 * pw / P).toFixed(1)+'). Hover a row for when it last came; click it to open that state below. Being out a long time does not change the odds.</div>';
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
