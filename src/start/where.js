// The two addresses of the game: the main one, and the page of the short version, one step below it (.../express/), which says so with its meta name="home".

/** the address of the game itself, without what follows a ? or a #. Taken when the page opens: the one in the bar changes later */
export const HOME = window.__start?.home || location.href.split(/[?#]/)[0];
const first = location.pathname, path = (() => { try { return new URL(HOME).pathname; } catch { return first; } })();
/** is this address the one of the short version? */
export const short = () => location.hash === '#express' || path !== first && location.pathname === first;
/** the long voyage or the title takes the place of the short version: a page that is reloaded must come back to what is being played. A sandboxed frame refuses to change the address: that never stops the game */
export const goHome = () => { const S = window.__start; if (S?.gone === false) return S.after(goHome); /* the first screen finds its pictures from its own address */ if (short()) try { history.replaceState(history.state, '', path + location.search); } catch { /* sandbox */ } };
