const V = {};
const spark = (a, c = 'var(--ac)') => {
  const m = Math.max(1, ...a),
    w = 100 / (a.length - 1);
  const p = a.map((v, i) => `${i * w},${40 - (v / m) * 34}`).join(' ');
  return `<svg viewBox="0 0 100 40" preserveAspectRatio="none"><polyline points="${p}" fill="none" stroke="${c}" stroke-width="2.5" vector-effect="non-scaling-stroke"/><polygon points="0,40 ${p} 100,40" fill="${c}" opacity=".15"/></svg>`;
};
const area = (a, b) => {
  const W = 600,
    H = 200,
    m = Math.max(1, ...a, ...b) * 1.1,
    x = (i) => (i * W) / (a.length - 1),
    y = (v) => H - (v / m) * H,
    P = (s) => s.map((v, i) => `${i ? 'L' : 'M'}${x(i)},${y(v)}`).join('');
  let g = '';
  for (let i = 0; i < 5; i++)
    g += `<line x1="0" x2="${W}" y1="${(i * H) / 4}" y2="${(i * H) / 4}" stroke="var(--ln)"/>`;
  return `<svg viewBox="0 0 ${W} ${H + 4}" style="width:100%;height:220px">${g}<path d="${P(b)}" fill="none" stroke="var(--mut)" stroke-dasharray="5 5" stroke-width="2"/><path d="${P(a)}L${W},${H}L0,${H}Z" fill="var(--ac)" opacity=".18"/><path d="${P(a)}" fill="none" stroke="var(--ac)" stroke-width="3.5" stroke-linecap="round"/></svg>`;
};
const donut = (d, cols) => {
  let o = 0,
    t = d.reduce((s, x) => s + x[1], 0) || 1;
  if (!d.some(([, count]) => count > 0)) return '<p>امروز سفارشی ثبت نشده است.</p>';
  return `<svg viewBox="0 0 42 42" style="width:150px;transform:rotate(-90deg)">${d
    .map((x, i) => {
      if (!x[1]) return '';
      const v = (x[1] / t) * 100,
        e = `<circle cx="21" cy="21" r="15.9" fill="none" stroke="${cols[i]}" stroke-width="6" stroke-dasharray="${v} ${100 - v}" stroke-dashoffset="${-o}"/>`;
      o += v;
      return e;
    })
    .join('')}</svg>`;
};

const homeMediaSlots = [
  ['hero','کارت بزرگ اصلی',1600,900],
  ['home_tile_menu','کارت کوچک ۱ — منو و انتخاب غذا',900,540],
  ['home_tile_reservation','کارت کوچک ۲ — رزرو میز',900,540],
  ['home_tile_story','کارت کوچک ۳ — رستوران ما',900,540],
  ['brand_logo','لوگوی برند',0,0],
];
V.settings = function () {
  return `<h1>تنظیمات سایت</h1><div class="cd"><h3>هویت برند</h3><form onsubmit="saveBrand(event)"><label for="brand-name">نام برند</label><input class="in" id="brand-name" required maxlength="150" value="${esc(D.settings.name)}"><button class="btn" type="submit">ذخیره نام</button></form></div><h3>تصاویر سکشن اول صفحه اصلی (۴ کارت) و لوگو</h3><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:12px">${homeMediaSlots.map(([slot,label,w,h])=>{
    const legacy={home_tile_menu:'menu_cover',home_tile_reservation:'reservation_cover',home_tile_story:'story_main'};
    const url=D.media.find(m=>m.slot===slot)?.url || D.media.find(m=>m.slot===legacy[slot])?.url || (slot==='brand_logo'?D.settings.brand_logo_url:null);
    return `<div class="cd"><h3>${label}</h3><div style="aspect-ratio:${w?w+'/'+h:'1/1'};overflow:hidden;background:var(--bg);border-radius:12px">${url?`<img src="${esc(url)}" alt="${label}" style="width:100%;height:100%;object-fit:${w?'cover':'contain'}">`:'تصویر ثبت نشده'}</div><p>${w?w+' × '+h+' پیکسل':'حفظ نسبت اصلی و شفافیت لوگو'}</p><button class="btn" onclick="editHomeMedia('${slot}')">انتخاب و ویرایش تصویر</button></div>`;
  }).join('')}</div>`;
};
async function saveBrand(event) {
  event.preventDefault();
  const button=event.target.querySelector('button'); button.disabled=true;
  try { await API.req('PATCH','/settings',{name:$('#brand-name').value.trim()}); await R(true); toast('نام برند ذخیره شد'); }
  catch(e){toast(e.message);} finally {button.disabled=false;}
}
function editHomeMedia(slot) {
  const [,label,w,h]=homeMediaSlots.find(s=>s[0]===slot);
  let image=null, pending=false, generation=0;
  fm(label,[],async()=>{
    if(pending || !image) throw Error('ابتدا تصویر معتبر انتخاب کنید');
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,w?'image/jpeg':'image/png',0.9));
    if(!blob || blob.size>8*1024*1024) throw Error('حجم تصویر بیش از حد مجاز است');
    const body=new FormData();body.set('slot',slot);body.set('image',blob,w?'cover.jpg':'logo.png');
    await API.post('/media',body);await R(true);toast('تصویر ذخیره شد');
  });
  const area=document.createElement('div');
  area.innerHTML='<input type="file" accept="image/jpeg,image/png,image/webp" aria-label="انتخاب تصویر"><canvas style="display:none;width:100%;max-width:480px;height:auto"></canvas><div hidden><label>زوم<input type="range" min="1" max="4" step=".01" value="1"></label><label>افقی<input type="range" min="0" max="1" step=".01" value=".5"></label><label>عمودی<input type="range" min="0" max="1" step=".01" value=".5"></label></div>';
  $('#mb .fa').before(area);
  const input=area.querySelector('input'),canvas=area.querySelector('canvas'),controls=area.querySelector('div'),ranges=[...controls.querySelectorAll('input')];
  function draw(){
    if(!image)return;
    const ctx=canvas.getContext('2d');ctx.clearRect(0,0,canvas.width,canvas.height);
    if(!w){ctx.drawImage(image,0,0,canvas.width,canvas.height);return;}
    const [z,x,y]=ranges.map(r=>Number(r.value)), ratio=w/h;
    const sw=Math.min(image.naturalWidth,image.naturalHeight*ratio)/z,sh=sw/ratio;
    ctx.drawImage(image,(image.naturalWidth-sw)*x,(image.naturalHeight-sh)*y,sw,sh,0,0,w,h);
  }
  ranges.forEach(r=>r.addEventListener('input',draw));
  input.addEventListener('change',async()=>{
    const version=++generation;image=null;pending=false;canvas.style.display='none';controls.hidden=true;
    if(!input.files[0])return;
    pending=true;const url=URL.createObjectURL(input.files[0]);
    try{
      const next=new Image();next.src=url;await next.decode();if(version!==generation)return;
      image=next;const scale=Math.min(1,1024/Math.max(next.naturalWidth,next.naturalHeight));
      canvas.width=w||Math.max(1,Math.round(next.naturalWidth*scale));canvas.height=h||Math.max(1,Math.round(next.naturalHeight*scale));
      ranges.forEach((r,i)=>r.value=i?'.5':'1');canvas.style.display='block';controls.hidden=!w;draw();
    }catch(e){if(version===generation)toast('تصویر معتبر نیست');}
    finally{URL.revokeObjectURL(url);if(version===generation)pending=false;}
  });
}
