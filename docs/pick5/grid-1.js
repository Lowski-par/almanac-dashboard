/* grid-1.js — Grid 5: the Pick 5 grid rundown (Marcus, Nov 26 2026).
   Method B (single seed): the seed goes down the diagonal; each ring counts +1 counter-clockwise (or clockwise) from its
   bottom-right diagonal cell, skipping the diagonal. Checked against his sheet (LA 55453, Nov 16) and the app grid (mirror 62617).
   Method A: the state's last 5 draws as rows, newest on top.
   Master Grid System (Marcus, Nov 26): two grids only, Base and Mirror (0↔5 1↔6 2↔7 3↔8 4↔9).
   Lines (Marcus, Nov 26: clean, definable lines only until exact cell paths are defined): 5 rows, 5 columns, the diagonal, the anti-diagonal.
   Ranking, strict order: 1 the Mirror grid's two diagonals, 2 numbers on both Base and Mirror (any order), 3 the other Mirror lines, 4 Base-only lines.
   Inside each tier the state filters boost: hot digits, overdue spots, date digit or its mirror, strong recent pairs.
   Uses SEQ, CODES, DATES, srt, ways, addInc, esc, nm, fmtShort, fmtD, slotName, store, $ (app-1.js), syPlayDay, syLastDraw,
   syStates, syCame, syCopy, syShift, syDsum, syRoot, syHas, syUniq, sySubs (sys-1.js). */
'use strict';
const G5_KEYS = {'12345':'+1 2 3 4 5 (classic)', '11111':'+1 1 1 1 1 (simple)', '67867':'67867', '95379':'95379', '31753':'31753'};
const g5Mir = v => (v + 5) % 10, g5Flip = v => 9 - v;
function g5Spiral(seed, cw){
  const G = [...Array(5)].map(() => Array(5).fill(null));
  for(let i = 0; i < 5; i++) G[i][i] = +seed[i];
  for(const [lo, hi] of [[0, 4], [1, 3]]){
    let v = G[hi][hi], path = [];
    if(!cw){ for(let r = hi-1; r >= lo; r--) path.push([r, hi]); for(let c = hi-1; c >= lo; c--) path.push([lo, c]); for(let r = lo+1; r <= hi; r++) path.push([r, lo]); for(let c = lo+1; c < hi; c++) path.push([hi, c]); }
    else { for(let c = hi-1; c >= lo; c--) path.push([hi, c]); for(let r = hi-1; r >= lo; r--) path.push([r, lo]); for(let c = lo+1; c <= hi; c++) path.push([lo, c]); for(let r = lo+1; r < hi; r++) path.push([r, hi]); }
    for(const [r, c] of path){ if(r === c) continue; v = (v + 1) % 10; G[r][c] = v; }
  }
  return G;
}
/* Count sheet (Marcus, Dec 11 2026; his Pick 4 sheet, same rule on a 5x5 board): the draw across the top row; the left side counts
   up from the 2nd digit, then along the bottom; the right side counts down from the last digit; the middle counts up from the right
   side's row-4 value: its diagonal first, then above it, then below it. 55453 -> 55453/60342/76151/87820/90129. The main diagonal is
   the highlighted line and ranks first. */
function g5Count(seed){
  const d = String(seed).split('').map(Number), m = x => ((x % 10) + 10) % 10, a = d[1], L = d[4], G = [...Array(5)].map(() => Array(5).fill(0));
  G[0] = d.slice();
  for(let r = 1; r < 5; r++){ G[r][0] = m(a + r); G[r][4] = m(L - r); }
  for(let c = 1; c < 4; c++) G[4][c] = m(a + 4 + c);
  let v = m(L - 3); const cells = [];
  for(let i = 1; i < 4; i++) cells.push([i, i]);
  for(let i = 1; i < 4; i++) for(let j = i + 1; j < 4; j++) cells.push([i, j]);
  for(let i = 1; i < 4; i++) for(let j = 1; j < i; j++) cells.push([i, j]);
  for(const [i, j] of cells){ G[i][j] = v; v = m(v + 1); }
  return G;
}
const g5Rows = draws => draws.map(n => n.split('').map(Number));
const g5Map = (G, f) => G.map(r => r.map(f));
function g5Lines(G){
  const s = a => a.join(''), out = [];
  for(let i = 0; i < 5; i++) out.push(['row ' + (i+1), s(G[i])]);
  for(let i = 0; i < 5; i++) out.push(['column ' + (i+1), s(G.map(r => r[i]))]);
  out.push(['diagonal', s(G.map((r, i) => r[i]))]);
  out.push(['anti-diagonal', s(G.map((r, i) => r[4-i]))]);
  return out;
}
function g5Grids(method, seed, last5){
  const base = method === 'A' ? g5Rows(last5) : method === 'C' ? g5Count(seed) : g5Spiral(seed, method === 'Bcw');
  return {Base:base, Mirror:g5Map(base, g5Mir)};
}
function g5Rundown(seed, key){ const out = [seed]; let cur = seed; for(let k = 1; k <= 9; k++){ cur = addInc(cur, key, 1); out.push(cur); } return out; }

