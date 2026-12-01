import { navCore } from './core';
import { dict, type Lang } from './i18n';
import { AREA_A } from './areas.gen';
import { BRANDS } from './brands';
import { AVATAR_COLORS, AVATAR_EMOJI } from './accounts';

const TILES = 'https://tiles.openfreemap.org';

const RANGE_HE = 'U+0307-0308,U+0590-05FF,U+200C-2010,U+20AA,U+25CC,U+FB1D-FB4F';
const RANGE_LATIN = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD';
const face = (family: string, file: string, weight: number, range: string) =>
  `@font-face{font-family:'${family}';src:url(/fonts/${file}.woff2) format('woff2');font-weight:${weight};font-display:swap;unicode-range:${range}}`;
const FONTS = [
  face('Rubik', 'rubik-hebrew-400-normal', 400, RANGE_HE), face('Rubik', 'rubik-latin-400-normal', 400, RANGE_LATIN),
  face('Rubik', 'rubik-hebrew-500-normal', 500, RANGE_HE), face('Rubik', 'rubik-latin-500-normal', 500, RANGE_LATIN),
  face('Rubik', 'rubik-hebrew-700-normal', 700, RANGE_HE), face('Rubik', 'rubik-latin-700-normal', 700, RANGE_LATIN),
].join('');

export const iconSvg = () =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2dd4bf"/><stop offset="1" stop-color="#14b8a6"/></linearGradient></defs><rect width="96" height="96" rx="26" fill="url(#g)"/><path d="M48 18 72 76 48 63 24 76Z" fill="#fff" stroke="#fff" stroke-width="3" stroke-linejoin="round"/></svg>`;

export const manifest = (lang: Lang) => ({
  name: 'HeyNav', short_name: 'HeyNav', description: dict(lang).title, start_url: '/', scope: '/', display: 'standalone',
  background_color: '#f3f1ec', theme_color: '#2e8b7e', lang, dir: lang === 'he' ? 'rtl' : 'ltr',
  icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
});

const CSS = `${FONTS}
/*
 * Clean Light. Soft light-grey ground, white cards with barely-there shadows, one soft teal,
 * big clear type, generous space. Night keeps the same shapes on a soft slate.
 * Tokens first; every component below uses only these.
 */
:root{
  /* colour */
  --bg:#f1f3f5;--card:#ffffff;--card2:#f6f7f9;--fg:#0f172a;--fg2:#334155;--muted:#5b6577;--faint:#636e7f; /* text colours pass 4.5:1 on every surface */
  --line:#e6e9ee;--line2:#d7dce3;
  --brand:#14b8a6;--brand2:#2dd4bf;--brand-ink:#0f766e;--brand-soft:#e6f8f5;--brand-soft2:#ccf2eb;--on-brand:#053d37;
  --ok:#15803d;--bad:#c4372b;--warn:#d97706;
  /* type */
  --font:Rubik,system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;--mono:var(--font);--display:var(--font);
  --t-xs:.78rem;--t-sm:.9rem;--t-md:1rem;--t-lg:1.18rem;--t-xl:1.6rem;--t-2xl:2.1rem;
  /* space · radius · shadow */
  --s1:4px;--s2:8px;--s3:12px;--s4:16px;--s5:20px;--s6:24px;
  --r-sm:12px;--r:16px;--r-lg:24px;--r-pill:999px;
  --sh-1:0 1px 2px rgba(15,23,42,.05);--sh-2:0 1px 2px rgba(15,23,42,.04),0 6px 20px rgba(15,23,42,.07);--sh-3:0 2px 6px rgba(15,23,42,.05),0 16px 40px rgba(15,23,42,.12);
  /* legacy names the app's code still reads */
  --glass:var(--card);--glass2:var(--card);--field:var(--card2);--act-fg:var(--on-brand);--solid:var(--brand);--accent:#3b82f6;
  --shadow:var(--sh-2);--shadow-sm:var(--sh-1);--grad:linear-gradient(135deg,var(--brand2),var(--brand));--grad-hot:linear-gradient(135deg,#f0786b,#dc4b3e);
  color-scheme:light}
:root[data-theme=dark]{--ok:#22c55e;--bg:#0f1417;--card:#192125;--card2:#212b30;--fg:#eef2f4;--fg2:#cbd5db;--muted:#94a3ab;--faint:#8a979e;--line:#26323a;--line2:#33414a;
  --brand:#2dd4bf;--brand2:#5eead4;--brand-ink:#5eead4;--brand-soft:rgba(45,212,191,.12);--brand-soft2:rgba(45,212,191,.2);--on-brand:#042f2b;--bad:#f07167;
  --sh-1:0 1px 2px rgba(0,0,0,.3);--sh-2:0 8px 24px rgba(0,0,0,.35);--sh-3:0 16px 44px rgba(0,0,0,.45);color-scheme:dark}
*{box-sizing:border-box}html,body{margin:0;height:100%;overflow:hidden;background:var(--bg);color:var(--fg);font:400 17px/1.45 var(--font);-webkit-text-size-adjust:100%}
button,input{font:inherit;color:inherit}button{cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
svg{display:block}
#map{position:fixed;inset:0}
.hud{position:fixed;z-index:10;background:var(--card);border-radius:var(--r-lg);box-shadow:var(--sh-2)}
.kicker{font:600 var(--t-xs) var(--font);letter-spacing:.04em;color:var(--muted);text-transform:uppercase}
/* ---------- buttons */
.btn{min-height:52px;padding:0 var(--s5);border:1px solid var(--line2);border-radius:var(--r);background:var(--card);font-weight:500;font-size:var(--t-md);display:inline-flex;align-items:center;justify-content:center;gap:var(--s2);transition:transform .12s,background .2s,border-color .2s}
.btn:active{transform:scale(.98)}.btn svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.btn.primary{border:0;background:var(--brand2);color:var(--on-brand);font-weight:600;box-shadow:0 6px 16px color-mix(in srgb,var(--brand) 28%,transparent)}
.btn.primary.big{width:100%;min-height:60px;font-size:var(--t-lg);justify-content:space-between;padding:0 var(--s6)}
.btn.outline{background:transparent;border-color:var(--line2);color:var(--fg2)}
.btn.ghost{color:var(--brand-ink);border-color:var(--brand-soft2)}.btn.danger{border-color:color-mix(in srgb,var(--bad) 35%,transparent);color:var(--bad)}
.btn.soft{border:0;background:var(--card2);color:var(--fg2)}
.btn.on{border-color:transparent;background:var(--brand-soft);color:var(--brand-ink)}
.btn:disabled{opacity:.45;box-shadow:none}
.iconbtn{flex:none;width:44px;height:44px;border:0;border-radius:50%;background:transparent;display:grid;place-items:center;color:var(--fg2)}
.iconbtn svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.iconbtn:active{background:var(--card2)}
.row{display:flex;gap:var(--s2);flex-wrap:wrap}.row .btn{flex:1 1 auto;white-space:nowrap}
.small{font-size:var(--t-sm);color:var(--muted)}.disc{font-size:var(--t-xs);color:var(--faint)}.warn{color:var(--bad);font-weight:600}
/* ---------- home: one card with the search, quick places and categories */
#search{top:max(12px,env(safe-area-inset-top));inset-inline-start:12px;width:min(520px,calc(100% - 24px));padding:var(--s2) var(--s4) var(--s4);display:grid;gap:var(--s3);grid-template-columns:minmax(0,1fr)}
.shead{display:flex;align-items:center;justify-content:space-between;margin:0 calc(-1 * var(--s2))}
.brand{font-weight:700;font-size:1.35rem;letter-spacing:-.01em;color:var(--brand-ink)}
.sbar{display:flex;align-items:center;gap:var(--s1);min-height:58px;padding:0 var(--s2);border:1px solid var(--line);border-radius:var(--r);background:var(--card);box-shadow:var(--sh-1);transition:border-color .2s,box-shadow .2s}
.sbar:focus-within{border-color:var(--brand);box-shadow:0 0 0 4px var(--brand-soft)}
.sbar input{flex:1;min-width:0;width:0;border:0;background:transparent;outline:0;font-size:max(17px,var(--t-lg));padding:0 var(--s1)}
.sbar input::placeholder{color:var(--muted)}
.sbar input::-webkit-search-cancel-button{display:none}
.sic.qx svg{width:20px;height:20px}
.sic.mic.on{color:#fff;background:var(--bad,#d93636);border-radius:50%;animation:hnpulse 1.2s ease-in-out infinite}
@keyframes hnpulse{50%{box-shadow:0 0 0 8px rgba(217,54,54,.18)}}
.sic{flex:none;width:44px;height:44px;border:0;border-radius:50%;background:transparent;display:grid;place-items:center;color:var(--fg2)}
.sic svg{width:23px;height:23px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.sic.mic{color:var(--brand-ink)}.sic.mic.on{background:var(--brand2);color:var(--on-brand);animation:pulse 1.4s infinite}
.origin{all:unset;cursor:pointer;display:flex;gap:var(--s2);align-items:center;font-size:var(--t-sm);color:var(--muted);padding:0 var(--s1)}
.origin .chev{font-size:.7rem;opacity:.7}
.odl{flex:none;width:10px;height:10px;border-radius:50%;background:var(--ok);box-shadow:0 0 0 3px color-mix(in srgb,var(--ok) 18%,transparent)}
.od{display:grid;gap:var(--s2);grid-template-columns:minmax(0,1fr)}.odrow{display:flex;gap:var(--s2);align-items:center}
#from{flex:1;min-width:0;width:0;min-height:48px;padding:0 var(--s4);border:1px solid var(--line);border-radius:var(--r-sm);background:var(--card2);font-size:max(16px,var(--t-md))}
#from:focus,#search.picking #from{outline:0;border-color:var(--brand);box-shadow:0 0 0 4px var(--brand-soft)}
#from::placeholder{color:var(--ok);opacity:1}
.mini{flex:none;min-width:44px;min-height:44px;border:0;border-radius:var(--r-sm);background:var(--card2);color:var(--muted)}
#res{display:grid;max-height:min(50vh,440px);overflow:auto;margin:0 calc(-1 * var(--s2))}#res:empty{display:none}
#res button{all:unset;cursor:pointer;display:grid;gap:2px;padding:var(--s3) var(--s3);border-bottom:1px solid var(--line);border-radius:var(--r-sm)}
#res button:hover,#res button:focus-visible{background:var(--card2)}
#res b{font-weight:500}#res span{color:var(--muted);font-size:var(--t-sm)}#res .msg{padding:var(--s3);color:var(--muted)}
.pills{display:grid;grid-template-columns:repeat(3,1fr);gap:var(--s2)}
.pills button{min-height:46px;border:0;border-radius:var(--r-pill);background:var(--brand-soft);color:var(--fg);font-weight:500;display:flex;gap:var(--s2);align-items:center;justify-content:center;padding:0 var(--s3);white-space:nowrap}
.pills svg{width:20px;height:20px;fill:none;stroke:var(--brand-ink);stroke-width:2;stroke-linecap:round;stroke-linejoin:round;flex:none}
.pills #pfavs svg{fill:var(--brand-ink);stroke:none}
.pills button:active{background:var(--brand-soft2)}
#chips{display:flex;gap:var(--s2);overflow-x:auto;scrollbar-width:none;margin:0 calc(-1 * var(--s1))}#chips::-webkit-scrollbar{display:none}#chips:empty{display:none}
#chips button{flex:none;min-height:38px;padding:0 var(--s3);border:1px solid var(--line);border-radius:var(--r-pill);background:var(--card);font-size:var(--t-sm);color:var(--fg2);white-space:nowrap;max-width:240px;overflow:hidden;text-overflow:ellipsis}
#chips button.fav{border-color:var(--brand-soft2);color:var(--brand-ink);background:var(--brand-soft)}#chips button.x{color:var(--faint);border-color:transparent}
#cats{display:flex;gap:var(--s2);overflow-x:auto;scrollbar-width:none;padding:2px 2px var(--s1);margin:0 -2px}#cats::-webkit-scrollbar{display:none}
#cats button{flex:none;width:76px;min-height:76px;border:1px solid var(--line);border-radius:var(--r);background:var(--card);box-shadow:var(--sh-1);display:grid;place-items:center;align-content:center;gap:6px;font-size:var(--t-xs);font-weight:500;color:var(--fg2);padding:var(--s2) 4px}
#cats button svg{width:28px;height:28px;fill:none;stroke:var(--brand-ink);stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
#cats button:active{background:var(--brand-soft)}
#gps{font-size:var(--t-xs);color:var(--faint);direction:ltr;text-align:start;padding:0 var(--s1)}
#gps.bad{color:var(--bad);direction:inherit;font-size:var(--t-sm)}
/* ---------- route preview: a white bottom sheet */
#preview{bottom:0;inset-inline-start:12px;width:min(520px,calc(100% - 24px));padding:var(--s3) var(--s5) calc(var(--s5) + env(safe-area-inset-bottom));display:grid;gap:var(--s4);grid-template-columns:minmax(0,1fr);max-height:calc(100vh - 24px);overflow:auto;border-radius:var(--r-lg) var(--r-lg) 0 0;box-shadow:var(--sh-3)}
.grab{justify-self:center;width:44px;height:5px;border-radius:5px;background:var(--line2)}
#preview .close{position:absolute;inset-inline-end:var(--s3);top:var(--s3);background:var(--card2)}
.ptitle{text-align:center;padding:0 40px}
#pname{font:700 var(--t-2xl)/1.15 var(--display);letter-spacing:-.01em}#pdetail{color:var(--muted);margin-top:4px}#pdetail:empty{display:none}
.stats{display:flex;justify-content:center;flex-wrap:wrap;border-top:1px solid var(--line);border-bottom:1px solid var(--line);padding:var(--s3) 0}
.stat{flex:1 1 0;min-width:0;display:grid;justify-items:center;gap:2px;padding:0 var(--s2)}
.stat+.stat{border-inline-start:1px solid var(--line)}
.stat .v{display:flex;gap:6px;align-items:center;font-weight:600;font-size:var(--t-xl);color:var(--brand-ink);font-variant-numeric:tabular-nums;white-space:nowrap}
.stat .v svg{width:24px;height:24px;fill:none;stroke:var(--fg2);stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.stat .l{font-size:var(--t-sm);color:var(--muted)}
#alts{display:grid;gap:var(--s2)}#alts:empty{display:none}
#alts button{all:unset;cursor:pointer;display:grid;grid-template-columns:1fr auto;gap:2px var(--s3);padding:var(--s3) var(--s4);border:1px solid var(--line);border-radius:var(--r);background:var(--card)}
#alts button[aria-checked=true]{border-color:var(--brand);background:var(--brand-soft)}
#alts .t{font-weight:600}#alts .m{font-weight:700;font-size:var(--t-lg);color:var(--brand-ink);text-align:end;font-variant-numeric:tabular-nums}#alts .s{color:var(--muted);font-size:var(--t-sm)}#alts .j{color:var(--bad);font-size:var(--t-sm);text-align:end}
#pextra:empty,#pstop:empty{display:none}
#search:has(#fromrow:not([hidden])) #origbtn{display:none}
.outline2{display:grid;grid-template-columns:1fr 1fr;gap:var(--s2)}
.outline2 .btn{min-height:52px;font-size:var(--t-md);white-space:nowrap;padding:0 var(--s2)}.outline2 .btn[aria-pressed=true]{border-color:var(--brand);color:var(--brand-ink);background:var(--brand-soft)}
.outline2 .btn[aria-pressed=true] svg{fill:currentColor}
.tools{display:flex;gap:var(--s2);flex-wrap:wrap;justify-content:center}
.tools button{min-height:38px;padding:0 var(--s3);border:0;border-radius:var(--r-pill);background:var(--card2);font-size:var(--t-sm);color:var(--fg2)}
.tools button[aria-pressed=true]{background:var(--brand-soft);color:var(--brand-ink);font-weight:600}
/* ---------- driving: the next turn on top, one card at the bottom */
#banner{top:max(12px,env(safe-area-inset-top));inset-inline-start:12px;width:min(560px,calc(100% - 24px));display:grid;grid-template-columns:auto 1fr;gap:2px var(--s4);padding:var(--s4) var(--s5);align-items:center;cursor:pointer;box-shadow:var(--sh-3)}
#bi{grid-row:span 2;width:64px;height:64px;display:grid;place-items:center;border-radius:var(--r);background:var(--brand-soft)}
#bi svg{width:52px;height:52px}
#bd{font:700 var(--t-2xl)/1.05 var(--font);font-variant-numeric:tabular-nums;color:var(--fg);direction:ltr;text-align:start}
#bt{font-size:var(--t-lg);font-weight:500;color:var(--fg2);line-height:1.25}
#bthen{grid-column:1/-1;display:flex;gap:var(--s2);align-items:center;border-top:1px solid var(--line);padding-top:var(--s2);margin-top:var(--s2);color:var(--muted);font-size:var(--t-sm)}
#bthen svg{width:24px;height:24px;flex:none}
#bmore{display:none}
#bcam{grid-column:1/-1;display:flex;gap:var(--s2);align-items:center;margin-top:var(--s2);padding:6px var(--s3);border-radius:var(--r-sm);background:color-mix(in srgb,var(--bad) 8%,var(--card));font-weight:600;font-size:var(--t-sm)}
#bcam .lim{display:grid;place-items:center;width:34px;height:34px;border-radius:50%;border:3px solid #e0473c;background:#fff;color:#111;font:700 .85rem var(--font)}
#navstat{grid-column:1/-1;margin-top:var(--s2);padding:6px var(--s3);border-radius:var(--r-sm);background:color-mix(in srgb,var(--warn,#d97706) 14%,var(--card));font-weight:600;font-size:var(--t-sm)}
#alertchip{grid-column:1/-1;display:flex;gap:var(--s2);align-items:center;margin-top:var(--s2);padding:6px var(--s3);border-radius:var(--r-sm);background:var(--card2);font-weight:600;font-size:var(--t-sm)}
#alertchip i{font-style:normal;font-size:22px}
#blanes{grid-column:1/-1;margin-top:var(--s2)}
.lnh{font-size:var(--t-xs);font-weight:600;color:var(--muted);text-align:center;margin-bottom:4px}
.lanes{display:flex;justify-content:center;direction:ltr;padding:6px 8px;border-radius:var(--r-sm);background:#3d4648;width:max-content;max-width:100%;margin-inline:auto}
.ln{position:relative;width:52px;height:56px;display:grid;place-items:center;border-radius:10px;flex:0 1 52px}
.ln+.ln::before{content:"";position:absolute;left:-1px;top:9px;bottom:9px;border-left:3px dashed rgba(255,255,255,.6)}
.ln.on{background:var(--brand);box-shadow:inset 0 0 0 2px rgba(255,255,255,.9)}.ln.on+.ln.on::before{display:none}
.ln svg{width:42px;height:42px}
.lanes.sm{margin-inline:0;padding:3px 4px;border-radius:8px}.lanes.sm .ln{width:32px;height:34px;flex-basis:32px;border-radius:6px}.lanes.sm .ln svg{width:26px;height:26px}.lanes.sm .ln+.ln::before{top:5px;bottom:5px;border-left-width:2px}
#bjam{grid-column:1/-1;display:grid;grid-template-columns:auto 1fr;gap:2px var(--s2);align-items:center;margin-top:var(--s2);padding:var(--s2) var(--s3);border-radius:var(--r-sm);background:color-mix(in srgb,#dc4b3e 8%,var(--card))}
#bjam i{font-style:normal;font-size:24px;grid-row:span 2}#bjam .jt{display:flex;gap:var(--s2);align-items:baseline;flex-wrap:wrap;min-width:0}
#bjam b{font-weight:700;color:#c0362e}#bjam span{color:var(--muted);font-size:var(--t-sm)}:root[data-theme=dark] #bjam b{color:#ff8a80}
#bjam .jp{grid-column:2;height:5px;border-radius:3px;background:color-mix(in srgb,#dc4b3e 15%,transparent);overflow:hidden}
#bjam .jp span{display:block;height:100%;width:0;border-radius:3px;background:linear-gradient(90deg,#f59e0b,#dc4b3e);transition:width .8s}
#bjam.slow b{color:#b45309}
#navbar{bottom:0;inset-inline-start:12px;width:min(520px,calc(100% - 24px));padding:var(--s3) var(--s3) calc(var(--s3) + env(safe-area-inset-bottom));display:grid;grid-template-columns:88px 1fr 52px;align-items:center;gap:var(--s3);border-radius:var(--r-lg) var(--r-lg) 0 0;box-shadow:var(--sh-3)}
.neta{display:grid;justify-items:center;line-height:1.15}
.neta b{font:700 1.6rem/1.1 var(--font);font-variant-numeric:tabular-nums;color:var(--brand-ink)}
.neta>span{font-size:var(--t-sm);color:var(--muted);font-variant-numeric:tabular-nums}
#navbar .btn{min-height:52px;min-width:0;padding:0;border-radius:var(--r-md)}
#navbar .endbtn{border:0;background:color-mix(in srgb,var(--bad) 12%,var(--card));color:var(--bad);font-weight:700;font-size:var(--t-md)}
.moreopts{all:unset;cursor:pointer;justify-self:center;padding:var(--s2) var(--s3);font-size:var(--t-sm);color:var(--muted);border-radius:var(--r-pill)}
.moreopts[aria-expanded=true] span{display:inline-block;transform:rotate(180deg)}
#mute{font-size:20px}
#simb{position:fixed;z-index:11;top:auto;bottom:calc(150px + env(safe-area-inset-bottom));inset-inline-end:12px;font:600 var(--t-xs) var(--font);padding:6px 12px;border-radius:var(--r-pill);background:var(--grad-hot);color:#fff;opacity:.85}
#arrived{inset:auto;top:50%;left:50%;transform:translate(-50%,-50%);padding:28px 40px;font:700 var(--t-2xl) var(--display);text-align:center}
/* ---------- the car and the destination */
.car{width:46px;height:46px;filter:drop-shadow(0 2px 4px rgba(15,23,42,.3))}
.car.dot{width:22px;height:22px;border-radius:50%;background:var(--brand);border:4px solid #fff;box-shadow:0 0 0 0 color-mix(in srgb,var(--brand) 50%,transparent),var(--sh-1);animation:pulse 2.4s infinite}
@keyframes pulse{0%{box-shadow:0 0 0 0 color-mix(in srgb,var(--brand) 40%,transparent)}70%{box-shadow:0 0 0 18px transparent}100%{box-shadow:0 0 0 0 transparent}}
.pin{width:28px;height:28px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:var(--brand-ink);border:3px solid #fff;box-shadow:var(--sh-2)}
/* ---------- map chrome */
.maplibregl-popup-content{background:var(--card);color:var(--fg);border-radius:var(--r);padding:var(--s4);box-shadow:var(--sh-3)}
.maplibregl-popup-content .btn{min-height:46px}
.maplibregl-popup-close-button{color:var(--muted);font-size:20px;padding:2px 8px}
.maplibregl-popup-tip{display:none}
.maplibregl-ctrl-attrib{font-size:10px;opacity:.6}
.inc{font-size:24px;line-height:1;filter:drop-shadow(0 1px 2px rgba(0,0,0,.3))}
#toast{position:fixed;z-index:30;left:50%;bottom:calc(110px + env(safe-area-inset-bottom));transform:translateX(-50%);padding:12px 20px;border-radius:var(--r-pill);background:var(--fg);color:var(--bg);font-weight:500;box-shadow:var(--sh-3);max-width:calc(100% - 24px);text-align:center}
#toast.bad{background:var(--bad);color:#fff}
/* ---------- only a few round buttons, and only when they matter */
#fabs{position:fixed;z-index:12;inset-inline-end:12px;bottom:calc(16px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:var(--s3);align-items:center}
.fab{width:52px;height:52px;border-radius:50%;border:0;background:var(--card);display:grid;place-items:center;color:var(--fg2);box-shadow:var(--sh-2);transition:transform .12s}
.fab:active{transform:scale(.95)}.fab svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.fab b{font:700 1.25rem var(--font);color:#2563eb}
.fab.rep{color:var(--bad)}
body.nav #fabs{bottom:calc(96px + env(safe-area-inset-bottom))}
#recenter{position:static;min-height:0;padding:0}
/* ---------- speedometer: on the driving card; floating only while moving without a route */
#speedo{position:fixed;z-index:11;inset-inline-start:12px;bottom:calc(16px + env(safe-area-inset-bottom));width:84px;height:84px;border-radius:50%;background:var(--card);display:grid;place-items:center;align-content:center;box-shadow:var(--sh-2)}
#speedo .ring{position:absolute;inset:5px;width:calc(100% - 10px);height:calc(100% - 10px);transform:rotate(135deg);overflow:visible}
#speedo .trk{fill:none;stroke:var(--line);stroke-width:7;stroke-linecap:round;stroke-dasharray:235.6 314.2}
#speedo .arc{fill:none;stroke:url(#spdg);stroke-width:7;stroke-linecap:round;stroke-dasharray:0 314.2;transition:stroke-dasharray .6s}
#speedo b{position:relative;font:700 1.7rem/1 var(--font);font-variant-numeric:tabular-nums}#speedo>span{position:relative;font-size:.62rem;color:var(--muted)}
#speedo.over b{color:var(--bad)}#speedo.over .arc{stroke:var(--bad)}
#speedo .lim{position:absolute;top:-10px;inset-inline-end:-12px;width:40px;height:40px;border-radius:50%;background:#fff;border:4px solid #e0473c;color:#111;display:grid;place-items:center;font:700 .95rem/1 var(--font);font-variant-numeric:tabular-nums;box-shadow:var(--sh-1)}
body.preview #speedo{display:none}
body.nav #speedo{bottom:calc(96px + env(safe-area-inset-bottom))}
/* ---------- sheets */
.sheet{position:fixed;z-index:25;inset-inline:0;bottom:0;margin-inline:auto;width:min(620px,100%);padding:var(--s6) var(--s5) calc(var(--s5) + env(safe-area-inset-bottom));background:var(--bg);border-radius:var(--r-lg) var(--r-lg) 0 0;box-shadow:var(--sh-3);display:grid;gap:var(--s3);grid-template-columns:minmax(0,1fr);max-height:90vh;overflow:auto;animation:up .26s ease-out}
.sheet::before{content:"";position:absolute;top:8px;left:50%;transform:translateX(-50%);width:44px;height:5px;border-radius:5px;background:var(--line2)}
@keyframes up{from{transform:translateY(24px);opacity:0}to{transform:none;opacity:1}}
.sheet h2{margin:0;font:700 var(--t-xl)/1.2 var(--display)}
.sheet .x{position:absolute;inset-inline-end:var(--s3);top:var(--s3);width:40px;height:40px;border-radius:50%;border:0;background:var(--card);box-shadow:var(--sh-1);font-size:16px;color:var(--muted)}
#veil{position:fixed;inset:0;z-index:24;background:rgba(15,23,42,.22)}
.kicker.sect{margin:var(--s3) var(--s2) calc(-1 * var(--s1))}
.acctform{display:grid;gap:var(--s3)}
.acctform label{display:grid;gap:var(--s1);font-size:var(--t-sm);color:var(--muted);font-weight:600}
.acctform input{min-height:52px;padding:0 var(--s4);border:1px solid var(--line);border-radius:var(--r-sm);background:var(--card);color:var(--fg);font:500 var(--t-md) var(--font)}
.acctform input:focus{outline:2px solid var(--brand);outline-offset:0;border-color:transparent}
.acctform input[aria-invalid=true]{border-color:var(--bad,#d93636)}
.acctform .ferr{color:var(--bad,#d93636);font-weight:500;font-size:var(--t-sm)}
.pwrap{position:relative;display:grid}.pwrap input{padding-inline-end:56px}
.pwrap .eye{position:absolute;inset-inline-end:4px;top:50%;transform:translateY(-50%);width:48px;height:44px;border:0;background:transparent;color:var(--muted);border-radius:var(--r-sm);cursor:pointer;display:grid;place-items:center}
.pwrap .eye svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.8}
#ago[aria-busy=true]{opacity:.7;cursor:progress}
.aerr{color:var(--bad);font-size:var(--t-sm);font-weight:600}
.amsg{color:var(--fg2);font-size:var(--t-sm)}
.linkbtn{all:unset;cursor:pointer;justify-self:center;color:var(--brand-ink);font-size:var(--t-sm);font-weight:600;padding:var(--s2)}
.opt.acct .btn{min-height:42px;padding:0 var(--s4)}
.opt.acct .acctx{flex:1;min-width:0}
.av{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;font-size:24px;line-height:1;flex:none;background:var(--brand);color:#fff;font-weight:700}
.av.big{width:72px;height:72px;font-size:40px}
.phead{display:flex;gap:var(--s4);align-items:center;margin:var(--s2) 0 var(--s4)}.phead b{display:block;font-size:var(--t-lg)}.phead small{color:var(--muted)}
.avgrid{display:grid;grid-template-columns:repeat(8,1fr);gap:6px}
.avgrid button{all:unset;cursor:pointer;aspect-ratio:1;display:grid;place-items:center;font-size:24px;border-radius:12px;background:var(--card2)}
.avgrid button[aria-checked=true]{outline:3px solid var(--brand);background:var(--brand-soft)}
.avcols{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}
.avcols button{all:unset;cursor:pointer;width:34px;height:34px;border-radius:50%}
.avcols button[aria-checked=true]{outline:3px solid var(--fg);outline-offset:2px}
.pmore{margin-top:var(--s3);border-top:1px solid var(--line);padding-top:var(--s3)}.pmore summary{cursor:pointer;font-weight:600;color:var(--fg2);padding:var(--s2) 0}
.pmore.danger summary{color:var(--bad)}
#psignout{width:100%;margin-top:var(--s3)}
.group{background:var(--card);border-radius:var(--r);box-shadow:var(--sh-1);padding:0 var(--s4)}
.opt{display:flex;gap:var(--s3);align-items:center;justify-content:space-between;padding:var(--s3) 0;border-bottom:1px solid var(--line);flex-wrap:wrap}
.group>.opt:last-child,.group>.opt:has(+ .poileg:last-child){border-bottom:0}
.opt>div:first-child{flex:1 1 160px;min-width:0}.opt:has(>.tog){flex-wrap:nowrap} /* a switch stays beside its text, however long */
.opt b{display:block;font-weight:500}.opt small{color:var(--muted);font-size:var(--t-sm)}
.tog{flex:none;width:52px;height:32px;border-radius:16px;border:0;background:var(--line2);position:relative;transition:background .2s}
.tog::after{content:"";position:absolute;top:3px;inset-inline-start:3px;width:26px;height:26px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.2);transition:inset-inline-start .2s}
.tog[aria-checked=true]{background:var(--brand)}.tog[aria-checked=true]::after{inset-inline-start:23px}
.seg{display:inline-flex;border-radius:var(--r-sm);background:var(--card2);padding:3px;gap:2px;flex-wrap:wrap}
.seg button{min-height:40px;padding:0 var(--s3);border:0;border-radius:9px;background:transparent;font-weight:500;color:var(--muted);font-size:var(--t-sm)}
.seg button[aria-pressed=true]{color:var(--fg);background:var(--card);box-shadow:var(--sh-1);font-weight:600}
.repgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:var(--s2)}
.repgrid button{min-height:104px;border:0;border-radius:var(--r);background:var(--card);box-shadow:var(--sh-1);display:grid;place-items:center;align-content:center;gap:var(--s2);font-weight:500;font-size:var(--t-sm)}
.repgrid button:active{background:var(--brand-soft)}
.repgrid button i{font-style:normal;font-size:38px;line-height:1}
/* ---------- markers */
.rep-m{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;font-size:21px;background:var(--card);border:2px solid var(--bad);box-shadow:var(--sh-2)}
.rep-m.police{border-color:#3b82f6}
.fuel-m{width:38px;height:38px;border-radius:50%;display:grid;place-items:center;font-size:19px;background:var(--card);border:2px solid var(--ok);box-shadow:var(--sh-2);cursor:pointer}
.fuel-m.stop{border-color:var(--brand);width:44px;height:44px;border-width:3px}
.park-m{width:38px;height:38px;border-radius:12px;display:grid;place-items:center;font:700 1.2rem var(--font);background:#2563eb;color:#fff;border:3px solid #fff;box-shadow:var(--sh-2)}
#ask{position:fixed;z-index:20;left:50%;transform:translateX(-50%);bottom:calc(190px + env(safe-area-inset-bottom));padding:var(--s3);display:flex;gap:var(--s2);align-items:center;font-weight:600;flex-wrap:wrap;justify-content:center;max-width:calc(100% - 24px)}
#ask .btn{min-height:48px}
/* ---------- lists (turns, fuel, nearby, favourites) */
.list{display:grid;gap:var(--s2)}
.list>button,.list>div{all:unset;cursor:pointer;display:grid;grid-template-columns:auto 1fr auto;gap:2px var(--s3);align-items:center;padding:var(--s3);border-radius:var(--r);background:var(--card);box-shadow:var(--sh-1)}
.list .ic{width:44px;height:44px;display:grid;place-items:center;border-radius:var(--r-sm);background:var(--brand);font-size:22px}
.list .ic svg{width:32px;height:32px}
.list .ic.brand{background:#fff;border:1px solid var(--line)}.list .ic.brand img{width:30px;height:30px;object-fit:contain}
.list .tx{font-weight:500;line-height:1.25}.list .sub{grid-column:2/-1;color:var(--muted);font-size:var(--t-sm);display:flex;gap:var(--s2);align-items:center;flex-wrap:wrap}
.list .sub .go{margin-inline-start:auto}
.list .d{font-weight:600;font-size:var(--t-sm);color:var(--brand-ink);white-space:nowrap;direction:ltr;font-variant-numeric:tabular-nums}
.list .msg{padding:var(--s3) 4px;color:var(--muted);box-shadow:none;background:none}
.list>.frow{cursor:default;grid-template-columns:1fr auto auto;gap:var(--s1);padding:var(--s1) var(--s2)}
.frow .fmain{all:unset;cursor:pointer;display:grid;grid-template-columns:auto 1fr;gap:2px var(--s3);align-items:center;padding:var(--s2) 4px;border-radius:var(--r-sm);min-width:0}
.frow .fmain:focus-visible{outline:3px solid var(--brand)}
.frow .fa{width:44px;height:44px;border:0;border-radius:var(--r-sm);background:var(--card2);color:var(--fg2);font-size:18px;cursor:pointer}
.frow .frename{min-height:44px;border:1px solid var(--brand);border-radius:var(--r-sm);padding:0 var(--s2);font:500 var(--t-md) var(--font);background:var(--card);color:var(--fg);min-width:0;width:100%}
.list .go{min-height:40px;padding:0 var(--s3);font-size:var(--t-sm)}
.stopbar{display:flex;gap:var(--s2);align-items:center;justify-content:space-between;padding:var(--s2) var(--s2) var(--s2) var(--s3);border-radius:var(--r);background:color-mix(in srgb,var(--ok) 8%,var(--card));color:var(--ok);font-weight:500}
.stopbar .btn{min-height:40px;font-size:var(--t-sm);padding:0 var(--s3)}
.poileg{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:var(--s2) var(--s3);padding:var(--s2) 0 var(--s3)}
.poileg>span{display:flex;gap:var(--s2);align-items:center;font-size:var(--t-sm)}.poileg svg{flex:none}
.prices{grid-column:2/-1;display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.pc{display:inline-flex;gap:6px;align-items:baseline;padding:4px 10px;border-radius:var(--r-pill);background:var(--card2);font-size:var(--t-xs);color:var(--muted)}
.pc b{font-weight:700;font-size:var(--t-sm);color:var(--fg);direction:ltr;font-variant-numeric:tabular-nums}.pc.best{background:color-mix(in srgb,var(--ok) 12%,var(--card))}.pc.best b{color:var(--ok)}
.pc.max{background:transparent;border:1px dashed var(--line2)}.pc i{font-style:normal;font-size:.7rem;opacity:.8}
.pc.list{background:transparent;border:1px solid var(--line2)}
.colists{margin:var(--s2) 0;padding:var(--s2) var(--s3);border-radius:var(--r);background:var(--card);box-shadow:var(--sh-1)}
.colists summary{cursor:pointer;font-weight:600;min-height:32px;display:flex;align-items:center}
.cotab{display:grid;grid-template-columns:minmax(84px,1.3fr) repeat(4,minmax(0,1fr));gap:6px var(--s3);font-size:var(--t-sm);margin-top:var(--s2);align-items:baseline}
.cotab .h{color:var(--muted);font-size:var(--t-xs)}.cotab b{direction:ltr;font-variant-numeric:tabular-nums;font-weight:600;text-align:start}.cotab .cap{grid-column:1/-1;color:var(--muted);font-size:var(--t-xs)}
.cotab a{color:var(--brand-ink);font-size:var(--t-xs)}
.prices .upd{all:unset;cursor:pointer;padding:4px 10px;border-radius:var(--r-pill);color:var(--brand-ink);font-size:var(--t-xs);background:var(--brand-soft)}
.official{padding:var(--s3) var(--s4);border-radius:var(--r);background:var(--card);font-size:var(--t-sm);color:var(--muted);line-height:1.5}.official b{color:var(--fg)}
.fsort{display:flex;gap:2px;flex-wrap:wrap}
.pform{display:grid;gap:var(--s3)}.pform label{display:flex;gap:var(--s3);align-items:center;justify-content:space-between;font-weight:500}
.pform input{width:150px;min-height:50px;padding:0 var(--s3);border:1px solid var(--line);border-radius:var(--r-sm);background:var(--card);font:700 1.15rem var(--font);direction:ltr;text-align:center}
.pform input:focus{outline:0;border-color:var(--brand);box-shadow:0 0 0 4px var(--brand-soft)}
/* ---------- place card */
.sheet.place{padding-top:0;gap:var(--s3);background:var(--card)}
.plhero{--pc:#14b8a6;position:relative;margin:0 calc(-1 * var(--s5));height:150px;display:grid;place-items:center;border-radius:var(--r-lg) var(--r-lg) 0 0;overflow:hidden;background:linear-gradient(180deg,color-mix(in srgb,var(--pc) 12%,var(--card)),var(--card))}
.plhero.photo{height:210px}.plhero.photo>img{width:100%;height:100%;object-fit:cover;display:block}
.plhero .logo{width:92px;height:92px;border-radius:50%;background:#fff;display:grid;place-items:center;border:3px solid var(--pc);box-shadow:var(--sh-2);overflow:hidden}
.plhero .logo img{width:62px;height:62px;object-fit:contain}
.plhero.photo .logo{position:absolute;bottom:14px;inset-inline-start:18px;width:66px;height:66px}.plhero.photo .logo img{width:44px;height:44px}
.sheet.place::before{z-index:2}.sheet.place .x{z-index:2}
.plhead{display:flex;gap:var(--s2);align-items:center;flex-wrap:wrap}.plhead h2{font-size:var(--t-xl)}
.plcat{--pc:#14b8a6;padding:3px 10px;border-radius:var(--r-pill);background:color-mix(in srgb,var(--pc) 12%,transparent);color:var(--pc);font-size:var(--t-xs);font-weight:600}
.plmeta{display:flex;gap:var(--s3);flex-wrap:wrap;align-items:center;color:var(--muted);font-size:var(--t-sm)}
#plrate{color:#d39a1c;font-weight:700}#plopen.ok{color:var(--ok);font-weight:600}#plopen.closed{color:var(--bad);font-weight:600}
.place a.btn{text-decoration:none;color:var(--fg);flex:1 1 auto}
/* ---------- small pieces */
.when{display:grid;gap:var(--s3)}.when input[type=time]{min-height:56px;padding:0 var(--s4);border:1px solid var(--line);border-radius:var(--r-sm);background:var(--card);font:700 1.4rem var(--font);color:var(--fg);direction:ltr;width:100%}
.linkbox{display:flex;gap:var(--s2)}.linkbox input{flex:1;min-width:0;min-height:50px;padding:0 var(--s3);border:1px solid var(--line);border-radius:var(--r-sm);background:var(--card);direction:ltr;font-size:var(--t-sm)}
.r6{display:grid;gap:6px;padding:var(--s3);border-radius:var(--r);background:var(--card2)}
.r6h{font-weight:600}.r6p{display:flex;flex-wrap:wrap;gap:6px}.r6p .pc span{font-size:var(--t-xs)}
#voicepop,#morepop{z-index:21;bottom:calc(92px + env(safe-area-inset-bottom));inset-inline-end:12px;padding:6px;display:grid;gap:2px;min-width:220px;box-shadow:var(--sh-3)}
#voicepop{inset-inline-end:80px;bottom:calc(150px + env(safe-area-inset-bottom))}
#voicepop button,#morepop button{all:unset;cursor:pointer;display:flex;gap:var(--s3);align-items:center;padding:var(--s3) var(--s4);border-radius:var(--r-sm);font-weight:500}
#voicepop button i,#morepop button i{font-style:normal;font-size:20px}#voicepop button[aria-checked=true]{background:var(--brand-soft);color:var(--brand-ink);font-weight:600}
#voicepop button:active,#morepop button:active{background:var(--card2)}
#note{z-index:22;top:calc(max(12px,env(safe-area-inset-top)) + 4px);left:50%;transform:translateX(-50%);display:flex;gap:var(--s3);align-items:center;padding:var(--s3) var(--s4);max-width:min(520px,calc(100% - 24px));cursor:pointer;animation:up .25s ease-out;box-shadow:var(--sh-3)}
#note i{font-style:normal;font-size:24px}#note b{font-weight:700}#note span{color:var(--muted)}#note div{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
[hidden]{display:none!important}
/* ---------- phones */
@media (max-width:600px){
  #search,#banner{inset-inline-start:8px;width:calc(100% - 16px)}
  #preview,#navbar{inset-inline-start:0;width:100%}
  #search{top:max(8px,env(safe-area-inset-top));padding:var(--s1) var(--s3) var(--s3);gap:var(--s2)}
  .pills button{min-height:42px;font-size:var(--t-sm)}
  #cats button{width:68px;min-height:68px}
  #pname{font-size:1.7rem}.stat .v{font-size:1.08rem}.stat .v svg{width:20px;height:20px}.stat{padding:0 4px}
  #banner{top:max(6px,env(safe-area-inset-top));padding:var(--s3) var(--s4);gap:0 var(--s3)}
  #bi{width:52px;height:52px;border-radius:14px}#bi svg{width:42px;height:42px}
  #bd{font-size:1.6rem}#bt{font-size:var(--t-md);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
  #bthen{display:none!important}
  .ln{width:44px;height:46px;flex-basis:44px}.ln svg{width:36px;height:36px}.lanes{padding:4px 6px}
  .neta b{font-size:1.4rem}
  .repgrid button{min-height:92px}
}
@media (max-width:380px){#navbar{grid-template-columns:76px 1fr 48px}.pills button{padding:0 var(--s2)}}
/* ---------- short landscape screens */
@media (max-height:520px) and (min-width:601px){
  #search,#banner,#navbar{inset-inline-start:8px;width:min(500px,calc(100% - 90px))}
  #preview{width:min(520px,calc(100% - 90px));max-height:calc(100vh - 8px)}
  #navbar{bottom:0}
  #bthen{display:none!important}#bi{width:48px;height:48px}#bi svg{width:38px;height:38px}#bd{font-size:1.5rem}#banner{padding:var(--s2) var(--s4)}
  body.nav #fabs{bottom:12px}
  .repgrid{grid-template-columns:repeat(5,1fr)}.repgrid button{min-height:76px}
  .sheet{max-height:94vh}
}
:focus-visible{outline:3px solid var(--brand);outline-offset:2px}
.sbar input:focus-visible{outline:0}
@media (prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}`;

