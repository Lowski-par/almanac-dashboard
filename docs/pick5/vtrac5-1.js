/* ===== VTrac (Pick 5 / Quinto) tracker — added Nov 30 2026 (Marcus: "Build") =====
   Lottery Post numbering: 0&5=1, 1&6=2, 2&7=3, 3&8=4, 4&9=5 (82209 = v43315). 3,125 straight codes x 32 numbers; 126 any-order patterns.
   Shows: a state's last draws as codes; its 3 longest-out any-order patterns (and their boxes); any code's 32 straights
   with the guide's filters (sum range, odd/even, high/low, structure) to cut them to a playable list; all 126 patterns by type.
   Tested on 18,524 Pick 5 draws (10 states, 2021-2026): 3 longest-out patterns 1.02x chance, 39 of 48 shuffled orders did as well.
   Filters shrink the ticket count but every number cut was as likely as every number kept. Tracker only: no vote on Today's board. */
(function(){
'use strict';
const C = window.VT_CFG; if(!C) return;
const N = 5, P = 100000, $g = id => document.getElementById(id), srt = n => String(n).split('').sort().join('');
const VT = d => (+d % 5) + 1, vtb = n => String(n).split('').map(VT).sort().join(''), vtc = n => String(n).split('').map(VT).join('');
let MAP = null, PATS = null;
function build(){ if(MAP) return; MAP = {}; for(let i = 0; i < P; i++){ const b = srt(String(i).padStart(N, '0')), v = vtb(b); (MAP[v] = MAP[v] || new Set()).add(b); } PATS = Object.keys(MAP).sort(); }
const straights = code => { let out = ['']; for(const g of code){ const a = (+g - 1) % 5; out = out.flatMap(s => [s + a, s + (a + 5)]); } return out.sort(); };
const seqOf = c => (C.seq()[c] || []).slice().sort((a,b) => a.d < b.d ? -1 : a.d > b.d ? 1 : (a.s === b.s ? 0 : a.s === 'm' ? -1 : 1));
const kind = v => { const c = {}; for(const ch of v) c[ch] = (c[ch]||0) + 1; const s = Object.values(c).sort((a,b) => b-a).join('');
  return ({'5':'quint','41':'quad','32':'full house','311':'triple','221':'two pair','2111':'pair','11111':'single'})[s]; };
const KINDS = [['quint','Quints (v11111)'],['quad','Quads (v11112)'],['full house','Full house (v11122)'],['triple','Triples (v11123)'],['two pair','Two pair (v11223)'],['pair','Pair (v11234)'],['single','Singles (v12345)']];
function due(c, before){
  build(); const q = before ? seqOf(c).filter(x => x.d < before) : seqOf(c), last = {}, cnt = {};
  q.forEach((x, i) => { const v = vtb(x.n); last[v] = i; cnt[v] = (cnt[v]||0) + 1; });
  const rows = PATS.map(v => ({v, out: last[v] === undefined ? q.length : q.length - 1 - last[v], seen: last[v] !== undefined ? q[last[v]] : null, gap: cnt[v] ? Math.round(q.length / cnt[v]) : null}));
  rows.sort((a,b) => b.out - a.out || (a.v < b.v ? -1 : 1));
  return {q, rows};
}
/* ---- VTrac x every other system (Marcus, Nov 30): which VTrac numbers do the page's other systems also call? ----
   Uses the same votes as Today's board (rundowns, mirrors, Lottery Post, Grid 5, GA Rundown, Brings & follows, date sums,
   last digit triads, longest-out triads / fours, Mirror Doubles). Nothing here changes any system's rules. */
const VB = new Map();
function boardVotes(P, seedTo){
  const key = P + '|' + seedTo + '|' + Object.values(C.seq()).reduce((a,b) => a + (b||[]).length, 0);
  if(VB.has(key)) return VB.get(key);
  const o = {m:new Map(), pat:() => []};
  try{
    for(const r of syBoard(P, seedTo, 1e7).rows) o.m.set(r.k, r.v);
    const ds3 = syDsSpec('last3', P), dsb = syDsSpec('both', P), dsp = syDsSpec('pairs', P);
    const longT = syUniq(syStates().flatMap(c => syLongest(c, seedTo, 3).map(z => z.t))), longQ = syLongest('', seedTo, 10, 4).map(z => z.t);
    const mdRest = syMdState(seedTo, '', 7).filter(z => z.ready).flatMap(z => z.rest);
    o.pat = k => { const v = []; if(syMatch(k, ds3)) v.push('Last digit triads'); if(syMatch(k, dsb)) v.push('Date sum'); if(syMatch(k, dsp)) v.push('Date sum pairs');
      if(longT.some(t => syHas(k, t))) v.push('Longest-out triads'); if(longQ.some(t => syHas(k, t))) v.push('Longest-out fours'); if(mdRest.some(p => syHas(k, p))) v.push('Mirror Doubles'); return v; };
  }catch(e){ console.error(e); }
  if(VB.size > 80) VB.clear(); VB.set(key, o); return o;
}
const votesFor = (k, V) => V.m.get(k) || V.pat(k);
const letter = s => (typeof SY_BL !== 'undefined' && SY_BL[s]) || 'R';
const npat = () => +(($g('vt5N') || {}).value || 3);
/* copy buttons (Dec 1 2026): any element with data-copy puts that text on the clipboard */
if(!window.__vtCopy){ window.__vtCopy = true; document.addEventListener('click', ev => { const b = ev.target.closest && ev.target.closest('[data-copy]'); if(!b) return;
  const txt = b.dataset.copy, done = ok => { const o = b.dataset.lab || (b.dataset.lab = b.textContent); b.textContent = ok ? 'Copied ✓' : 'Could not copy'; setTimeout(() => b.textContent = o, 1600); };
  const old = () => { try{ const t = document.createElement('textarea'); t.value = txt; t.style.cssText = 'position:fixed;left:-999px;top:0'; document.body.appendChild(t); t.select(); const ok = document.execCommand('copy'); t.remove(); done(ok); }catch(e){ done(false); } };
  if(navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(() => done(true), old); else old(); }); }
function hotRows(st, P, seedTo, before){   // the state's longest-out patterns' boxes, with the other systems' votes
  const V = boardVotes(P, seedTo), D = due(st, before), out = [];
  for(const r of D.rows.slice(0, npat())) for(const b of MAP[r.v]){ const v = votesFor(b, V); out.push({b, pat:r.v, out:r.out, v, n:v.length}); }
  return out.sort((a, b) => b.n - a.n || b.out - a.out || (a.b < b.b ? -1 : 1));
}
function hotHTML(rows, showState){
  const hot = rows.filter(r => r.n >= 1);
  if(!hot.length) return '<div class="empty">None of these VTrac numbers is on any other system today.</div>';
  /* board look, like Pick 3's "Hottest numbers": red = top 6, orange = next 6 */
  const seen = new Set(), tiles = []; for(const r of hot){ if(seen.has(r.b)) continue; seen.add(r.b); tiles.push(r); if(tiles.length === 12) break; }
  const board = '<div class="vt5board"><p class="vt5bh">Hottest VTrac numbers &mdash; most convergence</p><p class="vt5bs">The longest-out VTrac numbers, ranked by how many of the page&rsquo;s other systems are calling them today. Tap a number to look it up.</p><div class="vt5tiles">'+
    tiles.map((r, i) => { const st = showState ? hot.filter(x => x.b === r.b).map(x => C.name(x.st)) : [];
      return '<div class="vt5tile '+(i < 6 ? 'hot' : 'warm')+'" data-look="'+r.b+'" title="'+esc(r.v.join(', '))+'"><div class="vt5l">'+[...new Set(r.v.map(letter))].join('')+'</div><div class="vt5n">'+r.b+'</div><div class="vt5m">'+r.n+' SYS &middot; v'+r.pat+' &middot; OUT '+r.out+'</div>'+(st.length ? '<div class="vt5m">'+esc([...new Set(st)].join(', '))+'</div>' : '')+'</div>'; }).join('')+
    '</div><div class="vt5leg"><span><b style="color:#FF6B5E">&#9632; Red</b> &mdash; top 6 most converged</span><span><b style="color:#FF9E4A">&#9632; Orange</b> &mdash; next 6</span><span>letters = which systems point here (same as Today&rsquo;s board) &middot; &ldquo;sys&rdquo; = systems agreeing &middot; &ldquo;out&rdquo; = draws since that VTrac pattern last came</span></div>'+
    '<div class="vt5warn">&#9888; These are long-out patterns, mostly numbers with repeated digits. A number that has been out a long time is no likelier tonight than any other; agreement between systems only shortens the list.</div></div>';
  const uq = L => [...new Set(L.map(r => r.b))];
  const copyRow = '<div class="ctl" style="margin:8px 0 0"><button class="btn" type="button" data-copy="'+uq(hot).join(' ')+'">Copy these '+uq(hot).length+' numbers</button><button class="btn" type="button" data-copy="'+uq(rows).join(' ')+'">Copy all '+uq(rows).length+' VTrac numbers</button></div>';
  return board+copyRow+'<details style="margin-top:8px"><summary style="cursor:pointer" class="sub-h">Full list ('+hot.length+') with every system named</summary><div class="tw"><table class="t" style="font-size:13px"><thead><tr>'+(showState ? '<th>State</th>' : '')+'<th>Number</th><th>VTrac</th><th>Systems</th><th>Which</th></tr></thead><tbody>'+
    hot.map(r => '<tr'+(r.n >= 3 ? ' class="top"' : '')+'>'+(showState ? '<td>'+esc(C.name(r.st))+'</td>' : '')+'<td class="n"><span class="vtn5" data-look="'+r.b+'" style="font-size:15px">'+r.b+'</span></td><td>v'+r.pat+' <span style="color:var(--muted)">out '+r.out+'</span></td><td class="num">'+r.n+'</td><td>'+
      [...new Set(r.v.map(letter))].map(l => '<span class="tag">'+l+'</span>').join('')+' <span style="color:var(--muted)">'+esc(r.v.join(', '))+'</span></td></tr>').join('')+'</tbody></table></div></details>';
}
const shift = (iso, k) => { const t = new Date(iso + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + k); return t.toISOString().slice(0, 10); };
function monthCheck(st){
  const el = $g('vt5Month'); if(!el) return;
  const S = C.seq(), sts = st ? [st] : Object.keys(S).filter(c => (S[c]||[]).length >= 300), today = C.today();
  const days = []; for(let k = 30; k >= 1; k--) days.push(shift(today, -k));
  const T = {}; for(const m of [0, 1, 2, 3]) T[m] = {plays:0, spent:0, won:0, hits:[], any:[]};
  let i = 0;
  const step = () => {
    if(i >= days.length){
      el.innerHTML = '<div class="note" style="margin:8px 0 4px">Last 30 days, '+(st ? esc(C.name(st)) : 'every state')+', '+npat()+' longest-out patterns. Each morning&rsquo;s list was built only from earlier draws, then played as $0.50 boxes on every draw that day in its own state.</div>'+
        '<div class="tw"><table class="t" style="font-size:13px"><thead><tr><th>Play</th><th>Tickets</th><th>Spent</th><th>Hits in its state</th><th>Won</th><th>Same day, another state</th></tr></thead><tbody>'+
        [[0,'Every VTrac number'],[1,'Only those on 1+ other system'],[2,'Only those on 2+ other systems'],[3,'Only those on 3+ other systems']].map(([m, lab]) => { const t = T[m];
          return '<tr><td>'+lab+'</td><td class="num">'+t.plays.toLocaleString()+'</td><td class="num">$'+t.spent.toLocaleString()+'</td><td>'+(t.hits.length ? '<b>'+t.hits.length+'</b>: '+t.hits.slice(0, 8).map(esc).join(', ') : '0')+'</td><td class="num">$'+t.won.toLocaleString()+'</td><td>'+(t.any.length ? t.any.length+': '+t.any.slice(0, 6).map(esc).join(', ')+(t.any.length > 6 ? ' &hellip;' : '') : '0')+'</td></tr>'; }).join('')+'</tbody></table></div>'+
        '<div class="note">Narrowing to the numbers other systems agree on cuts the cost; it has not been shown to raise the hit rate. Georgia FIVE has no box bet.</div>';
      return; }
    const P = days[i++], seedTo = shift(P, -1); el.innerHTML = '<div class="note">Checking '+P.slice(5)+'&hellip; ('+i+' of 30)</div>';
    try{
      const drawn = {}; for(const c in S) for(const x of S[c]) if(x.d === P) (drawn[c] = drawn[c] || []).push(x);
      for(const c of sts){ const rows = hotRows(c, P, seedTo, P), mine = drawn[c] || [];
        for(const m of [0, 1, 2, 3]){ const play = rows.filter(r => r.n >= m), t = T[m]; t.plays += play.length * mine.length; t.spent += 0.5 * play.length * mine.length;
          const set = new Set(play.map(r => r.b));
          for(const x of mine) if(set.has(srt(x.n))){ t.hits.push(x.n+' '+C.name(c)+' '+P.slice(5)); t.won += 0.5 * ((typeof PAY !== 'undefined' && PAY[ways(srt(x.n))]) || 0); }
          for(const c2 in drawn) if(c2 !== c) for(const x of drawn[c2]) if(set.has(srt(x.n))) t.any.push(x.n+' '+C.name(c2)+' '+P.slice(5)+' ('+C.name(c)+'&rsquo;s list)'.replace('&rsquo;', "'")); } }
    }catch(e){ console.error(e); }
    setTimeout(step, 0); };
  setTimeout(step, 0);
}
const esc = s => String(s).replace(/[&<>"]/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[ch]);
const sumOf = n => n.split('').reduce((a, d) => a + +d, 0), odds = n => n.split('').filter(d => +d % 2).length, highs = n => n.split('').filter(d => +d >= 5).length;
const maxRep = n => Math.max(...Object.values(n.split('').reduce((o, d) => (o[d] = (o[d]||0) + 1, o), {})));
let ST = { code:'' };
function mount(){
  const host = $g('vt5Host'); if(!host || $g('vt5Out')) return !!host;
  host.innerHTML = '<div class="ctl"><label>State <select id="vt5State"></select></label><label>Use the <select id="vt5N"><option value="3" selected>3</option><option value="5">5</option><option value="10">10</option></select> longest-out patterns</label></div><div id="vt5Out"></div>'+
    '<div class="sub-h">Any VTrac code &rarr; its 32 numbers, filtered</div>'+
    '<div class="ctl"><label>Code v<input class="big" id="vt5Code" maxlength="5" inputmode="numeric" placeholder="43315" style="width:110px"></label>'+
    '<label>Sum <input id="vt5SumLo" inputmode="numeric" placeholder="0" style="width:52px"> to <input id="vt5SumHi" inputmode="numeric" placeholder="45" style="width:52px"></label>'+
    '<label>Odd digits <select id="vt5Odd"><option value="">any</option><option value="23" selected>2 or 3</option><option value="1234">1 to 4</option></select></label>'+
    '<label>High digits (5&ndash;9) <select id="vt5High"><option value="">any</option><option value="23">2 or 3</option><option value="1234">1 to 4</option></select></label>'+
    '<label>Structure <select id="vt5Rep"><option value="">any</option><option value="2" selected>no triples or more</option><option value="1">all different digits</option></select></label></div>'+
    '<div id="vt5List"></div>';
  $g('vt5State').onchange = () => { ST.code = ''; render(); }; $g('vt5N').onchange = render;
  $g('vt5Code').oninput = () => { const el = $g('vt5Code'); el.value = el.value.replace(/[^1-5]/g, '').slice(0, 5); ST.code = el.value; renderList(); };
  ['vt5SumLo','vt5SumHi'].forEach(id => $g(id).oninput = renderList);
  ['vt5Odd','vt5High','vt5Rep'].forEach(id => $g(id).onchange = renderList);
  return true;
}
function renderList(){
  const el = $g('vt5List'); if(!el) return;
  const code = ($g('vt5Code').value || '').trim();
  if(code.length !== 5){ el.innerHTML = '<div class="empty">Type a five-digit VTrac code (digits 1&ndash;5), or tap a code above.</div>'; return; }
  const all = straights(code), lo = $g('vt5SumLo').value === '' ? 0 : +$g('vt5SumLo').value, hi = $g('vt5SumHi').value === '' ? 45 : +$g('vt5SumHi').value;
  const oddOk = $g('vt5Odd').value, highOk = $g('vt5High').value, rep = +$g('vt5Rep').value || 0;
  const keep = all.filter(n => { const s = sumOf(n); return s >= lo && s <= hi && (!oddOk || oddOk.includes(String(odds(n)))) && (!highOk || highOk.includes(String(highs(n)))) && (!rep || maxRep(n) <= rep); });
  const st = $g('vt5State').value, q = st ? seqOf(st) : [], came = new Map(); q.forEach(x => { if(vtc(x.n) === code) came.set(x.n, x.d); });
  el.innerHTML = '<div class="note" style="margin:0 0 6px"><b>v'+code+'</b> &middot; '+kind(code.split('').sort().join(''))+' &middot; '+keep.length+' of 32 kept by the filters'+(st ? ' &middot; this exact code came '+[...came.keys()].length+' time'+(came.size === 1 ? '' : 's')+' in '+esc(C.name(st)) : '')+'</div>'+
    '<div class="chips">'+all.map(n => { const k = keep.includes(n), d = came.get(n);
      return '<span class="chip'+(k ? ' open' : '')+'" data-look="'+n+'" style="'+(k ? '' : 'opacity:.35')+'" title="sum '+sumOf(n)+', '+odds(n)+' odd, '+highs(n)+' high'+(d ? ', came '+d : '')+'">'+n+(d ? '<small>came '+d.slice(5)+'</small>' : '')+'</span>'; }).join('')+'</div>'+
    '<div class="note">Green = kept by the filters; faded = filtered out. Tap any number to look it up. The filters only make the list shorter &mdash; each of the 32 is equally likely to be drawn.</div>';
}
function render(){
  if(!mount()) return;
  const sel = $g('vt5State'), S = C.seq(), keys = Object.keys(S).filter(c => (S[c]||[]).length >= 60).sort((a,b) => C.name(a).localeCompare(C.name(b)));
  if(sel.options.length !== keys.length){ const keep = sel.value; sel.innerHTML = '<option value="">&mdash; every state at a glance &mdash;</option>'+keys.map(c => '<option value="'+c+'">'+esc(C.name(c))+'</option>').join(''); sel.value = keep === undefined || keep === null ? '' : keep; }
  const st = sel.value, out = $g('vt5Out');
  if(!st){ build();
    out.innerHTML = '<div class="note" style="margin:0 0 6px">Each state&rsquo;s VTrac pattern out the longest right now. Pick a state for its top 3, its last draws as codes and all 126 patterns with their numbers.</div><div class="tw"><table class="t"><thead><tr><th>State</th><th>Longest-out VTrac</th><th>Out</th><th>Usual wait</th><th>Its numbers (any order)</th></tr></thead><tbody>'+
      keys.map(c => { const r = due(c).rows[0]; return '<tr><td>'+esc(C.name(c))+'</td><td class="n">v'+r.v+'</td><td class="num">'+r.out+' draws</td><td class="num">~'+(r.gap || '&mdash;')+'</td><td>'+[...MAP[r.v]].map(b => '<span class="vtn5" data-look="'+b+'">'+b+'</span>').join(' ')+'</td></tr>'; }).join('')+'</tbody></table></div>';
    { const P = C.today(), all = []; for(const c of keys) for(const r of hotRows(c, P, P)) all.push({...r, st:c});
      all.sort((a, b) => b.n - a.n || b.out - a.out || (a.b < b.b ? -1 : 1));
      out.innerHTML += '<div class="sub-h">Hot VTrac numbers today &mdash; called by the other systems too ('+all.filter(r => r.n >= 1).length+' of '+all.length+')</div>'+hotHTML(all.slice(0, 60), true)+
        '<div class="ctl" style="margin-top:8px"><button class="btn" type="button" id="vt5MonthBtn">Check the last 30 days, every state</button></div><div id="vt5Month"></div>'; }
    out.querySelectorAll('#vt5MonthBtn').forEach(b => b.onclick = () => monthCheck(''));
    renderList(); return; }
  const D = due(st), top = D.rows.slice(0, npat()), last5 = D.q.slice(-6).reverse();
  if(!ST.code && last5[0]){ ST.code = vtc(last5[0].n); $g('vt5Code').value = ST.code; }
  let h = '<div class="note" style="margin:0 0 6px">'+esc(C.name(st))+'&rsquo;s last draws as VTrac: '+last5.map(x => '<span class="chip" data-vt5="'+vtc(x.n)+'" style="cursor:pointer" title="show its 32 numbers below">'+x.n+'<small>v'+vtc(x.n)+'</small></span>').join(' ')+'</div>';
  h += '<div class="sub-h">'+npat()+' longest-out patterns, any order</div><div class="grid">'+top.map((r, i) => { const boxes = [...MAP[r.v]];
    return '<div class="card"><h3><span>#'+(i+1)+' v'+r.v+'</span><span style="font-family:var(--body);font-size:12px;color:var(--muted)">'+kind(r.v)+'</span></h3>'+
      '<div class="from">out <b>'+r.out+'</b> draws (usual ~'+(r.gap || '&mdash;')+')'+(r.seen ? ' &middot; last '+r.seen.n+' on '+r.seen.d.slice(5) : ' &middot; never here')+' &middot; '+boxes.length+' boxes</div>'+
      '<div class="chips">'+boxes.slice(0, 32).map(b => '<span class="chip" data-look="'+b+'">'+b+'</span>').join('')+(boxes.length > 32 ? ' &hellip;' : '')+'</div></div>'; }).join('')+'</div>';
  { const P = C.today(), rows = hotRows(st, P, P);
    h += '<div class="sub-h">Hot VTrac numbers today &mdash; called by the other systems too ('+rows.filter(r => r.n >= 1).length+' of '+rows.length+')</div>'+hotHTML(rows, false)+
      '<div class="note" style="margin-top:4px">Letters are the same as Today&rsquo;s board: R rundowns &middot; X mirrors &middot; L Lottery Post &middot; B Brings &amp; follows &middot; G Grid 5 &middot; A GA Rundown &middot; F date sum fired &middot; D last digit triads &middot; S date sum / pairs &middot; P longest-out triads &middot; Q longest-out fours &middot; M Mirror Doubles.</div>'+
      '<div class="ctl" style="margin-top:8px"><button class="btn" type="button" id="vt5MonthBtn">Check the last 30 days in '+esc(C.name(st))+'</button></div><div id="vt5Month"></div>'; }
  h += '<details style="margin-top:10px"><summary style="cursor:pointer" class="sub-h">All 126 patterns in '+esc(C.name(st))+' &mdash; by type, longest out first</summary>'+
    KINDS.map(([k, t]) => { const R = D.rows.filter(r => kind(r.v) === k);
      return '<div class="sub-h">'+t+' &middot; '+R.length+'</div><div class="tw"><table class="t"><thead><tr><th>VTrac</th><th>Out</th><th>Usual wait</th><th>Last</th><th>Its numbers (any order)</th></tr></thead><tbody>'+
        R.map(r => '<tr'+(top.includes(r) ? ' class="top"' : '')+'><td class="n">v'+r.v+'</td><td class="num">'+r.out+'</td><td class="num">~'+(r.gap || '&mdash;')+'</td><td>'+(r.seen ? r.seen.n+' '+r.seen.d.slice(5) : '&mdash;')+'</td><td>'+[...MAP[r.v]].map(b => '<span class="vtn5" data-look="'+b+'">'+b+'</span>').join(' ')+'</td></tr>').join('')+'</tbody></table></div>'; }).join('')+'</details>';
  h += '<div class="note"><b>Tested</b> on 18,524 Pick 5 draws (10 states, Aug 2021 &ndash; Nov 2026): the 3 longest-out patterns came <b>1.02&times;</b> as often as chance, and 39 of 48 shuffled draw orders did as well &mdash; not an edge. With 3,125 straight codes and about 1,850 draws per state, most exact codes have never come in a state, so &ldquo;longest out&rdquo; can&rsquo;t be ranked for straights. This card is a tracker: it does not vote on Today&rsquo;s board.</div>';
  out.innerHTML = h;
  { const mb = $g('vt5MonthBtn'); if(mb) mb.onclick = () => monthCheck(st); }
  out.querySelectorAll('[data-vt5]').forEach(el => el.onclick = () => { $g('vt5Code').value = ST.code = el.dataset.vt5; renderList(); });
  renderList();
}
const css = document.createElement('style'); css.textContent = '.vtn5{font-family:var(--mono);cursor:pointer;white-space:nowrap;line-height:1.7;font-size:13px}.vtn5:hover{text-decoration:underline}'+
  '.vt5board{background:#1B2550;color:#F3F4F8;border-radius:10px;padding:14px 14px 12px;margin:6px 0}.vt5bh{font-family:var(--display);text-transform:uppercase;letter-spacing:.08em;font-size:15px;margin:0 0 4px}.vt5bs{font-size:13px;opacity:.88;margin:0 0 10px;max-width:70ch}'+
  '.vt5tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(170px,100%),1fr));gap:8px}.vt5tile{border:2px solid #FF9E4A;background:#2A160C;border-radius:4px;padding:8px 10px;cursor:pointer;min-width:0}.vt5tile.hot{border-color:#FF6B5E;background:#3A1014}'+
  '.vt5l{font-family:var(--mono);font-size:11px;font-weight:600;letter-spacing:.14em;color:#FFD84D}.vt5n{font-family:var(--mono);font-size:26px;font-weight:600;letter-spacing:.1em;line-height:1.15;color:#FFC98A}.vt5tile.hot .vt5n{color:#FF8A7A}'+
  '.vt5m{font-family:var(--mono);font-size:10.5px;letter-spacing:.06em;color:#E9ECF7;opacity:.9;overflow-wrap:anywhere}.vt5leg{display:flex;flex-wrap:wrap;gap:6px 16px;font-size:12px;opacity:.9;margin-top:10px}.vt5warn{font-size:12.5px;font-style:italic;opacity:.9;margin-top:8px;max-width:80ch}'; document.head.appendChild(css);
window.renderVTrac5 = render;
let lastN = -1;
function tick(){ const p = $g('pVT5'); if(!p || !p.open || (p.closest('details:not([open])') && p.closest('details:not([open])') !== p)) return; try{ const S = C.seq(), n = Object.values(S).reduce((a,b) => a + (b||[]).length, 0); if(n !== lastN){ lastN = n; render(); } }catch(e){} }
document.addEventListener('toggle', e => { if(e.target && (e.target.id === 'pVT5' || e.target.id === 'moreDrawer')) tick(); }, true);
setInterval(tick, 3000);
})();