/* state stats as of a point in a state's draw list (idx = index of the seed draw) */
function g5Stats(sq, idx, playDay){
  const lastN = sq.slice(Math.max(0, idx - 29), idx + 1), cnt = Array(10).fill(0), roots = Array(10).fill(0);
  for(const x of lastN){ for(const d of x.n) cnt[+d]++; roots[syRoot(syDsum(x.n)) || 0]++; }
  const hot = [...Array(10).keys()].sort((a, b) => cnt[b] - cnt[a] || a - b).slice(0, 3);
  const hotRoot = [...Array(10).keys()].sort((a, b) => roots[b] - roots[a] || a - b)[0];
  const over = [];                           // per position: the digit gone longest in that position (the orange dot)
  for(let p = 0; p < 5; p++){ const seen = new Set(); let last = null;
    for(let j = idx; j >= 0 && seen.size < 10; j--){ const d = +sq[j].n[p]; if(!seen.has(d)){ seen.add(d); last = d; } }
    if(seen.size < 10){ for(let d = 0; d < 10; d++) if(!seen.has(d)){ last = d; break; } }
    over.push(last); }
  const pc = {}; for(const x of sq.slice(Math.max(0, idx - 29), idx + 1)) for(const p of sySubs(x.n, 2)) pc[p] = (pc[p] || 0) + 1;
  const pairs = Object.keys(pc).sort((a, b) => pc[b] - pc[a] || a.localeCompare(b)).slice(0, 5);
  const L = +playDay.slice(-1), M = (L + 5) % 10;
  return {hot, hotRoot, over, pairs, L, M};
}
const G5_TIER = ['Mirror diagonal', 'On both grids', 'Mirror line', 'Base only'];
function g5Rank(G, S, ownBox, hl){   /* hl = count sheet: the two main diagonals (highlighted) rank first */
  const by = new Map();                      // box -> candidate
  for(const [gname, grid] of Object.entries(G)) for(const [lab, n] of g5Lines(grid)){
    const k = srt(n); if(k === ownBox) continue;
    let e = by.get(k); if(!e){ e = {k, n, grids:new Set(), lines:[], mdiag:false}; by.set(k, e); }
    if(gname === 'Mirror' && !e.grids.has('Mirror')) e.n = n;             // show the mirror reading
    if(hl ? lab === 'diagonal' : (gname === 'Mirror' && /diagonal/.test(lab))){ e.mdiag = true; if(gname === 'Mirror' || !e.grids.has('Mirror')) e.n = n; }
    e.grids.add(gname); e.lines.push(gname + ' ' + lab);
  }
  for(const e of by.values()){
    const n = e.n, why = [];
    e.tier = e.mdiag ? 0 : (e.grids.has('Mirror') && e.grids.has('Base')) ? 1 : e.grids.has('Mirror') ? 2 : 3;
    let b = 0;
    const hotIn = S.hot.filter(d => n.includes(String(d))); if(hotIn.length){ b += hotIn.length; why.push('hot ' + hotIn.join('')); }
    const ov = [...n].filter((d, p) => +d === S.over[p]).length; if(ov){ b += ov; why.push(ov + ' overdue spot' + (ov > 1 ? 's' : '')); }
    if(n.includes(String(S.L)) || n.includes(String(S.M))){ b += 1; why.push('date ' + S.L + '/' + S.M); }
    const hp = S.pairs.filter(p => syHas(n, p)); if(hp.length){ b += hp.length; why.push('pair ' + hp.map(p => p + 'xxx').join(' ')); }
    e.boost = b; e.score = (3 - e.tier) * 100 + b; e.why = why;
  }
  return [...by.values()].sort((a, b) => a.tier - b.tier || b.boost - a.boost || ways(b.k) - ways(a.k) || a.k.localeCompare(b.k));
}

/* ── render ── */
/* 2 date digits (Marcus, Dec 11 2026): month + day digits added up (12/11 -> 1+2+1+1 = 5), down to one digit; it and its mirror
   (5 / 0) are coloured green. Pink stays the date digit / mirror (1 / 6). Switch "2 date digits"; colour only, the ranking is unchanged. */
