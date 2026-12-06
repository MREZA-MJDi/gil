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
  return `<h1>تنظیمات سایت</h1><h3>تصاویر بخش اول صفحهٔ اصلی</h3><home-layout-preview style="display:block;position:relative;overflow:hidden"><iframe src="/?preview=hero" title="پیش‌نمایش صفحهٔ اصلی" style="display:block;border:0;transform-origin:top right;position:absolute;right:0;top:0"></iframe></home-layout-preview><div class="home-upload-grid">${homeMediaSlots.filter(([slot]) => slot !== 'brand_logo').map(([slot,label,w,h]) => {
    const legacy = {home_tile_menu:'menu_cover', home_tile_reservation:'reservation_cover', home_tile_story:'story_main'};
    const asset = D.media.find(m => m.slot === slot) || D.media.find(m => m.slot === legacy[slot]);
    return `<home-image-upload class="cd" data-slot="${slot}" data-current="${esc(asset?.url || '')}" style="--ratio:${w}/${h}">
      <h3>${esc(label)}</h3>
      <label class="upload-drop">انتخاب عکس یا رها کردن فایل<input type="file" accept="image/jpeg,image/png,image/webp" aria-label="انتخاب عکس ${esc(label)}"></label>
      <small>JPG، PNG یا WebP · حداکثر ۸ مگابایت</small>
      <p role="status" aria-live="polite"></p><div class="upload-actions" hidden><button type="button" class="btn" data-save>ذخیره تصویر</button><button type="button" class="chip" data-cancel>انصراف</button></div>
    </home-image-upload>`;
  }).join('')}</div><div class="cd"><h3>هویت برند</h3><form onsubmit="saveBrand(event)"><label for="brand-name">نام برند</label><input class="in" id="brand-name" required maxlength="150" value="${esc(D.settings.name)}"><button class="btn" type="submit">ذخیره نام</button></form></div><div class="cd"><h3>لوگوی برند</h3><button class="chip" onclick="editHomeMedia('brand_logo')">ویرایش لوگو</button></div>`;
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

function cropHomePhoto(source, ratio, label, owner) {
  const dialog = document.createElement('dialog');
  dialog.setAttribute('aria-label', 'تنظیم برش ' + label);
  dialog.style.cssText = 'width:min(94vw,720px);max-height:94dvh;overflow:auto;border:0;border-radius:14px;padding:16px;color:inherit';
  dialog.innerHTML = '<h3></h3><p>عکس را با انگشت یا ماوس جابه‌جا کن.</p><canvas style="display:block;max-width:100%;max-height:52dvh;width:auto;height:auto;margin:auto;touch-action:none;cursor:grab"></canvas><label>مقیاس عکس (حداقل بدون حاشیه) <button type="button" data-minus aria-label="دور کردن">−</button> <input type="range" min="1" max="5" step=".01" value="1"> <button type="button" data-plus aria-label="نزدیک کردن">+</button></label><div><button type="button" class="btn" data-apply>اعمال برش</button> <button type="button" class="chip" data-close>انصراف</button></div><p role="status"></p>';
  dialog.querySelector('h3').textContent = 'برش ' + label;
  owner.append(dialog);
  const canvas = dialog.querySelector('canvas');
  const slider = dialog.querySelector('input');
  const apply = dialog.querySelector('[data-apply]');
  const edge = owner.dataset.slot === 'hero' ? 1920 : 1000;
  canvas.width = Math.max(1, Math.round(edge * Math.min(1, ratio)));
  canvas.height = Math.max(1, Math.round(edge * Math.min(1, 1 / ratio)));
  const fit = Math.max(canvas.width / source.naturalWidth, canvas.height / source.naturalHeight);
  let x = source.naturalWidth / 2, y = source.naturalHeight / 2;
  const points = new Map();
  const clamp = (v, low, high) => Math.min(high, Math.max(low, v));
  function draw() {
    const scale = fit * Number(slider.value);
    const w = canvas.width / scale, h = canvas.height / scale;
    const center = (value, span, size) => clamp(value, span / 2, Math.max(span / 2, size - span / 2));
    x = center(x, w, source.naturalWidth);
    y = center(y, h, source.naturalHeight);
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(source, canvas.width / 2 - x * scale, canvas.height / 2 - y * scale, source.naturalWidth * scale, source.naturalHeight * scale);
  }
  const distance = () => {
    const [a,b] = points.values();
    return b ? Math.hypot(a.x-b.x, a.y-b.y) : 0;
  };
  canvas.onpointerdown = event => {
    canvas.setPointerCapture(event.pointerId);
    points.set(event.pointerId, {x:event.clientX, y:event.clientY});
  };
  canvas.onpointermove = event => {
    const old = points.get(event.pointerId);
    if (!old) return;
    const previous = distance();
    const factor = canvas.width / canvas.getBoundingClientRect().width / (fit * Number(slider.value) * points.size);
    x -= (event.clientX - old.x) * factor;
    y -= (event.clientY - old.y) * factor;
    points.set(event.pointerId, {x:event.clientX, y:event.clientY});
    if (previous > 0) slider.value = clamp(slider.value * distance() / previous, 1, 5);
    draw();
  };
  canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = event => points.delete(event.pointerId);
  function zoomBy(factor) {
    slider.value = clamp(slider.value * factor, 1, 5);
    draw();
  }
  dialog.querySelector('[data-minus]').onclick = () => zoomBy(.8);
  dialog.querySelector('[data-plus]').onclick = () => zoomBy(1.25);
  slider.oninput = draw;
  canvas.addEventListener('wheel', event => {
    event.preventDefault();
    slider.value = clamp(Number(slider.value) * Math.exp(-event.deltaY * .002), 1, 5);
    draw();
  }, {passive:false});
  dialog.showModal();
  draw();
  return new Promise(resolve => {
    let result = null;
    dialog.onclose = () => { dialog.remove(); resolve(result); };
    dialog.querySelector('[data-close]').onclick = () => dialog.close();
    apply.onclick = () => {
      apply.disabled = true;
      canvas.toBlob(blob => {
        if (!dialog.open) return;
        if (!blob || blob.size > 8 * 1024 * 1024) {
          dialog.querySelector('[role=status]').textContent = 'ساخت فایل برش‌خورده ممکن نشد.';
          apply.disabled = false;
          return;
        }
        result = new File([blob], 'home-crop.' + (blob.type === 'image/webp' ? 'webp' : 'png'), {type:blob.type});
        dialog.close();
      }, 'image/webp', .93);
    };
  });
}

