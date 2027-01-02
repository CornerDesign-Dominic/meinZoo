// Only shrink a counter when its formatted text no longer fits.
// Header replacements, font loading and orientation changes can all change the fit.
(() => {
  const bar = document.getElementById('balances');
  function fit() {
    const base = parseFloat(getComputedStyle(bar).fontSize);
    for (const row of bar.querySelectorAll('.hud-row,.hud-date')) {
      row.style.removeProperty('font-size');
      const available = row.clientWidth;
      if (!available) continue;
      for (let size = Math.floor(base); size >= 10 && row.scrollWidth > available; size--) {
        row.style.fontSize = size+'px';
      }
    }
  }
  new MutationObserver(fit).observe(bar,{childList:true,subtree:true,characterData:true});
  new ResizeObserver(fit).observe(bar);
  document.fonts.ready.then(fit);
})();