const g5TwoDig = iso => { let v = (String(iso).slice(5, 7) + String(iso).slice(8, 10)).split('').reduce((a, c) => a + +c, 0); while(v > 9) v = String(v).split('').reduce((a, c) => a + +c, 0); return v; };
const g5TwoOn = () => { try{ return localStorage.getItem('g5Two') !== '0'; }catch(e){ return true; } };
document.addEventListener('change', e => { if(e.target && e.target.id === 'g5Two'){ try{ localStorage.setItem('g5Two', e.target.checked ? '1' : '0'); }catch(err){} renderG5(); } });
function g5GridHTML(name, G, S, isSeed, GRN){
  return `<div style="min-width:0"><div class="sub-h" style="margin-top:6px">${name} grid</div><table class="g5g"><tbody>` + G.map((r, i) => '<tr>' + r.map((v, j) => {
    const cls = [isSeed && i === j ? 'dg' : '', (v === S.L || v === S.M) ? 'pk' : '', GRN && GRN.includes(v) ? 'gr' : ''].filter(Boolean).join(' ');
    return `<td class="${cls}">${v}${S.over[j] === v ? '<i title="gone longest in this position"></i>' : ''}</td>`; }).join('') + '</tr>').join('') + '</tbody></table></div>';
}
let G5_LAST = {all:[], top:[]};
function renderG5(){
  if(!$('g5Out')) return;
  if(!Object.keys(SEQ).length){ $('g5Out').innerHTML = '<div class="empty">Loading draws…</div>'; return; }
  const sel = $('g5State'); if(sel && !sel.options.length){ sel.innerHTML = syStates().map(c => `<option value="${c}">${esc(nm(c))}</option>`).join(''); const v = store('g5State'); if(v && [...sel.options].some(o => o.value === v)) sel.value = v; }
  const c = sel.value || syStates()[0], asOf = syPlayDay(), method = $('g5Method').value || 'B';
  let key = $('g5Key').value; if(key === 'custom'){ key = ($('g5Custom').value || '').replace(/\D/g, ''); if(key.length !== 5) key = '12345'; }
  $('g5CustomWrap').hidden = $('g5Key').value !== 'custom';
  const sq = (SEQ[c] || []).filter(x => x.d <= asOf), idx = sq.length - 1;
  if(idx < 0){ $('g5Out').innerHTML = '<div class="empty">No draws for this state yet.</div>'; return; }
  const typed = ($('g5Seed').value || '').replace(/\D/g, ''), seed = typed.length === 5 ? typed : sq[idx].n;
  const last5 = sq.slice(Math.max(0, idx - 4)).map(x => x.n).reverse();
  if(method === 'A' && last5.length < 5){ $('g5Out').innerHTML = '<div class="empty">This state needs 5 draws for Method A.</div>'; return; }
  const tw = $('g5Two'); if(tw && !tw.dataset.init){ tw.checked = g5TwoOn(); tw.dataset.init = '1'; }
  const GRN = (tw ? tw.checked : g5TwoOn()) ? [g5TwoDig(asOf), (g5TwoDig(asOf) + 5) % 10] : null;
  const S = g5Stats(sq, idx, asOf), G = g5Grids(method, seed, last5), ranked = g5Rank(G, S, method === 'A' ? null : srt(seed), method === 'C');
  const src = typed.length === 5 ? null : {...sq[idx], c};
  let h = `<div class="play"><b>${method === 'A' ? last5[0] : seed}</b><small>${method === 'A' ? `${esc(nm(c))}'s last 5 draws as rows, newest on top (${last5.join(' · ')}).` : method === 'C' ? (src ? `${esc(nm(c))} ${esc(slotName(c, src.s))} ${fmtD(src.d)} across the top row` : 'Your seed across the top row') + ': count sheet — left side counts up from the 2nd digit, then along the bottom; right side counts down from the last digit; the middle keeps counting. The highlighted diagonals rank first.' : (src ? `${esc(nm(c))} ${esc(slotName(c, src.s))} ${fmtD(src.d)} on the diagonal` : 'Your seed on the diagonal') + `, every ring counted +1 ${method === 'Bcw' ? 'clockwise' : 'counter-clockwise'} from its bottom-right corner.`} ${esc(nm(c))} right now: hot digits ${S.hot.join(' ')}, gone longest by position ${S.over.join(' ')}, strong pairs ${S.pairs.map(p => p + 'xxx').join(' ')}. Date digit ${S.L}, mirror ${S.M}.</small></div>`;
  // rundown
  const rd = g5Rundown(seed, key);
  h += `<div class="sub-h">Classic rundown · ${esc(G5_KEYS[key] || key)}</div><div class="chips">` + rd.map((n, i) => `<span class="chip${i ? '' : ' hot'}" data-look="${n}">${n}</span>`).join('') + '</div>';
  // grids
  /* Marcus, Dec 11 2026: the rundown laid out as a grid, between the base and mirror grids, so the team can see where the rundown
     numbers come from: its first 5 lines are the 5 rows (each line adds the key to the line above). Shown only; it does not vote in the ranking. */
  const gHTML = ([nmG, g]) => g5GridHTML(method === 'C' ? (nmG === 'Base' ? 'Diagonal board &middot; base' : 'Mirror board (+5) &middot; mirror') : nmG, g, S, method !== 'A', GRN);
  const rdGrid = rd.slice(0, 5).map(n => String(n).split('').map(Number));
  h += '<div class="g5wrap g5wrap3">' + gHTML(['Base', G.Base]) + g5GridHTML(esc(G5_KEYS[key] || ('+' + key.split('').join(' '))) + ' rundown', rdGrid, S, false, GRN) + gHTML(['Mirror', G.Mirror]) + '</div>';
  h += '<div class="legend"><span><i style="background:var(--navy)"></i>'+(method === 'C' ? 'highlighted diagonal (ranks first)' : 'seed on the diagonal')+'</span><span><i style="background:#F7C6DD"></i>date digit or its mirror</span>'+(GRN ? '<span><i style="background:#BFE8C3"></i>green = 2 date digits: '+asOf.slice(5,7)+'/'+asOf.slice(8,10)+' &rarr; '+(asOf.slice(5,7)+asOf.slice(8,10)).split('').join('+')+' = '+(()=>{ const r = (asOf.slice(5,7)+asOf.slice(8,10)).split('').reduce((x,c) => x + +c, 0); return r > 9 ? r+' &rarr; ' : ''; })()+'<b>'+GRN[0]+'</b>, mirror <b>'+GRN[1]+'</b></span>' : '')+'<span><i style="background:var(--accent);border-radius:50%"></i>dot = digit gone longest in that position</span><span>middle grid = the '+esc(G5_KEYS[key] || key)+' rundown: its first 5 lines as rows, each line adding the key to the one above (shown to explain the rundown; not counted in the ranking)</span></div>';
  // ranked
  const TOPN = +($('g5Top').value || 10), top = ranked.slice(0, TOPN);
  h += `<div class="sub-h">Strongest candidates in ${esc(nm(c))}</div><div class="tw"><table class="t" style="font-size:13px"><thead><tr><th>#</th><th>Number</th><th>Tier</th><th>Boost</th><th>Why</th><th>Since</th></tr></thead><tbody>` +
    top.map((e, i) => { const came = src ? syCame(e.k, src, c) : null;
      return `<tr${i < 3 ? ' class="top"' : ''}><td class="num">${i + 1}</td><td class="n"><span class="chip" data-look="${e.n}" style="border:0;padding:0;background:none">${e.n}</span><span class="tag">${ways(e.k)}w</span></td><td>${e.grids.has('Mirror') ? '<span class="g5m">MIRROR</span> ' : ''}${esc(method === 'C' && e.tier === 0 ? 'Highlighted diagonal' : G5_TIER[e.tier])}</td><td class="num">+${e.boost}</td><td>${esc(e.why.join(' · ') || '—')}<div style="color:var(--muted);font-size:12px">${esc(e.lines.join(', '))}</div></td><td>${came ? `<span class="mk x">✕</span> ${came.n} ${fmtShort(came.d)}` : (src ? '<span class="mk ok">✓</span> not yet' : '')}</td></tr>`; }).join('') + '</tbody></table></div>';
  h += `<div class="ctl" style="margin-top:8px"><button class="btn primary" type="button" data-g5copy="top">Copy the top ${top.length}</button><button class="btn" type="button" data-g5copy="all">Copy all ${ranked.length} unique numbers</button><span id="g5Copied" style="color:var(--good);font-size:13px" aria-live="polite"></span></div>`;
  // complete list by grid
  h += `<div class="sub-h">Every unique number (${ranked.length}) · <span class="g5m">MIRROR</span> = came from the Mirror grid</div><div class="chips">` + ranked.map(e => `<span class="chip${e.grids.has('Mirror') ? ' hot' : ''}" data-look="${e.n}">${e.n}${e.grids.has('Mirror') ? '<small>mirror</small>' : ''}</span>`).join('') + '</div>';
  h += '<details style="margin-top:10px"><summary style="cursor:pointer;font-size:13px">Every line from both grids</summary><div class="tw"><table class="t" style="font-size:13px"><thead><tr><th>Line</th>' + Object.keys(G).map(k => `<th>${k}</th>`).join('') + '</tr></thead><tbody>' +
    g5Lines(G.Base).map(([lab], i) => `<tr><td>${lab}</td>` + Object.values(G).map(g => { const n = g5Lines(g)[i][1]; return `<td class="n" style="font-size:14px"><span data-look="${n}" style="cursor:pointer">${n}</span></td>`; }).join('') + '</tr>').join('') + '</tbody></table></div></details>';
  $('g5Out').innerHTML = h; G5_LAST = {all:ranked.map(e => e.n), top:top.map(e => e.n)};
  g5Card();
}

