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
function due(c){
  build(); const q = seqOf(c), last = {}, cnt = {};
  q.forEach((x, i) => { const v = vtb(x.n); last[v] = i; cnt[v] = (cnt[v]||0) + 1; });
  const rows = PATS.map(v => ({v, out: last[v] === undefined ? q.length : q.length - 1 - last[v], seen: last[v] !== undefined ? q[last[v]] : null, gap: cnt[v] ? Math.round(q.length / cnt[v]) : null}));
  rows.sort((a,b) => b.out - a.out || (a.v < b.v ? -1 : 1));
  return {q, rows};
}
const esc = s => String(s).replace(/[&<>"]/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[ch]);
const sumOf = n => n.split('').reduce((a, d) => a + +d, 0), odds = n => n.split('').filter(d => +d % 2).length, highs = n => n.split('').filter(d => +d >= 5).length;
const maxRep = n => Math.max(...Object.values(n.split('').reduce((o, d) => (o[d] = (o[d]||0) + 1, o), {})));
let ST = { code:'' };
function mount(){
  const host = $g('vt5Host'); if(!host || $g('vt5Out')) return !!host;
  host.innerHTML = '<div class="ctl"><label>State <select id="vt5State"></select></label></div><div id="vt5Out"></div>'+
    '<div class="sub-h">Any VTrac code &rarr; its 32 numbers, filtered</div>'+
    '<div class="ctl"><label>Code v<input class="big" id="vt5Code" maxlength="5" inputmode="numeric" placeholder="43315" style="width:110px"></label>'+
    '<label>Sum <input id="vt5SumLo" inputmode="numeric" placeholder="0" style="width:52px"> to <input id="vt5SumHi" inputmode="numeric" placeholder="45" style="width:52px"></label>'+
    '<label>Odd digits <select id="vt5Odd"><option value="">any</option><option value="23" selected>2 or 3</option><option value="1234">1 to 4</option></select></label>'+
    '<label>High digits (5&ndash;9) <select id="vt5High"><option value="">any</option><option value="23">2 or 3</option><option value="1234">1 to 4</option></select></label>'+
    '<label>Structure <select id="vt5Rep"><option value="">any</option><option value="2" selected>no triples or more</option><option value="1">all different digits</option></select></label></div>'+
    '<div id="vt5List"></div>';
  $g('vt5State').onchange = () => { ST.code = ''; render(); };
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
    renderList(); return; }
  const D = due(st), top = D.rows.slice(0, 3), last5 = D.q.slice(-6).reverse();
  if(!ST.code && last5[0]){ ST.code = vtc(last5[0].n); $g('vt5Code').value = ST.code; }
  let h = '<div class="note" style="margin:0 0 6px">'+esc(C.name(st))+'&rsquo;s last draws as VTrac: '+last5.map(x => '<span class="chip" data-vt5="'+vtc(x.n)+'" style="cursor:pointer" title="show its 32 numbers below">'+x.n+'<small>v'+vtc(x.n)+'</small></span>').join(' ')+'</div>';
  h += '<div class="sub-h">3 longest-out patterns, any order</div><div class="grid">'+top.map((r, i) => { const boxes = [...MAP[r.v]];
    return '<div class="card"><h3><span>#'+(i+1)+' v'+r.v+'</span><span style="font-family:var(--body);font-size:12px;color:var(--muted)">'+kind(r.v)+'</span></h3>'+
      '<div class="from">out <b>'+r.out+'</b> draws (usual ~'+(r.gap || '&mdash;')+')'+(r.seen ? ' &middot; last '+r.seen.n+' on '+r.seen.d.slice(5) : ' &middot; never here')+' &middot; '+boxes.length+' boxes</div>'+
      '<div class="chips">'+boxes.slice(0, 32).map(b => '<span class="chip" data-look="'+b+'">'+b+'</span>').join('')+(boxes.length > 32 ? ' &hellip;' : '')+'</div></div>'; }).join('')+'</div>';
  h += '<details style="margin-top:10px"><summary style="cursor:pointer" class="sub-h">All 126 patterns in '+esc(C.name(st))+' &mdash; by type, longest out first</summary>'+
    KINDS.map(([k, t]) => { const R = D.rows.filter(r => kind(r.v) === k);
      return '<div class="sub-h">'+t+' &middot; '+R.length+'</div><div class="tw"><table class="t"><thead><tr><th>VTrac</th><th>Out</th><th>Usual wait</th><th>Last</th><th>Its numbers (any order)</th></tr></thead><tbody>'+
        R.map(r => '<tr'+(top.includes(r) ? ' class="top"' : '')+'><td class="n">v'+r.v+'</td><td class="num">'+r.out+'</td><td class="num">~'+(r.gap || '&mdash;')+'</td><td>'+(r.seen ? r.seen.n+' '+r.seen.d.slice(5) : '&mdash;')+'</td><td>'+[...MAP[r.v]].map(b => '<span class="vtn5" data-look="'+b+'">'+b+'</span>').join(' ')+'</td></tr>').join('')+'</tbody></table></div>'; }).join('')+'</details>';
  h += '<div class="note"><b>Tested</b> on 18,524 Pick 5 draws (10 states, Aug 2021 &ndash; Nov 2026): the 3 longest-out patterns came <b>1.02&times;</b> as often as chance, and 39 of 48 shuffled draw orders did as well &mdash; not an edge. With 3,125 straight codes and about 1,850 draws per state, most exact codes have never come in a state, so &ldquo;longest out&rdquo; can&rsquo;t be ranked for straights. This card is a tracker: it does not vote on Today&rsquo;s board.</div>';
  out.innerHTML = h;
  out.querySelectorAll('[data-vt5]').forEach(el => el.onclick = () => { $g('vt5Code').value = ST.code = el.dataset.vt5; renderList(); });
  renderList();
}
const css = document.createElement('style'); css.textContent = '.vtn5{font-family:var(--mono);cursor:pointer;white-space:nowrap;line-height:1.7;font-size:13px}.vtn5:hover{text-decoration:underline}'; document.head.appendChild(css);
window.renderVTrac5 = render;
let lastN = -1;
function tick(){ const p = $g('pVT5'); if(!p || !p.open || (p.closest('details:not([open])') && p.closest('details:not([open])') !== p)) return; try{ const S = C.seq(), n = Object.values(S).reduce((a,b) => a + (b||[]).length, 0); if(n !== lastN){ lastN = n; render(); } }catch(e){} }
document.addEventListener('toggle', e => { if(e.target && (e.target.id === 'pVT5' || e.target.id === 'moreDrawer')) tick(); }, true);
setInterval(tick, 3000);
})();
