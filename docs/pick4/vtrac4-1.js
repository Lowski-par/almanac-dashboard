/* ===== VTrac (Pick 4) — added Nov 29 2026, same rules as the Pick 3 card (Marcus: "same rules that applies for the pick 3") =====
   Lottery Post numbering: 0&5=1, 1&6=2, 2&7=3, 3&8=4, 4&9=5 (8891 = v4452). Each draw becomes a VTrac pattern.
   Box view (any order, 70 patterns): each state's 3 longest out, every Pick 4 box in them, play rest of the day + next 2 days, same state.
   Straight view (Lottery Post's chart, 625 codes x 16 straights): each state's #1 longest-out straight code.
   Tested Oct 2025 - Nov 2026, 27,200 Pick 4 draws in 41 states:
     box top 3 = 1.05x chance, but 14 of 48 shuffled draw orders matched it -> not proven;
     straight (625 codes): most codes have never come in a state's ~660 draws, so "longest out" there is a tie; ranking only codes that
     have come before gives #1 0.75x, top 3 1.01x, top 5 1.00x (an earlier 1.33x came from breaking that tie alphabetically - an artifact).
   So this card is a tracker in "More tools & tests" and does NOT vote on Today's board. */
(function(){
const C = window.GRID_CFG; if(!C) return;
const N = C.N || 4, P = Math.pow(10, N);
const $g = id => document.getElementById(id), srt = n => String(n).split('').sort().join('');
const VT = d => (+d % 5) + 1, vtb = n => String(n).split('').map(VT).sort().join(''), vtc = n => String(n).split('').map(VT).join('');
const fact = n => n <= 1 ? 1 : n * fact(n-1);
const ways = b => { const c = {}; for(const ch of b) c[ch] = (c[ch]||0) + 1; return fact(N) / Object.values(c).reduce((a,v) => a * fact(v), 1); };
const MAP = {}; for(let i = 0; i < P; i++){ const b = srt(String(i).padStart(N,'0')), v = vtb(b); (MAP[v] = MAP[v] || new Set()).add(b); }
const PATS = Object.keys(MAP).sort();
const straightsOf = code => { let out = ['']; for(const g of code){ const a = (+g - 1) % 5, b = a + 5; out = out.flatMap(s => [s + a, s + b]); } return out.sort(); };
const seqOf = c => (C.seq()[c] || []).slice().sort((a,b) => a.d < b.d ? -1 : a.d > b.d ? 1 : (a.s === b.s ? 0 : a.s === 'm' ? -1 : 1));
function due(c, before){
  const q = before ? seqOf(c).filter(x => x.d < before) : seqOf(c), last = {}, cnt = {}, slast = {};
  q.forEach((x, i) => { const v = vtb(x.n); last[v] = i; cnt[v] = (cnt[v]||0) + 1; slast[vtc(x.n)] = i; });
  const rows = PATS.map(v => ({v, out: last[v] === undefined ? q.length : q.length - 1 - last[v], seen: last[v] !== undefined ? q[last[v]] : null, gap: cnt[v] ? Math.round(q.length / cnt[v]) : null, nums:[...MAP[v]]}));
  rows.sort((a,b) => b.out - a.out || (a.v < b.v ? -1 : 1));
  let best = null, never = 0;   // #1 longest-out straight code among the codes that have come in this state (625 in all)
  for(const a of '12345') for(const b of '12345') for(const c2 of '12345') for(const d of '12345'){ const k = a+b+c2+d, o = slast[k] === undefined ? q.length + 1 : q.length - 1 - slast[k];
    if(slast[k] === undefined){ never++; continue; }
    if(!best || o > best.out || (o === best.out && k < best.v)) best = {v:k, out:o, seen:q[slast[k]]}; }
  return {q, rows, best, never};
}
const kind = v => { const c = {}; for(const ch of v) c[ch] = (c[ch]||0) + 1; const s = Object.values(c).sort((a,b) => b-a).join('');
  return s === '4' ? 'quad' : s === '31' ? 'triple' : s === '22' ? 'double-double' : s === '211' ? 'double' : 'single'; };
const KINDS = [['quad','VTrac quads (like v1111, v4444)'],['triple','VTrac triples (like v1112)'],['double-double','VTrac double-doubles (like v1122)'],['double','VTrac doubles (like v1123)'],['single','VTrac singles (like v1234)']];
function mount(){
  const host = $g('vtHost'); if(!host || $g('vtOut')) return !!host;
  host.innerHTML = '<div class="controls" style="margin-top:0;margin-bottom:10px"><label>State <select id="vtState"><option value="">&mdash; every state at a glance &mdash;</option></select></label></div><div id="vtOut"></div>';
  $g('vtState').onchange = render; return true;
}
const L = v => 'v' + v;
let lastCount = -1;
function render(){
  if(!mount()) return;
  const sel = $g('vtState'), S = C.seq(), keys = Object.keys(S).filter(c => (S[c]||[]).length >= 60).sort((a,b) => C.name(a).localeCompare(C.name(b)));
  if(sel.options.length - 1 !== keys.length){ const keep = sel.value; sel.innerHTML = '<option value="">&mdash; every state at a glance &mdash;</option>'+keys.map(c => '<option value="'+c+'">'+C.name(c)+'</option>').join(''); if(keep) sel.value = keep; }
  const st = sel.value, out = $g('vtOut'); let h = '';
  if(!st){
    h += '<div class="note" style="margin:0 0 6px">Each state&rsquo;s longest-out VTrac, any order and straight (Lottery Post numbering: 0&amp;5=1, 1&amp;6=2, 2&amp;7=3, 3&amp;8=4, 4&amp;9=5). Pick a state for its top 3, the 16 straights and all 70 patterns with their numbers.</div><div class="tscroll"><table class="tbl"><tr><th>State</th><th>Longest-out VTrac</th><th>Out</th><th>Usual wait</th><th>Its numbers (any order)</th></tr>'+
      keys.map(c => { const D = due(c), r = D.rows[0]; return '<tr><td class="stname">'+C.name(c)+'</td><td><b>'+L(r.v)+'</b></td><td>'+r.out+' draws</td><td>~'+(r.gap||'&mdash;')+'</td><td>'+r.nums.map(n => '<span class="vtn4" data-n="'+n+'">'+n+'</span>').join(' ')+'</td></tr>'; }).join('')+'</table></div>';
  } else {
    const D = due(st), top = D.rows.slice(0, 3), last5 = D.q.slice(-5).reverse();
    h += '<div class="note" style="margin:0 0 6px">'+C.name(st)+'&rsquo;s last draws as VTrac: '+last5.map(x => '<b>'+x.n+'</b>&rarr;'+L(vtc(x.n))).join(' &middot; ')+'</div>';
    h += '<div class="famh" style="margin-top:8px">Straight #1 &mdash; Lottery Post chart <span>'+L(D.best.v)+' &middot; out '+D.best.out+' draws &middot; last '+D.best.seen.n+' on '+D.best.seen.d.slice(5)+' &middot; '+D.never+' of 625 codes have not come here at all yet</span></div><div>'+
      straightsOf(D.best.v).map(n => '<span class="chip" data-n="'+n+'">'+n+'</span>').join('')+'</div>';
    h += '<div class="famh" style="margin-top:12px">Any order &mdash; 3 longest out <span>same as the Pick 3 card</span></div><div class="fams">'+top.map((r, i) => '<div class="fam"><div class="famh">#'+(i+1)+' '+L(r.v)+' <span>'+kind(r.v)+' &middot; out '+r.out+' (usual ~'+(r.gap||'&mdash;')+')'+(r.seen ? ' &middot; last '+r.seen.n+' '+r.seen.d.slice(5) : '')+'</span></div>'+
      r.nums.map(n => '<span class="chip" data-n="'+n+'">'+n+'</span>').join('')+'</div>').join('')+'</div>';
    h += '<details style="margin-top:12px"><summary style="cursor:pointer;font-family:Oswald,sans-serif;text-transform:uppercase;letter-spacing:.09em;font-size:11px;color:var(--ink-soft)">All 70 VTrac patterns in '+C.name(st)+' &mdash; quads, triples, double-doubles, doubles, singles</summary>'+
      KINDS.map(([k, t]) => { const R = D.rows.filter(r => kind(r.v) === k);
        return '<div class="region">'+t+' &middot; '+R.length+'</div><div class="tscroll"><table class="tbl"><tr><th>VTrac</th><th>Out</th><th>Usual wait</th><th>Last</th><th>Its numbers (any order)</th></tr>'+
          R.map(r => '<tr'+(top.includes(r) ? ' style="background:rgba(11,110,121,.10)"' : '')+'><td><b>'+L(r.v)+'</b></td><td>'+r.out+'</td><td>~'+(r.gap||'&mdash;')+'</td><td>'+(r.seen ? r.seen.n+' '+r.seen.d.slice(5) : '&mdash;')+'</td><td>'+r.nums.map(n => '<span class="vtn4" data-n="'+n+'">'+n+'</span>').join(' ')+'</td></tr>').join('')+'</table></div>'; }).join('')+'</details>';
  }
  h += '<div class="note"><b>Tested</b> on 27,200 Pick 4 draws (41 states, Oct 2025 &ndash; Nov 2026), play window = rest of the day + next 2 days, same state. Any-order top 3: <b>1.05&times;</b> chance, but shuffled draw orders matched it 14 times in 48 &mdash; not proven. Straight codes (Lottery Post&rsquo;s chart): #1 longest out <b>0.75&times;</b>, top 3 <b>1.01&times;</b>, top 5 <b>1.00&times;</b> &mdash; chance. On Pick 3 the same method passed (1.07&times;, no shuffle matched). That is why this card sits here and does not vote on Today&rsquo;s board yet.</div>';
  out.innerHTML = h;
  out.querySelectorAll('[data-n]').forEach(el => el.onclick = () => { try{ C.look(el.dataset.n); }catch(e){} });
}
const css = document.createElement('style'); css.textContent = '.vtn4{font-family:\'Roboto Mono\',monospace;cursor:pointer;white-space:nowrap;line-height:1.7}.vtn4:hover{text-decoration:underline}'; document.head.appendChild(css);
window.renderVTrac4 = render;
window.vtracDue4 = (c, before, k) => due(c, before).rows.slice(0, k || 3);
setInterval(() => { try{ if(!$g('vtHost') || $g('vtHost').closest('[hidden]')) return; const S = C.seq(), n = Object.values(S).reduce((a,b) => a + (b||[]).length, 0); if(n !== lastCount){ lastCount = n; render(); } }catch(e){} }, 3000);
})();