/* ── live scorecard: every draw on file, Method B, next draw in the same state (box) ── */
const G5_LIVE = '2026-11-27', G5_REVIEW = 150;
let G5_CARD = {key:null, R:null, run:null};
function g5Card(){
  if(!$('g5Card')) return;
  const meth = $('g5Method').value === 'Bcw' ? 'Bcw' : 'B', key = meth + '|' + bfAll().length;
  if(G5_CARD.key === key && G5_CARD.R){ g5CardShow(); return; }
  if(G5_CARD.run === key) return;
  G5_CARD = {key, R:null, run:key};
  const R = {Base:[0,0,0], Mirror:[0,0,0], 'Both grids':[0,0,0], 'Top 10 ranked':[0,0,0], live:[0,0,0], liveTop:[0,0,0]};
  const jobs = []; for(const c of syStates()){ const sq = SEQ[c]; for(let i = 4; i < sq.length - 1; i++) jobs.push([c, i]); }
  let j = 0;
  const step = () => {
    if(G5_CARD.key !== key) return;
    const t0 = performance.now();
    while(j < jobs.length && performance.now() - t0 < 40){
      const [c, i] = jobs[j++], sq = SEQ[c], x = sq[i], nxt = srt(sq[i + 1].n), own = srt(x.n), G = g5Grids(meth, x.n);
      const put = (k, B) => { let sh = 0; for(const b of B) sh += ways(b); R[k][0] += B.has(nxt) ? 1 : 0; R[k][1] += sh / 1e5; R[k][2]++; };
      const all = new Set();
      for(const [gn, g] of Object.entries(G)){ const B = new Set(g5Lines(g).map(l => srt(l[1]))); B.delete(own); put(gn, B); B.forEach(b => all.add(b)); }
      put('Both grids', all);
      const isLive = x.d >= G5_LIVE;
      if(i >= sq.length - 400 || isLive){ const S = g5Stats(sq, i, sq[i + 1].d); const B = new Set(g5Rank(G, S, own).slice(0, 10).map(e => e.k)); if(i >= sq.length - 400) put('Top 10 ranked', B); if(isLive) put('liveTop', B); }
      if(isLive){ const B = new Set(g5Lines(G.Mirror).map(l => srt(l[1]))); B.delete(own); put('live', B); }
    }
    G5_CARD.R = R; g5CardShow(j < jobs.length ? `checking… ${Math.round(j / jobs.length * 100)}%` : '');
    if(j < jobs.length) setTimeout(step, 0); else G5_CARD.run = null;
  };
  setTimeout(step, 50);
}
function g5CardShow(msg){
  const R = G5_CARD.R; if(!R) return;
  const z = a => a[1] > 0 ? (a[0] - a[1]) / Math.sqrt(a[1]) : 0;
  const cell = a => `<td class="num">${a[0].toLocaleString()} / ${a[1].toFixed(1)} <span class="tag" style="${z(a) >= 2 ? 'background:var(--good-soft);color:var(--good)' : ''}">${a[1] > 0 ? (a[0] / a[1]).toFixed(2) + '×' : '—'}</span></td>`;
  const tile = (k, a) => `<div class="tile"><div class="k">${k}</div><div class="v">${a[0]} / ${a[1].toFixed(1)}</div><div class="k">${a[2]} of ${G5_REVIEW}+ draws graded${a[1] > 0 ? ' · ' + (a[0] / a[1]).toFixed(2) + '×' : ''}</div></div>`;
  let h = `<div class="tiles">${tile('Live test · mirror grid lines', R.live)}${tile('Live test · ranked top 10', R.liveTop)}</div>`;
  h += `<div class="note" style="margin:0 0 10px">The live test counts only draws from ${fmtShort(G5_LIVE)}, 2026 on: each draw's grid, then that state's next draw. Review it after ${G5_REVIEW}–200 graded draws${R.live[2] >= G5_REVIEW ? ' <b>— ready to review now</b>' : ` (${Math.max(0, G5_REVIEW - R.live[2])} to go)`}. The table below is the look back at every draw before that.</div>`;
  h += '<div class="tw"><table class="t" style="font-size:13px"><thead><tr><th>Grid (seed on the diagonal), next draw in the same state, box</th><th>Came / chance</th></tr></thead><tbody>' +
    ['Base', 'Mirror', 'Both grids', 'Top 10 ranked'].map(k => `<tr${k === 'Mirror' ? ' class="top"' : ''}><td>${k}${k === 'Top 10 ranked' ? ' <span class="tag">last 400 draws per state</span>' : ''}</td>${cell(R[k])}</tr>`).join('') + '</tbody></table></div>';
  if(msg) h += `<div class="empty">${esc(msg)}</div>`;
  h += '<div class="note">Every draw on file was put on the diagonal and its rows, columns, diagonal and anti-diagonal checked against that state\'s next draw. "Chance" is how often the same boxes would come at random. The look back is not proof either way: the mirror grid has run a little ahead of the others, but not by enough to rule out luck. The live tiles decide it.</div>';
  $('g5Card').innerHTML = h;
}

document.addEventListener('change', e => { if(['g5State', 'g5Method', 'g5Key', 'g5Top'].includes(e.target.id)){ store(e.target.id, e.target.value); renderG5(); } });
document.addEventListener('input', e => { if(['g5Seed', 'g5Custom'].includes(e.target.id)){ const v = e.target.value.replace(/\D/g, ''); if(v.length === 5 || !v.length) renderG5(); } });
document.addEventListener('click', e => { const b = e.target.closest('[data-g5copy]'); if(!b) return; const L = G5_LAST[b.dataset.g5copy] || []; syCopy(L.join(' '), 'g5Copied', L.length + ' numbers'); });
(function(){ for(const id of ['g5Method', 'g5Key', 'g5Top']){ const v = store(id), el = $(id); if(el && v && [...el.options].some(o => o.value === v)) el.value = v; }
  const base = renderAll; renderAll = function(){ base(); try{ renderG5(); }catch(err){ console.error(err); if($('g5Out')) $('g5Out').innerHTML = '<div class="empty">Grid 5 could not load.</div>'; } }; })();

/* ══ GRID + DATE SUM WATCH (Marcus, Nov 26) ══
   Each day's list: the Grid 5 numbers (ring fill, base + mirror, rows, columns, both diagonals) built from every state's
   draws the day before, kept only if they hold that day's last digit triads (the 27th → 777xx 222xx 727xx 227xx).
   Each list stays open 14 days; a number is marked when it comes (box) in any state.
   Look back, every day since 2021 (list numbers that came at least once): 1 day 1.00x · 3 days 1.03x · 7 days 1.00x ·
   14 days 1.02x — and the same lists checked 30+ days later ran 0.92x / 1.09x / 1.05x / 1.04x, so waiting longer catches
   more but there is no timing edge. The live count starts with the list for Nov 27, 2026. */
