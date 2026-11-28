/* asof-1.js — "Pick a day & draw" for the Grid Rundown (Marcus, Nov 28 2026). Pick 3, Pick 4 and Pick 5 pages.
   Pick a date and a draw (Morning / Midday / Evening / Night, or the whole day) and every system on the grid
   (Master Grid, This week, Still due, GA Rundown; Grid 5 on Pick 5) is rebuilt exactly as it stood right after that draw:
   it only sees draws up to that draw. Then every number on the screen is marked with what came AFTER it
   (red = came in the picked state, purple = came in another state, within 7 days), and the bar shows what
   every state drew at that draw and the picked state's next draws.
   Draw names come from each state's own schedule in the feed: two daytime draws = Morning + Midday, one = Midday;
   two evening draws = Evening + Night, one = Evening (Texas Morning/Day/Evening/Night, Georgia Midday/Evening/Night,
   Tennessee Morning/Midday/Evening). It changes no system's rules; it only changes which draws they can see. */
(function(){
'use strict';
const $ = id => document.getElementById(id);
const P5 = !!$('g5Out') || !!$('pG5');
const CFGS = () => [window.GRID_CFG, window.GA_CFG].filter((c, i, a) => c && a.indexOf(c) === i);
const box = n => String(n).split('').sort().join('');
const RANK = {Morning:1, Midday:2, Evening:3, Night:4};
const NAMES = ['Morning', 'Midday', 'Evening', 'Night'];
const ABBR = {Morning:'morn', Midday:'mid', Evening:'eve', Night:'night'};
const AO = { day:'', draw:'all' };          // day '' = live
const add = (iso, k) => { const t = new Date(iso + 'T12:00:00'); t.setDate(t.getDate() + k); return t.toISOString().slice(0, 10); };
const todayCT = () => new Date().toLocaleDateString('en-CA', {timeZone:'America/Chicago'});

/* ---- the full, uncut draws ---- */
let ORIG = null;                             // P3/P4: original GRID_CFG.seq
function full(){
  if(P5) return (typeof SEQ !== 'undefined') ? SEQ : {};
  try{ return ORIG ? ORIG() : {}; }catch(e){ return {}; }
}
const ord = (a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : (a.s === b.s ? 0 : a.s === 'm' ? -1 : 1);
function sorted(c, S){ return (S[c] || []).slice().sort(ord); }   // stable: same-slot draws keep feed order

/* ---- draw names per state (Morning / Midday / Evening / Night) ---- */
const USUAL = new Map();
function usual(c, S){
  const q = S[c] || [], key = c + '|' + q.length; if(USUAL.has(key)) return USUAL.get(key);
  const per = {}; for(const x of q.slice(-400)){ const p = per[x.d] = per[x.d] || {m:0, e:0}; p[x.s === 'm' ? 'm' : 'e']++; }
  const cm = {}, ce = {}; for(const p of Object.values(per)){ cm[p.m] = (cm[p.m]||0) + 1; ce[p.e] = (ce[p.e]||0) + 1; }
  const mode = o => +Object.keys(o).sort((a, b) => o[b] - o[a] || b - a)[0] || 0;
  const u = {m:mode(cm), e:mode(ce)}; USUAL.set(key, u); return u;
}
/* a state's draws on one day, in order, each with its name */
function dayDraws(c, D, S){
  const u = usual(c, S), q = sorted(c, S).filter(x => x.d === D); let im = 0, ie = 0;
  return q.map(x => { let name;
    if(x.s === 'm'){ name = u.m >= 2 ? (im === 0 ? 'Morning' : 'Midday') : 'Midday'; im++; }
    else { name = u.e >= 2 ? (ie === 0 ? 'Evening' : 'Night') : 'Evening'; ie++; }
    return {x, name, r:RANK[name]}; });
}
const nameOf = (c, x, S) => { const d = dayDraws(c, x.d, S).find(o => o.x === x || (o.x.n === x.n && o.x.s === x.s)); return d ? d.name : (x.s === 'm' ? 'Midday' : 'Evening'); };

/* ---- the cut: everything before the picked draw, plus it ---- */
const rankCut = () => AO.draw === 'all' ? 9 : RANK[AO.draw];
function cutOf(S){
  const out = {}; const D = AO.day, R = rankCut();
  for(const c in S){ const before = (S[c] || []).filter(x => x.d < D);
    const same = dayDraws(c, D, S).filter(o => o.r <= R).map(o => o.x);
    if(before.length || same.length) out[c] = before.concat(same).sort(ord); }
  return out;
}
let CUT = {src:null, key:'', val:null};
function cutSeq(){
  const S = full(), key = AO.day + '|' + AO.draw;
  if(CUT.src !== S || CUT.key !== key){ CUT = {src:S, key, val:cutOf(S)}; }
  return CUT.val;
}

/* ---- hook the pages ---- */
function hookCfg(){
  for(const C of CFGS()){ if(C.__ao) continue; C.__ao = true;
    const s0 = C.seq, t0 = C.today;
    if(!ORIG) ORIG = () => s0.call(C);
    C.seq = function(){ return AO.day ? cutSeq() : s0.call(C); };
    C.today = function(){ return AO.day ? AO.day : (t0 ? t0.call(C) : todayCT()); };
  }
}
function hookP5(){
  if(!P5 || window.__aoP5) return; window.__aoP5 = true;
  if(typeof renderG5 === 'function'){ const g0 = renderG5;
    renderG5 = function(){ if(!AO.day) return g0.apply(this, arguments);
      const keepS = SEQ, keepD = (typeof CUR_DAY !== 'undefined') ? CUR_DAY : null;
      try{ SEQ = cutSeq(); if(keepD !== null) CUR_DAY = AO.day; return g0.apply(this, arguments); }
      finally{ SEQ = keepS; if(keepD !== null) CUR_DAY = keepD; } };
  }
}

/* ---- the bar ---- */
function hostEl(){ return $('gridHost') || $('g5Out'); }
function stateNow(){ return ($('grState') && $('grState').value) || ($('g5State') && $('g5State').value) || ($('gaState') && $('gaState').value) || ''; }
const NM = c => { const C = window.GRID_CFG || window.GA_CFG; try{ return C && C.name ? C.name(c) : (typeof nm === 'function' ? nm(c) : c.toUpperCase()); }catch(e){ return c.toUpperCase(); } };
function mount(){
  if($('aoBar')) return true; const h = hostEl(); if(!h) return false;
  const bar = document.createElement('div'); bar.id = 'aoBar';
  bar.innerHTML = '<div class="aoh">Pick a day &amp; draw <span>go back and see what each system called &mdash; and what came after</span></div>'+
    '<div class="aoc"><label>Date <input type="date" id="aoDay"></label>'+
    '<label>Draw <select id="aoDraw"><option value="all">whole day (after the last draw)</option>'+NAMES.map(n => '<option value="'+n+'">'+n+'</option>').join('')+'</select></label>'+
    '<button type="button" class="ghost" id="aoPrev">&larr; Earlier draw</button><button type="button" class="ghost" id="aoNext">Later draw &rarr;</button>'+
    '<button type="button" class="ghost" id="aoLive">Back to live</button></div>'+
    '<div id="aoInfo"></div>';
  h.parentNode.insertBefore(bar, h);
  $('aoDay').onchange = () => { AO.day = $('aoDay').value || ''; apply(); };
  $('aoDraw').onchange = () => { AO.draw = $('aoDraw').value; if(!AO.day){ AO.day = todayCT(); $('aoDay').value = AO.day; } apply(); };
  $('aoLive').onclick = () => { AO.day = ''; AO.draw = 'all'; $('aoDay').value = ''; $('aoDraw').value = 'all'; apply(); };
  $('aoPrev').onclick = () => step(-1); $('aoNext').onclick = () => step(1);
  return true;
}
/* step through the picked state's own draws (or the four draw times when no state is picked) */
function step(k){
  const S = full(), st = stateNow();
  if(!AO.day){ AO.day = todayCT(); AO.draw = 'all'; }
  if(st){ const q = sorted(st, S); let i;
    const cur = q.filter(x => x.d < AO.day || (x.d === AO.day && RANK[nameOf(st, x, S)] <= rankCut()));
    i = cur.length - 1 + k; if(k < 0 && i < 0) i = 0; if(i >= q.length) i = q.length - 1; if(i < 0) return;
    const x = q[i]; AO.day = x.d; AO.draw = nameOf(st, x, S);
  } else { let r = (AO.draw === 'all' ? 5 : RANK[AO.draw]) + k;
    if(r < 1){ AO.day = add(AO.day, -1); r = 4; } if(r > 4){ AO.day = add(AO.day, 1); r = 1; }
    AO.draw = NAMES[r-1]; }
  $('aoDay').value = AO.day; $('aoDraw').value = AO.draw; apply();
}
function rerender(){
  if(P5){ try{ renderG5(); }catch(e){} }
  for(const id of ['grState', 'gaState']){ const el = $(id); if(el){ try{ if(el.onchange) el.onchange(); else el.dispatchEvent(new Event('change')); }catch(e){} } }
  const gd = $('gaDate'); if(gd){ gd.value = AO.day || todayCT(); try{ gd.onchange && gd.onchange(); }catch(e){} }
  if(typeof window.renderGA === 'function'){ try{ window.renderGA(); }catch(e){} }
}
function apply(){ CUT = {src:null, key:'', val:null}; rerender(); info(); mark(); }

/* ---- what came after, and what every state drew ---- */
function afterList(S){            // every draw after the cut, within 7 days, all states
  const D = AO.day, R = rankCut(), end = add(D, 7), out = [];
  for(const c in S){ for(const o of dayDraws(c, D, S)) if(o.r > R) out.push({c, x:o.x, name:o.name});
    for(const x of S[c] || []) if(x.d > D && x.d <= end) out.push({c, x, name:null}); }
  return out;
}
function info(){
  const el = $('aoInfo'); if(!el) return;
  if(!AO.day){ el.innerHTML = '<div class="aonote">Live &mdash; showing the latest draws. Pick a date (and a draw) to go back.</div>'; return; }
  const S = full(), st = stateNow(), D = AO.day, R = rankCut(), when = (AO.draw === 'all' ? 'the whole day' : AO.draw) + ' ' + D.slice(5).replace('-', '/');
  // what every state drew at that draw (or all day)
  const rows = [];
  for(const c of Object.keys(S).sort((a, b) => NM(a).localeCompare(NM(b)))){ const L = dayDraws(c, D, S).filter(o => AO.draw === 'all' || o.name === AO.draw);
    if(L.length) rows.push('<span class="aost'+(c === st ? ' me' : '')+'"><b>'+NM(c)+'</b> '+L.map(o => '<i>'+o.x.n+'</i>'+(AO.draw === 'all' || L.length > 1 ? '<small>'+ABBR[o.name]+'</small>' : '')).join(' ')+'</span>'); }
  let h = '<div class="aonote"><b>Showing every system as it stood right after '+when+'.</b> The systems only see draws up to that point. On the numbers below: <span class="aoH">red</span> = came in '+(st ? NM(st) : 'the picked state')+' afterwards, <span class="aoE">purple</span> = came in another state afterwards (within 7 days).</div>';
  h += '<div class="aosub">What every state drew &mdash; '+when+' ('+rows.length+' states)</div><div class="aodrew">'+(rows.join('') || '<span class="aonote">No draws on file for that time.</span>')+'</div>';
  if(st){ const q = sorted(st, S), next = q.filter(x => x.d > D || (x.d === D && RANK[nameOf(st, x, S)] > R)).slice(0, 9);
    const seen = shownBoxes();
    h += '<div class="aosub">What came next in '+NM(st)+'</div><div class="aodrew">'+(next.length ? next.map(x => { const on = seen.get(box(x.n));
      return '<span class="aost'+(on ? ' hit' : '')+'"><i>'+x.n+'</i><small>'+x.d.slice(5).replace('-', '/')+' '+ABBR[nameOf(st, x, S)]+'</small>'+(on ? '<b class="aook">on the grid: '+[...on].join(', ')+'</b>' : '')+'</span>'; }).join('') : '<span class="aonote">Nothing after this draw yet.</span>')+'</div>';
  }
  el.innerHTML = h;
}
/* numbers on screen, by box -> which section shows them */
function sections(){ return [['gridHost', 'Master Grid'], ['gaHost', 'GA Rundown'], ['g5Out', 'Grid 5']].map(([id, n]) => [$(id), n]).filter(a => a[0]); }
function shownBoxes(){
  const M = new Map();
  for(const [el, name] of sections()) el.querySelectorAll('[data-n],[data-look]').forEach(e => { const n = e.dataset.n || e.dataset.look; if(!n || !/^\d+$/.test(n)) return; const b = box(n); if(!M.has(b)) M.set(b, new Set()); M.get(b).add(name); });
  return M;
}
let MARKING = false;
function mark(){
  if(MARKING) return; MARKING = true;
  try{
    const S = AO.day ? full() : null, st = stateNow(), A = S ? afterList(S) : [], idx = new Map();
    for(const a of A){ const b = box(a.x.n); if(!idx.has(b)) idx.set(b, []); idx.get(b).push(a); }
    if(S){ const g = $('gridHost'); if(g) g.querySelectorAll('.grst').forEach(e => { const h0 = e.innerHTML, h1 = h0.replace(/ &middot; not here yet| &middot; not elsewhere yet|· not here yet|· not elsewhere yet/g, ''); if(h1 !== h0) e.innerHTML = h1; }); }
    for(const [el] of sections()) el.querySelectorAll('[data-n],[data-look]').forEach(e => {
      const n = e.dataset.n || e.dataset.look; if(!n || !/^\d+$/.test(n)) return;
      const old = e.querySelector(':scope > .aotag'); if(old) old.remove(); e.classList.remove('aoHit', 'aoEl');
      if(!S) return;
      const L = idx.get(box(n)); if(!L) return;
      const here = L.filter(a => a.c === st), fmt = a => (a.c === st ? '' : NM(a.c) + ' ') + a.x.n + ' ' + a.x.d.slice(5).replace('-', '/') + ' ' + ABBR[a.name || nameOf(a.c, a.x, S)];
      e.classList.add(here.length ? 'aoHit' : 'aoEl');
      const t = document.createElement('span'); t.className = 'aotag'; t.textContent = (here.length ? '✕ ' + fmt(here[0]) : '✕ ' + fmt(L[0])) + (L.length > 1 ? ' +' + (L.length - 1) : '');
      t.title = L.map(fmt).join(' · '); e.appendChild(t);
    });
  } finally { MARKING = false; }
}
let st0 = '';
const ours = m => [...m.addedNodes, ...m.removedNodes].every(n => n.nodeType === 1 && n.classList && n.classList.contains('aotag'));
/* re-mark whenever a section redraws */
let pend = null;
function watch(){
  if(window.__aoObs) return; const hosts = sections().map(a => a[0]); if(!hosts.length) return;
  window.__aoObs = new MutationObserver(ms => { if(MARKING || ms.every(ours)) return; clearTimeout(pend); pend = setTimeout(() => { mark(); if(AO.day){ const s = stateNow(); if(s !== st0){ st0 = s; info(); } } }, 60); });
  hosts.forEach(h => window.__aoObs.observe(h, {childList:true, subtree:true}));
  ['grState', 'g5State', 'gaState'].forEach(id => { const el = $(id); if(el) el.addEventListener('change', () => setTimeout(() => { if(AO.day) info(); }, 80)); });
}
const css = document.createElement('style');
css.textContent = '#aoBar{border:2px solid #2F6FD6;border-radius:8px;padding:8px 10px;margin:0 0 12px;background:rgba(47,111,214,.05)}'+
  '#aoBar .aoh{font-family:Oswald,"Chakra Petch",sans-serif;text-transform:uppercase;letter-spacing:.08em;font-size:13px;color:#1F4FA8;margin-bottom:6px}#aoBar .aoh span{text-transform:none;letter-spacing:0;font-family:inherit;font-size:12px;color:#666;margin-left:6px}'+
  '#aoBar .aoc{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;font-size:13px}#aoBar .aoc label{display:flex;gap:6px;align-items:center}#aoBar .aoc input,#aoBar .aoc select{font-size:14px}'+
  '#aoBar .aonote{font-size:12.5px;color:#555;margin-top:6px;line-height:1.5}#aoBar .aosub{font-family:Oswald,"Chakra Petch",sans-serif;text-transform:uppercase;letter-spacing:.08em;font-size:11px;color:#666;margin:8px 0 4px}'+
  '#aoBar .aodrew{display:flex;flex-wrap:wrap;gap:5px}#aoBar .aost{font-size:12px;border:1px solid rgba(0,0,0,.14);border-radius:5px;padding:2px 6px;background:#fff;color:#222}#aoBar .aost.me{border-color:#2F6FD6;background:rgba(47,111,214,.12)}'+
  '#aoBar .aost i{font-style:normal;font-family:"Roboto Mono","IBM Plex Mono",monospace;font-size:14px;letter-spacing:.06em;margin-left:3px}#aoBar .aost small{font-size:10px;color:#777;margin-left:2px}'+
  '#aoBar .aost.hit{border-color:#C0392B;background:rgba(192,57,43,.08)}#aoBar .aook{display:block;font-size:10px;color:#C0392B}'+
  '.aoH{color:#C0392B;font-weight:700}.aoE{color:#7A3E9D;font-weight:700}'+
  '.aoHit{outline:2px solid #C0392B!important;outline-offset:1px;background:rgba(192,57,43,.10)!important}.aoEl{outline:2px solid #7A3E9D!important;outline-offset:1px}'+
  '.aotag{display:block;font-family:Inter,"IBM Plex Sans",sans-serif;font-size:10px;font-weight:700;letter-spacing:0;color:#C0392B;white-space:nowrap}.aoEl .aotag{color:#7A3E9D}';
document.head.appendChild(css);
window.AO_STATE = AO; window.aoDayDraws = (c, D) => dayDraws(c, D, full()); window.aoApply = apply;
let tries = 0;
(function boot(){ hookCfg(); hookP5(); if(mount()){ watch(); info(); return; } if(++tries < 60) setTimeout(boot, 500); })();
})();