if (typeof customElements !== 'undefined') customElements.define('home-image-upload', class extends HTMLElement {
  connectedCallback() {
    if (this.initialized) return;
    this.initialized = true;
    const input = this.querySelector('input');
    const actions = this.querySelector('.upload-actions');
    const status = this.querySelector('[role=status]');
    const drop = this.querySelector('.upload-drop');
    const save = this.querySelector('[data-save]');
    const cancel = this.querySelector('[data-cancel]');
    let file = null, busy = false, version = 0;
    const preview = url => {
      this.previewSource = url;
      document.querySelector('home-layout-preview')?.paint(this);
    };
    const reset = () => {
      version++;
      file = null;
      input.value = '';
      actions.hidden = true;
      preview(this.dataset.current);
      if (this.previewUrl) URL.revokeObjectURL(this.previewUrl);
      this.previewUrl = '';
    };
    reset();
    const choose = async files => {
      if (busy || !files.length) return;
      reset();
      const candidate = files[0];
      if (files.length !== 1 || !['image/jpeg','image/png','image/webp'].includes(candidate.type)) {
        status.textContent = 'یک فایل JPG، PNG یا WebP انتخاب کن.';
        return;
      }
      if (candidate.size > 8 * 1024 * 1024) {
        status.textContent = 'حجم عکس باید حداکثر ۸ مگابایت باشد.';
        return;
      }
      const token = version;
      busy = true;
      const url = URL.createObjectURL(candidate);
      const probe = new Image();
      status.textContent = 'در حال آماده‌سازی پیش‌نمایش…';
      try {
        probe.src = url;
        await probe.decode();
        if (token !== version || !this.isConnected) { URL.revokeObjectURL(url); return; }
        const doc = document.querySelector('home-layout-preview iframe')?.contentDocument;
        const card = doc?.querySelector('[data-image-slot="' + this.dataset.slot + '"]');
        const slot = homeMediaSlots.find(([key]) => key === this.dataset.slot);
        const ratio = card?.clientWidth && card?.clientHeight ? card.clientWidth / card.clientHeight : slot[2] / slot[3];
        file = await cropHomePhoto(probe, ratio, this.querySelector('h3').textContent, this);
        URL.revokeObjectURL(url);
        if (token !== version || !this.isConnected) return;
        if (!file) { reset(); status.textContent = ''; return; }
        this.previewUrl = URL.createObjectURL(file);
        preview(this.previewUrl);
        actions.hidden = false;
        status.textContent = candidate.name + ' · آمادهٔ ذخیره';
      } catch {
        URL.revokeObjectURL(url);
        if (token === version) status.textContent = 'خواندن عکس ممکن نشد. فایل دیگری انتخاب کن.';
      } finally { busy = false; }
    };
    this.chooseFiles = choose;
    input.onchange = () => choose(Array.from(input.files));
    drop.ondragover = event => { event.preventDefault(); drop.classList.add('over'); };
    drop.ondragleave = () => drop.classList.remove('over');
    drop.ondrop = event => { event.preventDefault(); drop.classList.remove('over'); choose(Array.from(event.dataTransfer.files)); };
    cancel.onclick = () => { reset(); status.textContent = ''; };
    save.onclick = async () => {
      if (!file || busy) return;
      busy = input.disabled = save.disabled = cancel.disabled = true;
      status.textContent = 'در حال ذخیره…';
      const body = new FormData();
      body.set('slot', this.dataset.slot);
      body.set('image', file);
      const old = D.media.find(m => m.slot === this.dataset.slot);
      if (old?.alt_text) body.set('alt_text', old.alt_text);
      try {
        const {data} = await API.post('/media', body);
        D.media = D.media.filter(m => m.slot !== data.slot).concat(data);
        this.dataset.current = data.url;
        reset();
        status.textContent = 'تصویر صفحهٔ اصلی ذخیره شد.';
      } catch (error) {
        status.textContent = error.message || 'ذخیره انجام نشد. دوباره تلاش کن.';
      } finally {
        busy = input.disabled = save.disabled = cancel.disabled = false;
      }
    };
  }
  disconnectedCallback() {
    this.querySelector('dialog[open]')?.close();
    if (this.previewUrl) URL.revokeObjectURL(this.previewUrl);
  }
});