const GW_LIVE = '2026-11-27', GW_OPEN = 14;
function gwList(T){                         // T = the day the list is for
  const prevDays = DATES.filter(d => d < T); if(!prevDays.length) return null;
  const prev = prevDays[prevDays.length - 1], spec = syDsSpec('last3', T), F = new Map();
  for(const x of syDrawsOn(prev, '')){ const B = g5Spiral(x.n, false), M = g5Map(B, g5Mir);
    for(const [gn, g] of [['base', B], ['mirror', M]]) for(const [lab, l] of g5Lines(g)){ const k = srt(l); if(k === srt(x.n) || !syMatch(k, spec)) continue;
      if(!F.has(k)) F.set(k, {k, n:l, from:[]}); F.get(k).from.push(`${x.c.toUpperCase()} ${x.n} ${gn} ${lab}`); } }
  return {T, prev, spec, F};
}
function gwCheck(L){                        // which list numbers came within 14 days of T, and the chance of that
  const t0 = dnum(L.T), last = dnum(DATES[DATES.length - 1] || L.T), end = Math.min(t0 + GW_OPEN - 1, last);
  let n = 0; const came = [];
  for(let t = t0; t <= end; t++){ const d = syShift(L.T, t - t0); for(const x of syDrawsOn(d, '')){ n++; if(L.F.has(srt(x.n))) came.push(x); } }
  let e = 0; for(const k of L.F.keys()) e += 1 - Math.pow(1 - ways(k) / 1e5, n);
  return {came, n, e, daysIn: Math.max(0, end - t0 + 1), done: last - t0 >= GW_OPEN - 1};
}
function renderGW(){
  if(!$('gwOut') || !Object.keys(SEQ).length) return;
  const lastDay = DATES[DATES.length - 1], tomorrow = syShift(lastDay, 1);
  const Ts = []; for(let k = 13; k >= 0; k--) Ts.push(syShift(lastDay, -k)); Ts.push(tomorrow);
  const rows = Ts.map(T => { const L = gwList(T); if(!L) return null; return {L, C: gwCheck(L)}; }).filter(Boolean).reverse();
  const nxt = rows[0];
  let h = `<div class="play"><b>${[...nxt.L.F.values()].map(v => v.k).join(' ') || 'none'}</b><small>The list for ${fmtShort(nxt.L.T)} (${nxt.L.spec.show.join(' ')}): Grid 5 numbers from ${fmtShort(nxt.L.prev)}'s ${syDrawsOn(nxt.L.prev, '').length} draws that hold the day's last digit triads. Each list stays open ${GW_OPEN} days.</small></div>`;
  h += `<div class="ctl" style="margin:0 0 8px"><button class="btn" type="button" data-gwcopy="1">Copy the list for ${fmtShort(nxt.L.T)}</button><span id="gwCopied" style="color:var(--good);font-size:13px" aria-live="polite"></span></div>`;
  h += '<div class="tw"><table class="t" style="font-size:13px"><thead><tr><th>List for</th><th>Triads</th><th>Numbers</th><th>Came (within 14 days, any state)</th><th>Status</th></tr></thead><tbody>' + rows.map(({L, C}) => {
    const came = C.came.map(x => `<span class="mono" data-look="${x.n}" style="cursor:pointer;color:var(--accent);font-weight:600;letter-spacing:.05em">${x.n}</span> ${esc(x.c.toUpperCase())} ${fmtShort(x.d)}`).join(' · ');
    return `<tr${C.came.length ? ' class="top"' : ''}><td>${fmtShort(L.T)}</td><td class="mono" style="font-size:12px">${L.spec.show.join(' ')}</td><td><details><summary style="cursor:pointer">${L.F.size} numbers</summary><div style="font-size:12px;line-height:1.6">${[...L.F.values()].map(v => `<span class="mono" data-look="${v.n}" style="cursor:pointer">${v.k}</span> <span style="color:var(--muted)">${esc(v.from[0])}</span>`).join('<br>')}</div></details></td><td>${came || '<span style="color:var(--muted)">none yet</span>'}</td><td style="font-size:12px;color:var(--muted)">${C.done ? 'closed' : C.daysIn ? `open · day ${C.daysIn} of ${GW_OPEN}` : 'starts ' + fmtShort(L.T)} · chance ${C.e.toFixed(2)}</td></tr>`; }).join('') + '</tbody></table></div>';
  // live test
  let H = 0, E = 0, nL = 0, open = 0;
  for(const T of DATES.filter(d => d >= GW_LIVE)){ const L = gwList(T); if(!L) continue; const C = gwCheck(L); if(!C.done){ open++; continue; } nL++; H += new Set(C.came.map(x => srt(x.n))).size; E += C.e; }
  h += `<div class="tiles" style="margin-top:10px"><div class="tile"><div class="k">Live test from ${fmtShort(GW_LIVE)}: list numbers that came within ${GW_OPEN} days</div><div class="v">${H} / ${E.toFixed(1)}</div><div class="k">${nL} finished list${nL === 1 ? '' : 's'} · ${open} still open · came vs chance${E > 0 ? ' · ' + (H / E).toFixed(2) + '×' : ''}</div></div></div>`;
  h += `<div class="note">A list number counts once if it comes (any order) in any state within ${GW_OPEN} days. "Chance" is how many of that list's numbers would come in those same draws at random. Look back on every day since 2021: within 1 day 1.00&times;, 3 days 1.03&times;, 7 days 1.00&times;, 14 days 1.02&times; &mdash; but the same lists checked a month later did as well (0.92&ndash;1.09&times;), so a longer wait catches more numbers without any timing edge. A list of about 15 numbers left open two weeks catches something roughly half the time, whatever made it. The live tile counts lists from ${fmtShort(GW_LIVE)} on, once their ${GW_OPEN} days are up.</div>`;
  $('gwOut').innerHTML = h; GW_LAST = [...nxt.L.F.values()].map(v => v.k);
}
let GW_LAST = [];
document.addEventListener('click', e => { if(e.target.closest('[data-gwcopy]')) syCopy(GW_LAST.join(' '), 'gwCopied', GW_LAST.length + ' numbers'); });
(function(){ const base = renderAll; renderAll = function(){ base(); try{ renderGW(); }catch(err){ console.error(err); if($('gwOut')) $('gwOut').innerHTML = '<div class="empty">This watch could not load.</div>'; } }; })();

/* ══ STACKED ON 3+ GRIDS (Marcus, Nov 30) ══
   For the picked state: every number (box) that sat on a line of 3 or more of the state's last 28 Grid 5 grids
   (ring fill, base + mirror, rows, columns, both diagonals) — about two weeks of draws.
   Look back, every state since 2021 (same state, box): on 1 grid 1.01x next draw / 1.00x within 6 draws;
   2 grids 1.00x / 1.00x; 3+ grids 1.03x / 1.04x (5,256 vs 5,056, overlapping windows, so weaker than it looks).
   The only "called more than once" idea that leaned the right way (GA Rundown repeats 0.76x, Today's board 7+ systems 0.90x).
   Checked further (Nov 30): ten straight-run boxes (01234 12345 23456 34567 45678 56789 06789 01789 01289 01239) sit on about
   a third of ALL ring-fill grids whatever the seed, so they top every stack. The whole 3+ lean came from them (1.06x / 1.07x);
   real stacks without them were 0.94x next draw / 0.97x within 6. The runs themselves came 258 times vs 222.7 by chance in
   18,560 draws (1.16x) — a property of the draws, not of the grid. So: runs shown on their own line, the list and the live
   test use the real stacks only, plus a tile for the runs.
   Live test from Nov 30, 2026: every state, each draw's stacked list vs that state's next draw and next 6 draws. */
