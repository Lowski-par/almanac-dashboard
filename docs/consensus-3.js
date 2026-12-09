/* ===== Consensus board (Marcus, Nov 28 2026; Date picker Dec 1; All regions + Called again Dec 8) =====
   All regions (page sets C.regions()): the board is built for each region and combined; a number ranks by how many regions call it.
   Called again: for the numbers on the board, how many of the last 2 / 3 / 7 / 14 / 21 days they were on this same board
   (2 = yellow, 3 = red, 4+ = blue). Tested Nov 7 - Dec 6, 41 states: 4+ of 21 days came in their state 0.85x chance, 3 days 1.03x, 2 days 0.94x.
   Date: pick any earlier day and the board is rebuilt as it stood that morning (only draws before that day),
   then every number is marked with whether it came: in the picked state (red) or another state (purple), that day or within 7 days.
   Every system makes its own numbers with its own rules (nothing here changes them). This board only COUNTS:
   one vote per system that names a number (box, any order), ranked by how many systems agree, letters underneath.
   Page sets window.CONS_CFG = {N, seq(), name(c), look(n), today(), systems(D, st, past) -> [{k, name, set:Set(box), live?}]}.
   past=true asks only for systems that can be rebuilt as of an earlier day (used by the scorecard). */
(function(){
const C = window.CONS_CFG; if(!C) return;
const N = C.N, P = Math.pow(10, N), $g = id => document.getElementById(id), srt = n => String(n).split('').sort().join('');
const isoAdd = (d, k) => { const t = new Date(d+'T12:00:00Z'); t.setUTCDate(t.getUTCDate()+k); return t.toISOString().slice(0,10); };
const fact = n => n <= 1 ? 1 : n * fact(n-1);
const ways = b => { const c = {}; for(const ch of b) c[ch] = (c[ch]||0) + 1; return fact(b.length) / Object.values(c).reduce((a,v) => a * fact(v), 1); };
function playDay(){ const S = C.seq(); let last = ''; for(const c in S) for(const x of S[c]) if(x.d > last) last = x.d; const t = C.today(); return t > last ? t : last; }
const isReg = st => st === '*regions' || String(st || '').startsWith('reg:');
const isState = st => !!st && !isReg(st);
const REGS = () => (C.regions ? C.regions() : []);
function scopeName(st){ if(!st) return 'all states'; if(st === '*regions') return 'all regions'; if(String(st).startsWith('reg:')){ const r = REGS().find(r => r.k === st); return r ? r.name : st; } return C.name(st); }
function tally(D, st, past){
  if(st === '*regions'){ const M = new Map(), sys = [];
    for(const rg of REGS()){ let T; try{ T = tally(D, rg.k, past); }catch(e){ continue; } sys.push({k:rg.short, name:rg.name, sys:T.sys, n:T.rows.length});
      for(const r of T.rows){ if(!M.has(r.b)) M.set(r.b, {b:r.b, ks:[], straight:null, byReg:{}}); const e = M.get(r.b); e.byReg[rg.short] = r.ks; r.ks.forEach(k => { if(!e.ks.includes(k)) e.ks.push(k); }); } }
    return {sys, regions:true, rows:[...M.values()]}; }
  const sys = C.systems(D, st, past) || [], M = new Map();
  for(const s of sys) for(const b of s.set){ if(String(b).length !== N) continue; const k = srt(b); if(!M.has(k)) M.set(k, {b:k, ks:[], straight:null}); const e = M.get(k); if(!e.ks.includes(s.k)) e.ks.push(s.k); if(!e.straight && s.straight && s.straight.get(k)) e.straight = s.straight.get(k); }
  const W = new Set(C.weak || []), weak = r => r.ks.filter(k => W.has(k)).length;
  return {sys, rows:[...M.values()].sort((a,b) => b.ks.length - a.ks.length || weak(a) - weak(b) || (a.b < b.b ? -1 : 1))};
}
function boardRows(T, st, min){
  if(T.regions) return T.rows.map(r => { const regs = Object.keys(r.byReg).filter(g => r.byReg[g].length >= min); const topK = Math.max(0, ...Object.values(r.byReg).map(k => k.length)); return Object.assign({}, r, {regs, topK}); })
    .filter(r => r.regs.length).sort((a, b) => b.regs.length - a.regs.length || b.topK - a.topK || b.ks.length - a.ks.length || (a.b < b.b ? -1 : 1));
  return T.rows.filter(r => r.ks.length >= min);
}
function drawsOn(days){ const S = C.seq(), out = []; for(const c in S) for(const x of S[c]) if(days.includes(x.d)) out.push({c, x}); return out; }
function mount(){
  const host = $g('consHost'); if(!host || $g('consOut')) return !!host;
  host.innerHTML = '<div class="controls" style="margin-top:0;margin-bottom:10px;display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center">'+
    '<label>State <select id="consState"><option value="">&mdash; all states (no grid / GA votes) &mdash;</option></select></label>'+
    '<label>Need at least <select id="consMin"><option value="2" selected>2 systems</option><option value="3">3 systems</option><option value="4">4 systems</option></select></label>'+
    '<label>Show <select id="consTop"><option>20</option><option selected>40</option><option>100</option></select></label>'+
    '<label>Date <input type="date" id="consDay" style="width:auto"></label>'+
    '<button type="button" class="ghost" id="consPrev">&larr; Day</button><button type="button" class="ghost" id="consNext">Day &rarr;</button><button type="button" class="ghost" id="consLive">Today</button>'+
    '</div><div class="controls" style="margin:0 0 10px;display:flex;flex-wrap:wrap;gap:8px;align-items:center"><label><b>Look up a number</b> <input id="consLkIn" inputmode="numeric" maxlength="'+N+'" placeholder="'+'0123456789'.slice(0, N)+'" style="width:'+(N+3)+'ch;font-family:var(--mono, monospace);letter-spacing:.08em"></label><button type="button" class="ghost" id="consLkBtn">Look up</button><span class="note" style="margin:0">any order &middot; uses the board settings above</span></div><div id="consLkOut"></div>'+
    '<div id="consOut"><div class="empty note">Loading&hellip;</div></div><div id="consRep"></div><div id="consCheck"></div>';
  ['consState','consMin','consTop','consDay'].forEach(id => $g(id).onchange = render);
  const mv = k => { const t = playDay(), cur = $g('consDay').value || t; let d = isoAdd(cur, k); if(d >= t) d = ''; $g('consDay').value = d; render(); };
  $g('consLkBtn').onclick = lookup; $g('consLkIn').onkeydown = e => { if(e.key === 'Enter') lookup(); };
  $g('consPrev').onclick = () => mv(-1); $g('consNext').onclick = () => mv(1); $g('consLive').onclick = () => { $g('consDay').value = ''; render(); };
  return true;
}
let lastCount = -1;
function render(){
  if(!mount()) return;
  const sel = $g('consState'), S = C.seq(), keys = Object.keys(S).filter(c => (S[c]||[]).length).sort((a,b) => C.name(a).localeCompare(C.name(b)));
  const RG = REGS();
  if(sel.options.length !== 1 + keys.length + (RG.length ? RG.length + 1 : 0)){ const keep = sel.value; sel.innerHTML = '<option value="">&mdash; all states (no grid / GA votes) &mdash;</option>'+
    (RG.length ? '<option value="*regions">&mdash; all regions combined &mdash;</option>'+RG.map(r => '<option value="'+r.k+'">Region: '+r.name+'</option>').join('') : '')+keys.map(c => '<option value="'+c+'">'+C.name(c)+'</option>').join(''); if(keep) sel.value = keep; }
  const out = $g('consOut'), st = sel.value, min = +$g('consMin').value || 2, top = +$g('consTop').value || 40, LIVE = playDay();
  const stS = isState(st) ? st : '';
  const pick = $g('consDay').value, past = !!pick && pick < LIVE, D = past ? pick : LIVE;
  let T; try{ T = tally(D, st, past); }catch(e){ out.innerHTML = '<div class="note">Could not build the board.</div>'; console.error(e); return; }
  const today = drawsOn([D]), came = {}; today.forEach(({c, x}) => { const k = srt(x.n); (came[k] = came[k] || []).push(C.name(c)+' '+x.n); });
  /* past day: what came afterwards, that day and the next 6 days */
  const wk = past ? [0,1,2,3,4,5,6].map(k => isoAdd(D, k)).filter(d => d <= LIVE) : [], AFT = {};
  const WIN = wk.length >= 7 ? 'within 7 days' : 'since (through '+LIVE.slice(5).replace('-','/')+')', NOT = wk.length >= 7 ? 'did not come in 7 days' : 'not yet';
  const slotOf = (c, x) => { try{ if(window.aoDayDraws){ const o = window.aoDayDraws(c, x.d).find(o => o.x === x || (o.x.n === x.n && o.x.s === x.s)); if(o) return {Morning:'morn', Midday:'mid', Evening:'eve', Night:'night'}[o.name]; } }catch(e){} return x.s === 'm' ? 'mid' : 'eve'; };
  if(past) drawsOn(wk).sort((a, b) => a.x.d < b.x.d ? -1 : a.x.d > b.x.d ? 1 : (a.x.s === b.x.s ? 0 : a.x.s === 'm' ? -1 : 1)).forEach(({c, x}) => { const k = srt(x.n); (AFT[k] = AFT[k] || []).push({c, x, here:c === stS, day:x.d === D, txt:(c === stS ? '' : C.name(c)+' ')+x.n+' '+x.d.slice(5).replace('-','/')+' '+slotOf(c, x)}); });
  /* live board: when each number last came in any state, last 21 days (Marcus Dec 8: "if a number came i want a line on it stating it came") */
  const REC = {}; if(!past) drawsOn([...Array(20)].map((_, k) => isoAdd(D, -(k+1)))).forEach(({c, x}) => { const k = srt(x.n); (REC[k] = REC[k] || []).push({c, x, here:c === stS, txt:C.name(c)+' '+x.n+' '+x.d.slice(5).replace('-','/')+' '+slotOf(c, x)}); });
  Object.values(REC).forEach(L => L.sort((a, b) => a.x.d > b.x.d ? -1 : a.x.d < b.x.d ? 1 : 0));
  const rows = boardRows(T, st, min), byCount = {};
  if(T.regions) rows.forEach(r => { const n = r.regs.length; byCount[n] = (byCount[n]||0) + 1; });
  else T.rows.forEach(r => { const n = Math.min(r.ks.length, 5); byCount[n] = (byCount[n]||0) + 1; });
  let h = '';
  if(past){ const shown = rows.slice(0, top), S0 = C.seq(), nSt = stS ? (S0[stS] || []).filter(x => x.d === D).length : 0, nAll = today.length;
    const hitSt = shown.filter(r => (AFT[r.b]||[]).some(a => a.here && a.day)), hitSt7 = shown.filter(r => (AFT[r.b]||[]).some(a => a.here)), hitAny = shown.filter(r => (AFT[r.b]||[]).some(a => a.day));
    const ch = n => shown.reduce((a, r) => a + 1 - Math.pow(1 - ways(r.b)/P, n), 0);
    h += '<div class="conspast"><b>Looking back: the board as it stood the morning of '+D.slice(5).replace('-','/')+'</b> (built only from draws before that day, '+scopeName(st)+'). '+
      (stS ? '<b>'+hitSt.length+'</b> of these '+shown.length+' came in '+C.name(stS)+' that day'+(hitSt.length ? ' ('+hitSt.map(r => (AFT[r.b].find(a => a.here && a.day)||{}).txt).join(', ')+')' : '')+' &mdash; chance about '+ch(nSt).toFixed(1)+'; <b>'+hitSt7.length+'</b> came there '+WIN+'. ' : '')+
      '<b>'+hitAny.length+'</b> came in some state that day (chance about '+ch(nAll).toFixed(1)+'). Cards that came are <b class="cpH">boxed in red</b> with a red CAME bar (state, number, date, draw); <span class="cpH">red text</span> = came in '+(stS ? C.name(stS) : 'the picked state')+', <span class="cpE">purple text</span> = another state.</div>'; }
  if(T.regions){
    h += '<div class="note" style="margin:0 0 6px">For <b>'+D.slice(5).replace('-','/')+'</b> &middot; <b>all regions combined</b>. The board was built for each region on its own (each region&rsquo;s states, every system by its own rules); a number shows here when '+min+'+ systems call it in a region, and ranks by how many regions call it. '+
      Object.keys(byCount).sort((a,b) => b-a).map(n => '<b>'+byCount[n]+'</b> in '+n+' region'+(n > 1 ? 's' : '')).join(' &middot; ')+'.</div>';
    h += '<div class="consleg">'+T.sys.map(g => '<span><i class="csb csr">'+g.k+'</i> '+g.name+' <small>('+g.n+' numbers)</small></span>').join('')+'</div>';
  } else {
  h += '<div class="note" style="margin:0 0 6px">For <b>'+D.slice(5).replace('-','/')+'</b> &middot; '+scopeName(st)+'. Each system below makes its own numbers by its own rules; a number gets one vote per system that names it (any order). '+
    Object.keys(byCount).sort((a,b) => b-a).map(n => '<b>'+byCount[n]+'</b> on '+(n == 5 ? '5+' : n)+' system'+(n > 1 ? 's' : '')).join(' &middot; ')+'.</div>';
  h += '<div class="consleg">'+T.sys.map(s => '<span><i class="csb">'+s.k+'</i> '+s.name+' <small>('+s.set.size+')</small></span>').join('')+'</div>'; }
  if(!rows.length) h += '<div class="note">No number is on '+min+' or more systems right now.</div>';
  else h += '<div class="consgrid">'+rows.slice(0, top).map((r, i) => { const cm = past ? null : came[r.b], A = past ? (AFT[r.b] || []) : [], aH = A.filter(a => a.here), aE = A.filter(a => !a.here);
    const pastTxt = A.length ? (aH.length ? ' &middot; <b class="cpH">came '+aH.slice(0,2).map(a => a.txt).join(', ')+'</b>' : '')+(aE.length ? ' &middot; <span class="cpE">'+(aH.length ? 'also ' : 'came ')+aE.slice(0,2).map(a => a.txt).join(', ')+(aE.length > 2 ? ' +'+(aE.length-2) : '')+'</span>' : '') : (past ? ' &middot; '+NOT : '');
    const lvl = T.regions ? (r.regs.length >= 3 ? ' c4' : r.regs.length === 2 ? ' c3' : '') : (r.ks.length >= 4 ? ' c4' : r.ks.length === 3 ? ' c3' : '');
    const ttl = T.regions ? r.regs.map(g => g+': '+r.byReg[g].join('')).join(' · ') : r.ks.map(k => (T.sys.find(s => s.k === k)||{}).name).join(', ');
    const bar = cm ? 'CAME TODAY &mdash; '+cm.slice(0,2).join(', ') : A.length ? 'CAME &mdash; '+(aH.length ? aH : aE).slice(0,1).map(a => a.txt).join('')+(A.length > 1 ? ' +'+(A.length-1)+' more' : '') : '';
    return '<button type="button" class="conspick'+(cm || aH.length ? ' came' : aE.length ? ' cameel' : '')+lvl+'" data-n="'+(r.straight || r.b)+'" data-b="'+r.b+'" title="'+ttl+'">'+
      (bar ? '<span class="cameBar">&#10003; '+bar+'</span>' : '')+'<span class="consn">'+(r.straight || r.b)+'</span><span class="consc">'+(T.regions ? r.regs.length+' region'+(r.regs.length > 1 ? 's' : '')+' &middot; up to '+r.topK+' systems' : r.ks.length+' systems')+'</span>'+
      (T.regions ? '<span class="consks">'+r.regs.map(g => '<i class="csb csr">'+g+'</i>').join('')+'</span>' : '')+'<span class="consks">'+r.ks.map(k => '<i class="csb'+((C.weak||[]).includes(k) ? ' csw' : '')+'">'+k+'</i>').join('')+'</span>'+
      '<span class="consst">#'+(i+1)+(cm ? ' &middot; <b>came today: '+cm.slice(0,2).join(', ')+'</b>' : '')+pastTxt+'</span>'+(past ? '' : recLine(REC[r.b]))+'</button>'; }).join('')+'</div>'+
    (rows.length > top ? '<div class="note">'+(rows.length - top)+' more on '+min+'+ systems (raise Show).</div>' : '');
  h += '<div style="margin-top:10px"><button type="button" class="ghost" id="consBtn">Check how consensus did the last 14 days</button></div>';
  h += '<div class="note" style="margin-top:8px">Highest consensus first; lean hardest on the numbers most systems agree on. '+((C.weak||[]).length ? 'Lighter letters ('+C.weak.join(', ')+') name a big list, so on a tie the numbers that don&rsquo;t lean on them rank first. ' : '')+'This only narrows the list &mdash; it does not change the odds. In earlier tests, 2-system numbers hit at about chance and 3+ ran slightly ahead (small samples).</div>';
  out.innerHTML = h;
  out.querySelectorAll('[data-n]').forEach(el => el.onclick = () => { try{ C.look(el.dataset.n); }catch(e){} });
  $g('consBtn').onclick = () => check(st);
  repeat(st, D, min, rows.slice(0, top), LIVE);
  if($g('consLkIn') && $g('consLkIn').value.replace(/\D/g,'').length === N) lookup();
}
function recLine(L){ if(!L || !L.length) return '<span class="consst" style="display:block;opacity:.7">not in any state the last 21 days</span>';
  const h = L.find(a => a.here), f = L[0];
  return '<span class="consst" style="display:block">'+(f.here ? '<b class="cpH">' : '<span class="cpE">')+'came '+f.txt+(f.here ? '</b>' : '</span>')+(h && h !== f ? ' &middot; <b class="cpH">'+h.txt+'</b>' : '')+(L.length > 1 ? ' &middot; '+L.length+'&times; in 21 days' : '')+'</span>'; }
/* Look up a number (Marcus Dec 8: "a section i can type in a number and it tells me all the info i need") */
const slotName = (c, x) => { try{ if(window.aoDayDraws){ const o = window.aoDayDraws(c, x.d).find(o => o.x === x || (o.x.n === x.n && o.x.s === x.s)); if(o) return {Morning:'morn', Midday:'mid', Evening:'eve', Night:'night'}[o.name]; } }catch(e){} return x.s === 'm' ? 'mid' : 'eve'; };
const dd = d => d.slice(5).replace('-','/'), dayDiff = (a, b) => Math.round((Date.parse(a) - Date.parse(b)) / 864e5);
let LKT = 0;
function lookup(){
  const out = $g('consLkOut'); if(!out) return; const raw = ($g('consLkIn').value || '').replace(/\D/g, '');
  if(raw.length !== N){ out.innerHTML = '<div class="note">Type a '+N+'-digit number.</div>'; return; }
  const b = srt(raw), st = $g('consState').value, min = +$g('consMin').value || 2, LIVE = playDay(), pick = $g('consDay').value, past = !!pick && pick < LIVE, D = past ? pick : LIVE, stS = isState(st) ? st : '';
  const w = ways(b), S = C.seq(), cnt = {}; for(const ch of b) cnt[ch] = (cnt[ch]||0) + 1; const mx = Math.max(...Object.values(cnt)), nd = Object.keys(cnt).length;
  const kind = mx === N ? 'all the same digit' : mx === 1 ? 'all different digits' : mx === 2 && nd === N - 1 ? 'one double' : mx === 2 ? 'two doubles' : mx === 3 ? (nd === N - 2 ? 'a triple' : 'a triple and a double') : 'a quad';
  let h = '<div class="note" style="border:1px solid var(--line);border-radius:10px;padding:10px 12px;margin:0 0 10px;background:var(--panel)">';
  h += '<div style="font-size:20px;letter-spacing:.08em;margin-bottom:4px"><b>'+raw+'</b> <span style="font-size:13px;letter-spacing:0">box '+b+' &middot; '+kind+' &middot; '+w+' way'+(w > 1 ? 's' : '')+' to come in any order</span></div>';
  h += '<div>Odds each draw: about <b>1 in '+Math.round(P / w).toLocaleString()+'</b> any order, 1 in '+P.toLocaleString()+' exact.</div>';
  /* the board */
  let T, rows = []; try{ T = tally(D, st, past); rows = boardRows(T, st, 1); }catch(e){}
  const i = rows.findIndex(r => r.b === b), r = rows[i], need = rows.filter(x => (T && T.regions ? x.regs.length : x.ks.length) >= (T && T.regions ? 1 : min));
  h += '<div class="grh" style="margin:10px 0 4px">On the board &mdash; '+scopeName(st)+', '+dd(D)+'</div>';
  if(!r) h += '<div>No system calls it on this board.</div>';
  else if(T.regions){ h += '<div><b>'+r.regs.length+' region'+(r.regs.length > 1 ? 's' : '')+'</b> call it with '+min+'+ systems (rank #'+(boardRows(T, st, min).findIndex(x => x.b === b) + 1 || '&ndash;')+'): '+Object.keys(r.byReg).map(g => '<i class="csb csr">'+g+'</i> '+r.byReg[g].join(' ')).join(' &middot; ')+'</div>'; }
  else { const ok = r.ks.length >= min, rk = ok ? need.findIndex(x => x.b === b) + 1 : 0;
    h += '<div><b>'+r.ks.length+' system'+(r.ks.length > 1 ? 's' : '')+'</b> call it'+(ok ? ' &middot; rank <b>#'+rk+'</b> of '+need.length : ' (below the '+min+' needed to show on the board)')+':</div><div style="margin-top:2px">'+r.ks.map(k => '<i class="csb">'+k+'</i> '+((T.sys.find(x => x.k === k) || {}).name || k)).join('<br>')+'</div>'; }
  if(!T || !T.regions){ const RG = REGS(); if(RG.length){ const rr = []; for(const rg of RG){ try{ const R2 = tally(D, rg.k, past).rows.find(x => x.b === b); if(R2) rr.push('<i class="csb csr">'+rg.short+'</i> '+R2.ks.join(' ')); }catch(e){} }
    h += '<div style="margin-top:4px">Regions: '+(rr.length ? rr.join(' &middot; ') : 'no region calls it')+'</div>'; } }
  h += '<div id="consLkDays" style="margin-top:4px">Days on this board: counting&hellip;</div>';
  /* history */
  const hits = []; let first = ''; for(const c in S) for(const x of S[c]){ if(!first || x.d < first) first = x.d; if(srt(x.n) === b) hits.push({c, x}); }
  hits.sort((a, c) => a.x.d > c.x.d ? -1 : a.x.d < c.x.d ? 1 : 0);
  const exp = days => { let n = 0; for(const c in S) for(const x of S[c]) if(x.d > isoAdd(LIVE, -days) && x.d <= LIVE) n++; return n * w / P; };
  const inWin = days => hits.filter(a => a.x.d > isoAdd(LIVE, -days)).length;
  const txt = a => (a.c === stS ? '<b class="cpH">' : '<span class="cpE">')+C.name(a.c)+' '+a.x.n+' '+dd(a.x.d)+' '+slotName(a.c, a.x)+(a.c === stS ? '</b>' : '</span>');
  h += '<div class="grh" style="margin:10px 0 4px">When it came (every state, any order)</div>';
  if(!hits.length) h += '<div>Not once since '+dd(first)+'/'+first.slice(0,4)+' (the start of the data here).</div>';
  else { const L = hits[0], ago = dayDiff(LIVE, L.x.d);
    h += '<div>Last came: '+txt(L)+' &mdash; <b>'+(ago === 0 ? 'today' : ago+' day'+(ago > 1 ? 's' : '')+' ago')+'</b>'+(stS ? (() => { const hs = hits.find(a => a.c === stS); return hs ? ' &middot; last in '+C.name(stS)+': '+txt(hs)+' ('+dayDiff(LIVE, hs.x.d)+' days ago)' : ' &middot; not in '+C.name(stS)+' since the data starts ('+dd(first)+'/'+first.slice(0,4)+')'; })() : '')+'</div>';
    const r21 = hits.filter(a => a.x.d > isoAdd(LIVE, -21));
    h += '<div>Last 21 days: '+(r21.length ? r21.map(txt).join(', ') : 'none')+'</div>'; }
  h += '<div style="margin-top:2px">Times it came vs chance: '+[21, 90, 365].map(d => 'last '+d+' days <b>'+inWin(d)+'</b> (chance '+exp(d).toFixed(1)+')').join(' &middot; ')+'.</div>';
  h += '<div style="margin-top:8px"><button type="button" class="ghost" id="consLkFull">Open it in the full number lookup</button></div>';
  h += '<div style="margin-top:6px;opacity:.8">Systems, regions and days on the board say how much the systems agree on it, not that it is due. Every number has the same odds each draw.</div></div>';
  out.innerHTML = h; $g('consLkFull').onclick = () => { try{ C.look(raw); }catch(e){} };
  /* days on the board: from the Called again count (same scope, settings and day) */
  const tk = ++LKT, key = [st, D, min, lastCount, LIVE].join('|');
  const fill = () => { if(tk !== LKT) return; const el = $g('consLkDays'); if(!el) return;
    if(REP.key === key && REP.sets){ const days = []; for(let j = 0; j < 21; j++) days.push(isoAdd(D, -j)); const on = days.filter(d => REP.sets[d] && REP.sets[d].has(b));
      el.innerHTML = 'Days on this board ('+min+'+ systems): '+RW.map(W => 'last '+W+' <span class="rpk '+rcls(days.slice(0, W).filter(d => REP.sets[d] && REP.sets[d].has(b)).length)+'">'+days.slice(0, W).filter(d => REP.sets[d] && REP.sets[d].has(b)).length+'</span>').join(' &middot; ')+(on.length ? ' &middot; on '+on.slice().reverse().map(dd).join(', ') : ''); }
    else if(++tries < 60) setTimeout(fill, 400); else el.innerHTML = 'Days on this board: see the Called again table below.'; };
  let tries = 0;
  setTimeout(fill, 100);
}
/* Called again: how many of the last 2/3/7/14/21 days each number on today's board was on this same board */
let REP = {key:null, sets:null};
const RW = [2, 3, 7, 14, 21], rcls = k => k >= 4 ? 'rp4' : k === 3 ? 'rp3' : k === 2 ? 'rp2' : '';
function repeat(st, D, min, shown, LIVE){
  const el = $g('consRep'); if(!el) return;
  const days = []; for(let j = 0; j < 21; j++) days.push(isoAdd(D, -j));
  const key = [st, D, min, lastCount, LIVE].join('|');
  const draw = sets => {
    const R = shown.map(r => ({r, c:RW.map(W => days.slice(0, W).filter(d => sets[d] && sets[d].has(r.b)).length)}))
      .sort((a, b) => b.c[4] - a.c[4] || b.c[2] - a.c[2] || b.c[1] - a.c[1]);
    const hot = R.filter(x => x.c[4] >= 2).length;
    el.innerHTML = '<div class="grh" style="margin-top:14px">Called again &mdash; how many days each number has been on this board</div>'+
      '<div class="note" style="margin:0 0 6px">The '+shown.length+' numbers above, counted on the '+scopeName(st)+' board (same settings: '+min+'+ systems'+(st === '*regions' ? ' in a region' : '')+') for each of the last 21 days, through '+D.slice(5).replace('-','/')+'. '+
      '<span class="rpk rp2">2 days</span> yellow &middot; <span class="rpk rp3">3 days</span> red, hot &middot; <span class="rpk rp4">4+ days</span> blue, super hot. '+hot+' have been called on 2 or more of the last 21 days.</div>'+
      '<div class="tscroll"><table class="tbl reptbl"><tr><th>number</th>'+RW.map(W => '<th>last '+W+' days</th>').join('')+'</tr>'+
      R.map(x => '<tr><td class="rpn" data-n="'+(x.r.straight || x.r.b)+'">'+(x.r.straight || x.r.b)+'</td>'+x.c.map(k => '<td><span class="rpk '+rcls(k)+'">'+k+'</span></td>').join('')+'</tr>').join('')+'</table></div>'+
      (C.repNote ? '<div class="note" style="margin-top:6px">'+C.repNote+'</div>' : '<div class="note" style="margin-top:6px">Tested before building (Nov 7 &ndash; Dec 6, every state&rsquo;s own board): numbers on the board 4+ of the last 21 days came in that state 0.85&times; chance, 3 days 1.03&times;, 2 days 0.94&times;, once 1.07&times;. Being called again has not made a number more likely to come &mdash; use it to track, not as proof.</div>');
    el.querySelectorAll('[data-n]').forEach(e => e.onclick = () => { try{ C.look(e.dataset.n); }catch(err){} });
    const out = $g('consOut'); if(out) R.forEach(x => { const card = out.querySelector('.conspick[data-b="'+x.r.b+'"] .consst'); if(card && !card.querySelector('.rpk')) card.insertAdjacentHTML('beforeend', ' <span class="rpk '+rcls(x.c[4])+'" title="days on this board in the last 21">'+x.c[4]+'/21</span>'); });
  };
  if(REP.key === key && REP.sets){ draw(REP.sets); return; }
  REP = {key, sets:null}; const sets = {}; let i = 0;
  el.innerHTML = '<div class="note" style="margin-top:12px">Counting how many days each number has been on the board&hellip;</div>';
  const step = () => { if(REP.key !== key) return; const t0 = performance.now();
    while(i < days.length && performance.now() - t0 < 60){ const d = days[i++]; try{ const T = tally(d, st, d < LIVE); sets[d] = new Set(boardRows(T, st, min).map(r => r.b)); }catch(e){ sets[d] = new Set(); } }
    if(i < days.length){ el.innerHTML = '<div class="note" style="margin-top:12px">Counting how many days each number has been on the board&hellip; '+i+' of 21 days</div>'; setTimeout(step, 0); }
    else { REP.sets = sets; draw(sets); } };
  setTimeout(step, 30);
}
function check(st){
  const el = $g('consCheck'), D0 = playDay(), R = {}; let k = 1, skipped = new Set();
  const step = () => {
    if(k > 14){
      let h = '<div class="note" style="margin-top:8px">Last 14 days, '+scopeName(st)+' &mdash; numbers by how many '+(st === '*regions' ? 'regions called them (2+ systems in a region)' : 'systems named them')+' that morning, and how many came in any state that day or the next:</div><table class="tbl" style="font-size:13px"><tr><th>'+(st === '*regions' ? 'regions' : 'systems')+'</th><th>numbers</th><th>came</th><th>chance would give</th><th>ratio</th></tr>'+
        [1,2,3,4].map(n => { const r = R[n] || {n:0, h:0, e:0}; return '<tr><td>'+(n === 4 ? '4+' : n)+'</td><td>'+r.n+'</td><td><b>'+r.h+'</b></td><td>'+r.e.toFixed(1)+'</td><td>'+(r.e ? (r.h/r.e).toFixed(2)+'&times;' : '&mdash;')+'</td></tr>'; }).join('')+'</table>'+
        (skipped.size ? '<div class="note">Not in the look-back (they can only be read for today): '+[...skipped].join(', ')+'.</div>' : '');
      el.innerHTML = h; return; }
    const D = isoAdd(D0, -k), win = drawsOn([D, isoAdd(D, 1)]); el.innerHTML = '<div class="note">Checking '+D.slice(5)+'&hellip; ('+k+' of 14)</div>';
    try{ if(win.length){ const T = tally(D, st, true); if(!T.regions) (C.systems(D0, st, false)||[]).forEach(s => { if(!T.sys.some(t => t.k === s.k)) skipped.add(s.k+' '+s.name); });
      const wb = new Set(win.map(w => srt(w.x.n)));
      for(const r of (T.regions ? boardRows(T, st, 2) : T.rows)){ const n = Math.min(T.regions ? r.regs.length : r.ks.length, 4); const o = R[n] = R[n] || {n:0, h:0, e:0}; o.n++; if(wb.has(r.b)) o.h++; o.e += 1 - Math.pow(1 - ways(r.b)/P, win.length); } } }catch(e){ console.error(e); }
    k++; setTimeout(step, 0); };
  setTimeout(step, 0);
}
const css = document.createElement('style');
css.textContent = '.rpk{display:inline-block;min-width:1.6em;text-align:center;border-radius:4px;padding:0 4px;font-family:\'Roboto Mono\',monospace;font-size:12px;font-weight:700;background:#EEE;color:#555}'+
 '.rpk.rp2{background:#FFE066;color:#4A3B00}.rpk.rp3{background:#E74C3C;color:#fff}.rpk.rp4{background:#2F6FD6;color:#fff}'+
 '.reptbl td,.reptbl th{text-align:center;padding:3px 8px}.reptbl .rpn{font-family:\'Roboto Mono\',monospace;font-size:16px;font-weight:700;letter-spacing:.08em;cursor:pointer;text-align:left}'+
 '.csb.csr{background:#7A3E9D}'+
 '.consleg{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:12px;color:var(--ink-soft,#666);margin:4px 0 10px}.consleg small{opacity:.7}'+
 '.csb{font-style:normal;font-family:\'Roboto Mono\',monospace;font-size:10px;font-weight:700;border-radius:3px;padding:0 4px;color:#fff;background:#3B4A5C;margin-right:2px}'+
 '.csb.csw{background:#A9B2BD}'+
 '.consgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(150px,100%),1fr));gap:8px}'+
 '.conspick{display:flex;flex-direction:column;align-items:flex-start;gap:3px;text-align:left;border:1px solid rgba(0,0,0,.15);border-left:5px solid #8A8577;border-radius:6px;padding:7px 10px;background:#fff;cursor:pointer;font:inherit;color:inherit}'+
 '.conspick.c3{border-left-color:#E07B00;background:rgba(224,123,0,.06)}.conspick.c4{border-left-color:#C0392B;background:rgba(192,57,43,.08)}'+
 '.conspick.came .consn{text-decoration:line-through;text-decoration-color:#FF6B5E}.consst b{color:#B8362B}'+
 '.conspick.came,.conspick.cameel{outline:3px solid #C0392B !important;outline-offset:0;background:rgba(192,57,43,.13) !important;box-shadow:0 0 0 1px #C0392B}.conspick.came .consn,.conspick.cameel .consn{text-decoration:none !important;opacity:1 !important}.cameBar{display:block;background:#C0392B;color:#fff !important;font-weight:700;font-size:11.5px;letter-spacing:.03em;padding:2px 6px;border-radius:4px;margin:0 0 4px;text-align:left;line-height:1.35}.cpH{color:#C0392B;font-weight:700}.cpE{color:#7A3E9D;font-weight:600}'+
 '.conspast{border:2px solid #2F6FD6;border-radius:6px;padding:7px 10px;margin:0 0 8px;font-size:13px;line-height:1.5;background:rgba(47,111,214,.05)}'+
 '.consn{font-family:\'Roboto Mono\',monospace;font-size:22px;font-weight:700;letter-spacing:.12em;line-height:1.1}.consc{font-size:11px;font-weight:600}.consks{display:flex;flex-wrap:wrap;gap:2px}.consst{font-size:11px;color:var(--ink-soft,#666)}';
document.head.appendChild(css);
window.renderConsensus = render; window.consTally = tally;
setInterval(() => { try{ const S = C.seq(), n = Object.values(S).reduce((a,b) => a + (b||[]).length, 0); if(n !== lastCount){ lastCount = n; render(); } }catch(e){} }, 3000);
try{ render(); }catch(e){}
})();