/** Client app. Runs as a module after MapLibre loads. */
const APP = String.raw`
const NAVCORE=(function(){var __name=(f)=>f;return (${'__CORE__'})();})();
const $=(s)=>document.querySelector(s);
const F=(s,...a)=>String(s).replace(/\{(\d)\}/g,(_,i)=>a[i]??'');
const store={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
let toastT;function toast(m,bad){const t=$('#toast');t.textContent=m;t.className=bad?'bad':'';t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>t.hidden=true,3200);}
// In the Android app (HN_APK): the phone answers routes and searches itself when the internet doesn't.
const APK=!!window.HN_APK;
async function offlineApi(path){const u=new URL(path,location.origin),q=(k)=>u.searchParams.get(k),pt=(s)=>s?s.split(',').map(Number):null;
  if(u.pathname==='/api/route'){const av=(q('avoid')||'').split(',');return HNOffline.route(pt(q('from')),pt(q('to')),LANG,{tolls:av.includes('tolls'),areas:av.includes('areas')},pt(q('via')));}
  if(u.pathname==='/api/search'){const la=q('lat'),lo=q('lon');return HNOffline.search(q('q')||'',LANG,la&&lo?[+lo,+la]:null);}
  return null;}
async function api(path){
  if(APK)path+=(path.includes('?')?'&':'?')+'lang='+LANG; // the app's page, not a cookie, says the language
  if(APK&&window.HNOffline&&/^\/api\/(route|search)\?/.test(path)){
    let d=null;try{const c=new AbortController();const t=setTimeout(()=>c.abort(),7000);const r=await fetch(path,{headers:{'x-hn':'1'},signal:c.signal});clearTimeout(t);d=r.ok?await r.json():null;}catch(e){}
    if(!d||!d.ok){d=await offlineApi(path);if(!d||!d.ok){const e=new Error('offline');e.status=404;throw e;}}
    return d;}
  if(navigator.onLine===false){const e=new Error('offline');e.status=0;throw e;}
  // a server that never answers must not leave the app waiting: give up after 15 s
  const c=new AbortController(),tm=setTimeout(()=>c.abort(),15000);let r;
  try{r=await fetch(path,{headers:{'x-hn':'1'},signal:c.signal});}catch(x){const e=new Error(c.signal.aborted?'timeout':'network');e.status=0;throw e;}finally{clearTimeout(tm);}
  const d=await r.json().catch(()=>({ok:false}));if(!r.ok||!d.ok){const e=new Error(d.error||'error');e.status=r.status;throw e;}return d;}

// ---------- icons (never mirrored: left is always left)
function arrowPath(deg){const r=deg*Math.PI/180,ex=24+17*Math.sin(r),ey=24-17*Math.cos(r);
  const h=(a)=>{const q=(deg+180+a)*Math.PI/180;return (ex+9*Math.sin(q)).toFixed(1)+' '+(ey-9*Math.cos(q)).toFixed(1);};
  return 'M24 44V24L'+ex.toFixed(1)+' '+ey.toFixed(1)+'M'+h(-35)+'L'+ex.toFixed(1)+' '+ey.toFixed(1)+'L'+h(35);}
const ANG={straight:0,'slight-right':45,right:90,'sharp-right':135,'slight-left':-45,left:-90,'sharp-left':-135,'fork-right':35,'fork-left':-35};
function icon(key,color){color=color||'#ffffff';let d;
  if(key==='uturn')d='M30 44V20a8 8 0 0 0-16 0v16M8 30l6 7 6-7';
  else if(key==='uturn-right')d='M18 44V20a8 8 0 0 1 16 0v16M40 30l-6 7-6-7';
  else if(key==='arrive')d='M24 44V8M24 8h16l-5 6 5 6H24';
  else if(key&&key.startsWith('roundabout')){const n=+(key.split('-')[1]||0);const a=[90,90,0,-90,-150][n]??0;const r=a*Math.PI/180;
    const sx=24+8*Math.sin(r),sy=22-8*Math.cos(r),ex=24+20*Math.sin(r),ey=22-20*Math.cos(r);
    return '<svg viewBox="0 0 48 48" fill="none" stroke="'+color+'" stroke-width="4.5" stroke-linecap="square"><circle cx="24" cy="22" r="8"/><path d="M24 44V30M'+sx.toFixed(1)+' '+sy.toFixed(1)+'L'+ex.toFixed(1)+' '+ey.toFixed(1)+'"/></svg>';}
  else d=arrowPath(ANG[key]??0);
  return '<svg viewBox="0 0 48 48" fill="none" stroke="'+color+'" stroke-width="4.5" stroke-linecap="square" stroke-linejoin="miter">'+'<path d="'+d+'"/></svg>';}

// Lanes, left to right as the driver sees them (never mirrored); the ones to take are lit.
function lanePaths(dirs){return dirs.map(k=>k==='uturn'?'M30 44V20a8 8 0 0 0-16 0v16M8 30l6 7 6-7':k==='uturn-right'?'M18 44V20a8 8 0 0 1 16 0v16M40 30l-6 7-6-7':arrowPath(ANG[k]??0));}
// Lanes drawn as the road itself: asphalt, dashed lines between lanes, the lanes to take filled, and in
// them only the arrow of the way we go lit (a straight-or-right lane before a right turn lights "right").
const laneSide=(k)=>k.includes('left')||k==='uturn'?'left':k.includes('right')?'right':'straight';
function lanesEl(lanes,small,turn){const box=document.createElement('div');box.className='lanes'+(small?' sm':'');box.setAttribute('aria-label',L.lanes);
  const want=turn?laneSide(turn):null;
  for(const l of lanes){const dirs=l.d.length?l.d:['straight'];const sp=document.createElement('span');sp.className='ln'+(l.ok?' on':'');
    const lit=l.ok?(want&&dirs.some(d=>laneSide(d)===want)?dirs.filter(d=>laneSide(d)===want):dirs):[];
    const path=(ds,stroke,w)=>lanePaths(ds).map(d=>'<path d="'+d+'" stroke="'+stroke+'" stroke-width="'+w+'"/>').join('');
    sp.innerHTML='<svg viewBox="0 0 48 48" fill="none" stroke-linecap="round" stroke-linejoin="round">'
      +path(dirs.filter(d=>!lit.includes(d)),l.ok?'rgba(255,255,255,.45)':'rgba(255,255,255,.38)',4.5)+path(lit,'#fff',6.5)+'</svg>';box.appendChild(sp);}
  return box;}

// ---------- map
const dark=()=>document.documentElement.getAttribute('data-theme')!=='light';
const styleUrl=()=>APK?location.origin+'/styles/'+(dark()?'dark':'positron')+'.json':TILES+'/styles/'+(dark()?'dark':'positron');
let TRAFFIC=false,trafficOn=store.get('hn_traffic',true),cams=[],routes=null,routeIdx=0,routeFactor=1;
const map=new ml.Map({container:'map',style:styleUrl(),center:store.get('hn_last',[34.7818,32.0853]),zoom:13,attributionControl:false,
  pitchWithRotate:true,dragRotate:true,maxPitch:80,fadeDuration:0,
  // our own API needs the app header (it keeps other sites from using it)
  transformRequest:(url)=>url.startsWith(location.origin+'/api/')?{url,headers:{'x-hn':'1'}}:{url}});
map.addControl(new ml.AttributionControl({compact:true,customAttribution:'Routing © <a href="https://project-osrm.org" target="_blank" rel="noopener">OSRM</a> · Search © <a href="https://photon.komoot.io" target="_blank" rel="noopener">Photon</a>'}),LANG==='he'?'top-left':'top-right');
let routeData=null,remainData=null;
// Labels: Hebrew: name:he; else the local name if it's Hebrew or Latin; else English / Latin letters (never Armenian etc.)
function nameExpr(){const first=['slice',['coalesce',['get','name'],''],0,1];
  const readableLocal=['any',['all',['>=',first,'\u0590'],['<=',first,'\u05FF']],['<',first,'\u0250']];
  const latin=['coalesce',['get','name:en'],['get','name:latin'],['get','name_int'],['get','name']];
  return LANG==='he'?['coalesce',['get','name:he'],['case',readableLocal,['get','name'],latin]]:['case',['<',first,'\u0250'],['coalesce',['get','name:en'],['get','name']],latin];}
function labelLang(){const f=nameExpr();
  for(const l of map.getStyle().layers){if(l.type!=='symbol')continue;const tf=l.layout&&l.layout['text-field'];if(!tf)continue;const s=JSON.stringify(tf);
    if(s.includes('name'))try{map.setLayoutProperty(l.id,'text-field',f);}catch(e){}}}
function addRouteLayers(){
  if(!map.getSource('route'))map.addSource('route',{type:'geojson',data:{type:'FeatureCollection',features:[]}});
  if(!map.getSource('alts'))map.addSource('alts',{type:'geojson',data:{type:'FeatureCollection',features:[]}});
  if(!map.getSource('cams'))map.addSource('cams',{type:'geojson',data:{type:'FeatureCollection',features:[]}});
  const before=map.getStyle().layers.find(l=>l.type==='symbol')?.id;
  if(TRAFFIC&&!map.getSource('traffic'))map.addSource('traffic',{type:'raster',tiles:[location.origin+'/api/traffic/{z}/{x}/{y}.png?dark='+(dark()?1:0)],tileSize:256,maxzoom:18,attribution:'Traffic © TomTom'});
  if(TRAFFIC&&!map.getLayer('traffic'))map.addLayer({id:'traffic',type:'raster',source:'traffic',layout:{visibility:trafficOn?'visible':'none'},paint:{'raster-opacity':.85}},before);
  if(!map.getLayer('alts-line'))map.addLayer({id:'alts-line',type:'line',source:'alts',layout:{'line-join':'round','line-cap':'round'},paint:{'line-color':dark()?'#4f5f64':'#a9b7bd','line-width':['interpolate',['linear'],['zoom'],10,4,16,9],'line-opacity':.9}},before);
  if(!map.getLayer('route-glow'))map.addLayer({id:'route-glow',type:'line',source:'route',layout:{'line-join':'round','line-cap':'round'},paint:{'line-color':dark()?'#2dd4bf':'#2dd4bf','line-width':['interpolate',['linear'],['zoom'],10,14,16,30,19,50],'line-blur':['interpolate',['linear'],['zoom'],10,4,16,8],'line-opacity':dark()?.18:.28}},before);
  if(!map.getLayer('route-casing'))map.addLayer({id:'route-casing',type:'line',source:'route',layout:{'line-join':'round','line-cap':'round'},paint:{'line-color':dark()?'#10201d':'#ffffff','line-width':['interpolate',['linear'],['zoom'],10,8,16,17,19,30],'line-opacity':.95}},before);
  if(!map.getLayer('route-line'))map.addLayer({id:'route-line',type:'line',source:'route',layout:{'line-join':'round','line-cap':'round'},paint:{'line-color':dark()?'#2dd4bf':'#14b8a6','line-width':['interpolate',['linear'],['zoom'],10,4.5,16,11,19,22]}},before);
  if(!map.getSource('jams'))map.addSource('jams',{type:'geojson',data:{type:'FeatureCollection',features:[]}});
  if(!map.getLayer('route-core'))map.addLayer({id:'route-core',type:'line',source:'route',layout:{'line-join':'round','line-cap':'round'},paint:{'line-color':'#ffffff','line-width':['interpolate',['linear'],['zoom'],10,1,16,2,19,4],'line-opacity':dark()?.18:.22}},before);
  if(!map.getLayer('cams-dot'))map.addLayer({id:'cams-dot',type:'circle',source:'cams',minzoom:9,paint:{'circle-radius':['interpolate',['linear'],['zoom'],9,3,14,9],'circle-color':['case',['get','alert'],'#e0473c','#8a9894'],'circle-stroke-color':'#fff','circle-stroke-width':2}});
  if(!map.getLayer('cams-lim'))map.addLayer({id:'cams-lim',type:'symbol',source:'cams',minzoom:13,filter:['all',['get','alert'],['>',['get','limit'],0]],layout:{'text-field':['to-string',['get','limit']],'text-size':12,'text-offset':[0,1.4],'text-font':['Noto Sans Regular'],'text-allow-overlap':true},paint:{'text-color':dark()?'#fff':'#111','text-halo-color':dark()?'#000':'#fff','text-halo-width':1.5}});
  // jams on the route: red (or orange when only slow), drawn over the route, with how long they take
  if(!map.getLayer('jams-line'))map.addLayer({id:'jams-line',type:'line',source:'jams',layout:{'line-join':'round','line-cap':'round'},
    filter:['==',['geometry-type'],'LineString'],paint:{'line-color':['get','color'],'line-width':['interpolate',['linear'],['zoom'],10,5,16,12,19,24]}},before);
  if(!map.getSource('signals'))map.addSource('signals',{type:'geojson',data:{type:'FeatureCollection',features:[]}});
  if(!map.hasImage('hn-signal'))map.addImage('hn-signal',sigImage(),{pixelRatio:2});
  const sigLayout={'icon-image':'hn-signal','icon-size':['interpolate',['linear'],['zoom'],12,.6,16,1.05,19,1.4],'icon-allow-overlap':false,'icon-padding':1,'icon-rotation-alignment':'viewport'};
  if(!map.getLayer('sig-all'))map.addLayer({id:'sig-all',type:'symbol',source:'signals',minzoom:15.5,filter:['==',['get','r'],0],layout:sigLayout,paint:{'icon-opacity':.85}});
  if(!map.getLayer('sig-route'))map.addLayer({id:'sig-route',type:'symbol',source:'signals',minzoom:12.5,filter:['==',['get','r'],1],layout:{...sigLayout,'icon-allow-overlap':true}});
  drawRoute();drawAlts();drawCams();drawJams();drawSignals();}
// ---------- traffic lights (OpenStreetMap): those on the route from zoom 12.5, all of them close up
const SIG_T=0.05;let sigTiles={},sigMiss={},sigFor=null,sigCount=null;
const sigTile=(lon,lat)=>Math.floor(lon/SIG_T)+':'+Math.floor(lat/SIG_T);
function sigImage(){const c=document.createElement('canvas');c.width=28;c.height=60;const x=c.getContext('2d');if(!x.roundRect)x.roundRect=function(a,b,w,h){this.rect(a,b,w,h);};
  x.fillStyle='#ffffff';x.beginPath();x.roundRect(1,1,26,58,9);x.fill();x.fillStyle='#2b3338';x.beginPath();x.roundRect(3,3,22,54,8);x.fill();
  [['#ef4444',13],['#f5b301',30],['#22c55e',47]].forEach(([col,y])=>{x.fillStyle=col;x.beginPath();x.arc(14,y,6.5,0,Math.PI*2);x.fill();});
  return x.getImageData(0,0,28,60);}
async function loadSignals(tiles,tries,force){tries=tries||0;const now=Date.now();const need=tiles.filter(t=>!sigTiles[t]&&(force||tries||!(now-(sigMiss[t]||0)<60000))).slice(0,36);if(!need.length){drawSignals();return;}
  for(let i=0;i<need.length;i+=12){const part=need.slice(i,i+12);try{const d=await api('/api/signals?tiles='+part.join(';'));for(const t of part){if(d.tiles&&d.tiles[t])sigTiles[t]=d.tiles[t];else sigMiss[t]=Date.now();}}catch(e){for(const t of part)sigMiss[t]=Date.now();}}
  drawSignals();
  if(tries<5&&need.some(t=>!sigTiles[t]))setTimeout(()=>loadSignals(tiles,tries+1),6000+tries*4000);}
function routeTiles(g){const set=new Set(),step=Math.max(1,Math.floor(g.length/600));for(let i=0;i<g.length;i+=step)set.add(sigTile(g[i][0],g[i][1]));const e=g[g.length-1];set.add(sigTile(e[0],e[1]));return [...set].slice(0,60);}
function sigRoute(){if(!route||mode==='browse'||sigFor===route)return;sigFor=route;sigCount=null;loadSignals(routeTiles(route.geometry),0,true);}
function drawSignals(){const s=map.getSource('signals');if(!s)return;const pts=[];for(const t in sigTiles)pts.push(...sigTiles[t]);
  const on=new Set(),snap={};sigCount=null;
  if(route&&mode!=='browse'){const g=route.geometry,cum=NAVCORE.cumulative(g);let w=180,so=90,e=-180,n=-90;for(const [a,b] of g){if(a<w)w=a;if(a>e)e=a;if(b<so)so=b;if(b>n)n=b;}
    /* OSM puts a light on every approach of a junction (and on the crossing streets): keep those on our own
       line, group them by junction, and show one per junction, the first one we reach (our direction). */
    const cand=[];pts.forEach((p,i)=>{if(p[0]<w-.001||p[0]>e+.001||p[1]<so-.001||p[1]>n+.001)return;const pr=NAVCORE.project(g,cum,p);if(pr.offset<12)cand.push({i,a:pr.along,pt:pr.point});});
    cand.sort((x,y)=>x.a-y.a);const done=mode==='nav'&&lastProg?lastProg.along-15:-1e9;let c=0,last=-1e9;
    for(const x of cand){if(x.a-last>60){c++;if(x.a>done){on.add(x.i);snap[x.i]=x.pt;}}last=x.a;}sigCount=c;}
  s.setData({type:'FeatureCollection',features:pts.map((p,i)=>({type:'Feature',properties:{r:on.has(i)?1:0},geometry:{type:'Point',coordinates:snap[i]||p}}))});
  if(map.getLayer('sig-all'))map.setLayoutProperty('sig-all','visibility',route&&mode!=='browse'?'none':'visible');
  const ps=$('#psig');if(ps){ps.hidden=!sigCount;ps.textContent=sigCount?'🚦 '+F(L.signals_on_route,sigCount):'';}}
map.on('moveend',()=>{if(map.getZoom()<15)return;const b=map.getBounds(),t=[];for(let x=Math.floor(b.getWest()/SIG_T);x<=Math.floor(b.getEast()/SIG_T);x++)for(let y=Math.floor(b.getSouth()/SIG_T);y<=Math.floor(b.getNorth()/SIG_T);y++)t.push(x+':'+y);if(t.length<=6)loadSignals(t);});
function drawAlts(){const s=map.getSource('alts');if(!s)return;const f=(mode==='preview'&&routes)?routes.map((r,i)=>i===routeIdx?null:{type:'Feature',properties:{i},geometry:{type:'LineString',coordinates:r.geometry}}).filter(Boolean):[];
  s.setData({type:'FeatureCollection',features:f});}
function drawCams(){const s=map.getSource('cams');if(!s)return;s.setData({type:'FeatureCollection',features:cams.map(c=>({type:'Feature',properties:{id:c.id,alert:!!c.alert,limit:c.limit||0},geometry:{type:'Point',coordinates:[c.lon,c.lat]}}))});}
// ---------- jams: TomTom's slow stretches on the route (with the delay), and drivers' "jam" reports
let jams=[];
const JAM_RED='#d9433b',JAM_ORANGE='#ec9a2e';
/** The route's jams as stretches of its own line (from, to in metres), worst first. */
function routeJams(r){if(!r)return [];const g=r.geometry,cum=NAVCORE.cumulative(g),out=[];let hint=0;
  for(const j of r.jams||[]){const a=NAVCORE.project(g,cum,j.a,hint),b=NAVCORE.project(g,cum,j.b,a.seg);
    if(a.offset>60||b.offset>60||b.along<=a.along)continue;hint=a.seg;
    const slow=j.mag<=1&&(j.kmh==null||j.kmh>=20);out.push({from:a.along,to:b.along,delay:j.delay,color:slow?JAM_ORANGE:JAM_RED,src:'tt'});}
  return out;}
/** Drivers' jam reports on this route: the next ~600 m from the report are marked (no delay known). */
function reportJams(){if(!route||!trk)return [];return reps.filter(r=>r.kind==='jam'&&r.along!=null).map(r=>({from:Math.max(0,r.along-100),to:r.along+600,delay:0,color:JAM_RED,src:'rep'}));}
function sliceLine(g,cum,a,b){const pa=NAVCORE.pointAt(g,cum,a),pb=NAVCORE.pointAt(g,cum,b);const c=[pa.point];for(let i=pa.seg+1;i<=pb.seg;i++)c.push(g[i]);c.push(pb.point);return c;}
function drawJams(){sigRoute();const s=map.getSource('jams');if(!s)return;if(!route||mode==='browse'){jams=[];s.setData({type:'FeatureCollection',features:[]});return;}
  const g=route.geometry,cum=trk?trk.cum:NAVCORE.cumulative(g);jams=routeJams(route).concat(reportJams());
  const past=mode==='nav'&&lastProg?lastProg.along:0;
  const feats=[];
  for(const j of jams){if(j.to<=past)continue;const a=Math.max(j.from,past),props={color:j.color,label:j.delay>=60?F(L.jam_min,Math.round(j.delay/60)):j.src==='rep'?L.jam_reported:''};
    feats.push({type:'Feature',properties:props,geometry:{type:'LineString',coordinates:sliceLine(g,cum,a,j.to)}});
}
  s.setData({type:'FeatureCollection',features:feats});}
let jamSaid=new Set(),jamT=0;
/** The jam status bar: how far to the jam and what it costs; once in it, how much is left. */
function jamBar(p,ahead,inside){const bar=$('#bjam');const j=inside||ahead;if(!j){bar.hidden=true;return;}
  const len=j.to-j.from,mins=j.delay>=60?Math.round(j.delay/60):0;
  const main=inside?L.jam_in:F(L.jam_bar_ahead,NAVCORE.shortDistance(j.from-p.along,LANG));
  const left=inside?j.to-p.along:len;
  const sub=[mins?F(L.jam_bar_min,mins):j.src==='rep'?L.jam_reported:L.jam_slow,inside?F(L.jam_bar_left,NAVCORE.shortDistance(left,LANG)):F(L.jam_bar_len,NAVCORE.shortDistance(len,LANG))].join(' · ');
  const fill=inside?Math.min(1,(p.along-j.from)/Math.max(1,len)):Math.max(0,Math.min(1,1-(j.from-p.along)/3000));
  $('#bjamt').textContent=main;$('#bjams').textContent=sub;$('#bjamf').style.width=Math.round(fill*100)+'%';
  bar.classList.toggle('slow',j.color===JAM_ORANGE);bar.classList.toggle('in',!!inside);bar.hidden=false;}
/** While driving: say once that a jam is coming, show it on the alert chip. */
function jamAlert(p){const ahead=jams.filter(j=>j.from>p.along&&j.from-p.along<3000).sort((a,b)=>a.from-b.from)[0];
  if(Date.now()-jamT>30000){jamT=Date.now();drawJams();}
  if(Date.now()-(window.__sigT||0)>8000){window.__sigT=Date.now();drawSignals();}
  jamBar(p,ahead,jams.find(j=>j.from<=p.along&&j.to>p.along));
  if(!ahead)return null;const d=ahead.from-p.along,key=Math.round(ahead.from);
  if(d<2000&&!jamSaid.has(key)){jamSaid.add(key);say(F(L.jam_ahead,NAVCORE.spokenDistance(d,LANG))+(ahead.delay>=60?F(L.jam_ahead_min,Math.round(ahead.delay/60)):''),'alert');}
  return {d,j:ahead};}
function drawRoute(){const s=map.getSource('route');if(!s)return;const c=remainData||routeData;
  s.setData({type:'FeatureCollection',features:c&&c.length>1?[{type:'Feature',properties:{},geometry:{type:'LineString',coordinates:c}}]:[]});}
// The stock dark map draws streets nearly black; lift them so the road network reads at a glance.
// Calm colours for both maps: soft slate at night, warm paper by day, with gentle water and green.
const DARK_ROADS={highway_minor:'#2a3437',highway_path:'#252e31',highway_major_inner:'#36423f',highway_major_subtle:'#303b39',highway_major_casing:'rgba(116,199,184,.10)',highway_motorway_inner:'#3e4c48',highway_motorway_subtle:'#384541',highway_motorway_casing:'rgba(116,199,184,.18)'};
const MAP_TONES={dark:{bg:'#161d1f',water:'#1b2b31',building:'#1f282a',green:'#19241f',label:'#a3b3ad'},light:{bg:'#eef1f4',water:'#cde6ef',building:'#e4e8ed',green:'#e1eee2',label:null}};
function tuneDark(){const t=MAP_TONES[dark()?'dark':'light'];
  for(const l of map.getStyle().layers){try{
    if(l.type==='background')map.setPaintProperty(l.id,'background-color',t.bg);
    else if(l.type==='fill'&&/water/.test(l.id))map.setPaintProperty(l.id,'fill-color',t.water);
    else if(l.type==='fill'&&/building/.test(l.id))map.setPaintProperty(l.id,'fill-color',t.building);
    else if(l.type==='fill'&&/park|landcover|wood|grass/.test(l.id))map.setPaintProperty(l.id,'fill-color',t.green);
    else if(t.label&&l.type==='symbol'&&/place|label/.test(l.id)&&l.paint&&l.paint['text-color']!=null)map.setPaintProperty(l.id,'text-color',t.label);
  }catch(e){}}
  if(dark())for(const [id,c] of Object.entries(DARK_ROADS))if(map.getLayer(id))try{map.setPaintProperty(id,'line-color',c);}catch(e){}}
// A driver's-eye world: buildings in 3D, a horizon, and a glowing route.
function realityView(){
  const st=map.getStyle();
  if(!st.layers.some(l=>l.type==='fill-extrusion')&&st.sources.openmaptiles){
    const before=st.layers.find(l=>l.type==='symbol')?.id;
    try{map.addLayer({id:'hn-3d',type:'fill-extrusion',source:'openmaptiles','source-layer':'building',minzoom:14,
      paint:{'fill-extrusion-color':dark()?'#222b2d':'#ece8e1','fill-extrusion-height':['coalesce',['get','render_height'],8],'fill-extrusion-base':['coalesce',['get','render_min_height'],0],'fill-extrusion-opacity':dark()?.7:.55}},before);}catch(e){}}
  try{map.setSky(dark()?{'sky-color':'#141c20','horizon-color':'#26363a','fog-color':'#182124','sky-horizon-blend':.6,'horizon-fog-blend':.7,'fog-ground-blend':.35}
    :{'sky-color':'#d7e8ef','horizon-color':'#f3f1ec','fog-color':'#f3f1ec','sky-horizon-blend':.6,'horizon-fog-blend':.7,'fog-ground-blend':.35});}catch(e){}}
function addAreas(){
  if(!map.getSource('areas'))map.addSource('areas',{type:'geojson',data:{type:'FeatureCollection',features:AREAS.map(a=>({type:'Feature',properties:{name:a.name},geometry:{type:'Polygon',coordinates:[a.ring]}}))}});
  const before=map.getStyle().layers.find(l=>l.type==='symbol')?.id;
  if(!map.getLayer('areas-fill'))map.addLayer({id:'areas-fill',type:'fill',source:'areas',paint:{'fill-color':'#d4604e','fill-opacity':.10}},before);
  if(!map.getLayer('areas-line'))map.addLayer({id:'areas-line',type:'line',source:'areas',paint:{'line-color':'#d4604e','line-width':2,'line-dasharray':[2,2],'line-opacity':.7}},before);}

// ---------- places around: hotels, food, malls, fuel, chargers… as clear coloured badges
// [category, colour, tier (1 shows from far, 3 only up close), glyph (24×24 path)]
const POI=[
  ['hotel','#5b8def',1,'M7 13c1.66 0 3-1.34 3-3S8.66 7 7 7s-3 1.34-3 3 1.34 3 3 3zm12-6h-8v7H3V5H1v15h2v-3h18v3h2v-9c0-2.21-1.79-4-4-4z'],
  ['mall','#9b7bd4',1,'M18 6h-2c0-2.21-1.79-4-4-4S8 3.79 8 6H6c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2zm-6-2c1.1 0 2 .9 2 2h-4c0-1.1.9-2 2-2zm6 16H6V8h2v2c0 .55.45 1 1 1s1-.45 1-1V8h4v2c0 .55.45 1 1 1s1-.45 1-1V8h2v12z'],
  ['fuel','#3f9e6b',1,'M19.77 7.23l.01-.01-3.72-3.72L15 4.56l2.11 2.11c-.94.36-1.61 1.26-1.61 2.33 0 1.38 1.12 2.5 2.5 2.5.36 0 .69-.08 1-.21v7.21c0 .55-.45 1-1 1s-1-.45-1-1V14c0-1.1-.9-2-2-2h-1V5c0-1.1-.9-2-2-2H6c-1.1 0-2 .9-2 2v16h10v-7.5h1.5v5c0 1.38 1.12 2.5 2.5 2.5s2.5-1.12 2.5-2.5V9c0-.69-.28-1.32-.73-1.77zM12 10H6V5h6v5zm6 0c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1z'],
  ['charge','#3d9fc9',1,'M7 2v11h3v9l7-12h-4l4-8z'],
  ['food','#e5895f',1,'M11 9H9V2H7v7H5V2H3v7c0 2.12 1.66 3.84 3.75 3.97V22h2.5v-9.03C11.34 12.84 13 11.12 13 9V2h-2v7zm5-3v8h2.5v8H21V2c-2.76 0-5 2.24-5 4z'],
  ['health','#d4604e',2,'M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-1 11h-4v4h-4v-4H6v-4h4V6h4v4h4v4z'],
  ['fun','#3a9d8f',2,'M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z'],
  ['cafe','#b98552',3,'M20 3H4v10c0 2.21 1.79 4 4 4h6c2.21 0 4-1.79 4-4v-3h2c1.11 0 2-.89 2-2V5c0-1.11-.89-2-2-2zm0 5h-2V5h2v3zM4 19h16v2H4z'],
  ['bar','#c76a96',3,'M21 5V3H3v2l8 9v5H6v2h12v-2h-5v-5l8-9zM7.43 7L5.66 5h12.69l-1.78 2H7.43z'],
  ['grocery','#7aa25a',3,'M7 18c-1.1 0-1.99.9-1.99 2S5.9 22 7 22s2-.9 2-2-.9-2-2-2zM1 2v2h2l3.6 7.59-1.35 2.45c-.16.28-.25.61-.25.96 0 1.1.9 2 2 2h12v-2H7.42c-.14 0-.25-.11-.25-.25l.03-.12.9-1.63h7.45c.75 0 1.41-.41 1.75-1.03l3.58-6.49A1.003 1.003 0 0 0 20 4H5.21l-.94-2H1zm16 16c-1.1 0-1.99.9-1.99 2s.89 2 1.99 2 2-.9 2-2-.9-2-2-2z'],
  ['pharmacy','#3f9e7f',3,'M10 3h4v7h7v4h-7v7h-4v-7H3v-4h7z'],
  ['bank','#c9a03a',3,'M4 10h3v7H4zm6.5 0h3v7h-3zM2 19h20v3H2zm15-9h3v7h-3zM12 1 2 6v2h20V6z'],
  ['atm','#5f9b6a',3,'M11.8 10.9c-2.27-.59-3-1.2-3-2.15 0-1.09 1.01-1.85 2.7-1.85 1.78 0 2.44.85 2.5 2.1h2.21c-.07-1.72-1.12-3.3-3.21-3.81V3h-3v2.16c-1.94.42-3.5 1.68-3.5 3.61 0 2.310 1.91 3.46 4.7 4.13 2.5.6 3 1.48 3 2.41 0 .69-.49 1.79-2.7 1.79-2.06 0-2.87-.92-2.98-2.1h-2.2c.12 2.19 1.76 3.42 3.68 3.830V21h3v-2.15c1.95-.37 3.5-1.5 3.5-3.55 0-2.84-2.43-3.81-4.7-4.4z'],
  ['school','#8a72c9',3,'M5 13.18v4L12 21l7-3.82v-4L12 17l-7-3.82zM12 3 1 9l11 6 9-4.91V17h2V9L12 3z'],
  ['worship','#4a9bb0',3,'M12 1.5 14.6 6H20l-2.7 4.5L20 15h-5.4L12 19.5 9.4 15H4l2.7-4.5L4 6h5.4zm0 3-1.3 2.2h2.6zm-3.6 3.7 1.3 2.3-1.3 2.3-1.3-2.3zm7.2 0 1.3 2.3-1.3 2.3-1.3-2.3zM10.5 8.3h3l1.4 2.2-1.4 2.3h-3l-1.4-2.3zm.2 5.9h2.6L12 16.5z'],
  ['parking','#4f7fc4',3,'M13 3H6v18h4v-6h3c3.31 0 6-2.69 6-6s-2.69-6-6-6zm.2 8H10V7h3.2c1.1 0 2 .9 2 2s-.9 2-2 2z'],
];
const POI_BY=Object.fromEntries(POI.map(x=>[x[0],x]));
const C=['get','class'],SC=['get','subclass'];
const POI_CAT=['case',
  ['==',C,'lodging'],'hotel',
  ['all',['==',C,'shop'],['in',SC,['literal',['mall','department_store']]]],'mall',
  ['all',['==',C,'fuel'],['==',SC,'charging_station']],'charge',
  ['==',C,'fuel'],'fuel',
  ['in',C,['literal',['restaurant','fast_food']]],'food',
  ['==',C,'hospital'],'health',
  ['in',C,['literal',['attraction','museum','cinema','theatre','stadium','zoo','castle','aquarium','theme_park']]],'fun',
  ['in',C,['literal',['cafe','ice_cream','bakery']]],'cafe',
  ['in',C,['literal',['bar','beer']]],'bar',
  ['all',['==',C,'grocery'],['==',SC,'supermarket']],'grocery',
  ['==',C,'pharmacy'],'pharmacy',
  ['==',C,'bank'],'bank',
  ['==',C,'atm'],'atm',
  ['all',['in',C,['literal',['school','college']]],['!=',SC,'kindergarten']],'school',
  ['==',C,'place_of_worship'],'worship',
  ['==',C,'parking'],'parking',
  ''];
const poiTier=(t)=>['in',POI_CAT,['literal',POI.filter(x=>x[2]===t).map(x=>x[0])]];
const poiIcon=(col,d,size)=>'<svg xmlns="http://www.w3.org/2000/svg" width="'+size+'" height="'+size+'" viewBox="0 0 48 48"><circle cx="24" cy="24" r="21" fill="'+col+'" stroke="'+(dark()?'#1e2629':'#fff')+'" stroke-width="3"/><path transform="translate(11.5 11.5) scale(1.04)" fill="#fff" d="'+d+'"/></svg>';
const poiImgs={};
// ---------- chain logos (Aroma, Paz, Shufersal…): on the map badges, the place card and the lists
const NAMES=['concat',['coalesce',['get','name'],''],'|',['coalesce',['get','name:en'],''],'|',['coalesce',['get','name:he'],'']];
const CLS_CAT={fuel:'fuel',cafe:'cafe',grocery:'grocery',pharmacy:'pharmacy',bank:'bank',hospital:'health',lodging:'hotel',shop:'mall',parking:'parking'};
const EV=new Set(['tesla','evedge','afcon','gnrgy','ionity']);
const brandCat=(b)=>EV.has(b.id)?'charge':CLS_CAT[b.cls[0]]||'food';
function brandIcon(){const e=['case'];
  for(const b of BRANDS){e.push(['all',['in',C,['literal',b.cls]],['any'].concat(b.keys.map(k=>['in',k,NAMES]))],'brand-'+b.id);}
  e.push(['concat','hn-',POI_CAT]);return e;}
function brandOf(name,cls){if(!name)return null;for(const b of BRANDS)if((!cls||b.cls.includes(cls))&&b.keys.some(k=>name.includes(k)))return b;return null;}
const logoUrl=(d)=>'/api/logo?d='+encodeURIComponent(d);
const badges={};
function imgData(draw){const cv=document.createElement('canvas');cv.width=96;cv.height=96;const g=cv.getContext('2d');draw(g);return g.getImageData(0,0,96,96);}
/** The chain's logo in a round white badge with the category's colour ring (null if it has no usable logo). */
function brandBadge(b){if(b.id in badges)return Promise.resolve(badges[b.id]);
  const col=POI_BY[brandCat(b)]?POI_BY[brandCat(b)][1]:'#2e8b7e';
  return new Promise(res=>{const im=new Image();const t=setTimeout(()=>res(null),4000);
    im.onload=()=>{clearTimeout(t);const w=im.naturalWidth||128,h=im.naturalHeight||128;if(im.naturalWidth&&w<24){badges[b.id]=null;return res(null);} // an SVG may report no size
      badges[b.id]=imgData(g=>{g.beginPath();g.arc(48,48,43,0,Math.PI*2);g.fillStyle='#fff';g.fill();g.lineWidth=5;g.strokeStyle=col;g.stroke();
        g.save();g.beginPath();g.arc(48,48,38,0,Math.PI*2);g.clip();const sc=56/Math.max(w,h);g.drawImage(im,48-w*sc/2,48-h*sc/2,w*sc,h*sc);g.restore();});res(badges[b.id]);};
    im.onerror=()=>{clearTimeout(t);badges[b.id]=null;res(null);};im.src=logoUrl(b.d);});}
// MapLibre asks for a chain's badge when it first meets one on the map: the logo, or the category badge if there is none.
map.setMissingStyleImageResolver(async(id)=>{if(!id.startsWith('brand-'))return;const b=BRANDS.find(x=>'brand-'+x.id===id);if(!b)return;
  let img=await brandBadge(b);
  if(!img){const imgs=await poiImages();const ci=imgs[POI.findIndex(x=>x[0]===brandCat(b))];img=imgData(g=>{if(ci)g.drawImage(ci,0,0,96,96);});}
  if(!map.hasImage(id))map.addImage(id,img,{pixelRatio:2});});
/** A small logo for list rows (fuel on the way, places nearby), when the place is a known chain. */
function logoIc(ic,name,cls){const b=brandOf(name||'',cls);if(!b)return;const im=new Image();im.alt='';im.onload=()=>{if(im.naturalWidth&&im.naturalWidth<24)return;ic.textContent='';ic.classList.add('brand');ic.appendChild(im);};im.src=logoUrl(b.d);}
function poiImages(){return Promise.all(POI.map(([k,col,,d])=>poiImgs[(dark()?'d':'l')+k]||(poiImgs[(dark()?'d':'l')+k]=new Promise(res=>{const im=new Image(96,96);im.onload=()=>res(im);im.onerror=()=>res(null);im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(poiIcon(col,d,96));}))));}
const POI_LAYERS=['hn-poi-1','hn-poi-2','hn-poi-3'];
async function addPois(){const imgs=await poiImages();
  POI.forEach(([k],i)=>{const id='hn-'+k;if(!imgs[i])return;if(map.hasImage(id))map.removeImage(id);map.addImage(id,imgs[i],{pixelRatio:2});});
  const st=map.getStyle();if(!st.sources.openmaptiles)return;
  // the style's own POI icons are replaced by ours (the dark style has none at all)
  for(const l of st.layers)if(l['source-layer']==='poi'&&!l.id.startsWith('hn-'))try{map.setLayoutProperty(l.id,'visibility','none');}catch(e){}
  const name=nameExpr();
    [[1,14.5],[2,16],[3,17.5]].forEach(([t,minz])=>{const id='hn-poi-'+t;if(map.getLayer(id))return;
    map.addLayer({id,type:'symbol',source:'openmaptiles','source-layer':'poi',minzoom:minz,filter:poiTier(t),
      layout:{'icon-image':brandIcon(),'icon-size':['interpolate',['linear'],['zoom'],13,.75,16,.9,18,1.15],'icon-allow-overlap':false,'icon-padding':6,
        'symbol-sort-key':['+',t*1000,['coalesce',['get','rank'],50]],
        'text-field':name,'text-font':['Noto Sans Regular'],'text-size':12.5,'text-offset':[0,1.35],'text-anchor':'top','text-optional':true,'text-max-width':8,
        visibility:opts.pois?'visible':'none'},
      paint:{'text-color':dark()?'#cfd9d5':'#3a4844','text-halo-color':dark()?'#161d1f':'#fff','text-halo-width':1.6,'icon-opacity':dark()?.9:1}});});
  poiMode();}
function poiMode(){const on=opts.pois,nav=mode==='nav';
  // while driving: businesses with their names (main and everyday places; the smallest ones only when browsing), a tap opens the card
  POI_LAYERS.forEach(id=>{if(!map.getLayer(id))return;const v=on&&!(nav&&id==='hn-poi-3');map.setLayoutProperty(id,'visibility',v?'visible':'none');
    try{map.setLayoutProperty(id,'icon-padding',nav?14:6);}catch(e){}});
  if(map.getLayer('hn-poi-1'))map.setFilter('hn-poi-1',poiTier(1));
  if(map.getLayer('hn-3d'))try{map.setPaintProperty('hn-3d','fill-extrusion-opacity',nav?(dark()?.4:.28):(dark()?.7:.55));}catch(e){}}
const poiCatOf=(p)=>{const c=p.class,sc=p.subclass;
  if(c==='lodging')return 'hotel';if(c==='shop'&&(sc==='mall'||sc==='department_store'))return 'mall';if(c==='fuel')return sc==='charging_station'?'charge':'fuel';
  if(c==='restaurant'||c==='fast_food')return 'food';if(c==='hospital')return 'health';if(['attraction','museum','cinema','theatre','stadium','zoo','castle','aquarium','theme_park'].includes(c))return 'fun';
  if(['cafe','ice_cream','bakery'].includes(c))return 'cafe';if(c==='bar'||c==='beer')return 'bar';if(c==='grocery')return 'grocery';if(c==='pharmacy')return 'pharmacy';if(c==='bank')return 'bank';if(c==='atm')return 'atm';if((c==='school'||c==='college')&&sc!=='kindergarten')return 'school';if(c==='place_of_worship')return 'worship';if(c==='parking')return 'parking';return '';};
for(const id of POI_LAYERS)map.on('click',id,(e)=>{const f=e.features&&e.features[0];if(!f)return;window.__poiClick=Date.now();
  const pr=f.properties,cat=poiCatOf(pr),nm=readable((LANG==='he'?pr['name:he']||(/^[\u0590-\u05FF\u0000-\u024F]/.test(pr.name||'')?pr.name:pr['name:en']||pr['name:latin']||pr.name):pr['name:en']||pr['name:latin']||pr.name)||'');
  const ll=f.geometry.type==='Point'?f.geometry.coordinates:[e.lngLat.lng,e.lngLat.lat];
  openPlace({cat,name:nm,lon:ll[0],lat:ll[1],cls:pr.class,raw:[pr.name,pr['name:en'],pr['name:he']].filter(Boolean).join('|')});});
// ---------- place card: photo, name, rating, open now, address, call, website, navigate
let placeSeq=0;
function openPlace(pl){const seq=++placeSeq;const col=POI_BY[pl.cat]?POI_BY[pl.cat][1]:'#2e8b7e',glyph=POI_BY[pl.cat]?POI_BY[pl.cat][3]:'';
  const hero=$('#plhero');hero.style.setProperty('--pc',col);hero.innerHTML=poiIcon(col,glyph,84);hero.classList.remove('photo');
  // the chain's logo instead of the generic glyph (also over the photo, if one comes)
  let logo=null;const showLogo=(d,min)=>{const im=new Image();im.alt='';im.onload=()=>{if(seq!==placeSeq||(im.naturalWidth&&im.naturalWidth<min)||logo)return;logo=document.createElement('span');logo.className='logo';logo.appendChild(im);
      if(hero.classList.contains('photo'))hero.appendChild(logo);else{hero.textContent='';hero.appendChild(logo);}};im.src=logoUrl(d);};
  const br=brandOf(pl.raw||pl.name||'',pl.cls);if(br)showLogo(br.d,24);
  $('#plname').textContent=pl.name||L['poi_'+pl.cat]||L.pin_name;$('#plcat').textContent=L['poi_'+pl.cat]||'';$('#plcat').hidden=!pl.name;$('#plcat').style.setProperty('--pc',col);
  const here=fix?fix.pos:null;$('#pldist').textContent=here?F(L.pl_from_you,NAVCORE.shortDistance(NAVCORE.dist(here,[pl.lon,pl.lat]),LANG)):'';
  for(const id of ['#plrate','#plopen','#pladdr','#plcall','#plweb','#plprices'])$(id).hidden=true;
  $('#plload').hidden=false;
  const place={name:pl.name||L['poi_'+pl.cat]||L.pin_name,detail:L['poi_'+pl.cat]||'',lon:pl.lon,lat:pl.lat,icon:pl.cat==='fuel'?'⛽':'📍'};
  const go=$('#plgo'),stopB=$('#plstop');
  go.textContent=mode==='nav'?L.pl_go_instead:'▶ '+L.pl_go;go.onclick=()=>{closeSheets();if(mode==='nav')cancelRoute();choose(place);};
  stopB.hidden=mode!=='nav';stopB.onclick=()=>{closeSheets();addStop(place);};
  if(pl.cat==='fuel'){const st={name:place.name,lon:pl.lon,lat:pl.lat};loadPrices([st]).then(()=>{if(seq!==placeSeq)return;const saved=fuel;fuel=[st];const b=$('#plprices');b.textContent='';b.appendChild(priceRow(st));b.hidden=false;fuel=saved;});}
  openSheet('#placesheet');
  api('/api/place?at='+pl.lon.toFixed(6)+','+pl.lat.toFixed(6)+'&name='+encodeURIComponent(pl.name||'')).then(d=>{if(seq!==placeSeq)return;$('#plload').hidden=true;const x=d.place;if(!x)return;
    if(x.name&&!pl.name)$('#plname').textContent=x.name;
    if(x.photos&&x.photos.length){const im=new Image();im.alt=x.name;im.onload=()=>{if(seq!==placeSeq)return;hero.textContent='';hero.appendChild(im);hero.classList.add('photo');if(logo)hero.appendChild(logo);};im.src='/api/place/photo?id='+encodeURIComponent(x.photos[0]);}
    // not a chain we know: the business's own website icon, if it is a proper logo (not a tiny favicon)
    if(!br&&x.url&&/^https?:\/\//.test(x.url)){try{const h=new URL(x.url).hostname.replace(/^www\./,'');if(/^(?:[a-z0-9-]+\.)+[a-z]{2,}$/i.test(h)&&!/facebook|instagram|google|wix|linktr/.test(h))showLogo(h,48);}catch(e){}}
    if(x.rating!=null){const r=$('#plrate');r.hidden=false;r.textContent='★ '+(Math.round(x.rating*10)/10)+(x.ratings?' ('+x.ratings+')':'')+(x.price?' · '+'₪'.repeat(Math.min(4,x.price)):'');}
    if(x.hours){const o=$('#plopen');o.hidden=false;o.className=x.hours.open?'ok':'closed';o.textContent=x.hours.open?F(L.pl_open,x.hours.until||''):(x.hours.opens?F(L.pl_closed_opens,x.hours.opens):L.pl_closed);}
    if(x.address){$('#pladdr').hidden=false;$('#pladdr').textContent='📍 '+x.address;}
    if(x.phone){const c=$('#plcall');c.hidden=false;c.href='tel:'+x.phone.replace(/[^\d+]/g,'');c.textContent='📞 '+L.pl_call;}
    if(x.url&&/^https?:\/\//.test(x.url)){const w=$('#plweb');w.hidden=false;w.href=x.url;w.textContent='🌐 '+L.pl_web;}
    if(x.lon&&!pl.name){place.lon=x.lon;place.lat=x.lat;}}).catch(()=>{if(seq===placeSeq)$('#plload').hidden=true;});}
for(const id of POI_LAYERS){map.on('mouseenter',id,()=>map.getCanvas().style.cursor='pointer');map.on('mouseleave',id,()=>map.getCanvas().style.cursor='');}
function poiLegend(){const box=$('#poileg');if(!box)return;box.textContent='';
  for(const [k,col,,d] of POI){const it=document.createElement('span');it.innerHTML=poiIcon(col,d,30);const tx=document.createElement('span');tx.textContent=L['poi_'+k];it.appendChild(tx);box.appendChild(it);}}
map.on('style.load',()=>{labelLang();tuneDark();realityView();addAreas();addRouteLayers();addPois();});

// car marker
const carEl=document.createElement('div');carEl.className='car dot';
const carSvg='<svg viewBox="0 0 48 48" class="car" style="width:60px;height:60px"><path d="M24 4 42 42 24 33 6 42Z" fill="#14b8a6" stroke="#fff" stroke-width="3" stroke-linejoin="round"/></svg>';
const car=new ml.Marker({element:carEl,rotationAlignment:'map',pitchAlignment:'map'});
let carOnMap=false;
function setCar(pos,bearing,arrow){
  // Only toggle our own classes: MapLibre positions markers through its own class on this element.
  if(arrow&&carEl.classList.contains('dot')){carEl.classList.remove('dot');carEl.innerHTML=carSvg;}
  if(!arrow&&!carEl.classList.contains('dot')){carEl.classList.add('dot');carEl.innerHTML='';car.setRotation(0);}
  car.setLngLat(pos);if(arrow)car.setRotation(bearing);if(!carOnMap){car.addTo(map);carOnMap=true;}}

// ---------- state
let stop=null,stopMarker=null,mode='browse',fix=null,dest=null,route=null,trk=null,follow=true,muted=store.get('hn_muted',false),sim=null,lastReroute=0,rerouting=false,lastProg=null,firstFix=true,wake=null;
const show=(id,on)=>{$(id).hidden=!on;};
function setMode(m){mode=m;if(m!=='nav'&&m!=='preview')sigFor=null;if(typeof drawSignals==='function')try{drawSignals();}catch(e){}if(m==='browse'&&newBuild)setTimeout(()=>location.reload(),300);if(typeof poiMode==='function')try{poiMode();}catch(e){}document.body.classList.toggle('nav',m==='nav');document.body.classList.toggle('preview',m==='preview');show('#search',m==='browse');show('#preview',m==='preview');show('#fabs',m!=='preview');
  show('#banner',m==='nav');if(m!=='nav'){show('#voicepop',false);show('#morepop',false);}show('#navbar',m==='nav');show('#mute',m==='nav');show('#openfuel',m==='nav');show('#simb',m==='nav'&&!!sim);if(m!=='nav')show('#recenter',false);if(m==='browse')show('#arrived',false);}

// ---------- GPS
function gpsLine(f){const g=$('#gps');if(!f){return;}speedo(f);
  $('#origtx').textContent=f.manual?F(L.from_place,f.name||L.pin_name):L.from_gps;if(f.manual)$('#fromrow').hidden=false;
  $('#fromx').hidden=!f.manual;
  if(f.manual){g.className='';g.textContent='📍 '+L.manual_loc+' · '+f.pos[1].toFixed(5)+', '+f.pos[0].toFixed(5);if(document.activeElement!==$('#from'))$('#from').value=f.name||L.pin_name;return;}
  if(document.activeElement!==$('#from'))$('#from').value='';
  const weak=f.accuracy>50;g.className=weak?'bad':'';
  g.textContent=weak?'⚠ '+L.weak_gps+' · ±'+Math.round(f.accuracy)+' m':'● '+L.gps_ok+' ±'+Math.round(f.accuracy)+' m';}
// Speedometer: GPS speed, or worked out from the last two fixes when the GPS doesn't give one.
let prevFix=null,kmh=0,limitNow=null;
function speedo(f){if(f.manual){$('#speedo').hidden=true;return;}
  let v=f.speed!=null&&!isNaN(f.speed)?f.speed:null;
  if(v==null&&prevFix&&f.time>prevFix.time){const dt=(f.time-prevFix.time)/1000;if(dt>0.5&&dt<10)v=NAVCORE.dist(prevFix.pos,f.pos)/dt;}
  prevFix=f;if(v==null)v=0;kmh=kmh*0.4+v*3.6*0.6;if(kmh<2)kmh=0;
  $('#speedo').hidden=(kmh<5&&mode==='browse')||mode==='preview';$('#spd').textContent=String(Math.round(kmh));
  $('#spdarc').style.strokeDasharray=(235.6*Math.min(1,kmh/160)).toFixed(1)+' 314.2';
  const over=limitNow!=null&&kmh>limitNow+Math.max(1,opts.tol);$('#speedo').classList.toggle('over',over);
  if(over){if(!overSince)overSince=Date.now();if(opts.chime&&!muted&&Date.now()-overSince>2500&&Date.now()-chimed>60000){chimed=Date.now();chime();}}
  else{overSince=0;if(limitNow==null||kmh<limitNow)chimed=0;}}
// The view always comes back to the car a few seconds after the driver moves the map.
let lastTouch=0;
function autoFollow(){if(!follow&&fix&&!fix.manual&&Date.now()-lastTouch>8000){follow=true;show('#recenter',false);}}
function onFix(f){fix=f;if(!f.manual){lastFixAt=Date.now();lastFixMoving=(f.speed||0)>3;}gpsLine(f);
  if(firstFix){firstFix=false;store.set('hn_last',f.pos);if(themePref==='auto')setTimeout(applyTheme,0);if(mode==='browse')map.jumpTo({center:f.pos,zoom:16});}
  if(mode==='nav'&&trk)return guide(f);
  const moving=f.heading!=null&&(f.speed||0)>1.5;setCar(f.pos,f.heading||0,moving);browseLimit(f);
  autoFollow();
  if(mode==='browse'&&follow&&!firstFix){
    if(moving)map.easeTo({center:f.pos,bearing:opts.view==='north'?0:f.heading,pitch:opts.view==='3d'?62:0,zoom:17,padding:{top:window.innerHeight*0.38,bottom:0,left:0,right:0},duration:900,easing:(t)=>t});
    else map.easeTo({center:f.pos,duration:800});}}
let watchId=null;
function startGps(){if(!('geolocation' in navigator)){gpsErr();return;}
  watchId=navigator.geolocation.watchPosition(p=>{if(sim)return;const c=p.coords;if(fix&&fix.manual&&!(c.accuracy<=100))return;
    gpsDenied=false;onFix({pos:[c.longitude,c.latitude],accuracy:c.accuracy||999,speed:c.speed,heading:(c.heading!=null&&!isNaN(c.heading))?c.heading:null,time:p.timestamp});},
    e=>{if(!fix||fix.manual)gpsErr(e);},{enableHighAccuracy:true,maximumAge:2000,timeout:30000});}
let gpsDenied=false;
function gpsErr(e){gpsDenied=true;if(fix&&fix.manual)return;const g=$('#gps');g.className='bad';g.textContent=L.no_geo;
  // ask once per visit: location switched off on the phone, or not allowed for HeyNav
  if(gpsAsked)return;gpsAsked=true;const denied=e&&e.code===1;
  $('#gpstx').textContent=denied?L.gps_denied:L.gps_off;
  const app=window.HNAndroid&&(HNAndroid.fixLocation||HNAndroid.openLocationSettings);
  $('#gpson').textContent=app?(denied?L.gps_allow:L.gps_open):L.gps_retry;
  openSheet('#gpssheet');}
let gpsAsked=false;
$('#gpson').onclick=()=>{closeSheets();const A=window.HNAndroid;try{if(A&&A.fixLocation)return A.fixLocation();if(A&&A.openLocationSettings)return A.openLocationSettings();}catch(e){}useGps();};
// the Android app calls this when the driver comes back from the location settings
window.__hnGpsRetry=()=>{if(fix&&!fix.manual)return;gpsAsked=false;useGps();};

// ---------- manual location: for when GPS is off, denied or wrong
let picking=false,pendingDest=null;
// The origin row: empty means "my location" (GPS); a chosen place is used as a manual starting point.
function startPick(dest){picking=true;pendingDest=dest||pendingDest;$('#fromrow').hidden=false;$('#search').classList.add('picking');$('#from').placeholder=L.from_none;$('#from').focus();}
function endPick(){picking=false;$('#search').classList.remove('picking');$('#from').placeholder=L.from_gps;if(!(fix&&fix.manual))$('#fromrow').hidden=true;}
$('#origbtn').onclick=()=>{const r=$('#fromrow');r.hidden=!r.hidden;if(!r.hidden)$('#from').focus();};
$('#locbtn').onclick=()=>{if(fix){follow=true;map.easeTo({center:fix.pos,zoom:16,duration:700});}else useGps();};
$('#from').addEventListener('focus',()=>{picking=true;$('#search').classList.add('picking');$('#from').select();});
$('#q').addEventListener('focus',()=>{if(picking&&!$('#from').value)endPick();picking=false;$('#search').classList.remove('picking');});
function setManual(p){const f={pos:[p.lon,p.lat],accuracy:0,speed:null,heading:null,time:Date.now(),manual:true,name:p.name&&p.name!==L.pin_name?p.name:''};
  store.set('hn_manual',{lon:p.lon,lat:p.lat,name:f.name});firstFix=false;endPick();$('#from').blur();onFix(f);$('#from').value=f.name||L.pin_name;
  const d=pendingDest;pendingDest=null;if(d)return choose(d);
  map.easeTo({center:f.pos,zoom:16,duration:800});if(!$('#q').value)$('#q').focus();}
function useGps(){store.set('hn_manual',null);fix=null;firstFix=true;$('#fromx').hidden=true;$('#from').value='';$('#gps').className='';$('#gps').textContent=L.locating;
  if(watchId!=null)navigator.geolocation.clearWatch(watchId);startGps();}
$('#fromx').onclick=useGps;

// ---------- search
let sTimer,sSeq=0;
function renderPlaces(list,msg){const r=$('#res');r.textContent='';
  if(picking&&!msg&&!gpsDenied){const b=document.createElement('button');b.type='button';const n=document.createElement('b');n.textContent=L.from_gps;b.appendChild(n);b.onclick=()=>{$('#res').textContent='';useGps();endPick();$('#q').focus();};r.appendChild(b);}
  if(msg){const d=document.createElement('div');d.className='msg';d.textContent=msg;r.appendChild(d);return;}
  for(const p of list){p.name=readable(p.name);p.detail=readable(p.detail||'');const b=document.createElement('button');b.type='button';const n=document.createElement('b');n.textContent=p.name;b.appendChild(n);
    if(p.detail){const s=document.createElement('span');s.textContent=p.detail;b.appendChild(s);}b.onclick=()=>choose(p);r.appendChild(b);}}
// what went wrong, in words a driver can act on
function failText(e,fallback){const m=e&&e.message,st=e&&e.status;
  return m==='offline'?L.err_offline:m==='timeout'?L.err_timeout:st===429||m==='rate_limited'?L.err_busy:st>=500||m==='upstream'?L.err_provider:fallback;}
let sLast='',sLastT=0;
async function doSearch(q){q=String(q||'').trim();if(q.length<2)return;
  const c=fix?fix.pos:map.getCenter().toArray(),key=q+'|'+c[1].toFixed(3)+','+c[0].toFixed(3);
  if(key===sLast&&Date.now()-sLastT<1500&&$('#res').childElementCount)return; // same search just asked: no second request
  sLast=key;sLastT=Date.now();const seq=++sSeq;renderPlaces([],L.searching);
  try{const d=await api('/api/search?q='+encodeURIComponent(q)+'&lat='+c[1].toFixed(3)+'&lon='+c[0].toFixed(3));
    if(seq!==sSeq)return;d.places.length?renderPlaces(d.places):renderPlaces([],L.no_results);}
  catch(e){sLast='';if(seq===sSeq)renderPlaces([],failText(e,L.search_failed));}}
const qxSync=()=>{$('#qx').hidden=!$('#q').value;};
for(const id of ['#q','#from'])$(id).addEventListener('input',()=>{clearTimeout(sTimer);qxSync();const q=$(id).value.trim();if(q.length<2){++sSeq;$('#res').textContent='';return;}sTimer=setTimeout(()=>doSearch(q),300);});
$('#qx').onclick=()=>{clearTimeout(sTimer);++sSeq;$('#q').value='';$('#res').textContent='';qxSync();$('#q').focus();};
// keyboard: arrow down from the box into the results, arrows between them, Escape back to the box
for(const id of ['#q','#from'])$(id).addEventListener('keydown',e=>{if(e.key==='ArrowDown'){const b=$('#res button');if(b){e.preventDefault();b.focus();}}else if(e.key==='Escape'&&$('#res').childElementCount){e.preventDefault();++sSeq;$('#res').textContent='';}});
$('#res').addEventListener('keydown',e=>{const all=[...$('#res').querySelectorAll('button')],i=all.indexOf(document.activeElement);if(i<0)return;
  if(e.key==='ArrowDown'){e.preventDefault();(all[i+1]||all[i]).focus();}else if(e.key==='ArrowUp'){e.preventDefault();i?all[i-1].focus():$(picking?'#from':'#q').focus();}
  else if(e.key==='Escape'){e.preventDefault();$(picking?'#from':'#q').focus();}});
$('#from').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();const q=$('#from').value.trim();if(q.length>=2){clearTimeout(sTimer);doSearch(q);}}});
$('#sf').addEventListener('submit',e=>{e.preventDefault();const q=$('#q').value.trim();if(q.length>=2){clearTimeout(sTimer);doSearch(q);}});
function chips(){const c=$('#chips');c.textContent='';const add=(txt,cls,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=txt;if(cls)b.className=cls;b.onclick=fn;c.appendChild(b);};
  const h=store.get('hn_home',null),w=store.get('hn_work',null),rec=store.get('hn_recent',[]);
  const pk=store.get('hn_parked',null);if(pk&&Date.now()-pk.t<3*864e5)add('🅿️ '+L.parked+' · '+since(pk.t),'fav',()=>showParked(pk));
  void h;void w;rec.slice(0,4).forEach(p=>add('↺ '+p.name,'',()=>choose(p)));if(rec.length)add('✕ '+L.clear,'x',()=>{store.set('hn_recent',[]);chips();});}
// Home, Work, Favourites: one tap each (an unset home or work says how to set it)
$('#phome').onclick=()=>{const h=store.get('hn_home',null);if(h)choose(h);else toast(L.set_home_first);};
$('#pwork').onclick=()=>{const w=store.get('hn_work',null);if(w)choose(w);else toast(L.set_work_first);};
$('#pfavs').onclick=()=>openFavs();
// the saved-places sheet: home, work, favourites (rename / remove each), then recent places
const FAV_MAX=50;
function savePlaces(){chips();pushData();}
function openFavs(){const box=$('#favlist');box.textContent='';const favs=store.get('hn_favs',[]),rec=store.get('hn_recent',[]);
  const act=(label,txt,fn)=>{const b=document.createElement('button');b.type='button';b.className='fa';b.setAttribute('aria-label',label);b.textContent=txt;b.onclick=(e)=>{e.stopPropagation();fn();};return b;};
  const row=(p,ic,acts)=>{const w=document.createElement('div');w.className='frow';
    const m=document.createElement('button');m.type='button';m.className='fmain';const i=document.createElement('span');i.className='ic';i.textContent=ic;
    const t=document.createElement('span');t.className='tx';t.textContent=p.name;m.append(i,t);
    if(p.detail){const sub=document.createElement('span');sub.className='sub';sub.textContent=p.detail;m.appendChild(sub);}
    m.onclick=()=>{closeSheets();choose(p);};w.appendChild(m);(acts||[]).forEach(a=>w.appendChild(a));box.appendChild(w);return w;};
  // rename in place: the name becomes a text box; Enter or leaving it saves, Escape cancels
  const rename=(w,p,save)=>{const t=w.querySelector('.tx'),inp=document.createElement('input');inp.className='frename';inp.value=p.name;inp.maxLength=60;inp.setAttribute('aria-label',L.fav_rename);
    t.replaceWith(inp);inp.focus();inp.select();let done=false;
    const fin=(keep)=>{if(done)return;done=true;const v=inp.value.trim().slice(0,60);if(keep&&v&&v!==p.name){save(v);toast(L.saved);savePlaces();}openFavs();};
    inp.onkeydown=(e)=>{e.stopPropagation();if(e.key==='Enter'){e.preventDefault();fin(true);}else if(e.key==='Escape'){e.preventDefault();fin(false);}};inp.onblur=()=>fin(true);inp.onclick=(e)=>e.stopPropagation();};
  for(const [key,ic,label] of [['hn_home','🏠',L.home],['hn_work','💼',L.work]]){const p=store.get(key,null);
    if(!p){const m=document.createElement('div');m.className='msg';m.textContent=key==='hn_home'?L.set_home_first:L.set_work_first;box.appendChild(m);continue;}
    const w=row({...p,detail:label+(p.detail?' · '+p.detail:'')},ic,[]);
    w.append(act(L.fav_rename+' '+label,'✎',()=>rename(w,p,(v)=>store.set(key,{...p,name:v}))),act(L.remove+' '+label,'✕',()=>{store.set(key,null);toast(F(L.place_cleared,label));savePlaces();openFavs();}));}
  favs.forEach(p=>{const w=row(p,'★',[]);
    w.append(act(L.fav_rename+' '+p.name,'✎',()=>rename(w,p,(v)=>store.set('hn_favs',store.get('hn_favs',[]).map(x=>favKey(x)===favKey(p)?{...x,name:v}:x)))),
      act(L.remove+' '+p.name,'✕',()=>{store.set('hn_favs',store.get('hn_favs',[]).filter(x=>favKey(x)!==favKey(p)));toast(L.fav_removed);savePlaces();openFavs();}));});
  if(!favs.length){const m=document.createElement('div');m.className='msg';m.textContent=L.fav_none;box.appendChild(m);}
  rec.filter(p=>!favs.some(f=>favKey(f)===favKey(p))).slice(0,6).forEach(p=>row(p,'↺',[]));
  const n=document.createElement('div');n.className='msg small';n.textContent=me?L.fav_synced:L.fav_local;box.appendChild(n);
  openSheet('#favsheet');}
function remember(p){const rec=store.get('hn_recent',[]).filter(x=>!(x.name===p.name&&Math.abs(x.lat-p.lat)<1e-4));rec.unshift({name:p.name,detail:p.detail||'',lon:p.lon,lat:p.lat});store.set('hn_recent',rec.slice(0,8));}

// ---------- street names in the driver's language
// Routers give local names (Armenian in Yerevan). Prefer the map's own name in our language;
// otherwise write it in Latin letters, so directions never show a script the driver can't read.
const FOREIGN_RUN=LANG==='en'
  // in English, Hebrew is a foreign script too: use the map's English name for it where there is one
  ?/[Ͱ-ϿЀ-ӿ԰-׿؀-ۿႠ-ჿ฀-๿぀-ヿ一-鿿가-힯][Ͱ-ϿЀ-ӿ԰-׿؀-ۿႠ-ჿ฀-๿぀-ヿ一-鿿가-힯\s.'’"״׳\-\d]*/g
  :/[Ͱ-ϿЀ-ӿ԰-֏؀-ۿႠ-ჿ฀-๿぀-ヿ一-鿿가-힯][Ͱ-ϿЀ-ӿ԰-֏؀-ۿႠ-ჿ฀-๿぀-ヿ一-鿿가-힯\s.'’\-\d]*/g;
const TR={};
'ա a բ b գ g դ d ե e զ z է e ը y թ t ժ zh ի i լ l խ kh ծ ts կ k հ h ձ dz ղ gh ճ ch մ m յ y ն n շ sh ո o չ ch պ p ջ j ռ r ս s վ v տ t ր r ց ts ւ v փ p ք k օ o ֆ f և ev'
 .concat(' а a б b в v г g д d е e ё yo ж zh з z и i й y к k л l м m н n о o п p р r с s т t у u ф f х kh ц ts ч ch ш sh щ shch ъ  ы y ь  э e ю yu я ya і i ї yi є ye ґ g')
 .concat(' ა a ბ b გ g დ d ე e ვ v ზ z თ t ი i კ k ლ l მ m ნ n ო o პ p ჟ zh რ r ს s ტ t უ u ფ p ქ k ღ gh ყ q შ sh ჩ ch ც ts ძ dz წ ts ჭ ch ხ kh ჯ j ჰ h')
 .concat(' α a β v γ g δ d ε e ζ z η i θ th ι i κ k λ l μ m ν n ξ x ο o π p ρ r σ s ς s τ t υ y φ f χ ch ψ ps ω o ά a έ e ή i ί i ό o ύ y ώ o')
 .split(' ').reduce((k,v,i,a)=>{if(i%2===0)TR[v]=a[i+1]||'';return k;},0);
function translit(s){let t=s.toLowerCase().replace(/ու/g,'u');let out='';for(const ch of t)out+=ch in TR?TR[ch]:ch;
  if(FOREIGN_RUN.test(out)){FOREIGN_RUN.lastIndex=0;return null;}FOREIGN_RUN.lastIndex=0;
  return out.replace(/(^|[\s\-])([a-z])/g,(m,a,b)=>a+b.toUpperCase());}
function mapName(local){if(!map.isStyleLoaded())return null;try{
  const fs=map.querySourceFeatures('openmaptiles',{sourceLayer:'transportation_name',filter:['==',['get','name'],local]});
  for(const f of fs){const p=f.properties;const n=LANG==='he'?(p['name:he']||p['name:en']||p.name_en):(p['name:en']||p.name_en);if(n&&!FOREIGN_RUN.test(n)){FOREIGN_RUN.lastIndex=0;return n;}FOREIGN_RUN.lastIndex=0;}}catch(e){}return null;}
// (a name is looked up without the full stop or comma after it)
function readable(txt){if(!txt)return txt;return txt.replace(FOREIGN_RUN,(run,at,all)=>{const r=run.replace(/[\s.,'’"\-]+$/,'');if(!r)return run;const tail=run.slice(r.length);const n=mapName(r)||translit(r)||r;
  const glued=at>0&&/[\u05D0-\u05EA]/.test(all[at-1])&&/^[A-Za-z]/.test(n)&&(at<2||/[\s(]/.test(all[at-2]));return (glued?'-':'')+n+tail;});}
// Rewrites a route's names and directions in place (also what the voice will say).
function localizeRoute(r){if(!r||!r.steps)return r;for(const s of r.steps){if(s.orig==null){s.orig=s.text;s.oname=s.name||'';}s.text=readable(s.orig);if(s.oname)s.name=readable(s.oname);}return r;}
// The map's own names (English, in an English app) come from the tiles, which load after the route arrives:
// look the names up again once the map along the route has loaded, and now and then while driving.
const NEEDS_NAMES=new RegExp(FOREIGN_RUN.source);
function relocalize(){if(!routes||!routes.some(r=>r.steps.some(s=>NEEDS_NAMES.test(s.orig||''))))return;routes.forEach(localizeRoute);if(mode==='preview'&&route)pickRoute(routeIdx);}

// ---------- route preview
let destMarker=null;
const fmtTime=(s)=>{const m=Math.max(1,Math.round(s/60));return m<60?m+' '+L.min:Math.floor(m/60)+':'+String(m%60).padStart(2,'0')+' '+L.hr;};
/* Clock: arrival times are shown in Israel's time (Asia/Jerusalem) while in the region, else in the
   phone's own zone; the phone's clock is corrected by the server's when it is more than 20 s off. */
let SKEW=0;const NOW=()=>Date.now()+SKEW;
const DEV_TZ=(()=>{try{return Intl.DateTimeFormat().resolvedOptions().timeZone||'';}catch(e){return '';}})();
const inIL=(p)=>!!p&&p[0]>34.2&&p[0]<35.95&&p[1]>29.4&&p[1]<33.45;
const tz=()=>(typeof fix!=='undefined'&&fix&&!inIL(fix.pos))?(DEV_TZ||'Asia/Jerusalem'):'Asia/Jerusalem';
const tzParts=(ms)=>{const o={};try{for(const x of new Intl.DateTimeFormat('en-GB',{timeZone:tz(),hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'}).formatToParts(new Date(ms)))o[x.type]=+x.value;}
  catch(e){const d=new Date(ms);return{year:d.getFullYear(),month:d.getMonth()+1,day:d.getDate(),hour:d.getHours(),minute:d.getMinutes(),second:d.getSeconds()};}return o;};
/** A wall-clock time in the shown zone → epoch ms (day 0 = today there, 1 = tomorrow). */
const zoned=(dayAdd,h,mi)=>{const t=tzParts(NOW());const guess=Date.UTC(t.year,t.month-1,t.day+dayAdd,h,mi);const g=tzParts(guess);const off=Date.UTC(g.year,g.month-1,g.day,g.hour,g.minute,g.second)-guess;return guess-off;};
const fmtAt=(ms)=>{const t=tzParts(ms);return String(t.hour).padStart(2,'0')+':'+String(t.minute).padStart(2,'0');};
const fmtClock=(s)=>fmtAt(NOW()+s*1000);
const fmtKm=(m)=>(m/1000).toFixed(m>=10000?0:1)+' '+L.km;
let routeIgnored=[];
let opts=Object.assign({notes:true,micLang:'he',tolls:false,areas:true,voice:true,pois:true,highways:false,unpaved:false,xp:[],chatty:'full',limits:true,tol:5,chime:true,view:'3d'},store.get('hn_opts',{}));
const avoidQ=()=>{const a=[];for(const k of ['tolls','areas','highways','unpaved'])if(opts[k])a.push(k);return (a.length?'&avoid='+a.join(','):'')+(opts.xp&&opts.xp.length?'&xp='+opts.xp.map(x=>ll(x.lon,x.lat)).join(';'):'');};
// leaving later: {mode:'dep'|'arr', t: epoch ms}; only for planning, never while driving
let when=null;
const whenQ=()=>when&&mode!=='nav'?'&'+(when.mode==='dep'?'depart':'arrive')+'='+when.t:'';
const ll=(lon,lat)=>lon.toFixed(6)+','+lat.toFixed(6);
function routeUrl(from,bearing){return '/api/route?from='+ll(from[0],from[1])+'&to='+ll(dest.lon,dest.lat)+(stop?'&via='+ll(stop.lon,stop.lat):'')+(bearing!=null?'&bearing='+Math.round(bearing):'')+avoidQ()+whenQ();}
async function choose(p){++sSeq;clearTimeout(sTimer);$('#res').textContent='';$('#q').blur();
  if(picking)return setManual(p);
  if(!fix){startPick(p);return;}
  $('#pmanual').hidden=!fix.manual;
  dest=p;remember(p);chips();
  const el=document.createElement('div');el.className='pin';
  if(destMarker)destMarker.remove();destMarker=new ml.Marker({element:el,anchor:'bottom'}).setLngLat([p.lon,p.lat]).addTo(map);
  setStop(null);
  $('#pname').textContent=p.name;$('#pdetail').textContent=p.detail||'';favBtn();await planRoute();}
// Asks for routes from here to the destination (through the stop, if any) and shows them.
async function planRoute(){$('#psum').textContent=L.calc;$('#go').disabled=true;setMode('preview');
  $('#alts').textContent='';$('#pextra').textContent='';stopBar();
  try{const d=await api(routeUrl(fix.pos,null));
    routes=(d.routes||[d.route]).map(localizeRoute);routeIgnored=d.ignored||[];routeShortest=d.shortest??0;routeBest=d.best??0;pickRoute(routeBest);
    $('#go').disabled=false;
    const b=new ml.LngLatBounds();routes.forEach(r=>r.geometry.forEach(c=>b.extend(c)));map.fitBounds(b,{padding:{top:80,bottom:80,left:LANG==='he'?60:600,right:LANG==='he'?600:60},duration:900,maxZoom:16});map.once('idle',relocalize);}
  catch(e){$('#psum').textContent=L.route_failed;}}
let routeBest=0,routeShortest=0;
const STAT_IC={time:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
  dist:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 4 4 11l7 2 2 7z"/></svg>',flag:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 21V4M6 4h11l-2 4 2 4H6"/></svg>'};
const rTime=(r)=>r.traffic?r.traffic.seconds:r.duration;
/** The longest-driven road on a route: what people call it ("via Ayalon"). */
function viaName(r){const by={};for(const s of r.steps){if(s.name)by[s.name]=(by[s.name]||0)+s.distance;}let best='',m=0;for(const k in by)if(by[k]>m){m=by[k];best=k;}return best;}
function pickRoute(i){routeIdx=i;route=routes[i];routeData=route.geometry;remainData=null;routeFactor=route.traffic&&route.duration>0?route.traffic.seconds/route.duration:1;
  drawRoute();drawAlts();drawJams();
  const s=$('#psum');s.textContent='';
  const add=(v,l,ic)=>{const d=document.createElement('div');d.className='stat';const x=document.createElement('div');x.className='v';if(ic)x.innerHTML=ic;const b=document.createElement('b');b.textContent=v;x.appendChild(b);
    const y=document.createElement('div');y.className='l';y.textContent=l;d.append(x,y);s.appendChild(d);};
  const IC_T=STAT_IC.time,IC_D=STAT_IC.dist,IC_A=STAT_IC.flag;
  add(fmtTime(rTime(route)),L.eta_time,IC_T);add(fmtKm(route.distance),L.distance,IC_D);
  if(when&&when.mode==='dep'){add(fmtAt(when.t),L.leave_at);add(fmtAt(when.t+rTime(route)*1000),L.arrive_at,IC_A);}
  else if(when&&when.mode==='arr'){add(fmtAt(when.t-rTime(route)*1000),L.leave_by);add(fmtAt(when.t),L.arrive_at,IC_A);}
  else add(fmtClock(rTime(route)),L.arrive_at,IC_A);
  $('#pwhen').setAttribute('aria-pressed',String(!!when));
  const box=$('#alts');box.textContent='';
  if(routes.length>1)routes.forEach((r,j)=>{const b=document.createElement('button');b.type='button';b.setAttribute('role','radio');b.setAttribute('aria-checked',String(j===i));
    const t=document.createElement('span');t.className='t';t.textContent=j===routeBest&&j===routeShortest?L.fast_short:j===routeBest?L.fastest:j===routeShortest?L.shortest:L.alt_route;
    const m=document.createElement('span');m.className='m';m.textContent=fmtTime(rTime(r));
    const v=document.createElement('span');v.className='s';const vn=viaName(r);v.textContent=(vn?F(L.via,vn)+' · ':'')+fmtKm(r.distance)+(r.road6?' · '+F(L.r6_short,r.road6.price.tag.toFixed(2)):'');
    const jm=document.createElement('span');jm.className='j';jm.textContent=r.traffic&&r.traffic.delay>=60?F(L.jam,fmtTime(r.traffic.delay)):'';
    b.append(t,m,v,jm);b.onclick=()=>pickRoute(j);box.appendChild(b);});
  const hits=NAVCORE.camerasOnRoute(route.geometry,NAVCORE.cumulative(route.geometry),cams);
  const px=$('#pextra');px.textContent='';
  const tl=route.traffic?(route.traffic.live?'🚦 '+L.live_traffic:L.typical_traffic):L.no_traffic_data;
  px.append([tl,route.tolls?L.tolls_on_route:'',hits.length?F(L.cams_on_route,hits.length):''].filter(Boolean).join(' · '));
  {const sg=document.createElement('div');sg.id='psig';sg.hidden=true;px.appendChild(sg);drawSignals();}
  {const jm=(route.jams||[]).reduce((t,j)=>t+(j.delay||0),0);if(jm>=60){const w=document.createElement('div');w.className='warn';w.textContent='🐢 '+F(L.jam_route,Math.round(jm/60));px.appendChild(w);}}
  if(route.road6){const r6=route.road6,box=document.createElement('div');box.className='r6';
    const h=document.createElement('div');h.className='r6h';h.textContent='🛣️ '+L.r6_title+' · '+F(L.r6_sections,r6.sections);box.appendChild(h);
    const pr=document.createElement('div');pr.className='r6p';
    for(const [k,lab] of [['tag',L.r6_tag],['video',L.r6_video],['casual',L.r6_casual]]){const c=document.createElement('span');c.className='pc'+(k==='tag'?' best':'');
      const b=document.createElement('b');b.textContent=shekel(r6.price[k]);const t=document.createElement('span');t.textContent=lab;c.append(b,t);pr.appendChild(c);}
    box.appendChild(pr);const n=document.createElement('div');n.className='disc';const [y,m,dd]=r6.from.split('-');n.textContent=(r6.north?L.r6_north+' · ':'')+F(L.r6_note,dd+'.'+m+'.'+y);box.appendChild(n);px.appendChild(box);}
  if(route.areas&&route.areas.length){const w=document.createElement('div');w.className='warn';w.textContent=F(L.area_warn,route.areas.map(areaName).join(', '));px.appendChild(w);}
  if(routeIgnored.length){const w=document.createElement('div');w.className='warn';w.id='pignored';w.textContent='⚠️ '+F(L.avoid_ignored,routeIgnored.map(k=>L['avoid_'+k]||L.avoided_roads).join(', '));px.appendChild(w);}}
const AREA_HE={Jenin:'ג׳נין',Tubas:'טובאס',Nablus:'שכם',Tulkarm:'טולכרם',Qalqilya:'קלקיליה',Salfit:'סלפית',Ramallah:'רמאללה','Al-Bireh':'אל-בירה',Jericho:'יריחו',Bethlehem:'בית לחם','Beit Sahour':'בית סאחור',Hebron:'חברון',Halhul:'חלחול',Dura:'דורא'};
const areaName=(n)=>LANG==='he'?(AREA_HE[n]||n):n;
map.on('click','alts-line',(e)=>{const f=e.features&&e.features[0];if(f&&mode==='preview'){pickRoute(f.properties.i);}});
$('#reverse').onclick=()=>{if(!dest||!fix)return;const here=fix.manual?{name:fix.name||L.pin_name,lon:fix.pos[0],lat:fix.pos[1]}:{name:L.my_location,lon:fix.pos[0],lat:fix.pos[1]};
  const there=dest;pendingDest=here;setManual(there);};
function cancelRoute(){endShare();when=null;jams=[];show('#bjam',false);ttSegs=[];limSegs=[];limUntil=0;roadLim=null;show('#openpark',false);stopSim();setStop(null);clearFuel();route=null;routes=null;trk=null;camW=null;camHits=[];routeData=null;remainData=null;drawRoute();drawAlts();clearIncidents();setTimeout(drawJams,0);show('#bcam',false);if(destMarker){destMarker.remove();destMarker=null;}releaseWake();
  hush();limitNow=null;showLim();show('#alertchip',false);setMode('browse');follow=true;if(fix){map.easeTo({center:fix.pos,zoom:16,pitch:0,bearing:0,padding:{top:0,bottom:0,left:0,right:0},duration:800});setCar(fix.pos,0,false);}}
$('#cancel').onclick=cancelRoute;
$('#sethome').onclick=()=>{if(dest){store.set('hn_home',{...dest,name:dest.name});chips();toast(L.saved+' · '+L.home);}pushData();};
// favourites: any place, one tap to save or remove
const favKey=(p)=>p.lon.toFixed(4)+','+p.lat.toFixed(4);
const isFav=(p)=>store.get('hn_favs',[]).some(x=>favKey(x)===favKey(p));
function favBtn(){$('#pfav').setAttribute('aria-pressed',String(!!dest&&isFav(dest)));}
$('#pfav').onclick=()=>{if(!dest)return;let f=store.get('hn_favs',[]);
  if(isFav(dest)){f=f.filter(x=>favKey(x)!==favKey(dest));toast(L.fav_removed);}
  else{if(f.length>=FAV_MAX){toast(F(L.fav_full,FAV_MAX),true);return;} /* never drop an old favourite to make room */
    f.unshift({name:dest.name,detail:dest.detail||'',lon:dest.lon,lat:dest.lat});toast(L.fav_added);}
  store.set('hn_favs',f);favBtn();chips();pushData();};
$('#setwork').onclick=()=>{if(dest){store.set('hn_work',{...dest});chips();toast(L.saved+' · '+L.work);}pushData();};

// ---------- voice
let voice=null;
function pickVoice(){const vs=(window.speechSynthesis&&speechSynthesis.getVoices())||[];const want=LANG==='he'?['he','iw']:['en'];
  voice=vs.find(v=>want.some(w=>v.lang.toLowerCase().replace('_','-').startsWith(w)))||null;}
if(window.speechSynthesis){pickVoice();speechSynthesis.onvoiceschanged=pickVoice;}
const less=()=>opts.chatty==='less';
const alertsOnly=()=>opts.chatty==='alerts';
// Stop talking. The Android app has no Web Speech (its own voice is behind HNAndroid), so never assume either.
function hush(){try{if(window.speechSynthesis)window.speechSynthesis.cancel();}catch(e){}try{if(window.HNAndroid&&HNAndroid.stop)HNAndroid.stop();}catch(e){}}
// kind: 'turn' (directions) or 'alert' (cameras, police, hazards). "Alerts only" drops the directions.
function say(text,kind){if(alertsOnly()&&kind!=='alert')return;
  if(text&&!muted&&window.HNAndroid){try{HNAndroid.say(text,LANG);}catch(e){}return;}
  if(!text||muted||!window.speechSynthesis)return;try{const u=new SpeechSynthesisUtterance(text);u.lang=LANG==='he'?'he-IL':'en-US';if(voice)u.voice=voice;u.rate=1;speechSynthesis.speak(u);}catch(e){}}
const voiceMode=()=>muted?'off':opts.chatty==='alerts'?'alerts':'full';
function muteBtn(){const m=voiceMode();if(m==='off')hush();$('#mute').textContent=m==='off'?'🔇':m==='alerts'?'🔔':'🔊';$('#mute').setAttribute('aria-label',L.voice+': '+L['voice_'+m]);
  document.querySelectorAll('[data-vm]').forEach(b=>b.setAttribute('aria-checked',String(b.dataset.vm===m)));}
function setVoice(m){muted=m==='off';if(m!=='off')opts.chatty=m;store.set('hn_muted',muted);store.set('hn_opts',opts);if(m==='alerts')hush();muteBtn();if(typeof optBtns==='function'&&!$('#setsheet').hidden)optBtns();}
// the voice button opens a small menu: everything, alerts only, or off
$('#mute').onclick=(e)=>{e.stopPropagation();const v=$('#voicepop');v.hidden=!v.hidden;muteBtn();};
document.querySelectorAll('[data-vm]').forEach(b=>b.onclick=()=>{setVoice(b.dataset.vm);$('#voicepop').hidden=true;toast(L.voice+': '+L['voice_'+b.dataset.vm]);});
document.addEventListener('click',(e)=>{const v=$('#voicepop');if(!v.hidden&&!v.contains(e.target)&&e.target!==$('#mute'))v.hidden=true;
  const m=$('#morepop');if(!m.hidden&&!$('#morebtn').contains(e.target))m.hidden=true;});
$('#morebtn').onclick=(e)=>{e.stopPropagation();$('#voicepop').hidden=true;const m=$('#morepop');m.hidden=!m.hidden;};
$('#msteps').onclick=()=>{$('#morepop').hidden=true;openSteps();};
$('#mset').onclick=()=>{$('#morepop').hidden=true;$('#openset').click();};
$('#mpark').onclick=()=>{$('#morepop').hidden=true;if(dest)openNear('parking',[dest.lon,dest.lat],L.park_near);};
$('#pmore').onclick=()=>{const t=$('#ptools'),o=t.hidden;t.hidden=!o;$('#pmore').setAttribute('aria-expanded',String(o));};muteBtn();

// ---------- guidance
async function wakeOn(){try{if(navigator.wakeLock)wake=await navigator.wakeLock.request('screen');}catch(e){}}
function releaseWake(){try{wake&&wake.release();}catch(e){}wake=null;}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&mode==='nav')wakeOn();});
let camLim=null,camW=null,camHits=[],incs=[],incMarkers=[],incSaid=new Set(),lastCheck=0,checking=false;
function armRoute(){trk=NAVCORE.tracker(route,LANG);segHint=0;jamSaid=new Set();setTimeout(drawJams,0);limSegs=[];limUntil=0;roadLim=null;ttSegs=projectSegs(route.limits,trk.cum);setTimeout(loadLimits,0);camHits=NAVCORE.camerasOnRoute(route.geometry,trk.cum,cams);camW=NAVCORE.cameraWatch(camHits,LANG);loadIncidents();placeReports();}
function startNav(simulate){if(!route)return;rerouteFails=0;if(when){when=null;}armRoute();follow=true;lastProg=null;lastCheck=Date.now();drawAlts();setMode('nav');wakeOn();
  if(simulate)startSim();show('#simb',!!sim);say(trk.intro());
  if(fix&&!sim)guide(fix);else if(sim)simTick();}
$('#go').onclick=()=>startNav(false);
$('#end').onclick=cancelRoute;
function zoomFor(speed){const s=speed||0;return s>25?16.6:s>14?17.3:18;}
function guide(f){const p=trk.update(f);lastProg=p;setCar(p.snapped,p.bearing,true);
  // trim the drawn route to what is still ahead
  const seg=Math.max(0,routeIndex(p));remainData=[p.snapped].concat(route.geometry.slice(seg+1));drawRoute();
  const n=p.next>=0?route.steps[p.next]:null;
  if(n){$('#bi').innerHTML=icon(n.icon,dark()?'#5eead4':'#0f766e');$('#bd').textContent=NAVCORE.shortDistance(p.toNext,LANG);$('#bt').textContent=rerouting?L.rerouting:n.text;
    const n2=route.steps[p.next+1];if(n2&&n2.start-n.start<300&&n2.type!=='arrive'){$('#bthen').hidden=false;$('#bti').innerHTML=icon(n2.icon,dark()?'#9aa7ae':'#4c575e');$('#btt').textContent=n2.text;}else $('#bthen').hidden=true;
    const bl=$('#blanes');const lk=n.lanes&&p.toNext<2000?p.next:-1;const lkey=lk+':'+Math.round(route.distance);if(bl.dataset.k!==lkey){bl.dataset.k=lkey;bl.textContent='';if(lk>=0){const h=document.createElement('div');h.className='lnh';bl.append(h,lanesEl(n.lanes,false,n.icon));}}
    if(lk>=0)bl.firstChild.textContent=F(L.lanes_in,NAVCORE.shortDistance(p.toNext,LANG));bl.hidden=lk<0;}
  // past the stop: from here on, routes go straight to the destination
  if(stop&&route.steps.some((s,i)=>s.type==='waypoint'&&i<=p.step))setStop(null);
  const rt=p.remainingTime*routeFactor;
  $('#etaA').textContent=fmtClock(rt);$('#etaT').textContent=fmtTime(rt);$('#etaD').textContent=fmtKm(p.remaining);
  if(p.say)say(p.say);
  // cameras ahead
  if(camW){const c=camW.update(p.along,f.speed);const bc=$('#bcam');
    if(c.next&&c.dist<=1000){bc.hidden=false;bc.textContent='';const lim=document.createElement('span');lim.className='lim';lim.textContent=c.next.cam.limit||'📷';
      const tx=document.createElement('span');tx.textContent=NAVCORE.cameraName(c.next.cam.kind,LANG)+' · '+NAVCORE.shortDistance(c.dist,LANG);bc.append(lim,tx);camLim=c.next.cam.limit||null;}else{bc.hidden=true;camLim=null;}
    if(c.say)say(c.say,'alert');}
  // the posted limit here (a camera's own limit wins while it is close)
  if(opts.limits){roadLim=limitAt(p.along);if(!limBusy&&trk.cum[trk.cum.length-1]-1>limUntil&&p.along>limUntil-15000)loadLimits();}else roadLim=null;
  limitNow=camLim||roadLim;showLim();
  show('#openpark',p.remaining<2500&&!p.arrived);
  shareTick(false);
  // accidents and closures on the road ahead
  for(const it of incs){if(it.along==null||incSaid.has(it))continue;const d=it.along-p.along;if(d>0&&d<1500){incSaid.add(it);say(F(L.inc_ahead,incName(it.kind),NAVCORE.spokenDistance(d,LANG)),'alert');}}
  const ja=jamAlert(p);reportAlerts(p,ja);
  if(Date.now()-lastNames>20000){lastNames=Date.now();relocalize();}
  if(TRAFFIC_TIMES&&!sim&&!checking&&Date.now()-lastCheck>240000)checkFaster(f,p);
  autoFollow();
  if(follow)map.easeTo({center:p.snapped,bearing:opts.view==='north'?0:p.bearing,pitch:opts.view==='3d'?70:0,zoom:zoomFor(f.speed),duration:950,easing:(t)=>t,padding:padding()});
  if(p.arrived)return arrive();
  if(p.reroute)reroute(f);}
let lastNames=0,segHint=0;function routeIndex(p){const g=route.geometry,cum=trk.cum;let i=Math.min(segHint,g.length-2);while(i>0&&cum[i]>p.along)i--;while(i<g.length-2&&cum[i+1]<=p.along)i++;segHint=i;return i;}
// Car low on the screen, the road ahead filling the view (like the car's own display).
function padding(){const h=window.innerHeight;return opts.view==='north'?{top:h*0.2,bottom:h*0.1,left:0,right:0}:{top:h*0.5,bottom:h*0.04,left:0,right:0};}
// what the driver should know while driving: no GPS for a while, no internet, a new route that failed
let lastFixAt=Date.now(),lastFixMoving=false,gpsLostSaid=false,rerouteFails=0;
function navStatus(){const el=$('#navstat');if(!el)return;let t='';
  if(mode==='nav'&&!sim){if(lastFixMoving&&Date.now()-lastFixAt>15000)t=L.nav_gps_lost; /* a phone standing still may simply stop sending */else if(navigator.onLine===false)t=L.nav_offline;else if(rerouteFails>=2)t=L.nav_reroute_failed;}
  el.hidden=!t;el.textContent=t;
  if(t===L.nav_gps_lost&&!gpsLostSaid){gpsLostSaid=true;say(L.nav_gps_lost_say);}if(t!==L.nav_gps_lost)gpsLostSaid=false;}
setInterval(navStatus,3000);
window.addEventListener('offline',()=>{navStatus();if(mode==='nav')toast(L.nav_offline,true);});
window.addEventListener('online',()=>{navStatus();if(mode==='nav'&&route&&lastProg&&lastProg.offset>40)reroute(fix,true);});
// battery: outside navigation, GPS stops while the app is in the background and starts again on return
document.addEventListener('visibilitychange',()=>{if(mode==='nav'||sim)return;
  if(document.visibilityState==='hidden'){if(watchId!=null){navigator.geolocation.clearWatch(watchId);watchId=null;}}
  else if(watchId==null)startGps();});
async function reroute(f,force){const now=Date.now();if(rerouting||(!force&&now-lastReroute<8000)||!dest)return;rerouting=true;lastReroute=now;$('#bt').textContent=L.rerouting;
  try{const d=await api(routeUrl(f.pos,lastProg?(f.heading??lastProg.bearing):null));
    routes=(d.routes||[d.route]).map(localizeRoute);route=routes[d.best??0];routeData=route.geometry;routeFactor=route.traffic&&route.duration>0?route.traffic.seconds/route.duration:1;armRoute();say(trk.intro());rerouteFails=0;}
  catch(e){rerouteFails++;if(rerouteFails===2)say(L.nav_reroute_failed);}finally{rerouting=false;navStatus();}}
/** Every few minutes: is there now a clearly faster way (traffic changed)? Switch, and say how much it saves. */
async function checkFaster(f,p){checking=true;lastCheck=Date.now();
  try{const d=await api(routeUrl(f.pos,p.bearing));
    const rs=(d.routes||[]).filter(r=>r.traffic).map(localizeRoute);if(!rs.length||mode!=='nav')return;
    const ahead=remainData||route.geometry;let same=null,sameOv=0;for(const r of rs){const ov=NAVCORE.overlap(r.geometry,ahead);if(ov>sameOv){sameOv=ov;same=r;}}
    const current=same&&sameOv>=0.8?same.traffic.seconds:p.remainingTime*routeFactor;
    const best=rs.reduce((a,b)=>a.traffic.seconds<=b.traffic.seconds?a:b);
    const saves=current-best.traffic.seconds;
    if(best!==same&&saves>=180&&saves>=current*0.08){routes=rs;route=best;routeData=route.geometry;remainData=null;routeFactor=route.traffic.seconds/route.duration;armRoute();drawRoute();
      const m=Math.round(saves/60);say(F(L.faster_found,m));toast(F(L.faster_found,m));}
    else if(same&&same.traffic&&same.duration>0)routeFactor=same.traffic.seconds/same.duration;}
  catch(e){}finally{checking=false;}}
function arrive(){if(fix&&!fix.manual){store.set('hn_parked',{lon:fix.pos[0],lat:fix.pos[1],t:Date.now(),name:dest?dest.name:''});}
  shareTick(true);endShare(true);show('#openpark',false);stopSim();show('#arrived',true);releaseWake();setTimeout(()=>{if(mode==='nav')cancelRoute();},9000);}
for(const ev of ['dragstart','rotatestart','pitchstart'])map.on(ev,(e)=>{if(!e.originalEvent)return;lastTouch=Date.now();if(mode!=='preview'){follow=false;show('#recenter',true);}});
map.on('zoomstart',(e)=>{if(e.originalEvent)lastTouch=Date.now();});
$('#recenter').onclick=()=>{follow=true;show('#recenter',false);if(lastProg)map.easeTo({center:lastProg.snapped,bearing:opts.view==='north'?0:lastProg.bearing,pitch:opts.view==='3d'?70:0,zoom:17.5,padding:padding(),duration:600});else if(fix)map.easeTo({center:fix.pos,zoom:16,duration:600});};
$('#overview').onclick=()=>{$('#morepop').hidden=true;if(!route)return;follow=false;lastTouch=Date.now()+7000;show('#recenter',true);const b=new ml.LngLatBounds();(remainData||route.geometry).forEach(c=>b.extend(c));map.fitBounds(b,{padding:80,pitch:0,bearing:0,duration:900});};
map.on('click',(e)=>{if(mode!=='browse'||Date.now()-(window.__camClick||0)<300||Date.now()-(window.__poiClick||0)<300)return;if(map.queryRenderedFeatures(e.point,{layers:map.getLayer('cams-dot')?['cams-dot']:[]}).length)return;const p={name:L.pin_name,detail:e.lngLat.lat.toFixed(5)+', '+e.lngLat.lng.toFixed(5),lon:e.lngLat.lng,lat:e.lngLat.lat};
  if(picking)return setManual(p);
  const box=document.createElement('div');box.style.cssText='display:grid;gap:8px';
  const b=document.createElement('button');b.className='btn primary';b.textContent=L.pin_here;
  const h=document.createElement('button');h.className='btn ghost';h.textContent=L.im_here;box.append(b,h);
  const pop=new ml.Popup({closeButton:false,offset:12}).setLngLat(e.lngLat).setDOMContent(box).addTo(map);
  b.onclick=()=>{pop.remove();choose(p);};h.onclick=()=>{pop.remove();setManual(p);};});

// ---------- live data
const INC_ICON={accident:'💥',closed:'⛔',works:'🚧',lane:'⚠️',danger:'⚠️',broken:'🚗',weather:'🌧️'};
function incName(k){return L['inc_'+k]||L.inc_danger;}
function clearIncidents(){incMarkers.forEach(m=>m.remove());incMarkers=[];incs=[];incSaid=new Set();}
async function loadIncidents(){clearIncidents();if(!TRAFFIC_TIMES||!route)return;
  // look at the first ~60 km ahead (the service caps the area per request)
  const cum=trk?trk.cum:NAVCORE.cumulative(route.geometry);let w=180,s=90,e=-180,n=-90;
  for(let i=0;i<route.geometry.length&&cum[i]<60000;i++){const [x,y]=route.geometry[i];if(x<w)w=x;if(x>e)e=x;if(y<s)s=y;if(y>n)n=y;}
  w-=.01;s-=.01;e+=.01;n+=.01;if((e-w)*(n-s)>0.8){const cx=(w+e)/2,cy=(s+n)/2;w=cx-.45;e=cx+.45;s=cy-.44;n=cy+.44;}
  try{const d=await api('/api/incidents?bbox='+[w,s,e,n].map(v=>v.toFixed(4)).join(','));
    for(const it of d.incidents){if(!INC_ICON[it.kind])continue;const pr=NAVCORE.project(route.geometry,cum,[it.lon,it.lat]);if(pr.offset>60)continue;
      it.along=(it.kind==='accident'||it.kind==='closed')?pr.along:null;incs.push(it);
      const el=document.createElement('div');el.className='inc';el.textContent=INC_ICON[it.kind];el.title=incName(it.kind);
      incMarkers.push(new ml.Marker({element:el}).setLngLat([it.lon,it.lat]).addTo(map));if(incMarkers.length>=40)break;}}catch(e){}}
// A new version of HeyNav was deployed: reload to get it (now if just browsing, else when the drive ends).
let newBuild=false;
function checkBuild(){const t0=Date.now();api('/api/config').then(d=>{clockFrom(d,t0);if(d.build&&d.build!==BUILD){newBuild=true;if(mode==='browse')location.reload();}}).catch(()=>{});}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')checkBuild();});
setInterval(checkBuild,10*60000);
function clockFrom(d,t0){const t1=Date.now();if(d&&typeof d.now==='number'&&t1-t0<5000){const k=d.now-(t0+t1)/2;SKEW=Math.abs(k)>20000?k:0;}}
async function loadConfig(){try{const t0=Date.now();const d=await api('/api/config');clockFrom(d,t0);TRAFFIC=!!d.traffic&&d.trafficLayer!==false;REPORTS=d.reports!==false;TRAFFIC_TIMES=!!d.traffic;if(TRAFFIC&&map.isStyleLoaded())addRouteLayers();loadReports(true);}catch(e){}}
let TRAFFIC_TIMES=false;
async function loadCams(){const c=store.get('hn_cams',null);if(c&&Array.isArray(c.cams)){cams=c.cams;drawCams();}
  if(c&&Date.now()-c.at<6*3600e3)return;
  try{const d=await api('/api/cameras');cams=d.cameras;store.set('hn_cams',{cams,at:Date.now()});drawCams();}catch(e){}}
map.on('click','cams-dot',(e)=>{const f=e.features&&e.features[0];if(!f)return;const c=cams.find(x=>x.id===f.properties.id);if(!c)return;
  const box=document.createElement('div');const t=document.createElement('b');
  t.textContent=c.alert?NAVCORE.cameraName(c.kind,LANG):(L['cam_'+c.kind]||NAVCORE.cameraName(c.kind,LANG))+(c.active?'':' · '+L.cam_inactive);
  const l=document.createElement('div');l.textContent=c.limit?F(L.cam_limit,c.limit):'';const d=document.createElement('div');d.className='small';d.textContent=c.desc||'';
  const cr=document.createElement('div');cr.className='small';cr.textContent=L.cams_credit;box.append(t,l,d,cr);
  new ml.Popup({closeButton:true,offset:10,maxWidth:'300px'}).setLngLat(e.lngLat).setDOMContent(box).addTo(map);e.preventDefault&&e.preventDefault();window.__camClick=Date.now();});

// ---------- sheets
// dialogs: focus goes in, Tab stays inside, Escape closes, focus comes back to what opened it
let sheetBack=null;
const FOCUSABLE='button:not([disabled]):not([hidden]),input:not([disabled]):not([type=hidden]),select,textarea,a[href],[tabindex]:not([tabindex="-1"])';
const openSheetEl=()=>[...document.querySelectorAll('.sheet')].find(x=>!x.hidden);
const visibleIn=(el)=>[...el.querySelectorAll(FOCUSABLE)].filter(x=>x.offsetParent!==null||x===document.activeElement);
function openSheet(id){const a=document.activeElement;if(a&&a!==document.body&&!a.closest('.sheet'))sheetBack=a;
  $('#veil').hidden=false;const el=$(id);el.hidden=false;
  setTimeout(()=>{if(el.hidden||el.contains(document.activeElement))return;const f=visibleIn(el);const first=f.find(x=>x.tagName==='INPUT')||f.find(x=>!x.classList.contains('x'))||f[0];if(first)first.focus({preventScroll:true});},60);}
document.addEventListener('keydown',e=>{const el=openSheetEl();if(!el)return;
  if(e.key==='Escape'){e.preventDefault();closeSheets();return;}
  if(e.key==='Tab'){const f=visibleIn(el);if(!f.length)return;const i=f.indexOf(document.activeElement);
    if(e.shiftKey&&(i<=0)){e.preventDefault();f[f.length-1].focus();}else if(!e.shiftKey&&(i===-1||i===f.length-1)){e.preventDefault();f[0].focus();}}});
// ---------- account (optional): username + password; keeps home, work and favourites on every device
let me=null,syncT=null;
function avEl(el,u){const a=u&&u.avatar;el.textContent=a?a.e:((u&&(u.nick||u.email)||'?')[0]||'?').toUpperCase();el.style.background=a?a.c:'';}
function acctUi(){const av=$('#acctav');av.hidden=!me;if(me)avEl(av,me);$('#acctname').textContent=me?(me.nick||me.email):L.acct_out;$('#acctsub').textContent=me?F(L.acct_points,me.points):L.acct_out_sub;$('#acctbtn').textContent=me?L.profile:L.sign_in;}
function localData(){return{home:store.get('hn_home',null),work:store.get('hn_work',null),favs:store.get('hn_favs',[])};}
async function acctPost(path,body){const r=await fetch(path,{method:'POST',credentials:'same-origin',headers:{'x-hn':'1','content-type':'application/json'},body:JSON.stringify(body)});const d=await r.json().catch(()=>({ok:false,error:'net'}));if(!r.ok||!d.ok){const e=new Error(d.error||'net');throw e;}return d;}
/** After signing in: what the account has wins; places only on this device are added to it. */
function mergeIn(d){const loc=localData();const key=(p)=>p.lon.toFixed(5)+','+p.lat.toFixed(5);
  const favs=[...(d.favs||[])];for(const f of loc.favs)if(!favs.some(x=>key(x)===key(f)))favs.push(f);
  const out={home:d.home||loc.home,work:d.work||loc.work,favs};
  store.set('hn_home',out.home);store.set('hn_work',out.work);store.set('hn_favs',out.favs);if(typeof chips==='function')chips();return out;}
function pushData(){if(!me)return;clearTimeout(syncT);syncT=setTimeout(()=>{acctPost('/api/me/data',{data:localData()}).catch(()=>{});},800);}
async function signedIn(u){me=u;
  // first time on this device: places saved here join the account. After that the account is the
  // truth, so a place removed on another device does not come back from this one.
  if(store.get('hn_sync',null)===u.email&&u.data){const d=u.data;store.set('hn_home',d.home||null);store.set('hn_work',d.work||null);store.set('hn_favs',d.favs||[]);if(typeof chips==='function')chips();acctUi();return;}
  const out=mergeIn(u.data||{});store.set('hn_sync',u.email);acctUi();if(JSON.stringify(out)!==JSON.stringify(u.data||{}))pushData();}
fetch('/api/me',{headers:{'x-hn':'1'},credentials:'same-origin'}).then(r=>r.json()).then(d=>{if(d&&d.ok&&d.user)signedIn(d.user);}).catch(()=>{});
let amode='login',awho='';
function aMode(m,msg){amode=m;const f=$('#acctform');f.dataset.mode=m;f.querySelectorAll('[data-m]').forEach(el=>el.hidden=!el.dataset.m.split(' ').includes(m));
  $('#aerr').hidden=true;fClear();const g=$('#amsg');g.hidden=!msg;g.textContent=msg||'';
  $('#apl').textContent=m==='reset'?L.new_password:L.password;
  $('#ap').setAttribute('autocomplete',m==='login'?'current-password':'new-password');$('#ap').type='password';$('#apeye').setAttribute('aria-pressed','false');$('#apeye').setAttribute('aria-label',L.show_pw);
  $('#ago').textContent={login:L.sign_in,register:L.sign_up,code:L.confirm,forgot:L.send_code,reset:L.save_password}[m];
  $('#aalt').textContent={login:L.sign_up,register:L.have_account,code:L.resend_code,forgot:L.have_account,reset:L.resend_code}[m];
  setTimeout(()=>{const first=[...f.querySelectorAll('label:not([hidden]) input')][0];if(first)first.focus();},50);}
$('#acctbtn').onclick=()=>{$('#setsheet').hidden=true;if(me){openProfile(false);return;}openSheet('#acctsheet');aMode('login');};
const aErr=(err,id)=>{const e=$(id||'#aerr');e.textContent=L['acct_err_'+err.message]||L.acct_err_net;e.hidden=false;};
async function aDone(d){$('#ap').value='';$('#ac').value='';await signedIn(d.user);closeSheets();if(d.fresh||!d.user.nick)openProfile(true);else toast(F(L.acct_hello,d.user.nick));}
// checked here first (the server checks again): nothing is sent until the form makes sense
const EMAIL_OK=/^[^\s@<>"]{1,64}@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/;
function fErr(id,msg){const i=$(id),e=$(id+'-e');i.setAttribute('aria-invalid',msg?'true':'false');e.textContent=msg||'';e.hidden=!msg;}
function fClear(){for(const id of ['#au','#ac','#ap'])fErr(id,'');}
function aCheck(m,email,pw,code){fClear();const bad=[];
  if(m==='login'||m==='register'||m==='forgot'){if(!email)bad.push(['#au',L.v_email_req]);else if(!EMAIL_OK.test(email))bad.push(['#au',L.acct_err_bad_email]);}
  if(m==='code'||m==='reset'){if(!/^\d{6}$/.test(code))bad.push(['#ac',L.v_code]);}
  if(m==='login'&&!pw)bad.push(['#ap',L.v_pw_req]);
  if((m==='register'||m==='reset')){if(!pw)bad.push(['#ap',L.v_pw_req]);else if(pw.length<8)bad.push(['#ap',L.acct_err_bad_password]);}
  bad.forEach(([id,msg])=>fErr(id,msg));if(bad.length)$(bad[0][0]).focus();return !bad.length;}
for(const id of ['#au','#ac','#ap'])$(id).addEventListener('input',()=>{if($(id).getAttribute('aria-invalid')==='true')fErr(id,'');});
$('#apeye').onclick=()=>{const i=$('#ap'),show=i.type==='password';i.type=show?'text':'password';$('#apeye').setAttribute('aria-pressed',String(show));$('#apeye').setAttribute('aria-label',show?L.hide_pw:L.show_pw);i.focus();};
let aBusy=false;
const aBusySet=(b)=>{aBusy=b;const g=$('#ago');g.disabled=b;g.setAttribute('aria-busy',String(b));$('#aalt').disabled=b;};
$('#acctform').onsubmit=async(ev)=>{ev.preventDefault();if(aBusy)return;const email=$('#au').value.trim(),pw=$('#ap').value,code=$('#ac').value.trim();$('#aerr').hidden=true;
  if(!aCheck(amode,email,pw,code))return;
  aBusySet(true);
  try{
    if(amode==='login')await aDone(await acctPost('/api/auth/login',{email,password:pw}));
    else if(amode==='register'){const d=await acctPost('/api/auth/register',{email,password:pw});awho=email;aMode('code',F(L.code_sent,d.email));}
    else if(amode==='code')await aDone(await acctPost('/api/auth/verify',{email:awho,code}));
    else if(amode==='forgot'){const d=await acctPost('/api/auth/forgot',{email});awho=email;aMode('reset',d.email?F(L.code_sent,d.email):L.code_sent_any);}
    else if(amode==='reset')await aDone(await acctPost('/api/auth/reset',{email:awho,code,password:pw}));
  }catch(err){
    if(err.message==='unverified'){awho=email;aMode('code',L.acct_err_unverified);try{await acctPost('/api/auth/resend',{email});}catch(e){}return;}
    if(err.message==='already'){aMode('login',L.acct_err_already);return;}
    aErr(err);}
  finally{aBusySet(false);}};
$('#aalt').onclick=async()=>{
  if(amode==='login')aMode('register');else if(amode==='register'||amode==='forgot')aMode('login');
  else{try{await acctPost(amode==='code'?'/api/auth/resend':'/api/auth/forgot',{email:awho});toast(L.code_resent);}catch(err){aErr(err);}}};
$('#aforgot').onclick=()=>aMode('forgot');
// profile: nickname, avatar (an emoji on a colour), points, password, sign out, delete
let pAv=null;
function avPick(){const a=pAv||{e:AV_E[0],c:AV_C[0]};
  $('#avemoji').querySelectorAll('button').forEach(b=>b.setAttribute('aria-checked',String(!!pAv&&b.textContent===a.e)));
  $('#avcolor').querySelectorAll('button').forEach(b=>b.setAttribute('aria-checked',String(!!pAv&&b.dataset.c===a.c)));
  avEl($('#pav'),{...me,nick:$('#pn').value.trim()||me.nick,avatar:pAv});$('#pnick').textContent=$('#pn').value.trim()||me.nick||L.nick;}
function openProfile(welcome){if(!me)return;pAv=me.avatar;$('#pn').value=me.nick||'';$('#pwelcome').hidden=!welcome;
  $('#pmeta').textContent=F(L.acct_points,me.points)+' · '+me.email;
  ['#perr','#pwerr','#delerr'].forEach(x=>$(x).hidden=true);document.querySelectorAll('#profsheet details').forEach(d=>d.open=false);
  const ge=$('#avemoji');if(!ge.children.length){AV_E.forEach(e=>{const b=document.createElement('button');b.type='button';b.setAttribute('role','radio');b.textContent=e;b.onclick=()=>{pAv={e,c:(pAv&&pAv.c)||AV_C[0]};avPick();};ge.appendChild(b);});
    AV_C.forEach(c=>{const b=document.createElement('button');b.type='button';b.setAttribute('role','radio');b.dataset.c=c;b.style.background=c;b.setAttribute('aria-label',c);b.onclick=()=>{pAv={e:(pAv&&pAv.e)||AV_E[0],c};avPick();};$('#avcolor').appendChild(b);});}
  avPick();openSheet('#profsheet');if(welcome)setTimeout(()=>$('#pn').focus(),60);}
$('#pn').addEventListener('input',avPick);
$('#profform').onsubmit=async(ev)=>{ev.preventDefault();$('#perr').hidden=true;
  try{const d=await acctPost('/api/me/profile',{nick:$('#pn').value.trim(),avatar:pAv});me={...me,...d.user};acctUi();closeSheets();toast(L.profile_saved);}catch(err){aErr(err,'#perr');}};
$('#pwform').onsubmit=async(ev)=>{ev.preventDefault();$('#pwerr').hidden=true;
  try{await acctPost('/api/me/password',{old:$('#pw0').value,password:$('#pw1').value});$('#pw0').value='';$('#pw1').value='';closeSheets();toast(L.pw_changed);}catch(err){aErr(err,'#pwerr');}};
$('#psignout').onclick=async()=>{try{await acctPost('/api/auth/logout',{});}catch(e){}me=null;store.set('hn_sync',null);acctUi();closeSheets();};
$('#delform').onsubmit=async(ev)=>{ev.preventDefault();$('#delerr').hidden=true;
  try{await acctPost('/api/me/delete',{password:$('#pdel').value});$('#pdel').value='';me=null;acctUi();closeSheets();toast(L.deleted);}catch(err){aErr(err,'#delerr');}};
function closeSheets(){const was=!!openSheetEl();$('#veil').hidden=true;document.querySelectorAll('.sheet').forEach(x=>x.hidden=true);
  if(was&&sheetBack&&sheetBack.isConnected&&sheetBack.offsetParent!==null){try{sheetBack.focus({preventScroll:true});}catch(e){}}sheetBack=null;}
$('#veil').onclick=closeSheets;
window.__hnBack=()=>{if(!$('#veil').hidden){closeSheets();return true;}return false;};document.querySelectorAll('[data-close]').forEach(b=>b.onclick=closeSheets);
$('#openset').onclick=()=>{optBtns();themeBtns();openSheet('#setsheet');};
$('#pprefs').onclick=()=>{optBtns();themeBtns();openSheet('#setsheet');const t=$('#o-tolls');if(t)t.closest('.opt').scrollIntoView({block:'start'});};
function optBtns(){poiLegend();for(const k of ['pois','tolls','areas','highways','unpaved','limits','chime'])$('#o-'+k).setAttribute('aria-checked',String(!!opts[k]));
  const v=muted?'off':opts.chatty;document.querySelectorAll('[data-voice]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.voice===v)));
  document.querySelectorAll('[data-tol]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.tol===opts.tol)));
  document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===opts.view)));
  document.querySelectorAll('[data-miclang]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.miclang===(opts.micLang||'he'))));
  notesRow();
  const n=(opts.xp||[]).length;$('#xprow').hidden=!n;$('#xpsub').textContent=F(L.avoided_n,n);}
const saveOpts=()=>store.set('hn_opts',opts);
// a route preference changed while a route is shown: plan it again so the change is seen at once
let prefT=0;const prefChanged=()=>{clearTimeout(prefT);prefT=setTimeout(()=>{if(dest&&(mode==='preview'||mode==='nav')){toast(L.replanning);rePlan();}},700);};
for(const k of ['highways','unpaved'])$('#o-'+k).onclick=()=>{opts[k]=!opts[k];saveOpts();optBtns();prefChanged();};
$('#o-limits').onclick=()=>{opts.limits=!opts.limits;saveOpts();optBtns();if(!opts.limits){roadLim=null;limitNow=camLim;showLim();}else if(route&&trk)loadLimits();};
$('#o-chime').onclick=()=>{opts.chime=!opts.chime;saveOpts();optBtns();if(opts.chime)chime();};
$('#xpclear').onclick=()=>{opts.xp=[];saveOpts();optBtns();toast(L.saved);prefChanged();};
document.querySelectorAll('[data-voice]').forEach(b=>b.onclick=()=>{const v=b.dataset.voice==='less'?'less':b.dataset.voice;muted=v==='off';if(v!=='off')opts.chatty=v;store.set('hn_muted',muted);saveOpts();muteBtn();optBtns();});
document.querySelectorAll('[data-miclang]').forEach(b=>b.onclick=()=>{opts.micLang=b.dataset.miclang;saveOpts();optBtns();});
document.querySelectorAll('[data-tol]').forEach(b=>b.onclick=()=>{opts.tol=+b.dataset.tol;saveOpts();optBtns();});
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{opts.view=b.dataset.view;saveOpts();optBtns();if(opts.view!=='3d')map.easeTo({pitch:0,duration:600});});
for(const [id,k] of [['#o-tolls','tolls'],['#o-areas','areas']])$(id).onclick=()=>{opts[k]=!opts[k];store.set('hn_opts',opts);optBtns();if(map.getLayer('areas-fill'))map.setLayoutProperty('areas-fill','visibility','visible');prefChanged();};
$('#o-pois').onclick=()=>{opts.pois=!opts.pois;store.set('hn_opts',opts);optBtns();poiMode();};

// ---------- driver reports
const REP_ICON={police:'🚓',accident:'💥',closure:'⛔',hazard:'⚠️',jam:'🐢',camera:'📷',car:'🚙',object:'🕳️',weather:'🌫️'};
const DIRECTIONAL=new Set(['police','jam','camera','car']);
const LOUD=new Set(['police','accident','closure','camera']);
let reps=[],repMarkers=new Map(),repSaid=new Set(),repAsked=new Set(),REPORTS=true;
async function apiPost(path,body){if(APK&&window.HNAndroid){const d=JSON.parse(HNAndroid.post(path,JSON.stringify(body))||'{"ok":false}');if(!d.ok)throw new Error(d.error||'error');return d;}
  const r=await fetch(path,{method:'POST',headers:{'x-hn':'1','content-type':'application/json'},body:JSON.stringify(body)});const d=await r.json().catch(()=>({ok:false}));if(!r.ok||!d.ok)throw new Error(d.error||'error');return d;}
$('#openrep').onclick=()=>{if(!fix){toast(L.need_fix,true);return;}openSheet('#repsheet');};
document.querySelectorAll('[data-rep]').forEach(b=>b.onclick=async()=>{closeSheets();const h=lastProg?lastProg.bearing:(fix&&fix.heading);
  try{const d=await apiPost('/api/report',{kind:b.dataset.rep,lon:fix.pos[0],lat:fix.pos[1],h:h==null?null:Math.round(h)});toast(d.points!=null?F(L.rep_points,d.points):L.rep_thanks);if(d.points!=null&&me){me.points=d.points;acctUi();}repAsked.add(d.report.id);repSaid.add(d.report.id);loadReports(true);}
  catch(e){toast(L.rep_failed,true);}});
const ago=(t)=>{const m=Math.round((Date.now()-t)/60000);return m<1?L.rep_now:F(L.rep_age,m);};
function drawReports(){const keep=new Set(reps.map(r=>r.id));
  for(const [id,m] of repMarkers)if(!keep.has(id)){m.remove();repMarkers.delete(id);}
  for(const r of reps){if(repMarkers.has(r.id))continue;const el=document.createElement('div');el.className='rep-m '+r.kind;el.textContent=REP_ICON[r.kind]||'⚠️';el.title=L['rep_'+r.kind];
    el.addEventListener('click',(ev)=>{ev.stopPropagation();repPopup(r);});
    repMarkers.set(r.id,new ml.Marker({element:el}).setLngLat([r.lon,r.lat]).addTo(map));}}
function repPopup(r){const box=document.createElement('div');box.style.cssText='display:grid;gap:8px;min-width:200px';
  const t=document.createElement('b');t.textContent=(REP_ICON[r.kind]||'')+' '+L['rep_'+r.kind];const a=document.createElement('div');a.className='small';a.textContent=ago(r.t)+(r.up>1?' · 👍 '+r.up:'');
  const y=document.createElement('button');y.className='btn';y.textContent=L.rep_yes;const n=document.createElement('button');n.className='btn';n.textContent=L.rep_no;box.append(t,a,y,n);
  const pop=new ml.Popup({closeButton:true,offset:16}).setLngLat([r.lon,r.lat]).setDOMContent(box).addTo(map);
  y.onclick=()=>{pop.remove();voteRep(r,true);};n.onclick=()=>{pop.remove();voteRep(r,false);};}
async function voteRep(r,up){try{await apiPost('/api/report/vote',{id:r.id,lon:r.lon,lat:r.lat,up});toast(L.rep_voted);loadReports(true);}catch(e){}}
let repT=0,repBusy=false;
async function loadReports(force){if(!REPORTS||repBusy||(!force&&Date.now()-repT<15000))return;repBusy=true;repT=Date.now();
  try{const c=map.getCenter(),b=map.getBounds();const half=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
    const w=half(b.getWest(),c.lng-0.3,c.lng),e=half(b.getEast(),c.lng,c.lng+0.3),s=half(b.getSouth(),c.lat-0.3,c.lat),n=half(b.getNorth(),c.lat,c.lat+0.3);
    const d=await api('/api/reports?bbox='+[w,s,e,n].map(v=>v.toFixed(4)).join(','));reps=d.reports;drawReports();placeReports();}
  catch(e){}finally{repBusy=false;}}
map.on('moveend',()=>loadReports(false));setInterval(()=>loadReports(true),60000);
// Where each report sits on the current route (and whether it faces our way).
function placeReports(){if(!route||!trk)return;setTimeout(drawJams,0);for(const r of reps){const pr=NAVCORE.project(route.geometry,trk.cum,[r.lon,r.lat]);
  r.along=null;if(pr.offset>60)continue;
  if(DIRECTIONAL.has(r.kind)&&r.h!=null&&NAVCORE.angleDiff(r.h,NAVCORE.pointAt(route.geometry,trk.cum,pr.along).bearing)>70)continue;r.along=pr.along;}}
function reportAlerts(p,ja){const chip=$('#alertchip');let near=null;
  for(const r of reps){if(r.along==null)continue;const d=r.along-p.along;
    if(d>0&&d<1200&&(!near||d<near.d))near={r,d};
    if(d>0&&d<900&&!repSaid.has(r.id)){repSaid.add(r.id);if(!less()||LOUD.has(r.kind))say(F(L.rep_ahead,L['rep_'+r.kind],NAVCORE.spokenDistance(d,LANG)),'alert');}
    if(d<-30&&d>-200&&!repAsked.has(r.id)){repAsked.add(r.id);if(!less())askStill(r);}}
  if(near){chip.hidden=false;chip.textContent='';const i=document.createElement('i');i.textContent=REP_ICON[near.r.kind];const s=document.createElement('span');s.textContent=L['rep_'+near.r.kind]+' · '+NAVCORE.shortDistance(near.d,LANG)+' · '+ago(near.r.t);chip.append(i,s);}
  else chip.hidden=true;}
let askT;function askStill(r){$('#asktx').textContent=(REP_ICON[r.kind]||'')+' '+L['rep_'+r.kind]+' · '+L.rep_still;$('#ask').hidden=false;clearTimeout(askT);askT=setTimeout(()=>$('#ask').hidden=true,10000);
  $('#askyes').onclick=()=>{$('#ask').hidden=true;voteRep(r,true);};$('#askno').onclick=()=>{$('#ask').hidden=true;voteRep(r,false);};}

// ---------- all turns: tap the banner (or the button in the preview)
function openSteps(){if(!route)return;const box=$('#steplist');box.textContent='';
  const cum=trk?trk.cum:NAVCORE.cumulative(route.geometry);const nav=mode==='nav'&&lastProg;const along=nav?lastProg.along:0;const from=nav?Math.max(0,lastProg.next):0;
  let n=0;
  route.steps.forEach((s,i)=>{if(i<from)return;if(!(s.speak||s.type==='arrive'||s.type==='waypoint'))return;if(s.type==='depart'&&nav)return;n++;
    const b=document.createElement('button');b.type='button';
    const ic=document.createElement('span');ic.className='ic';ic.innerHTML=icon(s.icon);
    const tx=document.createElement('span');tx.className='tx';tx.textContent=s.text;
    const d=document.createElement('span');d.className='d';d.textContent=NAVCORE.shortDistance(Math.max(0,s.start-along),LANG);
    b.append(ic,tx,d);
    let sub=null;if(s.lanes){sub=document.createElement('span');sub.className='sub';sub.appendChild(lanesEl(s.lanes,true,s.icon));b.appendChild(sub);}
    if(s.type==='turn'&&s.distance>60){if(!sub){sub=document.createElement('span');sub.className='sub';b.appendChild(sub);}
      const av=document.createElement('span');av.className='btn go';av.setAttribute('role','button');av.tabIndex=0;av.textContent='⛔ '+L.avoid_road;
      av.onclick=(e)=>{e.stopPropagation();avoidStep(s,cum);};sub.appendChild(av);}
    b.onclick=()=>{closeSheets();const pt=NAVCORE.pointAt(route.geometry,cum,s.start);follow=false;lastTouch=Date.now()+7000;if(mode==='nav')show('#recenter',true);
      map.easeTo({center:pt.point,zoom:17.2,bearing:pt.bearing,pitch:45,padding:{top:0,bottom:0,left:0,right:0},duration:900});};
    box.appendChild(b);});
  $('#stepsum').textContent=F(L.steps_count,n,fmtKm(nav?lastProg.remaining:route.distance));
  openSheet('#stepsheet');}
$('#banner').addEventListener('click',openSteps);$('#banner').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openSteps();}});
$('#psteps').onclick=openSteps;

// ---------- fuel stations along the route, and a stop on the way
let fuel=[],fuelMarkers=[],fuelSeq=0;
function clearFuel(){fuelMarkers.forEach(m=>m.remove());fuelMarkers=[];fuel=[];}
function setStop(s){stop=s;if(stopMarker){stopMarker.remove();stopMarker=null;}
  if(s){const el=document.createElement('div');el.className='fuel-m stop';el.textContent=s.icon||'⛽';stopMarker=new ml.Marker({element:el}).setLngLat([s.lon,s.lat]).addTo(map);}
  stopBar();}
function stopBar(){for(const id of ['#pstop','#fstop']){const box=$(id);if(!box)continue;box.textContent='';if(!stop)continue;
  const d=document.createElement('div');d.className='stopbar';const t=document.createElement('span');t.textContent=(stop.icon||'⛽')+' '+F(L.stop_now,stop.name);
  const x=document.createElement('button');x.type='button';x.className='btn';x.textContent=L.stop_remove;x.onclick=()=>{setStop(null);closeSheets();rePlan();};d.append(t,x);box.appendChild(d);}}
// New route after the stop changed: in the preview show it again, while driving switch now.
function rePlan(){if(!dest||!fix)return;if(mode==='preview')planRoute();else if(mode==='nav'){remainData=null;reroute(fix,true);}}
// The route ahead as at most ~150 points spaced along it (keeps the request small).
function lineAhead(){const cum=trk?trk.cum:NAVCORE.cumulative(route.geometry);const a=mode==='nav'&&lastProg?lastProg.along:0;const end=Math.min(cum[cum.length-1],a+200000);
  const n=Math.min(150,Math.max(2,Math.ceil((end-a)/150)));const out=[];for(let i=0;i<n;i++){out.push(NAVCORE.pointAt(route.geometry,cum,a+(end-a)*i/(n-1)).point);}return {line:out,cum,a};}
async function openFuel(){if(!route)return;const box=$('#fuellist');box.textContent='';stopBar();
  const msg=(t)=>{box.textContent='';const m=document.createElement('div');m.className='msg';m.textContent=t;box.appendChild(m);};
  msg(L.fuel_loading);openSheet('#fuelsheet');const seq=++fuelSeq;
  try{const {line,cum,a}=lineAhead();const d=await api('/api/fuel?line='+line.map(p=>p[0].toFixed(5)+','+p[1].toFixed(5)).join(';'));if(seq!==fuelSeq)return;
    clearFuel();$('#fsrc').textContent=d.source?'© '+d.source:'';
    for(const st of d.stations){const pr=NAVCORE.project(route.geometry,cum,[st.lon,st.lat]);if(pr.offset>(st.detour!=null?3000:500)||pr.along<a)continue;
      const rb=NAVCORE.pointAt(route.geometry,cum,pr.along).bearing,sb=NAVCORE.bearing(pr.point,[st.lon,st.lat]);const rel=((sb-rb)%360+360)%360;
      fuel.push({...st,along:pr.along,off:pr.offset,side:pr.offset<15?'':rel<180?'right':'left'});}
    fuel.sort((x,y)=>x.along-y.along);fuel=fuel.slice(0,25);
    if(!fuel.length)return msg(L.fuel_none);
    await loadPrices(fuel);if(seq!==fuelSeq)return;
    if(fsort!=='route')fuel.sort((x,y)=>(pv(x,fsort)??99)-(pv(y,fsort)??99)||x.along-y.along);
    box.textContent='';
    for(const st of fuel){const r=document.createElement('div');r.setAttribute('role','listitem');
      const ic=document.createElement('span');ic.className='ic';ic.textContent='⛽';logoIc(ic,[st.name,st.brand].join('|'),'fuel');
      const tx=document.createElement('span');tx.className='tx';tx.textContent=st.name||L.fuel_station;
      const go=document.createElement('button');go.type='button';go.className='btn primary go';go.textContent=L.fuel_add;go.onclick=(e)=>{e.stopPropagation();addStop(st);};
      const sub=document.createElement('span');sub.className='sub';sub.textContent=[F(L.fuel_in,NAVCORE.shortDistance(st.along-a,LANG)),st.detour>=60?F(L.fuel_detour,Math.round(st.detour/60)):st.side?L['side_'+st.side]:'',st.brand].filter(Boolean).join(' · ');
      r.append(ic,tx,go,sub,priceRow(st));r.onclick=()=>{closeSheets();follow=false;lastTouch=Date.now()+7000;if(mode==='nav')show('#recenter',true);map.easeTo({center:[st.lon,st.lat],zoom:16.5,pitch:30,padding:{top:0,bottom:0,left:0,right:0},duration:900});};
      box.appendChild(r);
      const el=document.createElement('div');el.className='fuel-m';el.textContent='⛽';el.title=st.name||L.fuel_station;el.addEventListener('click',(ev)=>{ev.stopPropagation();fuelPopup(st);});
      fuelMarkers.push(new ml.Marker({element:el}).setLngLat([st.lon,st.lat]).addTo(map));}}
  catch(e){if(seq===fuelSeq)msg(L.fuel_failed);}}
// ---------- fuel prices: reported by drivers, plus the regulated maximum for 95
let fsort=store.get('hn_fsort','route'),OFFICIAL=null;
const pv=(st,f)=>st.prices&&st.prices[f]?st.prices[f].v:null;
const ageTxt=(t)=>{const h=(Date.now()-t)/36e5;return h<1?L.rep_now:h<24?F(L.fp_age_h,Math.round(h)):F(L.fp_age_d,Math.round(h/24));};
const shekel=(v)=>'₪'+v.toFixed(2);
async function loadPrices(list){if(!list.length)return;
  try{const d=await api('/api/prices?pts='+list.map(x=>x.lon.toFixed(5)+','+x.lat.toFixed(5)).join(';'));OFFICIAL=d.official||null;list.forEach((x,i)=>x.prices=d.prices[i]||null);}catch(e){}
  await loadCo();
  const o=$('#foff');if(o){o.hidden=!OFFICIAL;if(OFFICIAL){const [y,m,dd]=OFFICIAL.from.split('-');o.innerHTML='';o.append(...fmtOfficial(dd+'.'+m));}}}
function fmtOfficial(date){const parts=F(L.fp_official,'\u0001','\u0002',date).split(/(\u0001|\u0002)/);
  return parts.map(x=>{if(x==='\u0001'||x==='\u0002'){const b=document.createElement('b');b.textContent=shekel(x==='\u0001'?OFFICIAL.self95:OFFICIAL.full95);return b;}return document.createTextNode(x);});}
// the companies' own published lists (one price for the whole country, not this station's)
let COS=null;
async function loadCo(){if(COS)return coTable();try{const d=await api('/api/fuelco');COS=d.lists||[];}catch(e){COS=null;}coTable();}
const CO_RE={paz:/(^|[\s|,-])(פז|paz)($|[\s|,-])/i,sonol:/סונול|sonol/i,doralon:/דור ?אלון|dor ?alon|אלונית/i,delek:/(^|\|)\s*(דלק|delek)\b|delek/i};
function coOf(st){const b=(st.brand||'')+'|'+(st.name||'');if(!COS)return null;
  for(const id of ['paz','sonol','doralon','delek'])if(CO_RE[id].test(b))return COS.find(c=>c.id===id)||null;return null;}
const coDate=(c)=>{const [y,m,d]=c.updated.split('-');return d+'.'+m;};
function coTable(){const box=$('#fco'),tab=$('#fcotab');if(!box)return;box.hidden=!(COS&&COS.length);if(box.hidden)return;tab.textContent='';
  const cell=(t,cls)=>{const e=document.createElement(cls==='v'?'b':'span');if(cls&&cls!=='v')e.className=cls;e.textContent=t;tab.appendChild(e);};
  cell(L.co_unit,'cap');cell('', 'h');for(const k of ['f95','s95','b98','dsl'])cell(L['co_'+k],'h');
  for(const c of COS){const n=document.createElement('span');const a=document.createElement('a');a.href=c.url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=L['co_'+c.id]+' · '+coDate(c);n.appendChild(a);tab.appendChild(n);
    for(const k of ['f95','s95','b98','dsl'])cell(c.items[k]!=null?c.items[k].toFixed(2):'—',c.items[k]!=null?'v':'h');}}
function priceRow(st){const row=document.createElement('span');row.className='prices';
  const best=(f)=>{const vs=fuel.map(x=>pv(x,f)).filter(v=>v!=null);return vs.length>1?Math.min(...vs):null;};
  let any=false;
  for(const f of ['s95','f95','dsl']){const v=pv(st,f);if(v==null)continue;any=true;const c=document.createElement('span');c.className='pc'+(v===best(f)?' best':'');
    const l=document.createElement('span');l.textContent=L['fp_'+f];const b=document.createElement('b');b.textContent=shekel(v);const a=document.createElement('i');a.textContent=ageTxt(st.prices[f].t);c.append(l,b,a);row.appendChild(c);}
  const co=coOf(st);
  if(!any&&co&&(co.items.f95!=null||co.items.s95!=null)){const c=document.createElement('span');c.className='pc list';c.title=L.co_note;
    const l=document.createElement('span');l.textContent=F(L.co_chip,L['co_'+co.id]);const b=document.createElement('b');b.textContent=shekel(co.items.s95??co.items.f95);
    const a=document.createElement('i');a.textContent=(co.items.s95!=null?L.co_s95:L.co_f95)+' · '+coDate(co);c.append(l,b,a);row.appendChild(c);}
  else if(!any&&OFFICIAL){const c=document.createElement('span');c.className='pc max';c.textContent=F(L.fp_max,OFFICIAL.self95.toFixed(2));row.appendChild(c);}
  const u=document.createElement('button');u.type='button';u.className='upd';u.textContent=L.fp_update;u.onclick=(e)=>{e.stopPropagation();openPrice(st);};row.appendChild(u);
  return row;}
document.querySelectorAll('[data-fsort]').forEach(b=>{b.setAttribute('aria-pressed',String(b.dataset.fsort===fsort));b.onclick=()=>{fsort=b.dataset.fsort;store.set('hn_fsort',fsort);
  document.querySelectorAll('[data-fsort]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));if(route)openFuel();};});
let priceSt=null;
function openPrice(st){if(kmh>10){toast(L.fp_stopped,true);return;}priceSt=st;closeSheets();$('#pstname').textContent='⛽ '+(st.name||L.fuel_station);
  for(const f of ['s95','f95','dsl']){const i=$('#pf-'+f);i.value='';i.placeholder=pv(st,f)!=null?pv(st,f).toFixed(2):f==='s95'&&OFFICIAL?OFFICIAL.self95.toFixed(2):f==='f95'&&OFFICIAL?OFFICIAL.full95.toFixed(2):'0.00';}
  openSheet('#pricesheet');setTimeout(()=>$('#pf-s95').focus(),300);}
$('#pform').addEventListener('submit',async(e)=>{e.preventDefault();if(!priceSt)return;const body={lon:priceSt.lon,lat:priceSt.lat};let n=0;
  for(const f of ['s95','f95','dsl']){const raw=$('#pf-'+f).value.trim().replace(',','.');if(!raw)continue;const v=Number(raw);if(!(v>=4&&v<=15)){toast(L.fp_bad,true);return;}body[f]=v;n++;}
  if(!n){closeSheets();return;}
  try{await apiPost('/api/price',body);closeSheets();toast(L.fp_saved);if(route&&mode!=='browse')openFuel();}catch(err){toast(L.rep_failed,true);}});

function fuelPopup(st){const box=document.createElement('div');box.style.cssText='display:grid;gap:8px;min-width:200px';const t=document.createElement('b');t.textContent='⛽ '+(st.name||L.fuel_station);
  const b=document.createElement('button');b.className='btn primary';b.textContent=L.fuel_add;box.append(t,b);
  const pop=new ml.Popup({closeButton:true,offset:16}).setLngLat([st.lon,st.lat]).setDOMContent(box).addTo(map);b.onclick=()=>{pop.remove();addStop(st);};}
function addStop(st){closeSheets();setStop({name:st.name||L.fuel_station,lon:st.lon,lat:st.lat,icon:st.icon});clearFuel();toast(F(L.stop_added,stop.name));rePlan();}
$('#pfuel').onclick=openFuel;$('#openfuel').onclick=openFuel;

// ---------- speed limits (OpenStreetMap, where the road is tagged): sign by the speedometer, warning when over
let ttSegs=[],limSegs=[],limUntil=0,limBusy=false,roadLim=null,overSince=0,chimed=0,trail=[],limT=0;
// TomTom's limits come with the route; OpenStreetMap fills only what TomTom doesn't cover.
function limitAt(a){for(const x of ttSegs)if(a>=x.a-5&&a<=x.b+5)return x.kmh;for(const x of limSegs)if(a>=x.a-5&&a<=x.b+5)return x.kmh;return null;}
function projectSegs(list,cum){const g=route.geometry,out=[];let hint=0;
  for(const s of list||[]){const a=NAVCORE.project(g,cum,[s[0],s[1]],hint);const b=NAVCORE.project(g,cum,[s[2],s[3]],a.seg);
    if(a.offset>40||b.offset>40||b.along<=a.along)continue;hint=a.seg;out.push({a:a.along,b:b.along,kmh:s[4]});}return out;}
function showLim(){const v=opts.limits||camLim?limitNow:null;for(const el of [$('#lim')]){el.hidden=!v;if(v)el.textContent=String(v);}}
/** Limits for the next ~120 km of the route (asked again when the car gets near the end of that). */
async function loadLimits(){if(!route||!trk||limBusy||!opts.limits)return;limBusy=true;const r0=route;
  try{const from=lastProg?lastProg.along:0,g=route.geometry,cum=trk.cum;let i=0;while(i<g.length-2&&cum[i+1]<from)i++;
    const line=[];let j=i;for(;j<g.length&&cum[j]-from<120000;j++)line.push([+g[j][0].toFixed(5),+g[j][1].toFixed(5)]);
    if(line.length<2)return;const end=cum[Math.min(g.length-1,j-1)];
    const d=await apiPost('/api/limits',{line});if(route!==r0)return;
    let hint=i;const segs=[];
    for(const s of d.limits){const a=NAVCORE.project(g,cum,[s[0],s[1]],hint);const b=NAVCORE.project(g,cum,[s[2],s[3]],a.seg);
      if(a.offset>40||b.offset>40||b.along<=a.along)continue;hint=a.seg;segs.push({a:a.along,b:b.along,kmh:s[4]});}
    limSegs=limSegs.filter(x=>x.b<from).concat(segs);limUntil=end;}
  catch(e){limUntil=Math.max(limUntil,(lastProg?lastProg.along:0)+3000);}finally{limBusy=false;}}
/** Without a route: the limit of the road under the car, from the last few positions. */
function browseLimit(f){if(!opts.limits||f.manual||mode==='nav')return;const last=trail[trail.length-1];if(!last||NAVCORE.dist(last,f.pos)>15)trail.push(f.pos);if(trail.length>8)trail.shift();
  if(kmh<12||limBusy||trail.length<3||Date.now()-limT<20000)return;limT=Date.now();limBusy=true;
  apiPost('/api/limits',{line:trail.map(p=>[+p[0].toFixed(5),+p[1].toFixed(5)])})
    .then(d=>{const s=d.limits[d.limits.length-1];roadLim=s&&NAVCORE.dist([s[2],s[3]],f.pos)<150?s[4]:null;if(mode!=='nav'){limitNow=roadLim;showLim();}})
    .catch(()=>{}).finally(()=>{limBusy=false;});}
let actx=null;
function chime(){try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();const t=actx.currentTime;
  [0,0.24].forEach((d,i)=>{const o=actx.createOscillator(),g=actx.createGain();o.type='sine';o.frequency.value=i?1320:990;
    g.gain.setValueAtTime(0.0001,t+d);g.gain.exponentialRampToValueAtTime(0.4,t+d+0.02);g.gain.exponentialRampToValueAtTime(0.0001,t+d+0.2);o.connect(g);g.connect(actx.destination);o.start(t+d);o.stop(t+d+0.22);});}catch(e){}}

// ---------- avoid a road: from the list of turns, "never this stretch" (Valhalla excludes it)
function avoidStep(s,cum){const pt=NAVCORE.pointAt(route.geometry,cum,s.start+Math.min(s.distance/2,250)).point;
  opts.xp=(opts.xp||[]).concat([{lon:+pt[0].toFixed(5),lat:+pt[1].toFixed(5),name:s.name||''}]).slice(-12);saveOpts();
  closeSheets();toast(F(L.avoided,s.name||L.this_road));rePlan();}

// ---------- share my drive: a link that shows where the car is and when it will arrive
let share=null;
function tripState(){const rt=lastProg?lastProg.remainingTime*routeFactor:(route?rTime(route):0);const pos=lastProg?lastProg.snapped:fix?fix.pos:null;
  return {dest:{name:dest?dest.name:'',lon:dest?dest.lon:0,lat:dest?dest.lat:0},pos:pos?[+pos[0].toFixed(5),+pos[1].toFixed(5)]:null,eta:NOW()+Math.round(rt*1000),rem:lastProg?Math.round(lastProg.remaining):route?Math.round(route.distance):null};}
function shareBtn(){$('#share').classList.toggle('on',!!share);}
async function shareDrive(){if(!dest)return;if(share)return openShare();
  try{const d=await apiPost('/api/trip',tripState());share={id:d.id,tok:d.tok,url:d.url,t:Date.now()};shareBtn();
    if(navigator.share){try{await navigator.share({title:'HeyNav',text:F(L.share_text,dest.name),url:d.url});toast(L.share_on);return;}catch(e){}}
    openShare();}catch(e){toast(L.share_failed,true);}}
function openShare(){if(!share)return;$('#sharelink').value=share.url;openSheet('#sharesheet');}
function shareTick(force){if(!share||(!force&&Date.now()-share.t<60000))return;share.t=Date.now();const b=tripState();b.id=share.id;b.tok=share.tok;apiPost('/api/trip/update',b).catch(()=>{});}
function endShare(final){if(!share)return;const s=share;share=null;shareBtn();const b=final?tripState():{};b.id=s.id;b.tok=s.tok;b.done=true;apiPost('/api/trip/update',b).catch(()=>{});}
$('#share').onclick=shareDrive;
$('#sharecopy').onclick=()=>{const i=$('#sharelink');const ok=()=>toast(L.share_copied);
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(i.value).then(ok,()=>{i.select();try{document.execCommand('copy');ok();}catch(e){}});else{i.select();try{document.execCommand('copy');ok();}catch(e){}}};
$('#sharestop').onclick=()=>{endShare(false);closeSheets();toast(L.share_stopped);};

// ---------- places of one kind nearby: parking at the destination, fuel / coffee / chargers near me
const CAT_ICON={parking:'🅿️',fuel:'⛽',charge:'⚡',food:'🍔',cafe:'☕',pharmacy:'💊',atm:'🏧',grocery:'🛒',hotel:'🏨',mall:'🛍️',hospital:'🏥',attraction:'🎡',bar:'🍸',bank:'🏦',school:'🏫',synagogue:'🕍'};
let nearSeq=0;
const CAT_SVG={parking:'<path d="M7 20V4h6a4.5 4.5 0 0 1 0 9H7"/>',fuel:'<path d="M5 20V5a1 1 0 0 1 1-1h7a1 1 0 0 1 1 1v15M3.5 20h12M5 10h9M14 8l3.5 2.5V17a1.5 1.5 0 0 0 3 0V9l-2.5-3"/>',
  charge:'<circle cx="12" cy="12" r="8.5"/><path d="M12.8 6.5 9 12.5h3.5l-1.3 5 3.8-6h-3.5z"/>',food:'<path d="M7 3v7a2 2 0 0 0 2 2v9M11 3v7a2 2 0 0 1-2 2M9 3v6M16.5 21V3c-2 1.5-3 4-3 7v3h3"/>',
  cafe:'<path d="M4 8h12v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM16 10h1.5a2.5 2.5 0 0 1 0 5H16M7 3.5c0 1 1 1.5 1 2.5M11 3.5c0 1 1 1.5 1 2.5"/>',
  pharmacy:'<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/>',atm:'<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6.5 9.5h.01M17.5 14.5h.01"/>',
  grocery:'<path d="M3 4h2l2.2 10.5a1.5 1.5 0 0 0 1.5 1.2h7.9a1.5 1.5 0 0 0 1.5-1.1L20 8H6M9.5 20h.01M17 20h.01"/>',
  hotel:'<path d="M3 19V6M3 15h18v4M21 15v-3a3 3 0 0 0-3-3h-7v6M6.5 11.5h.01"/>',mall:'<path d="M5 8h14l-1 12H6zM9 8V6a3 3 0 0 1 6 0v2"/>',
  hospital:'<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M12 8v8M8 12h8"/>',attraction:'<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>',
  bar:'<path d="M5 4h14l-7 8zM12 12v8M8 20h8"/>',bank:'<path d="M3 9l9-5 9 5M5 9v9M9.5 9v9M14.5 9v9M19 9v9M3 20h18"/>',
  school:'<path d="M2 9l10-5 10 5-10 5zM6 11v5c3 2 9 2 12 0v-5"/>',synagogue:'<path d="M12 3l3 5h-6zM12 21l-3-5h6zM4.5 8h15l-7.5 13zM4.5 16h15L12 3z"/>'};
function catsRow(){const c=$('#cats');c.textContent='';for(const k of Object.keys(CAT_ICON)){const b=document.createElement('button');b.type='button';
  b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+(CAT_SVG[k]||'')+'</svg>';const t=document.createElement('span');t.textContent=L['cat_'+k];b.appendChild(t);
  b.onclick=()=>openNear(k,fix?fix.pos:map.getCenter().toArray());c.appendChild(b);}}
async function openNear(cat,at,title){const box=$('#nearlist');$('#neartitle').textContent=CAT_ICON[cat]+' '+(title||L['cat_'+cat]);$('#nearsrc').textContent='';
  const msg=(t)=>{box.textContent='';const m=document.createElement('div');m.className='msg';m.textContent=t;box.appendChild(m);};
  msg(L.near_loading);openSheet('#nearsheet');const seq=++nearSeq;
  try{const d=await api('/api/near?cat='+cat+'&at='+ll(at[0],at[1]));if(seq!==nearSeq)return;
    if(!d||!d.ok)return msg(L.near_failed);if(!d.places.length)return msg(L.near_none);box.textContent='';$('#nearsrc').textContent='© '+d.source+' · '+F(L.near_count,d.places.length);
    for(const x of d.places){const r=document.createElement('button');r.type='button';
      const ic=document.createElement('span');ic.className='ic';ic.textContent=CAT_ICON[cat];logoIc(ic,x.name,null);
      const tx=document.createElement('span');tx.className='tx';tx.textContent=readable(x.name)||L['cat_'+cat];
      const dd=document.createElement('span');dd.className='d';dd.textContent=NAVCORE.shortDistance(x.dist,LANG);r.append(ic,tx,dd);
      if(x.detail){const sub=document.createElement('span');sub.className='sub';sub.textContent=readable(x.detail);r.appendChild(sub);}
      const pl={name:readable(x.name)||L['cat_'+cat],detail:readable(x.detail||''),lon:x.lon,lat:x.lat,icon:CAT_ICON[cat]};
      // while driving: parking replaces the destination, anything else becomes a stop on the way
      r.onclick=()=>{closeSheets();if(mode==='nav'){if(cat==='parking'){cancelRoute();choose(pl);}else addStop(pl);}else choose(pl);};
      box.appendChild(r);}}
  catch(e){if(seq===nearSeq)msg(failText(e,L.near_failed));}}
$('#ppark').onclick=()=>{if(dest)openNear('parking',[dest.lon,dest.lat],L.park_near);};
$('#openpark').onclick=()=>{if(dest)openNear('parking',[dest.lon,dest.lat],L.park_near);};

// ---------- where I parked: saved on arrival
let parkMarker=null;
const since=(t)=>{const m=Math.round((Date.now()-t)/60000);return m<1?L.rep_now:m<60?F(L.rep_age,m):m<1440?F(L.fp_age_h,Math.round(m/60)):F(L.fp_age_d,Math.round(m/1440));};
function showParked(pk){if(parkMarker)parkMarker.remove();const el=document.createElement('div');el.className='park-m';el.textContent='P';
  parkMarker=new ml.Marker({element:el}).setLngLat([pk.lon,pk.lat]).addTo(map);follow=false;lastTouch=Date.now()+15000;
  map.flyTo({center:[pk.lon,pk.lat],zoom:17,pitch:0,bearing:0,duration:900});
  const box=document.createElement('div');box.style.cssText='display:grid;gap:8px;min-width:210px';const t=document.createElement('b');t.textContent='🅿️ '+L.parked;
  const a=document.createElement('div');a.className='small';a.textContent=[pk.name,since(pk.t)].filter(Boolean).join(' · ');
  const g=document.createElement('button');g.className='btn primary';g.textContent=L.park_go;const x=document.createElement('button');x.className='btn';x.textContent=L.park_forget;box.append(t,a,g,x);
  const pop=new ml.Popup({closeButton:true,offset:22}).setLngLat([pk.lon,pk.lat]).setDOMContent(box).addTo(map);
  g.onclick=()=>{pop.remove();choose({name:L.parked,detail:pk.name||'',lon:pk.lon,lat:pk.lat});};
  x.onclick=()=>{pop.remove();store.set('hn_parked',null);if(parkMarker){parkMarker.remove();parkMarker=null;}chips();};}

// ---------- leave later / arrive by (typical traffic for that hour)
let wmode='dep',wday=0;
function whenSegs(){document.querySelectorAll('[data-wmode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.wmode===wmode)));document.querySelectorAll('[data-wday]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.wday===wday)));}
document.querySelectorAll('[data-wmode]').forEach(b=>b.onclick=()=>{wmode=b.dataset.wmode;whenSegs();});
document.querySelectorAll('[data-wday]').forEach(b=>b.onclick=()=>{wday=+b.dataset.wday;whenSegs();});
$('#pwhen').onclick=()=>{if(when){wmode=when.mode;wday=tzParts(when.t).day!==tzParts(NOW()).day?1:0;$('#wtime').value=fmtAt(when.t);}
  else{const t=NOW()+30*60000;$('#wtime').value=fmtAt(Math.ceil(t/300000)*300000);wday=0;}whenSegs();openSheet('#whensheet');};
$('#wgo').onclick=()=>{const v=$('#wtime').value;if(!/^\d\d:\d\d/.test(v))return;const t=zoned(wday,+v.slice(0,2),+v.slice(3,5));
  if(t<NOW()-60000){toast(L.when_past,true);return;}when={mode:wmode,t};closeSheets();planRoute();};
$('#wnow').onclick=()=>{when=null;closeSheets();planRoute();};

// ---------- notifications from other apps while driving (Android app, with the driver's "notification access")
const NOTE_IC=[[/whatsapp/,'💬'],[/telegram/,'✈️'],[/android\.gm|outlook|mail/,'✉️'],[/youtube/,'▶️'],[/messag|mms|sms/,'💬'],[/facebook\.orca|messenger/,'💬'],[/instagram/,'📷'],[/dialer|telecom|phone/,'📞'],[/calendar/,'📅']];
const notesApp=()=>!!(window.HNAndroid&&HNAndroid.notesAllowed);
function notesRow(){const row=$('#notesrow');if(!row)return;row.hidden=!notesApp();if(row.hidden)return;let on=false;try{on=HNAndroid.notesAllowed()&&opts.notes;}catch(e){}$('#o-notes').setAttribute('aria-checked',String(on));}
$('#o-notes').onclick=()=>{let allowed=false;try{allowed=HNAndroid.notesAllowed();}catch(e){}
  if(!allowed){opts.notes=true;saveOpts();toast(L.notes_how);try{HNAndroid.openNotesSettings();}catch(e){}return;}
  opts.notes=!opts.notes;saveOpts();notesRow();};
window.__hnResume=()=>{if(!$('#setsheet').hidden)notesRow();};
let noteT;
window.__hnNote=(pkg,app,from)=>{if(!opts.notes)return;const ic=(NOTE_IC.find(([re])=>re.test(pkg||''))||[0,'🔔'])[1];
  $('#noteic').textContent=ic;$('#noteapp').textContent=app||pkg||'';$('#notefrom').textContent=from?' · '+from:'';
  const n=$('#note'),b=$('#banner');n.style.top=mode==='nav'&&!b.hidden?(b.getBoundingClientRect().bottom+8)+'px':'';n.hidden=false;
  clearTimeout(noteT);noteT=setTimeout(()=>n.hidden=true,7000);};
$('#note').onclick=()=>{$('#note').hidden=true;};

// ---------- voice search (where the browser offers it)
{const SR=window.SpeechRecognition||window.webkitSpeechRecognition;const NATIVE=!!(window.HNAndroid&&HNAndroid.listen);let rec=null,recT=0,got=false;
  const mic=$('#mic');
  const micOff=()=>{mic.classList.remove('on');mic.setAttribute('aria-pressed','false');mic.setAttribute('aria-label',L.mic);clearTimeout(recT);rec=null;};
  const micOn=()=>{mic.classList.add('on');mic.setAttribute('aria-pressed','true');mic.setAttribute('aria-label',L.mic_stop);};
  const heard=(t)=>{micOff();if(t){$('#q').value=t;qxSync();doSearch(t);}};
  // each failure has its own reason; nothing is recorded or kept: the browser/phone turns speech into text and only the text is used
  const ERR={'not-allowed':'mic_denied','service-not-allowed':'mic_service','audio-capture':'mic_nomic',network:'mic_network','language-not-supported':'mic_lang_na','no-speech':'mic_nothing'};
  const fail=(code)=>{micOff();if(code==='aborted'||code==='cancel')return;const k=ERR[code]||'mic_failed';toast(L[k],k!=='mic_nothing');};
  // the Android app's own speech recognizer answers here (err: 'none' = no recognizer on the phone, 'cancel' = closed)
  window.__hnHeard=(t,err)=>{if(t)return heard(t);fail(err==='none'?'service-not-allowed':err==='cancel'?'cancel':'no-speech');};
  mic.onclick=async()=>{
    if(mic.classList.contains('on')){try{rec&&rec.abort();}catch(e){}micOff();toast(L.mic_cancelled);return;} // tap again = stop
    if(!NATIVE&&!SR)return toast(L.mic_unsupported,true);
    if(!NATIVE&&!window.isSecureContext)return toast(L.mic_insecure,true);
    if(!NATIVE&&navigator.permissions&&navigator.permissions.query){try{const p=await navigator.permissions.query({name:'microphone'});if(p.state==='denied')return toast(L.mic_denied,true);}catch(e){}}
    micOn();
    if(NATIVE){try{HNAndroid.listen(opts.micLang||'he');}catch(e){fail('service-not-allowed');}return;}
    try{got=false;rec=new SR();rec.lang=(opts.micLang||'he')==='he'?'he-IL':'en-US';rec.interimResults=false;rec.maxAlternatives=1;
      rec.onstart=()=>toast(F(L.mic_listening,(opts.micLang||'he')==='he'?L.lang_he:L.lang_en));
      rec.onresult=(e)=>{got=true;heard(e.results[0][0].transcript);};
      rec.onerror=(e)=>{got=true;fail(e&&e.error);};
      rec.onend=()=>{if(rec&&!got)fail('no-speech');else micOff();};rec.start();
      recT=setTimeout(()=>{try{rec&&rec.abort();}catch(e){}if(rec){got=true;fail('network');}},12000); // some browsers (Brave) never answer
    }catch(e){fail('service-not-allowed');}};}

// ---------- test drive (kept for automated checks only; no button): moves along the route as if driving, through the same guidance code
function startSim(){const cum=NAVCORE.cumulative(route.geometry);sim={along:0,cum,timer:setInterval(simTick,1000)};}
function stopSim(){if(sim){clearInterval(sim.timer);sim=null;show('#simb',false);}}
function simTick(){if(!sim||!route)return;const st=route.steps.find((s,i)=>s.start<=sim.along&&(i===route.steps.length-1||route.steps[i+1].start>sim.along));
  const v=st&&st.duration>0?Math.max(6,Math.min(30,st.distance/st.duration)):12;sim.along+=v*SIMX;
  const pt=NAVCORE.pointAt(route.geometry,sim.cum,sim.along);onFix({pos:pt.point,accuracy:5,speed:v,heading:pt.bearing,time:Date.now()});}

// ---------- theme & language
let themePref=store.get('hn_theme','light');
function themeBtns(){document.querySelectorAll('[data-theme-opt]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.themeOpt===themePref)));}
/** Is the sun up here and now? (solar elevation above -2°, good to a few minutes) */
function sunUp(lon,lat){const rad=Math.PI/180,d=new Date(),day=(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate())-Date.UTC(d.getUTCFullYear(),0,0))/864e5;
  const decl=-23.44*Math.cos(rad*360/365*(day+10)),ha=(d.getUTCHours()+d.getUTCMinutes()/60+lon/15-12)*15;
  return Math.asin(Math.sin(lat*rad)*Math.sin(decl*rad)+Math.cos(lat*rad)*Math.cos(decl*rad)*Math.cos(ha*rad))/rad>-2;}
function applyTheme(){const c=fix?fix.pos:map.getCenter().toArray();if(themePref==='auto')store.set('hn_sunpos',[+c[0].toFixed(1),+c[1].toFixed(1)]);const want=themePref==='auto'?(sunUp(c[0],c[1])?'light':'dark'):themePref;
  if(document.documentElement.getAttribute('data-theme')!==want){document.documentElement.setAttribute('data-theme',want);map.setStyle(styleUrl());}themeBtns();}
document.querySelectorAll('[data-theme-opt]').forEach(b=>b.onclick=()=>{themePref=b.dataset.themeOpt;store.set('hn_theme',themePref);applyTheme();});
setInterval(()=>{if(themePref==='auto')applyTheme();},300000);
document.querySelectorAll('[data-lang]').forEach(b=>b.onclick=()=>{if(APK){location.href='/index-'+b.dataset.lang+'.html';return;}document.cookie='hn_lang='+b.dataset.lang+'; path=/; max-age=31536000; samesite=lax; secure';location.reload();});
themeBtns();chips();catsRow();setMode('browse');applyTheme();
{const m=store.get('hn_manual',null);if(m&&typeof m.lon==='number'){firstFix=false;onFix({pos:[m.lon,m.lat],accuracy:0,speed:null,heading:null,time:Date.now(),manual:true,name:m.name||''});map.jumpTo({center:[m.lon,m.lat],zoom:15});}}
startGps();loadConfig();loadCams();
window.__hnmap=map;window.__hn={geom:()=>route&&route.geometry,build:()=>BUILD,checkBuild,readable,choose,openNear,jams:()=>jams.map(j=>({from:Math.round(j.from),to:Math.round(j.to),delay:j.delay,src:j.src})),logos:()=>Object.keys(badges).filter(k=>badges[k]),openPlace,shareDrive,sunUp,limits:()=>({ttSegs,limSegs,limitNow,roadLim,limUntil}),sim:()=>startNav(true),pitch:()=>map.getPitch(),state:()=>({stop,fuel:fuel.length,lanes:route?route.steps.filter(s=>s.lanes).length:0,speed:Math.round(kmh),reports:reps.length,share:!!share,when,opts,mode,follow,dest,steps:route&&route.steps.length,prog:lastProg,sim:!!sim,routes:routes&&routes.length,routeIdx,cams:cams.length,camHits:camHits.length,traffic:TRAFFIC})};
`;