const G5S_RUNS = new Set(['01234', '12345', '23456', '34567', '45678', '56789', '06789', '01789', '01289', '01239']);
const G5S_LIVE = '2026-11-30', G5S_W = 28, G5S_MIN = 3, G5S_BOX = new Map();
function g5sBoxes(n){ let b = G5S_BOX.get(n); if(!b){ const G = g5Grids('B', n); b = [...new Set([...g5Lines(G.Base), ...g5Lines(G.Mirror)].map(l => srt(l[1])))]; G5S_BOX.set(n, b); } return b; }
function g5sSeq(c){ return (SEQ[c] || []).slice().sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : (a.s === b.s ? 0 : a.s === 'm' ? -1 : 1)); }
function g5Stack(q, i){
  const M = new Map();
  for(let j = Math.max(0, i - G5S_W + 1); j <= i; j++) for(const k of g5sBoxes(q[j].n)){ let e = M.get(k); if(!e){ e = {k, n:0, from:[]}; M.set(k, e); } e.n++; e.from.push(q[j]); }
  return [...M.values()].filter(e => e.n >= G5S_MIN && !G5S_RUNS.has(e.k)).sort((a, b) => b.n - a.n || (a.from[a.from.length-1] === b.from[b.from.length-1] ? 0 : q.indexOf(b.from[b.from.length-1]) - q.indexOf(a.from[a.from.length-1])) || ways(b.k) - ways(a.k));
}
let G5S_LAST = [], G5S_CACHE = {key:'', R:null};
function g5sLive(){
  const key = Object.values(SEQ).reduce((a, b) => a + (b || []).length, 0) + '|' + Object.keys(SEQ).length;
  if(G5S_CACHE.key === key) return G5S_CACHE.R;
  const R = {n1:[0, 0, 0], n6:[0, 0, 0], runs:[0, 0, 0]};
  for(const c of Object.keys(SEQ)){ const q = g5sSeq(c);
    for(let i = 0; i < q.length - 1; i++){ if(q[i+1].d < G5S_LIVE) continue;
      const S = g5Stack(q, i), nxt = q.slice(i + 1, i + 7);
      const b1 = srt(nxt[0].n); R.n1[2]++; for(const e of S){ const p = ways(e.k) / 1e5; R.n1[1] += p; if(e.k === b1) R.n1[0]++;
        R.n6[1] += 1 - Math.pow(1 - p, nxt.length); if(nxt.some(y => srt(y.n) === e.k)) R.n6[0]++; }
      R.n6[2]++; R.runs[2]++; R.runs[1] += G5S_RUNS.size * 120 / 1e5; if(G5S_RUNS.has(b1)) R.runs[0]++; } }
  G5S_CACHE = {key, R}; return R;
}
function renderG5Stack(){
  let box = $('g5Stack');
  if(!box){ const card = $('g5Card'); if(!card) return; box = document.createElement('div'); box.id = 'g5Stack'; card.parentNode.insertBefore(box, card); }
  const c = ($('g5State') && $('g5State').value) || syStates()[0], q = g5sSeq(c);
  if(q.length < 3){ box.innerHTML = ''; return; }
  const i = q.length - 1, S = g5Stack(q, i), last = q[i];
  const came = e => { const first = q.indexOf(e.from[G5S_MIN - 1]); return q.slice(first + 1).find(y => srt(y.n) === e.k); };
  let h = `<div class="sub-h" style="margin-top:14px">Stacked on ${G5S_MIN}+ grids · ${esc(nm(c))} · last ${Math.min(G5S_W, q.length)} draws (through ${fmtShort(last.d)} ${last.s === 'm' ? 'Midday' : 'Evening'} ${last.n})</div>`;
  if(!S.length) h += '<div class="empty">No number (besides the straight runs) sits on 3 or more of this state&rsquo;s recent grids right now.</div>';
  else h += '<div class="grfull">' + S.map(e => { const k = came(e), t = e.from.slice(-4).map(x => fmtShort(x.d) + ' ' + x.n).join(', ');
    return `<span class="grchip${e.n >= 4 ? ' m' : ''}" data-look="${e.k}" title="On the grids of: ${esc(t)}">${e.k}<small> ×${e.n} · last ${fmtShort(e.from[e.from.length-1].d)}${k ? ' · came ' + fmtShort(k.d) : ''}</small></span>`; }).join('') + '</div>';
  h += `<div class="note" style="margin-top:8px"><b>Left out: the 10 straight runs</b> <span class="mono">${[...G5S_RUNS].join(' ')}</span>. The ring fill puts one or more of them on about a third of all grids no matter what the seed is, so they would top every list. Over 18,560 draws they came 258 times vs 222.7 by chance (1.16×). That is about the draws, not the grid, and it is tracked in the third tile.</div>`;
  h += `<div class="ctl" style="margin-top:8px"><button class="btn" type="button" data-g5scopy="1">Copy the ${S.filter(e => !came(e)).length} open ones</button><span id="g5sCopied" style="color:var(--good);font-size:13px" aria-live="polite"></span></div>`;
  const R = g5sLive(), tile = (k, a) => `<div class="tile"><div class="k">${k}</div><div class="v">${a[0]} / ${a[1].toFixed(2)}</div><div class="k">${a[2]} draw${a[2] === 1 ? '' : 's'} graded, all states${a[1] > 0 && a[2] ? ' · ' + (a[0] / a[1]).toFixed(2) + '×' : ''}</div></div>`;
  h += `<div class="tiles" style="margin-top:8px">${tile('Live test from ' + fmtShort(G5S_LIVE) + ': stacked list, that state&rsquo;s next draw', R.n1)}${tile('Live test: stacked list, came within the next 6 draws', R.n6)}${tile('Live test: the 10 straight runs, next draw', R.runs)}</div>`;
  h += '<div class="note">Each number here sat on a row, column or diagonal of at least 3 of this state&rsquo;s last 28 Grid 5 grids (base and mirror), so about two weeks of draws keep pointing at it. ×4 and up are outlined. Look back since 2021, same state, straight runs left out: 0.94× chance on the next draw and 0.97× within 6 draws, so stacking has not shown an edge yet. The live tiles count from today and decide.</div>';
  box.innerHTML = h; G5S_LAST = S.filter(e => !came(e)).map(e => e.k);
}
document.addEventListener('click', e => { if(e.target.closest('[data-g5scopy]')) syCopy(G5S_LAST.join(' '), 'g5sCopied', G5S_LAST.length + ' numbers'); });
(function(){ const base = renderG5; renderG5 = function(){ const r = base.apply(this, arguments); try{ renderG5Stack(); }catch(err){ console.error(err); } return r; }; })();

/* ══ DATE DIGIT SWAP (Marcus, Nov 30 — after MI 44795 on 11/29 Midday → 44995 on 11/30) ══
   Each state's latest draw with ONE digit changed to the draw date's last digit or its mirror (0↔5 1↔6 2↔7 3↔8 4↔9):
   up to 10 numbers, played for that state's next draw.
   Look back, every state since 2021 (box): same state next draw 109 vs 95.7 by chance (1.14×, not proven);
   within 3 draws 289 vs 284.8 (1.01×). Week of Nov 23–29: same state 3 vs 3.3. Live test from Nov 30, 2026. */
