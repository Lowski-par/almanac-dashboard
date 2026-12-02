/* ===== Hot VTrac numbers (Pick 3 / Pick 4) — Marcus, Nov 30 2026 =====
   Takes the picked state's longest-out VTrac patterns and shows which of their numbers the page's OTHER systems are also
   calling today (the same votes as Today's board / Consensus; VTrac's own vote is left out), ranked by how many agree.
   A 30-day look-back plays them at $0.50 a box: every VTrac number vs only the ones other systems back.
   Changes no system's rules. Narrowing cuts the cost; it has not been shown to raise the hit rate. */
(function(){
const C = window.CONS_CFG, G = window.GRID_CFG; if(!C || !G) return;
const N = C.N, $g = id => document.getElementById(id), srt = n => String(n).split('').sort().join('');
const dueFn = () => window.vtracDue4 || window.vtracDue;
const fact = n => n <= 1 ? 1 : n * fact(n-1);
const ways = b => { const c = {}; for(const ch of b) c[ch] = (c[ch]||0) + 1; return fact(b.length) / Object.values(c).reduce((a,v) => a * fact(v), 1); };
const PAY = N === 3 ? {6:80, 3:160, 1:500} : {24:200, 12:400, 6:800, 4:1200, 1:5000};   // typical box payout per $1 (a triple / quad pays as a straight)
const add = (d, k) => { const t = new Date(d+'T12:00:00Z'); t.setUTCDate(t.getUTCDate()+k); return t.toISOString().slice(0,10); };
function playDay(){ const S = C.seq(); let last = ''; for(const c in S) for(const x of S[c]) if(x.d > last) last = x.d; const t = C.today(); return t > last ? t : last; }
/* copy buttons (Dec 1 2026): any element with data-copy puts that text on the clipboard */
if(!window.__vtCopy){ window.__vtCopy = true; document.addEventListener('click', ev => { const b = ev.target.closest && ev.target.closest('[data-copy]'); if(!b) return;
  const txt = b.dataset.copy, done = ok => { const o = b.dataset.lab || (b.dataset.lab = b.textContent); b.textContent = ok ? 'Copied ✓' : 'Could not copy'; setTimeout(() => b.textContent = o, 1600); };
  const old = () => { try{ const t = document.createElement('textarea'); t.value = txt; t.style.cssText = 'position:fixed;left:-999px;top:0'; document.body.appendChild(t); t.select(); const ok = document.execCommand('copy'); t.remove(); done(ok); }catch(e){ done(false); } };
  if(navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(() => done(true), old); else old(); }); }
function mount(){
  if($g('vtHot')) return true; const o = $g('vtOut'); if(!o || !window.consTally || !dueFn()) return false;
  const d = document.createElement('div'); d.id = 'vtHot'; d.style.marginTop = '14px';
  d.innerHTML = '<div class="grh" style="font-family:Oswald,sans-serif;text-transform:uppercase;letter-spacing:.09em;font-size:12px;margin-bottom:4px">Hot VTrac numbers &mdash; called by the other systems too</div>'+
    '<div class="controls" style="margin:0 0 8px"><label>Use the <select id="vtHotN"><option value="3" selected>3</option><option value="5">5</option><option value="10">10</option></select> longest-out patterns</label></div><div id="vtHotOut"></div><div id="vtHotMonth"></div>';
  o.parentNode.insertBefore(d, o.nextSibling);
  $g('vtHotN').onchange = render; const s = $g('vtState'); if(s) s.addEventListener('change', () => setTimeout(render, 0));
  return true;
}
function rowsFor(st, D, past, n){
  const pats = dueFn()(st, past ? D : undefined, n) || [], T = window.consTally(D, st, past), M = new Map(T.rows.map(r => [r.b, r.ks.filter(k => k !== 'T')]));
  const out = []; for(const p of pats) for(const b of p.nums){ const ks = M.get(b) || []; out.push({b, v:p.v, out:p.out, ks, n:ks.length}); }
  return {rows: out.sort((a, b) => b.n - a.n || b.out - a.out || (a.b < b.b ? -1 : 1)), sys:T.sys};
}
function render(){
  if(!mount()) return; const st = ($g('vtState') || {}).value, out = $g('vtHotOut'), n = +$g('vtHotN').value || 3; $g('vtHotMonth').innerHTML = '';
  if(!st){ out.innerHTML = '<div class="note">Pick a state above: the grid and GA Rundown votes need one.</div>'; return; }
  let R; try{ R = rowsFor(st, playDay(), false, n); }catch(e){ console.error(e); out.innerHTML = '<div class="note">Could not build the list.</div>'; return; }
  const hot = R.rows.filter(r => r.n >= 1), name = k => (R.sys.find(s => s.k === k) || {}).name || k;
  out.innerHTML = '<div class="note" style="margin:0 0 6px"><b>'+hot.length+'</b> of '+R.rows.length+' VTrac numbers in '+C.name(st)+' are on at least one other system today.</div>'+
    '<div style="display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px">'+(hot.length ? '<button type="button" class="ghost" data-copy="'+hot.map(r => r.b).join(' ')+'">Copy these '+hot.length+' numbers</button>' : '')+'<button type="button" class="ghost" data-copy="'+R.rows.map(r => r.b).join(' ')+'">Copy all '+R.rows.length+' VTrac numbers</button></div>'+
    (hot.length ? '<div style="overflow-x:auto"><table class="tbl" style="font-size:13px"><tr><th>Number</th><th>VTrac</th><th>Systems</th><th>Which</th></tr>'+
      hot.map(r => '<tr'+(r.n >= 3 ? ' style="background:rgba(192,57,43,.08)"' : r.n === 2 ? ' style="background:rgba(224,123,0,.07)"' : '')+'><td><b data-n="'+r.b+'" style="font-family:\'Roboto Mono\',monospace;font-size:16px;letter-spacing:.08em;cursor:pointer">'+r.b+'</b></td><td>v'+r.v+' <small>out '+r.out+'</small></td><td>'+r.n+'</td><td>'+
        r.ks.map(k => '<i class="csb">'+k+'</i>').join('')+' <small>'+r.ks.map(name).join(', ')+'</small></td></tr>').join('')+'</table></div>' : '')+
    '<div style="margin-top:8px"><button type="button" class="ghost" id="vtHotBtn">Check the last 30 days in '+C.name(st)+' at $0.50 a number</button></div>'+
    '<div class="note">Same letters as Today&rsquo;s board (Consensus). This only narrows the VTrac list &mdash; it does not change the odds.</div>';
  out.querySelectorAll('[data-n]').forEach(el => el.onclick = () => { try{ C.look(el.dataset.n); }catch(e){} });
  $g('vtHotBtn').onclick = () => month(st, n);
}
function month(st, n){
  const el = $g('vtHotMonth'), D0 = playDay(), q = (C.seq()[st] || []), T = [0,1,2,3].map(() => ({plays:0, spent:0, won:0, hits:[]})); let k = 30;
  const step = () => {
    if(k < 1){
      el.innerHTML = '<div class="note" style="margin-top:8px">Last 30 days in '+C.name(st)+', '+n+' longest-out patterns. Each day&rsquo;s list was built only from earlier draws and played as $0.50 boxes on every draw that day.'+(N === 3 ? ' Systems that can only be read for today (books, mirror rundown, brings/follows) are not in the look-back.' : '')+'</div>'+
        '<div style="overflow-x:auto"><table class="tbl" style="font-size:13px"><tr><th>Play</th><th>Tickets</th><th>Spent</th><th>Hits</th><th>Won (about)</th></tr>'+
        ['Every VTrac number','Only those on 1+ other system','Only those on 2+ other systems','Only those on 3+ other systems'].map((lab, m) => { const t = T[m];
          return '<tr><td>'+lab+'</td><td>'+t.plays.toLocaleString()+'</td><td>$'+t.spent.toLocaleString()+'</td><td>'+(t.hits.length ? '<b>'+t.hits.length+'</b>: '+t.hits.slice(0, 10).join(', ')+(t.hits.length > 10 ? ' &hellip;' : '') : '0')+'</td><td>$'+Math.round(t.won).toLocaleString()+'</td></tr>'; }).join('')+'</table></div>'+
        '<div class="note">Payouts use typical box prizes per $1 ('+(N === 3 ? '6-way $80, 3-way $160, triple $500' : '24-way $200, 12-way $400, 6-way $800, 4-way $1,200, quad $5,000')+'); they vary by state. One month in one state is a small sample.</div>';
      return; }
    const D = add(D0, -k); el.innerHTML = '<div class="note">Checking '+D.slice(5)+'&hellip;</div>';
    try{ const mine = q.filter(x => x.d === D); if(mine.length){ const R = rowsFor(st, D, true, n).rows;
      for(let m = 0; m < 4; m++){ const play = R.filter(r => r.n >= m), set = new Set(play.map(r => r.b)), t = T[m]; t.plays += play.length * mine.length; t.spent += 0.5 * play.length * mine.length;
        for(const x of mine) if(set.has(srt(x.n))){ t.hits.push(x.n+' '+D.slice(5)); t.won += 0.5 * (PAY[ways(srt(x.n))] || 0); } } } }catch(e){ console.error(e); }
    k--; setTimeout(step, 0); };
  setTimeout(step, 0);
}
window.renderVtHot = render;
let tries = 0; (function boot(){ if(mount()){ render(); return; } if(++tries < 80) setTimeout(boot, 500); })();
})();
