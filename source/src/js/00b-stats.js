/* ---------- Visitor counts: GoatCounter (no cookies, nothing personal) ----------
   Counts only on the real site, never in previews or on this computer.
   Each section counts as its own page, e.g. /Ori-arab or /events. */
const STATS = (() => {
  const NAME = 'skyguide';                                // the GoatCounter account name, e.g. 'skyguide'
  const LIVE = /(^|\.)yousef-ay12\.github\.io$/i;
  const on = !!NAME && LIVE.test(location.hostname);
  let last = '';
  // settings for GoatCounter's own script (a copy kept in 00c-goatcounter.js, so no code is loaded from outside):
  // count only when asked, never by itself, and no click tracking
  window.goatcounter = {no_onload: true, no_events: true, endpoint: on ? 'https://' + NAME + '.goatcounter.com/count' : ''};
  function send(p) { const gc = window.goatcounter; if (gc && gc.count) gc.count({path: p, title: document.title, event: false}); }
  // home = true counts the Home page; while Home is open, the page underneath is not counted
  // checked a moment later, so a page drawn just before Home opens is not counted
  function page(hash, home) {
    if (!on) return;
    const h = home ? '' : (hash || location.hash || '').replace(/^#/, '');
    setTimeout(() => {
      if (!home) { try { if (WELCOME.open()) return; } catch (e) {} }
      const p = '/' + h;   // e.g. /Ori-arab, /events/solar-total-20270802
      if (p === last) return; last = p;
      try { send(p); } catch (e) {}
    }, 0);
  }
  return {page, on};
})();