const G5D_LIVE = '2026-11-30';
function g5Swap(x){
  const dd = +x.d.slice(8, 10) % 10, ms = (dd + 5) % 10, out = [], seen = new Set([srt(x.n)]);
  for(let p = 0; p < 5; p++) for(const v of [dd, ms]){ const n = x.n.slice(0, p) + v + x.n.slice(p + 1), b = srt(n); if(seen.has(b)) continue; seen.add(b); out.push(n); }
  return {dd, ms, list:out};
}
let G5D_LAST = [], G5D_CACHE = {key:'', R:null};
function g5dLive(){
  const key = Object.values(SEQ).reduce((a, b) => a + (b || []).length, 0) + '|' + Object.keys(SEQ).length;
  if(G5D_CACHE.key === key) return G5D_CACHE.R;
  const R = {n1:[0, 0, 0], n3:[0, 0, 0]};
  for(const c of Object.keys(SEQ)){ const q = g5sSeq(c);
    for(let i = 0; i < q.length - 1; i++){ if(q[i+1].d < G5D_LIVE) continue;
      const B = g5Swap(q[i]).list.map(srt), nx = q.slice(i + 1, i + 4), pb = B.reduce((a, k) => a + ways(k), 0) / 1e5;
      R.n1[2]++; R.n1[1] += pb; if(B.includes(srt(nx[0].n))) R.n1[0]++;
      R.n3[2]++; R.n3[1] += 1 - Math.pow(1 - pb, nx.length); if(nx.some(y => B.includes(srt(y.n)))) R.n3[0]++; } }
  G5D_CACHE = {key, R}; return R;
}
function renderG5Swap(){
  let box = $('g5Swap');
  if(!box){ const card = $('g5Card'); if(!card) return; box = document.createElement('div'); box.id = 'g5Swap'; card.parentNode.insertBefore(box, card); }
  const pick = ($('g5State') && $('g5State').value) || syStates()[0], slot = s => s === 'm' ? 'Mid' : 'Eve';
  const rows = syStates().map(c => { const q = g5sSeq(c); if(!q.length) return null; const x = q[q.length - 1], S = g5Swap(x); return {c, x, S}; }).filter(Boolean);
  const me = rows.find(r => r.c === pick);
  let h = '<div class="sub-h" style="margin-top:14px">Date digit swap &middot; for each state&rsquo;s next draw</div>';
  if(me) h += `<div class="note" style="margin:0 0 6px"><b>${esc(nm(me.c))}</b>: last draw <span class="mono">${me.x.n}</span> (${fmtShort(me.x.d)} ${slot(me.x.s)}), date digit <b>${me.S.dd}</b>, mirror <b>${me.S.ms}</b> &mdash; one digit changed to ${me.S.dd} or ${me.S.ms}:</div><div class="grfull">` + me.S.list.map(n => `<span class="grchip m" data-look="${n}">${n}<small> ${ways(srt(n))}w</small></span>`).join('') + '</div>';
  h += '<div class="tw" style="margin-top:8px"><table class="t" style="font-size:13px"><thead><tr><th>State</th><th>From</th><th>Swap numbers (box)</th></tr></thead><tbody>' + rows.map(r =>
    `<tr${r.c === pick ? ' class="top"' : ''}><td>${esc(nm(r.c))}</td><td class="mono" style="white-space:nowrap">${r.x.n} <span style="color:var(--muted);font-family:var(--body);font-size:12px">${fmtShort(r.x.d)} ${slot(r.x.s)} · ${r.S.dd}/${r.S.ms}</span></td><td class="mono" style="font-size:13px">${r.S.list.map(n => `<span data-look="${n}" style="cursor:pointer">${n}</span>`).join(' ')}</td></tr>`).join('') + '</tbody></table></div>';
  h += `<div class="ctl" style="margin-top:8px"><button class="btn" type="button" data-g5dcopy="me">Copy ${me ? esc(nm(me.c)) + '&rsquo;s' : ''} ${me ? me.S.list.length : 0}</button><button class="btn" type="button" data-g5dcopy="all">Copy all states</button><span id="g5dCopied" style="color:var(--good);font-size:13px" aria-live="polite"></span></div>`;
  const R = g5dLive(), tile = (k, a) => `<div class="tile"><div class="k">${k}</div><div class="v">${a[0]} / ${a[1].toFixed(2)}</div><div class="k">${a[2]} draw${a[2] === 1 ? '' : 's'} graded, all states${a[1] > 0 && a[2] ? ' · ' + (a[0] / a[1]).toFixed(2) + '×' : ''}</div></div>`;
  h += `<div class="tiles" style="margin-top:8px">${tile('Live test from ' + fmtShort(G5D_LIVE) + ': swap list, same state&rsquo;s next draw', R.n1)}${tile('Live test: swap list, same state within 3 draws', R.n3)}</div>`;
  h += '<div class="note">The rule behind Michigan&rsquo;s 44995: its 11/29 Midday was 44795 and that date&rsquo;s digit was 9, so changing the 7 to a 9 gave 44995, which came on 11/30. Each state&rsquo;s latest draw gets one digit changed to its date&rsquo;s last digit or that digit&rsquo;s mirror, about 10 numbers. Look back since 2021, same state: 1.14× chance on the next draw (109 vs 95.7), 1.01× within 3 draws &mdash; a lean, not proof. The live tiles decide.</div>';
  box.innerHTML = h;
  G5D_LAST = {me: me ? me.S.list : [], all: syUniq(rows.flatMap(r => r.S.list))};
}
document.addEventListener('click', e => { const b = e.target.closest('[data-g5dcopy]'); if(!b) return; const L = G5D_LAST[b.dataset.g5dcopy] || []; syCopy(L.join(' '), 'g5dCopied', L.length + ' numbers'); });
(function(){ const base = renderG5; renderG5 = function(){ const r = base.apply(this, arguments); try{ renderG5Swap(); }catch(err){ console.error(err); } return r; }; })();

/* ══ GRID 5 · ALL STATES — HOTTEST NUMBERS, MOST CONVERGENCE (Marcus, Nov 30) ══
   State = "All states": every state's Grid 5 numbers in one board, styled like the VTrac "Hottest" board.
   Pool = each state's latest draw → its ranked Grid 5 top 15 (Master Grid tiers + boosts), its stacked-on-3+-grids list
   (straight runs left out) and its date digit swap. Each number is then counted against every system on Today's board.
   Ranked by how many systems agree, then how many Grid 5 sources, then how many states. Red = top 6, orange = next 6.
   History (honest): Today's board agreement did not beat chance (7+ systems 0.90x); Grid 5 mirror lines 1.12x next draw,
   swap 1.14x, stacks 0.94x — none proven. Agreement only shortens the list. */
