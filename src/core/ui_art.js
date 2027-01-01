// Everything the interface draws: one set of fine line icons, the emblems of the islands, the gestures, the portraits, and the few signs of progress. All inline SVG, no file.
import { faces, FRAMES } from './studio.js';

// ---------- icons: 24 x 24, round strokes of 1.9 (see .i in base.css), never a fill ----------
const I = {
  menu: '<path d="M4 8h16M4 16h11"/>', hint: '<path d="M9.1 9.3a2.95 2.95 0 1 1 4.15 2.7c-.85.4-1.25 1.05-1.25 2.1M12 17.6v.05"/>', x: '<path d="m6.5 6.5 11 11M17.5 6.5l-11 11"/>', back: '<path d="M19 12H5M11 6l-6 6 6 6"/>', next: '<path d="M5 12h14M13 6l6 6-6 6"/>', chev: '<path d="m9.5 6 6 6-6 6"/>', down: '<path d="m6 9.5 6 6 6-6"/>', check: '<path d="M5 12.5 9.5 17 19 7.5"/>',
  map: '<path d="M9 5 4.7 6.7a1 1 0 0 0-.7.95v10.5a.8.8 0 0 0 1.1.75L9 17.3l6 2 4.3-1.7a1 1 0 0 0 .7-.95V6.15a.8.8 0 0 0-1.1-.75L15 7z"/><path d="M9 5v12.3M15 7v12.3"/>', book: '<path d="M12 7.6A2.6 2.6 0 0 0 9.4 5H5.2a1.2 1.2 0 0 0-1.2 1.2v10.2a1.2 1.2 0 0 0 1.2 1.2h4.5A2.3 2.3 0 0 1 12 19.9a2.3 2.3 0 0 1 2.3-2.3h4.5a1.2 1.2 0 0 0 1.2-1.2V6.2A1.2 1.2 0 0 0 18.8 5h-4.2A2.6 2.6 0 0 0 12 7.6zM12 7.6v12.3"/>',
  plan: '<rect x="7" y="3.8" width="10" height="4.2" rx="1.5"/><rect x="4" y="10" width="16" height="4.2" rx="1.5"/><rect x="4" y="16.2" width="16" height="4.2" rx="1.5"/><path d="M9.4 8v2M14.6 8v2M9.4 14.2v2M14.6 14.2v2"/>',
  gear: '<path d="M4 7.5h8.5M17.5 7.5H20M4 16.5h2.5M11.5 16.5H20"/><circle cx="15" cy="7.5" r="2.5"/><circle cx="9" cy="16.5" r="2.5"/>', globe: '<circle cx="12" cy="12" r="8.3"/><path d="M3.7 12h16.6M12 3.7c2.3 2.3 3.5 5.1 3.5 8.3s-1.2 6-3.5 8.3c-2.3-2.3-3.5-5.1-3.5-8.3s1.2-6 3.5-8.3z"/>', snd: '<path d="M4 10v4a1 1 0 0 0 1 1h2.5l3.7 3a.8.8 0 0 0 1.3-.6V6.6a.8.8 0 0 0-1.3-.6L7.5 9H5a1 1 0 0 0-1 1zM15.7 9.4a4 4 0 0 1 0 5.2M18.2 7a7.4 7.4 0 0 1 0 10"/>',
  mute: '<path d="M4 10v4a1 1 0 0 0 1 1h2.5l3.7 3a.8.8 0 0 0 1.3-.6V6.6a.8.8 0 0 0-1.3-.6L7.5 9H5a1 1 0 0 0-1 1zM16 10l4 4M20 10l-4 4"/>', quit: '<path d="M10 4.5H7.2A2.2 2.2 0 0 0 5 6.7v10.6a2.2 2.2 0 0 0 2.2 2.2H10M15.5 8l4 4-4 4M19.3 12H10.5"/>', log: '<path d="M4.6 9.5A8 8 0 1 1 4 12.5M4.3 5v4.5h4.5M12 8.2v4.3l2.9 1.7"/>', helm: '<circle cx="12" cy="12" r="8.2"/><path d="m15.6 8.4-2.15 5.05L8.4 15.6l2.15-5.05z"/>',
  sail: '<path d="M4 16h16l-1.5 2.9a2 2 0 0 1-1.8 1.1H7.3a2 2 0 0 1-1.8-1.1zM12 13.2V3.8c3.9 1.7 6.2 5 6.4 9.4zM9 7.3c-2.2 1.4-3.4 3.3-3.7 5.9H9z"/>', fresh: '<path d="M19.6 12a7.6 7.6 0 1 1-2.3-5.45M19.4 3.7v4h-4"/>', again: '<path d="M4.4 12a7.6 7.6 0 1 0 2.3-5.45M4.6 3.7v4h4"/>', medal: '<path d="M8 4.5h8V10a4 4 0 0 1-8 0zM8 6.3H4.9v.9A3.3 3.3 0 0 0 8.2 10.5M16 6.3h3.1v.9a3.3 3.3 0 0 1-3.3 3.3M12 14v2.7M8.7 19.5a3.3 2.8 0 0 1 6.6 0z"/>',
  lens: '<circle cx="10.8" cy="10.8" r="6.3"/><path d="m15.5 15.5 4.5 4.5M8.2 11l1.9 1.9 3.3-3.6"/>', search: '<circle cx="10.8" cy="10.8" r="6.3"/><path d="m15.5 15.5 4.5 4.5"/>', term: '<rect x="3.5" y="4.8" width="17" height="14.4" rx="3"/><path d="m7.7 9.7 2.6 2.3-2.6 2.3M12.7 14.8h3.6"/>', node: '<rect x="4" y="4.5" width="16" height="6.5" rx="2.2"/><rect x="4" y="13" width="16" height="6.5" rx="2.2"/><path d="M7.7 7.75h.05M7.7 16.25h.05M11 7.75h5.3M11 16.25h5.3"/>',
  key: '<circle cx="8.3" cy="15.7" r="4"/><path d="M11.2 12.8 19.7 4.3M16 8l2.8 2.8M13.5 10.5l1.7 1.7"/>', ticket: '<path d="M4 8.2A1.7 1.7 0 0 1 5.7 6.5h12.6A1.7 1.7 0 0 1 20 8.2v1.6a2.2 2.2 0 0 0 0 4.4v1.6a1.7 1.7 0 0 1-1.7 1.7H5.7A1.7 1.7 0 0 1 4 15.8v-1.6a2.2 2.2 0 0 0 0-4.4zM14 9.7v.05M14 12v.05M14 14.3v.05"/>', shard: '<path d="M12 3.3 17.7 10 12 20.7 6.3 10zM6.3 10h11.4M12 3.3 9.5 10 12 20.7 14.5 10z"/>',
  tap: '<path class="h" d="M9 11V5.5a1.7 1.7 0 0 1 3.4 0V11m0-1.5a1.7 1.7 0 0 1 3.3 0V12a1.6 1.6 0 0 1 3.3.4v2.8c0 3.3-2.3 5.8-5.7 5.8-2.6 0-4-1.1-5.2-3l-2.6-4.2c-.9-1.6 1-2.9 2.2-1.6L9 13.8"/>', say: '<path d="M20 11.6c0 4-3.6 7.2-8 7.2a9.2 9.2 0 0 1-2.8-.45L5 19.7l1-3.6a6.7 6.7 0 0 1-2-4.5c0-4 3.6-7.1 8-7.1s8 3.1 8 7.1zM8.5 11.7h.05M12 11.7h.05M15.5 11.7h.05"/>', eye: '<path d="M3 12s3.4-6.2 9-6.2S21 12 21 12s-3.4 6.2-9 6.2S3 12 3 12z"/><circle class="p" cx="12" cy="12" r="2.7"/>',
  flag: '<path d="M6.5 20.5V4.3M6.5 5.2c3.7-1.9 7 1.9 11.5 0v8.6c-4.5 1.9-7.8-1.9-11.5 0"/>', out: '<path d="M14 4.5h5.5V10M19.3 4.7 11.5 12.5M17.5 14v3.5a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2H10"/>', music: '<path d="M9.2 17.3V6.5a1 1 0 0 1 .8-1l8-1.6a1 1 0 0 1 1.2 1v10.3"/><circle cx="6.7" cy="17.3" r="2.5"/><circle cx="16.7" cy="15.2" r="2.5"/>', bell: '<path d="M6.3 10.7a5.7 5.7 0 0 1 11.4 0c0 3 .8 4.3 1.6 5.2.5.6.1 1.4-.6 1.4H5.3c-.7 0-1.1-.8-.6-1.4.8-.9 1.6-2.2 1.6-5.2zM10 20.3h4"/>',
  text: '<path d="M3.5 18 8 6.3 12.5 18M5 14.2h6"/><circle cx="17.3" cy="15" r="3"/><path d="M20.3 12v6"/>', hand: '<path d="M7.5 13V6.7a1.5 1.5 0 0 1 3 0V11M10.5 11V5a1.5 1.5 0 0 1 3 0v6M13.5 11V6a1.5 1.5 0 0 1 3 0v6M16.5 12V8.7a1.5 1.5 0 0 1 3 0V14a6.5 6.5 0 0 1-6.5 6.5c-2.7 0-4.3-1-5.6-3.1l-2.6-4.2c-.9-1.6 1-2.7 2.1-1.5z"/>', motion: '<path d="M3.5 9c2.8-2.7 5.7-2.7 8.5 0s5.7 2.7 8.5 0M3.5 15.5c2.8-2.7 5.7-2.7 8.5 0s5.7 2.7 8.5 0"/>',
  gem: '<path d="M7.7 5h8.6a1 1 0 0 1 .8.4L20.5 10 12 19.7 3.5 10l3.4-4.6a1 1 0 0 1 .8-.4zM3.7 10h16.6M9.3 10 12 19.5 14.7 10 12 5.2z"/>', ease: '<path d="M19.8 4.2c-7.2-.6-12.7 3.3-12.9 10L4.2 19.8M6.9 14.2c6 .8 10.5-1.3 11.5-5.5M9.6 14.3l6-6"/>', clock: '<circle cx="12" cy="12" r="8.2"/><path d="M12 7.3V12l3 1.9"/>',
  cam: '<path d="M4 9.7a2.2 2.2 0 0 1 2.2-2.2h1.1a1.5 1.5 0 0 0 1.25-.7l.7-1.1a1.5 1.5 0 0 1 1.25-.7h3a1.5 1.5 0 0 1 1.25.7l.7 1.1a1.5 1.5 0 0 0 1.25.7h1.1A2.2 2.2 0 0 1 20 9.7v6.6a2.2 2.2 0 0 1-2.2 2.2H6.2A2.2 2.2 0 0 1 4 16.3z"/><circle cx="12" cy="12.8" r="3.2"/>', copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="2.5"/><path d="M15.5 5.7A2 2 0 0 0 13.7 4.5H7A2.5 2.5 0 0 0 4.5 7v6.7a2 2 0 0 0 1.2 1.8"/>',
  share: '<path d="M12 14.5V4.2M8 7.8l4-3.8 4 3.8M7.7 11H7a2.5 2.5 0 0 0-2.5 2.5V17A2.5 2.5 0 0 0 7 19.5h10a2.5 2.5 0 0 0 2.5-2.5v-3.5A2.5 2.5 0 0 0 17 11h-.7"/>', wind: '<path d="M3.5 9.2h10a2.6 2.6 0 1 0-2.5-3.3M3.5 13h14.2a2.7 2.7 0 1 1-2.6 3.5M3.5 16.8h6.7a1.9 1.9 0 1 1-1.8 2.5"/>', bolt: '<path d="M13 3.7 5.9 12.9a.7.7 0 0 0 .55 1.1h4.75l-.7 6.3 7.5-9.2a.7.7 0 0 0-.55-1.1H12.3z"/>',
  home: '<path d="M4.5 11.1a1.5 1.5 0 0 1 .55-1.15l6-5a1.5 1.5 0 0 1 1.9 0l6 5a1.5 1.5 0 0 1 .55 1.15V17.5a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2zM9.7 19.3v-4.8h4.6v4.8"/>', play: '<path d="M7.5 5.7v12.6a1 1 0 0 0 1.5.85l10.3-6.3a1 1 0 0 0 0-1.7L9 4.85a1 1 0 0 0-1.5.85z"/>', lock: '<rect x="5.5" y="10.5" width="13" height="9.5" rx="2.7"/><path d="M8.5 10.5V7.8a3.5 3.5 0 0 1 7 0v2.7"/>', info: '<circle cx="12" cy="12" r="8.2"/><path d="M12 11.3v4.5M12 8.2v.05"/>',
  bulb: '<path d="M9.3 17.3h5.4M10.3 20.3h3.4M12 3.7a5.9 5.9 0 0 1 3.7 10.5c-.7.6-1 1.3-1 2.1v1H9.3v-1c0-.8-.3-1.5-1-2.1A5.9 5.9 0 0 1 12 3.7z"/>', plus: '<path d="M12 5.5v13M5.5 12h13"/>', minus: '<path d="M5.5 12h13"/>', star: '<path d="m12 4 2.45 5 5.5.8-4 3.85.95 5.45L12 16.5l-4.9 2.6.95-5.45-4-3.85 5.5-.8z"/>', sun: '<circle cx="12" cy="12" r="3.7"/><path d="M12 3.5v1.7M12 18.8v1.7M3.5 12h1.7M18.8 12h1.7M6 6l1.2 1.2M16.8 16.8 18 18M18 6l-1.2 1.2M7.2 16.8 6 18"/>',
  moon: '<path d="M19.5 14.2A8 8 0 0 1 9.8 4.5a8 8 0 1 0 9.7 9.7z"/>', pick: '<circle cx="6.3" cy="7.5" r="2.3"/><circle cx="6.3" cy="16.5" r="2.3"/><path d="M12 7.5h8M12 16.5h8"/>', mainnet: '<circle cx="12" cy="12" r="8.2"/><path d="m8.3 12.3 2.5 2.5 4.9-5.2"/>', testnet: '<path d="M10 3.8v5.4l-4.7 8A2.2 2.2 0 0 0 7.2 20.3h9.6a2.2 2.2 0 0 0 1.9-3.1L14 9.2V3.8M8.5 3.8h7M7.7 14.5h8.6"/>',
  integration: '<path d="M12 3.8a8.2 8.2 0 0 1 0 16.4"/><path d="M8.3 4.7a8 8 0 0 0-2.6 2M4.2 9.5a8 8 0 0 0-.2 3.9M5.4 16.9a8 8 0 0 0 2.5 2.2"/><path d="M12 8v4l2.6 1.7"/>', design: '<ellipse cx="12" cy="12" rx="9" ry="3.7" transform="rotate(45 12 12)"/><ellipse cx="12" cy="12" rx="9" ry="3.7" transform="rotate(-45 12 12)"/><path d="M12 12v.05"/>', timeless: '<path d="M12 12c-1.7-2.7-3.3-4-5.1-4a4 4 0 0 0 0 8c1.8 0 3.4-1.3 5.1-4s3.3-4 5.1-4a4 4 0 0 1 0 8c-1.8 0-3.4-1.3-5.1-4z"/>',
  base: '<path d="M11 4.1a2 2 0 0 1 2 0l5.5 3.15a2 2 0 0 1 1 1.75v6a2 2 0 0 1-1 1.75L13 19.9a2 2 0 0 1-2 0l-5.5-3.15a2 2 0 0 1-1-1.75V9a2 2 0 0 1 1-1.75zM4.9 8l7.1 4 7.1-4M12 12v8"/>', bitcoin: '<path d="M8.3 6h5a3 3 0 0 1 0 6h-5zM8.3 12h5.7a3 3 0 0 1 0 6H8.3zM6 6h2.3M6 18h2.3M10.3 3.8V6M13.2 3.8V6M10.3 18v2.2M13.2 18v2.2"/>', sentries: '<path d="M12 3.7 18.7 6v5.6c0 4.3-2.7 7.2-6.7 8.7-4-1.5-6.7-4.4-6.7-8.7V6zM9 11.9l2.2 2.2 3.9-4.3"/>',
  core: '<rect x="4" y="4.5" width="6.5" height="15" rx="2"/><rect x="13.5" y="8.5" width="6.5" height="11" rx="2"/><path d="M4 9.5h6.5M13.5 13.5H20M10.5 15h3"/>', zksys: '<path d="M12 20.3v-9M12 13.8c0-4-2.5-6.3-7.5-6.3 0 4.3 2.7 6.3 7.5 6.3zM12 11.3c0-3.8 2.5-6.1 7.5-6.6 0 4.5-2.7 6.6-7.5 6.6z"/>', pali: '<circle cx="8.3" cy="15.7" r="4"/><path d="M11.2 12.8 19.7 4.3M16 8l2.8 2.8M13.5 10.5l1.7 1.7"/>',
  all: '<rect x="4.5" y="4.5" width="6" height="6" rx="1.8"/><rect x="13.5" y="4.5" width="6" height="6" rx="1.8"/><rect x="4.5" y="13.5" width="6" height="6" rx="1.8"/><rect x="13.5" y="13.5" width="6" height="6" rx="1.8"/>',
};
const HAND = 'M9 11V5.5a1.7 1.7 0 0 1 3.4 0V11m0-1.5a1.7 1.7 0 0 1 3.3 0V12a1.6 1.6 0 0 1 3.3.4v2.8c0 3.3-2.3 5.8-5.7 5.8-2.6 0-4-1.1-5.2-3l-2.6-4.2c-.9-1.6 1-2.9 2.2-1.6L9 13.8', hand = `<g class="gsh"><path d="${HAND}" transform="translate(2.4 4.4) scale(.82)" stroke-width="2.3"/></g>`;
/** the gestures: the same hand, and what it does. The parts that move (.gsh, .gsr, .gsa, .gsd) are animated by lesson.css, and each picture is understood without movement */
Object.assign(I, {
  tap: `${hand}<path class="gsr" d="M6.9 9.3a4.7 4.7 0 1 1 8.6 0"/>`, hold: `${hand}<circle class="gsr" cx="11.2" cy="7.4" r="4.8" pathLength="1"/>`,
  drag: `${hand}<path class="gsa" d="M4.5 3.6h12M14.2 1.5l2.4 2.1-2.4 2.1"/>`, swipe: `${hand}<path class="gsa" d="M3.8 7.2C6 3 12.3 1.6 17.3 4.7M17.7 1.5v3.4h-3.4"/>`,
  pick: '<circle cx="6.3" cy="7.5" r="2.6"/><circle cx="6.3" cy="16.5" r="2.6"/><path d="M12.2 7.5h7.8M12.2 16.5h7.8"/><circle class="gsd" cx="6.3" cy="7.5" r=".6"/>',
});
export const icon = (k, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${I[k] || I.shard}</svg>`;

// ---------- islands: one emblem, and one colour in three tones (line, deep, soft ground) ----------
const mark = p => `<g fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" transform="scale(2)">${p}</g>`;
const isle = (c, d, s, p) => ({ c, d, s, p, /** the same emblem in white, on a grid of 48, for a picture drawn outside the page */ e: mark(p) });
export const ISLE = {
  forge: isle('#e0692c', '#a34412', '#ffe8da', '<path d="M4 9h11.5c0 2.5 1.7 4 4.5 4-3.2.6-5.2 1.6-5.8 3.7H9.8C9.3 14 7.5 12.7 5.7 12.3 4.6 12 4 10.7 4 9zM7.5 20h9M10 16.7 9 20M14 16.7l1 3.3M11.5 5.8V3.5M8 6 6.7 4.2M15 6l1.3-1.8"/>'),
  phares: isle('#e25a4b', '#a93226', '#ffe5e0', '<path d="M9.7 10.5 8.5 20.3h7L14.3 10.5zM8.3 10.5h7.4M9.7 10.5V7L12 5l2.3 2v3.5M9 15.5h6M6 7.5 3.5 6.3M6 10.5l-2.5.8M18 7.5l2.5-1.2M18 10.5l2.5.8M6.5 20.3h11"/>'),
  ancre: isle('#1c94a6', '#0b6070', '#d9f2f4', '<circle cx="12" cy="5.7" r="2.2"/><path d="M12 7.9v12.3M8.7 11.3h6.6M4.5 13.3c.3 4 3.4 6.9 7.5 6.9s7.2-2.9 7.5-6.9M4.5 13.3l-1.3 2.2M4.5 13.3l2.2 1.3M19.5 13.3l1.3 2.2M19.5 13.3l-2.2 1.3"/>'),
  fourches: isle('#37a06c', '#196c45', '#def4e6', '<path d="M12 20.5v-5.3c0-3.7-5.5-3.3-5.5-8V4.3M12 15.2c0-3.7 5.5-3.3 5.5-8V4.3M4 6.7l2.5-2.5L9 6.7M15 6.7l2.5-2.5L20 6.7"/>'),
  jumeaux: isle('#3f78f2', '#1c4cc0', '#e2ebff', '<path d="M4.8 20.3V8.3a3.1 3.1 0 0 1 6.2 0v12M13 20.3V8.3a3.1 3.1 0 0 1 6.2 0v12M3.2 20.3h17.6M7.9 9v2.5M16.1 9v2.5M7.9 14.5v2.5M16.1 14.5v2.5"/>'),
  genesis: isle('#7f5fe8', '#4f33b8', '#ede7ff', '<path d="M12 19.3c-2.9-2-4.3-4.6-4.3-7.5S9.1 6.3 12 4.3c2.9 2 4.3 4.6 4.3 7.5s-1.4 5.5-4.3 7.5zM7.8 10.7C6.1 9.9 4.6 9.7 3 10c.2 5.2 3.7 8.8 9 9.3 5.3-.5 8.8-4.1 9-9.3-1.6-.3-3.1-.1-4.8.7"/>'),
  pali: isle('#dd5a90', '#a02a60', '#fde4ee', '<circle cx="8.3" cy="15.7" r="4"/><path d="M11.2 12.8 19.7 4.3M16 8l2.8 2.8M13.5 10.5l1.7 1.7"/>'),
  observatoire: isle('#5566c9', '#303d8f', '#e5e9fb', '<circle cx="8.2" cy="15.8" r="4"/><path d="M11.2 12.8 20 4M8.7 8.8 13 4.5M15.2 15.3l4.3-4.3M8.2 15.8v.05"/>'),
};
export const emblem = (k, cls = '') => `<svg class="em ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ISLE[k]?.p || I.shard}</svg>`;
/** the emblem of an island in its soft tile */
export const medallion = (k, cls = '') => { const S = ISLE[k] || ISLE.observatoire; return `<span class="md ${cls}" style="--mc:${S.c};--md:${S.d};--ms:${S.s}">${emblem(k)}</span>`; };

// ---------- the lantern: the unit of progress, a line when it is out, a light when it is on ----------
export const lantern = (on = true, cls = '') => `<svg class="lan ${on ? 'on' : ''} ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5.8a3 3 0 0 1 6 0"/><rect class="gl" x="6" y="5.8" width="12" height="14" rx="4"/><path class="fl" d="M12 9.2c1.8 2 2.3 3.1 2.3 4.2a2.3 2.3 0 0 1-4.6 0c0-1.1.5-2.2 2.3-4.2z"/></svg>`;
export const stars = (n, of = 3) => `<span class="st3" aria-hidden="true">${Array.from({ length: of }, (_, i) => lantern(i < n)).join('')}</span>`;

// ---------- medals of the challenges: a plain disc of its metal, a star, and as many dots as its rank ----------
const METAL = [['#eef2f8', '#d6deea', '#8593aa'], ['#f8d3b4', '#d08a5a', '#77401d'], ['#f6f8fc', '#b6c2d6', '#51607c'], ['#ffecb8', '#f3b53a', '#744900']], STAR = 'M32 18.5l4.3 8.7 9.6 1.4-6.95 6.8 1.65 9.55L32 40.45l-8.6 4.5 1.65-9.55-6.95-6.8 9.6-1.4z'; let serial = 0;
const dots = (n, c) => Array.from({ length: n }, (_, i) => `<circle cx="${32 + (i - (n - 1) / 2) * 5.5}" cy="51" r="1.5" fill="${c}"/>`).join('');
export const medal = (rank, cls = '') => { const [a, b, d] = METAL[rank] || METAL[0], u = `m${rank}_${serial++}`; return `<svg class="medal r${rank} ${cls}" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="${u}" x1=".15" y1="0" x2=".85" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><circle cx="32" cy="32" r="30" fill="url(#${u})"/><circle cx="32" cy="32" r="25.5" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.3"/><path d="${STAR}" transform="translate(0 -2.5)" fill="none" stroke="${d}" stroke-width="2.6" stroke-linejoin="round"/>${dots(rank, d)}</svg>`; };
/** the place of a medal that is still to be won */
export const socket = (rank, cls = '') => { const [, b] = METAL[rank]; return `<svg class="medal sock ${cls}" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="28.5" fill="${b}" fill-opacity=".1" stroke="${b}" stroke-width="2" stroke-dasharray="4 6.95" stroke-linecap="round"/><path d="${STAR}" transform="translate(0 -2.5)" fill="none" stroke="${b}" stroke-width="2.2" stroke-linejoin="round" opacity=".8"/>${dots(rank, b)}</svg>`; };
/** `rank` when it is won, its empty place otherwise */
export const slotOf = (rank, won, cls = '') => won ? medal(rank, cls) : socket(rank, cls);

// ---------- portraits: the 3D bust of each character on a soft plain colour (see studio.js). Until it is ready, the same person out of focus ----------
const PEOPLE = {
  ferro: { c: '#b4552d', skin: '#c08a63', coat: '#6d5140', top: '#b58d4e' },
  vega: { c: '#c07a18', skin: '#dcab88', coat: '#e0b23f', top: '#e7c65c' },
  maren: { c: '#20707c', skin: '#a56e4c', coat: '#2f7f88', top: '#3a2b36' },
  orso: { c: '#2f7358', skin: '#cf9b78', coat: '#4d7f63', top: '#3f6b52' },
  ida: { c: '#2a55c8', skin: '#ecc3a2', coat: '#4a6cb8', top: '#a65a33' },
  noe: { c: '#7a49e0', skin: '#7d5039', coat: '#7c62ad', top: '#2f2530' },
  zelie: { c: '#0a7f68', skin: '#eec8a6', coat: '#3b8a78', top: '#7d4360' },
  hana: { c: '#b03a70', skin: '#e9c09b', coat: '#b5577f', top: '#dcbf84' },
  astra: { c: '#5a3fc0', skin: '#bf8a66', coat: '#4c4386', top: '#dedae8' },
  nova: { c: '#1f5eff', skin: '#e2b18c', coat: '#3a5a9c', top: '#7a5138' },
};
const bust = ({ skin, coat, top }) => `<g style="filter:blur(5px)"><path d="M4 128c3-26 20-36 40-39h32c20 3 37 13 40 39z" fill="${coat}"/><path d="M50 72h20v22H50z" fill="${skin}"/><ellipse cx="60" cy="46" rx="29" ry="30" fill="${top}"/><ellipse cx="60" cy="58" rx="21" ry="25" fill="${skin}"/></g>`;
const SHIP = '<g class="bd"><path d="M0 92c12-6 22 4 34 0s22-4 34 0 20 4 52-2v36H0z" fill="#1a1030"/></g><g class="hd"><path d="M22 74h78l-13 22H36z" fill="#12091f"/><path d="M22 74h78l-2.5 4.5h-73z" fill="#7d2038"/><path d="M61 18v56M40 30v44" stroke="#12091f" stroke-width="4"/><path d="M64 20c17 10 25 28 25 48H64zM57 26v42H32c2-18 11-32 25-42z" fill="#2b1638"/><path d="M64 20c17 10 25 28 25 48H79c0-20-5-35-15-48z" fill="#e8503f" opacity=".45"/><g class="ey"><circle cx="48" cy="86" r="3.5" fill="#ff8a6a"/><circle cx="60" cy="86" r="3.5" fill="#ff8a6a"/><circle cx="72" cy="86" r="3.5" fill="#ff8a6a"/></g></g>';
/** the ground behind each character: light at the top left, a little deeper at the bottom */
const TONE = { ferro: ['#ffe0c9', '#f9b088'], vega: ['#ffe9b8', '#ffc766'], maren: ['#d3f1f2', '#86ced6'], orso: ['#d9f1e0', '#92cda8'], ida: ['#dce8ff', '#97b8ff'], noe: ['#e9dfff', '#bfa6f7'], zelie: ['#d3f5e9', '#80d8bb'], hana: ['#ffe0ea', '#f7a5c2'], astra: ['#e1e1ff', '#a7a3ef'], nova: ['#dbebff', '#8dbcff'], ship: ['#ffd9dc', '#e58a92'] };
export const tone = role => { const [a, b] = TONE[role] || ['#eef3fb', '#c9d8f0']; return `linear-gradient(160deg,${a},${b})`; };
const key = n => String(n || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z]+/)[0];
export const roleOf = who => { const n = String(who?.name || '').toLowerCase(), k = key(who?.name); return PEOPLE[k] ? k : /navire|ship/.test(n) ? 'ship' : ''; };
const drawn = role => role === 'ship' ? SHIP : PEOPLE[role] ? bust(PEOPLE[role]) : `<g transform="translate(24 24) scale(3)" fill="none" stroke="#5a6b87" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${lantern(true).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g>`;
const ground = role => `style="background:${tone(role)}"`;
// data-pics: the bust and the calm face, for whoever wants to paint them on a canvas
const photo = role => `<svg class="face" viewBox="0 0 120 120" aria-hidden="true" ${ground(role)} data-pics="${faces.pics(role).join(' ')}"><g class="bu"><use href="#pf-${role}-0"/><g class="hd">${FRAMES.map((f, i) => i ? `<use class="f-${f}" href="#pf-${role}-${i}"/>` : '').join('')}</g></g></svg>`;
/**
 * The bust of a character, or a plain lantern when nobody is known under that name. The picture taken from the 3D character is used
 * as soon as it exists; until then this returns a drawing of the same person, which is replaced in the page by itself. Nova has been seen on the first screen: hers is the picture from there.
 */