if (typeof customElements !== 'undefined') customElements.define('home-layout-preview', class extends HTMLElement {
  connectedCallback() {
    const frame = this.querySelector('iframe');
    const layout = () => {
      const width = document.documentElement.clientWidth;
      const scale = Math.min(1, this.clientWidth / width);
      frame.style.width = width + 'px';
      frame.style.height = window.innerHeight + 'px';
      frame.style.transform = 'scale(' + scale + ')';
      const hero = frame.contentDocument?.querySelector('.kg-reference-hero');
      if (hero) this.style.height = Math.ceil(hero.getBoundingClientRect().bottom * scale) + 'px';
    };
    frame.onload = () => {
      const doc = frame.contentDocument;
      if (!doc) return;
      doc.documentElement.style.overflow = 'hidden';
      doc.querySelectorAll('a,button,input,[tabindex]').forEach(node => node.tabIndex = -1);
      doc.querySelectorAll('[data-image-slot]').forEach(card => {
        const editor = document.querySelector('home-image-upload[data-slot="' + card.dataset.imageSlot + '"]');
        if (!editor) return;
        const pick = doc.createElement('button');
        pick.type = 'button';
        pick.setAttribute('aria-label', editor.querySelector('input').getAttribute('aria-label'));
        pick.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:0;background:transparent;cursor:pointer;z-index:100';
        pick.onclick = event => { event.preventDefault(); editor.querySelector('input').click(); };
        pick.ondragover = event => event.preventDefault();
        pick.ondrop = event => { event.preventDefault(); editor.chooseFiles(Array.from(event.dataTransfer.files)); };
        card.append(pick);
        this.paint(editor);
      });
      layout();
    };
    this.observer = new ResizeObserver(layout);
    this.observer.observe(this);
    window.addEventListener('resize', this.resize = layout);
    layout();
  }
  paint(editor) {
    const card = this.querySelector('iframe').contentDocument?.querySelector('[data-image-slot="' + editor.dataset.slot + '"]');
    if (!card) return;
    let image = card.querySelector(':scope > img');
    if (card.dataset.original === undefined) card.dataset.original = image?.getAttribute('src') || '';
    const url = editor.previewSource || card.dataset.original;
    if (!url) { image?.remove(); return; }
    if (!image) { image = card.ownerDocument.createElement('img'); image.alt = ''; card.prepend(image); }
    image.src = url;
  }
  disconnectedCallback() {
    this.observer?.disconnect();
    window.removeEventListener('resize', this.resize);
  }
});