const G5H_BL = {'Grid 5 ranked':'G', 'Stacked 3+ grids':'K', 'Date digit swap':'W'};
const g5hLetter = s => G5H_BL[s] || (typeof SY_BL !== 'undefined' && SY_BL[s]) || 'R';
let G5H_CACHE = {key:'', rows:null}, G5H_LAST = [];
function g5HotAll(){
  const P = syPlayDay(), key = P + '|' + Object.values(SEQ).reduce((a, b) => a + (b || []).length, 0);
  if(G5H_CACHE.key === key) return G5H_CACHE.rows;
  const M = new Map(), add = (k, n, src, c, info) => { let e = M.get(k); if(!e){ e = {k, n, src:new Set(), st:new Set(), info:[], tier:9}; M.set(k, e); } e.src.add(src); e.st.add(c); e.info.push(info); return e; };
  for(const c of syStates()){
    const q = g5sSeq(c).filter(x => x.d <= P); if(q.length < 30) continue;
    const i = q.length - 1, x = q[i], S = g5Stats(q, i, P), R = g5Rank(g5Grids('B', x.n), S, srt(x.n)).slice(0, 15);
    for(const r of R){ const e = add(r.k, r.n, 'Grid 5 ranked', c, nm(c) + ': ' + G5_TIER[r.tier] + (r.boost ? ' +' + r.boost : '')); e.tier = Math.min(e.tier, r.tier); }
    for(const s of g5Stack(q, i)){ const e = add(s.k, s.k, 'Stacked 3+ grids', c, nm(c) + ': on ' + s.n + ' grids'); e.stack = Math.max(e.stack || 0, s.n); }
    for(const n of g5Swap(x).list) add(srt(n), n, 'Date digit swap', c, nm(c) + ': swap of ' + x.n);
  }
  let B = null; try{ B = syBoard(P, P, 100000); }catch(err){ console.error(err); }
  const bv = new Map(); if(B) for(const r of B.rows) bv.set(r.k, r.v);
  const rows = [...M.values()].map(e => { const v = syUniq([...e.src, ...(bv.get(e.k) || [])]); return {...e, v, n5:e.src.size, sys:v.length}; });
  rows.sort((a, b) => b.sys - a.sys || b.n5 - a.n5 || b.st.size - a.st.size || a.tier - b.tier || ways(b.k) - ways(a.k) || a.k.localeCompare(b.k));
  G5H_CACHE = {key, rows}; return rows;
}
function renderG5All(){
  const out = $('g5Out'); if(!out) return;
  const rows = g5HotAll(), P = syPlayDay(), seen = new Set(), tiles = [];
  for(const r of rows){ if(seen.has(r.k)) continue; seen.add(r.k); tiles.push(r); if(tiles.length === 12) break; }
  const meta = r => (r.tier < 9 ? G5_TIER[r.tier] : r.stack ? 'on ' + r.stack + ' grids' : 'date digit swap');
  let h = '<div class="vt5board"><p class="vt5bh">Hottest Grid 5 numbers &mdash; all states, most convergence</p><p class="vt5bs">Every state&rsquo;s Grid 5 numbers for ' + fmtShort(P) + ' (ranked grid lines, stacked on 3+ grids, date digit swap), ranked by how many of the page&rsquo;s systems are calling them. Tap a number to look it up.</p><div class="vt5tiles">' +
    tiles.map((r, i) => `<div class="vt5tile ${i < 6 ? 'hot' : 'warm'}" data-look="${r.n}" title="${esc(r.v.join(', '))}"><div class="vt5l">${[...new Set(r.v.map(g5hLetter))].join('')}</div><div class="vt5n">${r.n}</div><div class="vt5m">${r.sys} SYS &middot; ${esc(meta(r))} &middot; ${ways(r.k)}-way</div><div class="vt5m">${esc([...r.st].map(nm).join(', '))}</div></div>`).join('') +
    '</div><div class="vt5leg"><span><b style="color:#FF6B5E">&#9632; Red</b> &mdash; top 6 most converged</span><span><b style="color:#FF9E4A">&#9632; Orange</b> &mdash; next 6</span><span>letters: <b>G</b> Grid 5 ranked line &middot; <b>K</b> stacked on 3+ grids &middot; <b>W</b> date digit swap &middot; the rest are Today&rsquo;s board letters &middot; &ldquo;sys&rdquo; = systems agreeing &middot; &ldquo;-way&rdquo; = how many orders the box can come in</span></div>' +
    '<div class="vt5warn">&#9888; Agreement between systems only shortens the list. In the look back none of these beat the odds: Today&rsquo;s board with 7+ systems came 0.90&times; chance, Grid 5 mirror lines 1.12&times;, the swap 1.14&times;, stacks 0.94&times;.</div></div>';
  h += `<div class="ctl" style="margin-top:8px"><button class="btn primary" type="button" data-g5hcopy="12">Copy the top 12</button><button class="btn" type="button" data-g5hcopy="all">Copy all ${rows.length}</button><span id="g5hCopied" style="color:var(--good);font-size:13px" aria-live="polite"></span></div>`;
  h += `<details style="margin-top:8px"><summary style="cursor:pointer" class="sub-h">Full list (${rows.length}) with every system and state</summary><div class="tw"><table class="t" style="font-size:13px"><thead><tr><th>#</th><th>Number</th><th>Systems</th><th>Which</th><th>States</th></tr></thead><tbody>` +
    rows.slice(0, 150).map((r, i) => `<tr${i < 6 ? ' class="top"' : ''}><td class="num">${i + 1}</td><td class="n"><span data-look="${r.n}" style="cursor:pointer">${r.n}</span><span class="tag">${ways(r.k)}w</span></td><td class="num">${r.sys}</td><td>${[...new Set(r.v.map(g5hLetter))].map(l => `<span class="tag">${l}</span>`).join('')} <span style="color:var(--muted)">${esc(r.v.join(', '))}</span></td><td style="font-size:12.5px">${esc(syUniq(r.info).slice(0, 4).join(' · '))}${r.info.length > 4 ? ' +' + (r.info.length - 4) : ''}</td></tr>`).join('') + '</tbody></table></div></details>';
  h += '<div class="note">Pick one state in the State box to see its grids, its ranking and its own lists.</div>';
  out.innerHTML = h; G5H_LAST = {12: tiles.map(r => r.n), all: rows.map(r => r.n)};
  const st = $('g5Stack'); if(st) st.innerHTML = '';
  try{ g5Card(); }catch(err){}
}
document.addEventListener('click', e => { const b = e.target.closest('[data-g5hcopy]'); if(!b) return; const L = G5H_LAST[b.dataset.g5hcopy] || []; syCopy(L.join(' '), 'g5hCopied', L.length + ' numbers'); });
let G5H_BOOT = false;
function g5hOpt(){
  const sel = $('g5State'); if(!sel || !sel.options.length) return sel;
  if(!sel.querySelector('option[value="all"]')){ const o = document.createElement('option'); o.value = 'all'; o.textContent = 'All states (hottest)'; sel.insertBefore(o, sel.firstChild); }
  if(!G5H_BOOT){ G5H_BOOT = true; if(store('g5State') === 'all') sel.value = 'all'; }
  return sel;
}
(function(){ const base = renderG5; renderG5 = function(){
  let sel = g5hOpt();
  if(!(sel && sel.value === 'all')){ const r = base.apply(this, arguments); sel = g5hOpt(); if(!(sel && sel.value === 'all')) return r; }
  if(!Object.keys(SEQ).length) return;
  $('g5CustomWrap').hidden = $('g5Key').value !== 'custom'; renderG5All(); try{ renderG5Swap(); }catch(err){}
}; })();