export const portrait = role => {
  if (faces.has(role)) return photo(role); const soon = faces.want(role), known = soon && role === 'nova' && window.__start?.face;
  return `<svg${known ? ' class="face"' : ''} viewBox="0 0 120 120" aria-hidden="true" ${ground(role)}${soon ? ` data-face="${role}"` : ''}>${known ? `<g class="bu"><image href="${known}" width="120" height="120"/></g>` : drawn(role)}</svg>`;
};
/** the pictures of a role are ready: they live once in the page, every bubble points to them */
function hang(role, urls) {
  let d = document.getElementById('faces'); if (!d) { d = document.createElement('div'); d.id = 'faces'; d.setAttribute('aria-hidden', 'true'); d.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden'; document.body.append(d); }
  d.insertAdjacentHTML('beforeend', `<svg width="0" height="0"><defs>${urls.map((u, i) => `<image id="pf-${role}-${i}" width="120" height="120" href="${u}"/>`).join('')}</defs></svg>`);
  return () => { for (const o of document.querySelectorAll(`svg[data-face="${role}"]`)) o.outerHTML = photo(role); };
}
const FACE_CSS = `.face use{pointer-events:none}.face .bu{transform:scale(1.16);transform-origin:50% 42%}.face [class^=f-]{opacity:0}.face .f-calm{opacity:1}[data-mood=joy] .face .f-joy,[data-mood=ask] .face .f-ask{opacity:1}.talk .face .f-talk{animation:mo1 .26s steps(1) infinite}.talk[data-mood=joy] .face .f-talk{animation:none}.talk[data-mood=joy] .face .f-joy{animation:mo1 .26s steps(1) infinite}@keyframes mo1{0%{opacity:1}50%{opacity:0}}.dlg .face .f-blink{animation:lid 4.7s steps(1) infinite}[data-mood=joy] .face .f-blink{animation:none}@keyframes lid{0%{opacity:0}96.5%{opacity:1}99%{opacity:0}}`;
/** the few rules that go with the drawings, and the colour of each island as a variable */
export function installArt() { if (document.getElementById('art')) return; const s = document.createElement('style'); s.id = 'art'; s.textContent = `:root{${Object.entries(ISLE).map(([k, v]) => `--c-${k}:${v.c};`).join('')}}${FACE_CSS}`; document.head.append(s); faces.start(hang); }
