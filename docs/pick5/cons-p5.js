/* Consensus hook for Pick 5 (To Da Moon), Dec 8 2026: the same Consensus board as Pick 3 / Pick 4 (consensus-3.js).
   Reads Today's board (syBoard in sys-1.js): every rundown and system run on the draws of the day before and the play day.
   One vote per system (letters as on Today's board); no system's rules are changed.
   A state = only the numbers made from that state's draws. Past days use draws up to the day before (past=true). */
window.CONS_REG5 = { ea:{name:'East (PA, DE, MD, DC, VA)', short:'EAST', states:['pa','de','md','dc','va']}, so:{name:'South (FL, GA, LA)', short:'SOUTH', states:['fl','ga','la']}, mw:{name:'Midwest (OH, MI)', short:'MW', states:['oh','mi']} };
window.CONS_CFG = { N:5, _c:new Map(),
  repNote:'Tested on Pick 5 (Nov 8 &ndash; Dec 7, each Pick 5 state&rsquo;s own board, 2+ systems): numbers new to the board came 1.17&times; chance, called once before 0.82&times;, 2 days 1.15&times;, 3 days 0.93&times;, 4+ days 1.17&times; (25 came vs 21.4 by chance). Small samples that jump up and down &mdash; no real edge yet. Use it to track, not as proof.',
  regions:() => Object.keys(CONS_REG5).map(k => ({k:'reg:'+k, name:CONS_REG5[k].name, short:CONS_REG5[k].short})),
  seq:() => SEQ, name:c => nm(c), look:n => { try{ openLook(n); }catch(e){} }, today:() => todayCT(),
  systems(D, st, past){
    const key = D+'|'+st+'|'+past+'|'+(typeof bfAll === 'function' ? bfAll().length : 0); if(this._c.has(key)) return this._c.get(key);
    let B; try{ B = syBoard(D, past ? syShift(D, -1) : D, 1e9); }catch(e){ return []; }
    const NAMES = {R:'Rundowns (Endeavor + workbook, 67867, 34534)', X:'Mirror + mirror mixes', L:'Lottery Post 814 rundown + projection', B:'Brings & follows', G:'Grid 5 mirror grid', A:'GA Rundown',
      F:'From a draw that hit its date sum', D:'Last digit triads', S:'Date sum / date sum pairs', P:'Longest-out triads', Q:'Longest-out fours', M:'Mirror Doubles'};
    const sets = {};
    const REG = String(st || '').startsWith('reg:') ? (CONS_REG5[st.slice(4)] || {states:[]}).states : null;
    for(const r of B.rows){ if(REG ? !REG.some(c => r.st.has(c)) : (st && !r.st.has(st))) continue; for(const s of r.v){ const k = (typeof SY_BL !== 'undefined' && SY_BL[s]) || 'R'; (sets[k] = sets[k] || new Set()).add(r.k); } }
    const res = Object.keys(NAMES).filter(k => sets[k] && sets[k].size).map(k => ({k, name:NAMES[k], set:sets[k]}));
    this._c.set(key, res); return res; } };
(function(){ const css = document.createElement('style');
  css.textContent = '#pCons .ghost{border:1px solid var(--line);background:var(--panel);border-radius:8px;padding:5px 11px;font-size:13px;cursor:pointer}#pCons .ghost:hover{border-color:var(--accent)}'+
    '#pCons .controls{font-size:13px;color:var(--ink-2)}#pCons .controls select,#pCons .controls input{border:1px solid var(--line);background:var(--panel);border-radius:7px;padding:4px 8px;font-size:14px}'+
    '#pCons .grh{font-family:var(--display);font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:var(--ink-2);margin:14px 0 6px}'+
    '#pCons table.tbl{border-collapse:collapse;font-size:13px}#pCons table.tbl th{font-family:var(--display);font-size:12px;letter-spacing:.05em;text-transform:uppercase;padding:5px 8px;border-bottom:2px solid var(--line)}#pCons table.tbl td{padding:4px 8px;border-bottom:1px solid var(--line)}'+
    '#pCons .tscroll{overflow-x:auto}#pCons .conspick{background:var(--panel);color:var(--ink)}#pCons .consn{font-size:19px;letter-spacing:.08em}';
  document.head.appendChild(css); })();

/* ===== Best of the best (Pick 5 only): one list from every system, every region, and how many days it has been called =====
   Score each number = systems calling it (all states) + regions calling it (2+ systems there) + days on the board (3+ systems) in the last 7.
   Top 10 shown. The track record underneath replays the same list each morning of the last 30 days from earlier draws only. */
