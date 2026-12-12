/* explain-1.js (Marcus, Dec 11 2026): "highlight all the explanation sections on what the rules are ... yellow. Every section,
   even in the consensus." Shared by Pick 3, Pick 4 and Pick 5. Every explanation / rules / legend box gets a yellow
   background with a darker yellow edge, so anyone confused knows where to look. Skips empty "loading" boxes and the
   number-lookup result panels (those carry their own background). */
(function(){
  if(document.getElementById('explainYellow')) return;
  const sel = [
    '.note:not(.empty):not(:empty):not([style*="background"])',
    '.legend', '.consleg', '.conspast', '.aonote', '.sfnote', '.drawnote', '.mtfoot', '.todayhint'
  ].join(',');
  const css = document.createElement('style'); css.id = 'explainYellow';
  css.textContent =
    sel + '{background:#FFF3B0 !important;color:#3B3200 !important;border-left:4px solid #E0B400 !important;border-radius:6px;padding:6px 10px !important;box-sizing:border-box}' +
    /* the small inline tags in Pick 3's arrow rows are not explanations */
    '.arow .note{background:none !important;border-left:0 !important;padding:0 !important;color:inherit !important}' +
    /* keep links and coloured words readable on yellow */
    sel.split(',').map(s => s + ' a').join(',') + '{color:#7A4B00 !important;text-decoration:underline}';
  (document.head || document.documentElement).appendChild(css);
})();