/** This version of the app: a short hash of its page code (the page compares it with /api/config). */
export const BUILD = (() => { let h = 2166136261; for (const ch of CSS + APP + JSON.stringify(dict('he')) + JSON.stringify(dict('en'))) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); })();

export function appPage(lang: Lang, origin: string) {
  const t = dict(lang);
  const L = JSON.stringify(t).replace(/</g, '\\u003c');
  const simx = 1;
  const app = APP.replace('__CORE__', () => navCore.toString());
  void origin;
  return `<!doctype html><html lang="${lang}" dir="${lang === 'he' ? 'rtl' : 'ltr'}" data-theme="light"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no">
<meta name="referrer" content="no-referrer"><meta name="theme-color" content="#f3f1ec"><meta name="color-scheme" content="dark light">
<title>${t.title}</title><link rel="icon" href="/icon.svg"><link rel="manifest" href="/manifest.webmanifest">
<script nonce="{{NONCE}}">try{var s=JSON.parse(localStorage.getItem('hn_theme')||'null');if(s==='auto'){/* same rule as the app: is the sun up where the driver last was (Israel if unknown) */var p=JSON.parse(localStorage.getItem('hn_sunpos')||'null')||[34.9,31.8],r=Math.PI/180,d=new Date(),day=(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate())-Date.UTC(d.getUTCFullYear(),0,0))/864e5,de=-23.44*Math.cos(r*360/365*(day+10)),ha=(d.getUTCHours()+d.getUTCMinutes()/60+p[0]/15-12)*15;s=Math.asin(Math.sin(p[1]*r)*Math.sin(de*r)+Math.cos(p[1]*r)*Math.cos(de*r)*Math.cos(ha*r))/r>-2?'light':'dark';}if(s!=='dark')s='light';document.documentElement.setAttribute('data-theme',s)}catch(e){}</script>
<link rel="stylesheet" href="/vendor/maplibre-gl.css"><style>${CSS}</style></head><body>
<div id="map" role="application" aria-label="Map"></div>
<section id="search" class="hud" aria-label="${t.where}">
  <div class="shead"><button class="iconbtn" id="openset" type="button" aria-label="${t.settings}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button><div class="brand">HeyNav</div><button class="iconbtn" id="locbtn" type="button" aria-label="${t.recenter}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 3 3 10.5l7.5 3L13.5 21z"/></svg></button></div>
  <button type="button" class="origin" id="origbtn"><span class="odl" aria-hidden="true"></span><span id="origtx">${t.from_gps}</span><span class="chev" aria-hidden="true">▾</span></button>
  <div class="od" id="fromrow" hidden><div class="odrow"><span class="odl" aria-hidden="true"></span><input id="from" type="search" enterkeyhint="search" autocomplete="off" spellcheck="false" placeholder="${t.from_gps}" aria-label="${t.from_label}" maxlength="120"><button class="mini" id="fromx" type="button" aria-label="${t.use_gps}" hidden>✕</button></div></div>
  <form id="sf" role="search" class="sbar"><button type="submit" class="sic" aria-label="${t.where}"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg></button><input id="q" type="search" enterkeyhint="search" autocomplete="off" spellcheck="false" placeholder="${t.where}" aria-label="${t.to_label}" aria-controls="res" maxlength="120"><button class="sic qx" id="qx" type="button" aria-label="${t.clear_search}" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button><button class="sic mic" id="mic" type="button" aria-label="${t.mic}" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg></button></form>
  <div id="res" aria-live="polite"></div>
  <div class="pills" id="pills">
    <button type="button" id="phome"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z"/></svg>${t.home}</button>
    <button type="button" id="pwork"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="7.5" width="17" height="12" rx="2"/><path d="M9 7.5V5.5a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 5.5v2M3.5 12.5h17"/></svg>${t.work}</button>
    <button type="button" id="pfavs"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.6 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/></svg>${t.favorites}</button>
  </div>
  <div id="chips"></div>
  <div id="cats" role="group" aria-label="${t.near_title}"></div>
  <div id="gps" role="status" aria-live="polite">${t.locating}</div>
</section>
<section id="preview" class="hud sheetlike" hidden>
  <div class="grab" aria-hidden="true"></div>
  <button class="iconbtn close" id="cancel" type="button" aria-label="${t.cancel}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
  <div class="ptitle"><div id="pname"></div><div id="pdetail"></div></div>
  <div class="stats" id="psum"></div>
  <div id="alts" role="radiogroup"></div>
  <div class="small" id="pextra"></div>
  <div id="pstop"></div>
  <button class="btn primary big" id="go" type="button"><span>${t.start_nav}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg></button>
  <div class="outline2"><button type="button" class="btn outline" id="pfav" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1z"/></svg><span>${t.save_dest}</span></button><button type="button" class="btn outline" id="ppark"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 16V11l2-5h10l2 5v5M5 16h14M5 16v2h2.5v-2M16.5 16v2H19v-2M7.5 12.5h.01M16.5 12.5h.01"/></svg><span>${t.park_nearby}</span></button></div>
  <button type="button" class="moreopts" id="pmore" aria-expanded="false">${t.more_opts} <span aria-hidden="true">▾</span></button>
  <div class="tools" id="ptools" hidden>
    <button type="button" id="psteps">${t.tl_steps}</button><button type="button" id="pfuel">${t.tl_fuel}</button><button type="button" id="pwhen" aria-pressed="false">${t.tl_when}</button>
    <button type="button" id="sethome">${t.tl_home}</button><button type="button" id="setwork">${t.tl_work}</button><button type="button" id="reverse">${t.tl_rev}</button><button type="button" id="pprefs">${t.route_prefs}</button>
  </div>
  <div class="small" id="pmanual" hidden>${t.manual_note}</div>
  <div class="disc">${t.safety}</div>
</section>
<section id="banner" class="hud" hidden aria-live="polite" role="button" tabindex="0" title="${t.steps_hint}">
  <div id="bi"></div><div id="bd"></div><div id="bt"></div>
  <div id="blanes" hidden></div>
  <span id="bmore" aria-hidden="true">☰</span>
  <div id="bthen" hidden><span id="bti"></span><span id="btt"></span></div>
  <div id="bcam" hidden></div>
  <div id="alertchip" hidden></div>
  <div id="navstat" role="status" aria-live="polite" hidden></div>
  <div id="bjam" hidden><i>🐢</i><div class="jt"><b id="bjamt"></b><span id="bjams"></span></div><div class="jp"><span id="bjamf"></span></div></div>
</section>
<section id="navbar" class="hud" hidden>
  <button class="btn endbtn" id="end" type="button">${t.end}</button>
  <div class="neta"><b id="etaT"></b><span><span id="etaA">--:--</span> · <span id="etaD"></span></span></div>
  <button class="btn soft" id="morebtn" type="button" aria-haspopup="menu" aria-label="${t.more}"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></svg></button>
</section>
<div id="morepop" class="hud" role="menu" hidden>
  <button type="button" role="menuitem" id="overview"><i>🗺️</i>${t.overview}</button>
  <button type="button" role="menuitem" id="msteps"><i>☰</i>${t.steps_title}</button>
  <button type="button" role="menuitem" id="openfuel"><i>⛽</i>${t.fuel_title}</button>
  <button type="button" role="menuitem" id="mpark"><i>🅿️</i>${t.park_near}</button>
  <button type="button" role="menuitem" id="share"><i>📤</i>${t.share}</button>
  <button type="button" role="menuitem" id="mset"><i>⚙️</i>${t.settings}</button>
</div>
<div id="note" class="hud" role="status" aria-live="polite" hidden><i id="noteic"></i><div><b id="noteapp"></b><span id="notefrom"></span></div></div>
<div id="voicepop" class="hud" role="menu" hidden>
  <button type="button" role="menuitemradio" data-vm="full"><i>🔊</i>${t.voice_full}</button>
  <button type="button" role="menuitemradio" data-vm="alerts"><i>🔔</i>${t.voice_alerts}</button>
  <button type="button" role="menuitemradio" data-vm="off"><i>🔇</i>${t.voice_off}</button>
</div>
<div id="fabs">
  <button class="fab" id="recenter" type="button" aria-label="${t.recenter}" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3.5"/><circle cx="12" cy="12" r="7.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22"/></svg></button>
  <button class="fab" id="openpark" type="button" aria-label="${t.park_near}" hidden><b>P</b></button>
  <button class="fab" id="mute" type="button" aria-haspopup="menu" hidden></button>
  <button class="fab rep" id="openrep" type="button" aria-label="${t.report}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4 2.5 20h19z"/><path d="M12 10v4.5M12 17.2v.01"/></svg></button>
</div>
<div id="speedo" hidden aria-live="off"><svg class="ring" viewBox="0 0 120 120" aria-hidden="true"><defs><linearGradient id="spdg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3a9d8f"/><stop offset="1" stop-color="#4f8fb3"/></linearGradient></defs><circle class="trk" cx="60" cy="60" r="50"/><circle class="arc" id="spdarc" cx="60" cy="60" r="50"/></svg><b id="spd">0</b><span>${t.kmh}</span><span class="lim" id="lim" role="img" aria-label="${t.speed_limit}" hidden></span></div>
<div id="veil" hidden></div>
<section id="acctsheet" class="sheet" hidden role="dialog" aria-modal="true" aria-label="${t.account}">
  <h2>${t.account}</h2><button class="x" type="button" data-close aria-label="${t.close}">✕</button>
  <form id="acctform" class="acctform" autocomplete="on" novalidate data-mode="login">
    <div class="small amsg" id="amsg" hidden></div>
    <label data-m="login register forgot">${t.email}<input id="au" name="email" type="email" autocomplete="username" autocapitalize="off" spellcheck="false" maxlength="120" aria-describedby="au-e"><small class="ferr" id="au-e" hidden></small></label>
    <label data-m="code reset">${t.code}<input id="ac" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" aria-describedby="ac-e"><small class="ferr" id="ac-e" hidden></small></label>
    <label data-m="login register reset"><span id="apl">${t.password}</span><span class="pwrap"><input id="ap" name="password" type="password" autocomplete="current-password" maxlength="128" aria-describedby="ap-e"><button class="eye" type="button" id="apeye" aria-label="${t.show_pw}" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg></button></span><small class="ferr" id="ap-e" hidden></small></label>
    <div class="aerr" id="aerr" role="alert" hidden></div>
    <button class="btn primary big" type="submit" id="ago">${t.sign_in}</button>
    <button class="btn outline" type="button" id="aalt">${t.sign_up}</button>
    <button class="linkbtn" type="button" id="aforgot" data-m="login">${t.forgot_pw}</button>
    <div class="small" data-m="register">${t.acct_rules}</div>
    <div class="small" data-m="register">${t.agree_terms}</div>
  </form>
</section>
<section id="profsheet" class="sheet" hidden role="dialog" aria-modal="true" aria-label="${t.profile}">
  <h2>${t.profile}</h2><button class="x" type="button" data-close aria-label="${t.close}">✕</button>
  <div class="small amsg" id="pwelcome" hidden>${t.profile_welcome}</div>
  <div class="phead"><div class="av big" id="pav"></div><div><b id="pnick"></b><small id="pmeta"></small></div></div>
  <form id="profform" class="acctform">
    <label>${t.nick}<input id="pn" maxlength="20" autocomplete="nickname" placeholder="${t.nick_hint}"></label>
    <div class="kicker">${t.avatar}</div>
    <div class="avgrid" id="avemoji" role="radiogroup" aria-label="${t.avatar}"></div>
    <div class="avcols" id="avcolor" role="radiogroup"></div>
    <div class="aerr" id="perr" role="alert" hidden></div>
    <button class="btn primary big" type="submit">${t.save}</button>
  </form>
  <details class="pmore"><summary>${t.change_pw}</summary>
    <form id="pwform" class="acctform">
      <label>${t.current_pw}<input id="pw0" type="password" autocomplete="current-password" maxlength="128"></label>
      <label>${t.new_password}<input id="pw1" type="password" autocomplete="new-password" maxlength="128"></label>
      <div class="aerr" id="pwerr" role="alert" hidden></div>
      <button class="btn outline" type="submit">${t.change_pw}</button>
    </form>
  </details>
  <button class="btn outline" type="button" id="psignout">${t.sign_out}</button>
  <details class="pmore danger"><summary>${t.delete_acct}</summary>
    <form id="delform" class="acctform">
      <div class="small">${t.delete_confirm}</div>
      <label>${t.password}<input id="pdel" type="password" autocomplete="current-password" maxlength="128"></label>
      <div class="aerr" id="delerr" role="alert" hidden></div>
      <button class="btn endbtn" type="submit">${t.delete_acct}</button>
    </form>
  </details>
</section>
<section id="repsheet" class="sheet" hidden role="dialog" aria-modal="true" aria-label="${t.report_title}">
  <h2>${t.report_title}</h2><button class="x" type="button" data-close aria-label="${t.close}">✕</button>
  <div class="repgrid">
    <button type="button" data-rep="police"><i>🚓</i>${t.rep_police}</button>
    <button type="button" data-rep="accident"><i>💥</i>${t.rep_accident}</button>
    <button type="button" data-rep="closure"><i>⛔</i>${t.rep_closure}</button>
    <button type="button" data-rep="hazard"><i>⚠️</i>${t.rep_hazard}</button>
    <button type="button" data-rep="jam"><i>🐢</i>${t.rep_jam}</button>
    <button type="button" data-rep="camera"><i>📷</i>${t.rep_camera}</button>
    <button type="button" data-rep="car"><i>🚙</i>${t.rep_car}</button>
    <button type="button" data-rep="object"><i>🕳️</i>${t.rep_object}</button>
    <button type="button" data-rep="weather"><i>🌫️</i>${t.rep_weather}</button>
  </div>
</section>
<section id="setsheet" class="sheet" hidden role="dialog" aria-modal="true" aria-label="${t.settings}">
  <h2>${t.settings}</h2><button class="x" type="button" data-close aria-label="${t.close}">✕</button>
  <div class="kicker sect">${t.account}</div>
  <div class="group"><div class="opt acct"><div class="av" id="acctav" hidden></div><div class="acctx"><b id="acctname">${t.acct_out}</b><small id="acctsub">${t.acct_out_sub}</small></div><button class="btn soft" type="button" id="acctbtn">${t.sign_in}</button></div></div>
  <div class="kicker sect">${t.route_opts}</div>
  <div class="group">
  <div class="opt"><div><b>${t.avoid_tolls}</b><small>${t.avoid_tolls_sub}</small></div><button class="tog" type="button" role="switch" id="o-tolls" aria-checked="false" aria-label="${t.avoid_tolls}"></button></div>
  <div class="opt"><div><b>${t.avoid_areas}</b><small>${t.avoid_areas_sub}</small></div><button class="tog" type="button" role="switch" id="o-areas" aria-checked="true" aria-label="${t.avoid_areas}"></button></div>
  <div class="opt"><div><b>${t.avoid_highways}</b><small>${t.avoid_highways_sub}</small></div><button class="tog" type="button" role="switch" id="o-highways" aria-checked="false" aria-label="${t.avoid_highways}"></button></div>
  <div class="opt"><div><b>${t.avoid_unpaved}</b><small>${t.avoid_unpaved_sub}</small></div><button class="tog" type="button" role="switch" id="o-unpaved" aria-checked="false" aria-label="${t.avoid_unpaved}"></button></div>
  <div class="opt" id="xprow" hidden><div><b>${t.avoided_roads}</b><small id="xpsub"></small></div><button class="btn" type="button" id="xpclear">✕ ${t.clear}</button></div>
  </div>
  <div class="kicker sect">${t.alerts}</div>
  <div class="group">
  <div class="opt"><div><b>${t.voice}</b><small>${t.voice_sub}</small></div><div class="seg" role="group" aria-label="${t.voice}"><button type="button" data-voice="full">${t.voice_full}</button><button type="button" data-voice="less">${t.voice_less}</button><button type="button" data-voice="alerts">${t.voice_alerts}</button><button type="button" data-voice="off">${t.voice_off}</button></div></div>
  <div class="opt"><div><b>${t.limits}</b><small>${t.limits_sub}</small></div><button class="tog" type="button" role="switch" id="o-limits" aria-checked="true" aria-label="${t.limits}"></button></div>
  <div class="opt"><div><b>${t.tol}</b><small>${t.tol_sub}</small></div><div class="seg" role="group" aria-label="${t.tol}"><button type="button" data-tol="0">+0</button><button type="button" data-tol="5">+5</button><button type="button" data-tol="10">+10</button></div></div>
  <div class="opt"><div><b>${t.chime}</b></div><button class="tog" type="button" role="switch" id="o-chime" aria-checked="true" aria-label="${t.chime}"></button></div>
  <div class="opt"><div><b>${t.mic_lang}</b><small>${t.mic_lang_sub}</small></div><div class="seg" role="group" aria-label="${t.mic_lang}"><button type="button" data-miclang="he">עברית</button><button type="button" data-miclang="en">English</button></div></div>
  <div class="opt" id="notesrow" hidden><div><b>${t.notes}</b><small>${t.notes_sub}</small></div><button class="tog" type="button" role="switch" id="o-notes" aria-checked="false" aria-label="${t.notes}"></button></div>
  </div>
  <div class="kicker sect">${t.display}</div>
  <div class="group">
  <div class="opt"><div><b>${t.view}</b></div><div class="seg" role="group" aria-label="${t.view}"><button type="button" data-view="3d">${t.view_3d}</button><button type="button" data-view="2d">${t.view_2d}</button><button type="button" data-view="north">${t.view_north}</button></div></div>
  <div class="opt"><div><b>${t.pois}</b><small>${t.pois_sub}</small></div><button class="tog" type="button" role="switch" id="o-pois" aria-checked="true" aria-label="${t.pois}"></button></div>
  <div id="poileg" class="poileg"></div>
  </div>
  <div class="kicker sect">${t.theme} · ${t.language}</div>
  <div class="group">
  <div class="opt"><div class="seg" role="group" aria-label="${t.theme}"><button type="button" data-theme-opt="light">☀️ ${t.day}</button><button type="button" data-theme-opt="dark">🌙 ${t.night}</button><button type="button" data-theme-opt="auto">◐ ${t.auto}</button></div>
  <div class="seg" role="group" aria-label="${t.language}"><button type="button" data-lang="he" aria-pressed="${lang === 'he'}">עברית</button><button type="button" data-lang="en" aria-pressed="${lang === 'en'}">English</button></div></div>
  </div>
  <div class="disc">${t.safety}<br>${t.disclaimer}<br>${t.cams_credit}<br><a href="/terms">${t.terms}</a> · <a href="/privacy">${t.privacy}</a></div>
</section>
<section id="stepsheet" class="sheet" hidden role="dialog" aria-modal="true" aria-label="${t.steps_title}">
  <h2>${t.steps_title}</h2><button class="x" type="button" data-close aria-label="${t.close}">✕</button>
  <div class="small" id="stepsum"></div>
  <div class="list" id="steplist"></div>
</section>
<section id="fuelsheet" class="sheet" hidden role="dialog" aria-modal="true" aria-label="${t.fuel_title}">
  <h2>${t.fuel_title}</h2><button class="x" type="button" data-close aria-label="${t.close}">✕</button>
  <div id="fstop"></div>
  <div class="official" id="foff" hidden></div>
  <details class="colists" id="fco" hidden><summary>${t.co_title}</summary><div class="cotab" id="fcotab"></div><div class="disc">${t.co_note}</div></details>
  <div class="seg fsort" role="group" aria-label="${t.fp_sort}"><button type="button" data-fsort="route" aria-pressed="true">${t.fp_sort_route}</button><button type="button" data-fsort="s95" aria-pressed="false">${t.fp_sort_95}</button><button type="button" data-fsort="dsl" aria-pressed="false">${t.fp_sort_dsl}</button></div>
  <div class="list" id="fuellist"></div>
  <div class="disc" id="fsrc"></div>
</section>
<section id="placesheet" class="sheet place" hidden role="dialog" aria-modal="true" aria-label="${t.pl_title}">
  <div id="plhero" class="plhero"></div><button class="x" type="button" data-close aria-label="${t.close}">✕</button>
  <div class="plhead"><h2 id="plname"></h2><span id="plcat" class="plcat"></span></div>
  <div class="plmeta"><span id="plrate" hidden></span><span id="plopen" hidden></span><span id="pldist"></span><span id="plload" class="small">${t.pl_loading}</span></div>
  <div id="pladdr" class="small" hidden></div>
  <div id="plprices" hidden></div>
  <div class="row"><button class="btn primary" id="plgo" type="button"></button><button class="btn ghost" id="plstop" type="button" hidden>${t.fuel_add}</button></div>
  <div class="row"><a class="btn" id="plcall" hidden></a><a class="btn" id="plweb" target="_blank" rel="noopener noreferrer" hidden></a></div>
</section>
<section id="pricesheet" class="sheet" hidden role="dialog" aria-modal="true" aria-label="${t.fp_title}">
  <h2 id="pstname">${t.fp_title}</h2><button class="x" type="button" data-close aria-label="${t.close}">✕</button>
  <div class="small">${t.fp_hint}</div>
  <form class="pform" id="pform">
    <label>${t.fp_s95}<input id="pf-s95" inputmode="decimal" autocomplete="off" placeholder="0.00" maxlength="5"></label>
    <label>${t.fp_f95}<input id="pf-f95" inputmode="decimal" autocomplete="off" placeholder="0.00" maxlength="5"></label>
    <label>${t.fp_dsl}<input id="pf-dsl" inputmode="decimal" autocomplete="off" placeholder="0.00" maxlength="5"></label>
    <button class="btn primary" type="submit">${t.fp_save}</button>
  </form>
</section>
<section id="favsheet" class="sheet" hidden role="dialog" aria-modal="true" aria-label="${t.favorites}">
  <h2>${t.favorites}</h2><button class="x" type="button" data-close aria-label="${t.close}">✕</button>
  <div class="list" id="favlist"></div>
</section>
<section id="gpssheet" class="sheet" hidden role="dialog" aria-modal="true" aria-label="${t.gps_title}">
  <h2>📍 ${t.gps_title}</h2><button class="x" type="button" data-close aria-label="${t.close}">✕</button>
  <div class="small" id="gpstx"></div>
  <div class="row"><button class="btn primary" type="button" id="gpson"></button><button class="btn" type="button" data-close>${t.gps_later}</button></div>
</section>
<section id="nearsheet" class="sheet" hidden role="dialog" aria-modal="true" aria-label="${t.near_title}">
  <h2 id="neartitle">${t.near_title}</h2><button class="x" type="button" data-close aria-label="${t.close}">✕</button>
  <div class="list" id="nearlist"></div>
  <div class="disc" id="nearsrc"></div>
</section>
<section id="whensheet" class="sheet" hidden role="dialog" aria-modal="true" aria-label="${t.when_title}">
  <h2>${t.when_title}</h2><button class="x" type="button" data-close aria-label="${t.close}">✕</button>
  <div class="when">
    <div class="seg" role="group"><button type="button" data-wmode="dep" aria-pressed="true">${t.when_leave}</button><button type="button" data-wmode="arr" aria-pressed="false">${t.when_arrive}</button></div>
    <div class="seg" role="group"><button type="button" data-wday="0" aria-pressed="true">${t.today}</button><button type="button" data-wday="1" aria-pressed="false">${t.tomorrow}</button></div>
    <input type="time" id="wtime" step="300" aria-label="${t.when_title}">
    <div class="small">${t.when_typical}</div>
    <div class="row"><button class="btn primary" type="button" id="wgo">${t.when_apply}</button><button class="btn" type="button" id="wnow">${t.when_now}</button></div>
  </div>
</section>
<section id="sharesheet" class="sheet" hidden role="dialog" aria-modal="true" aria-label="${t.share_title}">
  <h2>📤 ${t.share_title}</h2><button class="x" type="button" data-close aria-label="${t.close}">✕</button>
  <div class="small">${t.share_hint}</div>
  <div class="linkbox"><input id="sharelink" readonly aria-label="${t.share}"><button class="btn primary" type="button" id="sharecopy">${t.share_copy}</button></div>
  <div class="row"><button class="btn danger" type="button" id="sharestop">${t.share_stop}</button></div>
</section>
<div id="ask" class="hud br" hidden><span id="asktx"></span><button class="btn" id="askyes" type="button">${t.rep_yes}</button><button class="btn" id="askno" type="button">${t.rep_no}</button></div>
<div id="simb" hidden>${t.sim_badge}</div>
<div id="arrived" class="hud br" hidden>${t.arrived}</div>
<div id="toast" role="status" hidden></div>
<script type="module" nonce="{{NONCE}}">
import * as ml from '/vendor/maplibre-gl.mjs';
const L=${L};const AV_E=${JSON.stringify(AVATAR_EMOJI)};const AV_C=${JSON.stringify(AVATAR_COLORS)};const LANG=${JSON.stringify(lang)};const BUILD=${JSON.stringify(BUILD)};const TILES=${JSON.stringify(TILES)};const SIMX=${simx};const AREAS=${JSON.stringify(AREA_A)};const BRANDS=${JSON.stringify(BRANDS).replace(/</g, '\\u003c')};
${app}
</script></body></html>`;
}