(function(){
  const C = window.CONS_CFG, P = 100000, RK = Object.keys(CONS_REG5);
  const isoAdd = (d, k) => { const t = new Date(d+'T12:00:00Z'); t.setUTCDate(t.getUTCDate()+k); return t.toISOString().slice(0,10); };
  const daySet = (D, past, min) => { const s = new Set(); const B = syBoard(D, past ? syShift(D,-1) : D, 1e9); for(const r of B.rows) if(r.v.length && new Set(r.v.map(v => SY_BL[v] || 'R')).size >= min) s.add(r.k); return s; };
  function best(D, past, top){
    const all = C.systems(D, '', past), cnt = {}; all.forEach(s => s.set.forEach(n => cnt[n] = (cnt[n]||0) + 1));
    const reg = {}; RK.forEach(k => { const c = {}; C.systems(D, 'reg:'+k, past).forEach(s => s.set.forEach(n => c[n] = (c[n]||0) + 1)); Object.keys(c).forEach(n => { if(c[n] >= 2) (reg[n] = reg[n] || []).push(CONS_REG5[k].short); }); });
    const cand = Object.keys(cnt).filter(n => cnt[n] >= 3), days = {};
    for(let k = 0; k < 7; k++){ const d = isoAdd(D, -k); const s = daySet(d, past || k > 0, 3); cand.forEach(n => { if(s.has(n)) days[n] = (days[n]||0) + 1; }); }
    return cand.map(n => ({n, sys:cnt[n], regs:reg[n] || [], days:days[n] || 0, score:cnt[n] + (reg[n] || []).length + (days[n] || 0)}))
      .sort((a, b) => b.score - a.score || b.sys - a.sys || (a.n < b.n ? -1 : 1)).slice(0, top);
  }
  function drawsOn(d){ const S = C.seq(), o = []; for(const c in S) for(const x of S[c]) if(x.d === d) o.push({c, x}); return o; }
  function record(D){ /* last 30 mornings: top 10 vs any Pick 5 state that day or the next */
    let n = 0, h = 0, e = 0; const hits = [];
    for(let k = 2; k <= 31; k++){ const d = isoAdd(D, -k), L = best(d, true, 10), win = drawsOn(d).concat(drawsOn(isoAdd(d, 1)));
      if(!win.length) continue; const came = {}; win.forEach(({c, x}) => { (came[srt(x.n)] = came[srt(x.n)] || []).push(C.name(c)+' '+x.n+' '+x.d.slice(5).replace('-','/')); });
      L.forEach(r => { n++; e += 1 - Math.pow(1 - ways(r.n)/P, win.length); if(came[r.n]){ h++; const t = r.n+' ('+came[r.n][0]+')'; if(!hits.includes(t)) hits.push(t); } }); }
    return {n, h, e, hits};
  }
  let REC = null, RECD = '';
  function render(){
    const host = document.getElementById('consBest'); if(!host || typeof SEQ === 'undefined' || !Object.keys(SEQ).length) return;
    const pick = (document.getElementById('consDay') || {}).value, LIVE = (() => { const S = C.seq(); let l = ''; for(const c in S) for(const x of S[c]) if(x.d > l) l = x.d; const t = C.today(); return t > l ? t : l; })(), past = !!pick && pick < LIVE, D = past ? pick : LIVE;
    let L; try{ L = best(D, past, 10); }catch(e){ console.error(e); return; }
    const came = {}; if(past) for(let k = 0; k <= 7; k++){ const d = isoAdd(D, k); if(d > LIVE) break; drawsOn(d).forEach(({c, x}) => { (came[srt(x.n)] = came[srt(x.n)] || []).push({k, t:C.name(c)+' '+x.n+' '+x.d.slice(5).replace('-','/')}); }); }
    const R21 = {}; if(!past) for(let k = 0; k <= 20; k++) drawsOn(isoAdd(D, -k)).forEach(({c, x}) => { (R21[srt(x.n)] = R21[srt(x.n)] || []).push({d:x.d, t:C.name(c)+' '+x.n+' '+x.d.slice(5).replace('-','/')}); });
    Object.values(R21).forEach(L => L.sort((a, b) => a.d > b.d ? -1 : a.d < b.d ? 1 : 0));
    const wk = past ? Math.min(7, Math.round((Date.parse(LIVE) - Date.parse(D)) / 864e5)) : 0;
    let h = '<div class="grh">Best of the best &mdash; '+D.slice(5).replace('-','/')+'</div><div class="note" style="margin:0 0 6px">One list from every Pick 5 system, every region and every day: score = systems calling it (all states) + regions calling it + days on the board in the last 7. Any order (box).'+
      (past ? ' <b style="color:#c0392b">Red</b> = came in a Pick 5 state that day or the next &middot; <b style="color:#7d3c98">purple</b> = came 2&ndash;7 days later, any state'+(wk < 7 ? ' (only '+wk+' days have passed so far)' : '')+'.' : ' Pick an earlier date to see which came within 7 days in any Pick 5 state.')+'</div><div class="consgrid">';
    let nE = 0, nL = 0;
    L.forEach((r, i) => { const all = came[r.n] || [], early = all.filter(a => a.k <= 1), late = all.filter(a => a.k >= 2), hit = all.length ? (early.length ? early : late) : null;
      if(early.length) nE++; else if(late.length) nL++;
      const col = early.length ? '#c0392b' : late.length ? '#7d3c98' : '';
      h += '<div class="conspick" data-look="'+r.n+'" style="cursor:pointer'+(col ? ';outline:2px solid '+col : '')+'" title="'+(all.length ? 'came: '+all.map(a => a.t).join(', ') : 'click to look it up')+'">'+
      '<span class="consn">'+r.n+'</span><span class="consc">#'+(i+1)+' &middot; '+r.sys+' systems &middot; '+r.regs.length+' region'+(r.regs.length === 1 ? '' : 's')+' &middot; '+r.days+'/7 days</span>'+
      '<span class="consks">'+r.regs.map(g => '<i class="csb csr">'+g+'</i>').join('')+'</span>'+
      (hit ? '<span class="consc" style="color:'+col+';font-weight:600">came '+hit[0].t+(all.length > 1 ? ' +'+(all.length-1)+' more' : '')+'</span>' : (past ? '<span class="consc">'+(wk >= 7 ? 'did not come in 7 days' : 'not yet')+'</span>' : (R21[r.n] ? '<span class="consc" style="color:#7d3c98;font-weight:600">came '+R21[r.n][0].t+(R21[r.n].length > 1 ? ' &middot; '+R21[r.n].length+'&times; in 21 days' : '')+'</span>' : '<span class="consc" style="opacity:.7">not in any Pick 5 state the last 21 days</span>')))+'</div>'; });
    if(past){ let ch = 0; const nd = []; for(let k = 0; k <= wk; k++) nd.push(drawsOn(isoAdd(D, k)).length); const draws = nd.reduce((a, b) => a + b, 0);
      L.forEach(r => ch += 1 - Math.pow(1 - ways(r.n)/P, draws));
      h = h.replace('<div class="consgrid">', '<div class="note" style="margin:0 0 6px"><b>'+(nE + nL)+'</b> of these '+L.length+' came in a Pick 5 state within '+(wk >= 7 ? '7 days' : wk+' days so far')+' ('+nE+' that day or the next, '+nL+' later); chance alone would give about <b>'+ch.toFixed(1)+'</b>.</div><div class="consgrid">'); }
    h += '</div><div class="note" id="consBestRec" style="margin-top:6px">Track record: checking the last 30 mornings&hellip;</div>';
    host.innerHTML = h;
    setTimeout(() => { try{ if(RECD !== LIVE){ REC = record(LIVE); RECD = LIVE; } const r = REC, el = document.getElementById('consBestRec'); if(!el) return;
      el.innerHTML = '<b>Track record, last 30 mornings</b> (the top 10 rebuilt each morning from earlier draws only, checked against every Pick 5 state that day and the next): <b>'+r.h+'</b> came of '+r.n+' picks; chance alone would give about <b>'+r.e.toFixed(1)+'</b> ('+(r.e ? (r.h/r.e).toFixed(2) : '–')+'&times;).'+(r.hits.length ? ' Came: '+r.hits.slice(0, 8).join(', ')+'.' : '')+
        ' A Pick 5 box number has about a 1-in-'+Math.round(P/120)+' to 1-in-'+P.toLocaleString()+' shot per draw, so small numbers here swing on luck.'; }catch(e){ console.error(e); } }, 50);
  }
  window.consBestRender = render; window._consBest = best;
  const go = () => { const host = document.getElementById('consHost'); if(!host) return; if(!document.getElementById('consBest')){ const d = document.createElement('div'); d.id = 'consBest'; host.parentNode.insertBefore(d, host); }
    render(); host.addEventListener('change', () => setTimeout(render, 30)); host.addEventListener('click', e => { if(e.target.closest('button')) setTimeout(render, 30); }); };
  let tries = 0; const wait = setInterval(() => { if((typeof SEQ !== 'undefined' && Object.keys(SEQ).length && document.getElementById('consDay')) || ++tries > 120){ clearInterval(wait); go(); } }, 500);
})();
