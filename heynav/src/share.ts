/**
 * The page behind a shared-drive link (/t/<id>): where the car is now, where it is
 * heading and when it will get there. Read-only; refreshes itself; same look as the app.
 */
import type { Lang } from './i18n';

const TILES = 'https://tiles.openfreemap.org';

const T = {
  he: {
    title: 'נסיעה משותפת · HeyNav', heading: 'בדרך אל', eta: 'הגעה משוערת', left: 'נותרו', km: 'ק״מ', updated: 'עודכן לפני {0}', now: 'עכשיו',
    sec: '{0} שנ׳', min: '{0} דק׳', arrived: 'הגיע ליעד 🏁', ended: 'הנסיעה הזאת הסתיימה או שהקישור פג', loading: 'טוען…', stale: 'אין עדכון זמן מה: ייתכן שהנהג במקום בלי קליטה',
    note: 'המיקום משותף רק בזמן הנסיעה הזאת, ונמחק בסופה.',
  },
  en: {
    title: 'Shared drive · HeyNav', heading: 'On the way to', eta: 'Estimated arrival', left: 'Left', km: 'km', updated: 'Updated {0} ago', now: 'just now',
    sec: '{0} s', min: '{0} min', arrived: 'Arrived 🏁', ended: 'This drive has ended or the link has expired', loading: 'Loading…', stale: 'No update for a while: the driver may be out of signal',
    note: 'The location is shared only during this drive and deleted when it ends.',
  },
};

export function tripPage(lang: Lang, id: string) {
  const t = T[lang];
  const he = lang === 'he';
  return `<!doctype html><html lang="${lang}" dir="${he ? 'rtl' : 'ltr'}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="referrer" content="no-referrer"><meta name="theme-color" content="#03060c">
<title>${t.title}</title><link rel="icon" href="/icon.svg"><link rel="stylesheet" href="/vendor/maplibre-gl.css">
<style>
@font-face{font-family:Rubik;src:url(/fonts/rubik-hebrew-500-normal.woff2) format('woff2');font-weight:500;unicode-range:U+0590-05FF}
@font-face{font-family:Rubik;src:url(/fonts/rubik-latin-500-normal.woff2) format('woff2');font-weight:500;unicode-range:U+0000-00FF}
@font-face{font-family:Orbitron;src:url(/fonts/orbitron-latin-700-normal.woff2) format('woff2');font-weight:700;unicode-range:U+0000-00FF}
*{box-sizing:border-box}html,body{margin:0;height:100%;background:#03060c;color:#e8f4ff;font:500 17px/1.4 Rubik,system-ui,sans-serif}
#map{position:fixed;inset:0}
.card{position:fixed;z-index:2;top:max(14px,env(safe-area-inset-top));inset-inline:14px;margin-inline:auto;max-width:520px;padding:16px 18px;border-radius:20px;background:rgba(7,14,28,.72);border:1px solid rgba(120,200,255,.22);
  box-shadow:0 12px 40px rgba(0,0,0,.55),0 0 32px rgba(34,228,255,.10);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);display:grid;gap:6px}
.card::before{content:"";position:absolute;inset-inline:22px;top:-1px;height:2px;border-radius:2px;background:linear-gradient(120deg,#22e4ff,#6f7dff 55%,#c04bff);box-shadow:0 0 18px rgba(34,228,255,.55)}
.k{font:700 .62rem Orbitron,monospace;letter-spacing:.3em;color:#22e4ff}
#dest{font-size:1.45rem;font-weight:700;line-height:1.15}
.row{display:flex;gap:22px;align-items:baseline;flex-wrap:wrap}
.row b{font:700 1.7rem Orbitron,monospace;color:#3dffa8;text-shadow:0 0 14px rgba(61,255,168,.35);direction:ltr}
.row span{color:#86a0ba;font-size:.88rem}
#upd,#note{color:#86a0ba;font-size:.8rem}#upd.bad{color:#ff3d6e}
.car{width:26px;height:26px;border-radius:50%;background:#22e4ff;border:4px solid #fff;box-shadow:0 0 0 8px rgba(34,228,255,.25),0 0 18px rgba(34,228,255,.9)}
.pin{width:26px;height:26px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:linear-gradient(120deg,#22e4ff,#c04bff);border:3px solid #fff}
</style></head><body>
<div id="map"></div>
<section class="card" aria-live="polite">
  <div class="k">◆ HEYNAV LIVE</div>
  <div class="small" style="color:#86a0ba">${t.heading}</div><div id="dest">${t.loading}</div>
  <div class="row"><b id="eta">--:--</b><span>${t.eta}</span><b id="rem" style="color:#e8f4ff;text-shadow:none;font-size:1.2rem"></b></div>
  <div id="upd"></div><div id="note">${t.note}</div>
</section>
<script type="module" nonce="{{NONCE}}">
import * as ml from '/vendor/maplibre-gl.mjs';
const T=${JSON.stringify(t).replace(/</g, '\\u003c')},ID=${JSON.stringify(id)};
const $=(s)=>document.querySelector(s),F=(s,...a)=>s.replace(/\\{(\\d)\\}/g,(_,i)=>a[i]);
const map=new ml.Map({container:'map',style:${JSON.stringify(TILES)}+'/styles/dark',center:[34.78,32.08],zoom:12,attributionControl:{compact:true}});
const carEl=document.createElement('div');carEl.className='car';const car=new ml.Marker({element:carEl});
const pinEl=document.createElement('div');pinEl.className='pin';const pin=new ml.Marker({element:pinEl,anchor:'bottom'});
let first=true,on=false,last=null,timer;
const hm=(t)=>{const d=new Date(t);return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');};
function age(){if(!last)return;const s=Math.max(0,Math.round((Date.now()-last)/1000));const u=$('#upd');u.textContent=F(T.updated,s<10?T.now:s<90?F(T.sec,s):F(T.min,Math.round(s/60)));u.className=s>300?'bad':'';if(s>300)u.textContent+=' · '+T.stale;}
async function load(){try{const r=await fetch('/api/trip?id='+ID,{headers:{'x-hn':'1'}});const d=await r.json();
    if(!d.ok){$('#dest').textContent=T.ended;$('#eta').textContent='';$('#upd').textContent='';clearInterval(timer);return;}
    const x=d.trip;$('#dest').textContent=x.dest.name||'📍';pin.setLngLat([x.dest.lon,x.dest.lat]);if(!on){pin.addTo(map);}
    if(x.pos){car.setLngLat(x.pos);if(!on){car.addTo(map);}on=true;}
    if(x.done){$('#eta').textContent=x.rem!=null&&x.rem<400?T.arrived:T.ended;$('#eta').style.fontSize='1.3rem';$('#rem').textContent='';clearInterval(timer);}
    else{$('#eta').textContent=x.eta?hm(x.eta):'--:--';$('#rem').textContent=x.rem!=null?T.left+' '+(x.rem/1000).toFixed(x.rem>=10000?0:1)+' '+T.km:'';}
    last=x.upd-(d.now-Date.now());age();
    if(first){first=false;const b=new ml.LngLatBounds();b.extend([x.dest.lon,x.dest.lat]);if(x.pos)b.extend(x.pos);map.fitBounds(b,{padding:{top:220,bottom:60,left:60,right:60},maxZoom:15,duration:0});}
    else if(x.pos)map.easeTo({center:x.pos,duration:900});}catch(e){}}
load();timer=setInterval(load,20000);setInterval(age,5000);
</script></body></html>`;
}
