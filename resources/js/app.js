import '../css/app.css';

/* ================= DATA (در لاراول از API / Blade پر شود) ================= */
const SITE = globalThis.window?.GIL_SITE_DATA || {};
let MENU = (Array.isArray(SITE.menu) ? SITE.menu : []).map(item => ({
  id: Number(item.id), cat: String(item.cat ?? ''), name: String(item.name ?? ''),
  desc: String(item.desc ?? ''), price: Number(item.price ?? 0), e: String(item.e ?? '🍽️'),
  tags: Array.isArray(item.tags) ? item.tags : [], image_url: item.image_url || null, options: Array.isArray(item.options) ? item.options : [], stock_quantity: item.stock_quantity === null || item.stock_quantity === undefined ? null : Number(item.stock_quantity), special: Number(item.id) === Number(SITE.special_product_id)
}));
let SPECIAL = MENU.find(item => item.special) || null;
const ALL = MENU;
const CATS = [['all','همه'], ...Object.entries(SITE.cats || {}).map(([id,name]) => [String(id),String(name)])];
const WEEK = Array.isArray(SITE.week) && SITE.week.length === 7 ? SITE.week : ['شنبه','یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنجشنبه','جمعه'].map(d => ({d,closed:false,dish:'',e:'🍽️'}));
const HOURS = Array.isArray(SITE.hours) && SITE.hours.length === 7 ? SITE.hours : Array.from({length:7}, () => [8,22]);
const REVIEWS = Array.isArray(SITE.reviews) ? SITE.reviews : [];
const HUES=['#FFE3E8','#FFF1D6','#E3F3E8','#EDE7FF','#FFE8DA','#E0F2FE'];

/* ================= HELPERS ================= */
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const P=s=>String(s).replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]);
const T=n=>Number(n).toLocaleString('fa-IR')+' '+(globalThis.window?.GIL_CURRENCY||SITE.brand?.currency_label||'تومان');
const pIdx=d=>(d.getDay()+1)%7; // ایندکس روز هفته‌ی شمسی
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const foodImage=m=>m.image_url?`<img src="${esc(m.image_url)}" alt="${esc(m.name)}" loading="lazy">`:`<span>${esc(m.e||'🍽️')}</span>`;
const hueOf=m=>HUES[(m.id)%HUES.length];
function toast(msg){const t=$('#toast');t.textContent=msg;t.classList.add('show');clearTimeout(t._t);t._t=setTimeout(()=>t.classList.remove('show'),2600)}
function openM(id){$('#'+id).classList.add('open')}
function closeM(el){(el.closest?el.closest('.modal'):el).classList.remove('open')}
function confetti(){for(let i=0;i<26;i++){const s=document.createElement('span');s.className='conf';s.textContent=['🍒','✨','🍒','💗'][i%4];s.style.left=Math.random()*100+'vw';s.style.animationDuration=(2+Math.random()*2.5)+'s';s.style.animationDelay=Math.random()*.6+'s';document.body.appendChild(s);setTimeout(()=>s.remove(),5500)}}
function done(title,text,code){$('#dTitle').textContent=title;$('#dText').textContent=text;$('#dCode').textContent=code;$('#dCode').style.display=code?'inline-block':'none';$$('.modal.open').forEach(m=>m.classList.remove('open'));setTimeout(()=>{openM('mDone');confetti()},150)}
const genCode=p=>p+'-'+P(Math.floor(1000+Math.random()*9000));
const validPhone=v=>v.replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/\D/g,'').length>=10;

/* ================= REVEAL + TILT ================= */
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.12});
const observe=()=>$$('.page.on .rv:not(.in), footer .rv:not(.in)').forEach(el=>io.observe(el));
if(matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)').matches){
  document.addEventListener('pointermove',e=>{const c=e.target.closest('.tilt');if(!c||e.pointerType==='touch'||e.target.closest('button,input,select,a'))return;const r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;c.style.transition='transform .1s,box-shadow .3s';c.style.transform=`perspective(800px) rotateX(${-y*8}deg) rotateY(${x*10}deg) translateY(-4px)`});
  document.addEventListener('pointerout',e=>{const c=e.target.closest('.tilt');if(c&&!c.contains(e.relatedTarget)){c.style.transition='';c.style.transform=''}});
}
addEventListener('scroll',()=>$('#hdr').classList.toggle('sc',scrollY>10),{passive:true});

/* ================= OPEN STATUS / TICKER / HOURS ================= */
function initStatus(){
  const n=new Date(),i=pIdx(n),[o,c]=HOURS[i],h=n.getHours()+n.getMinutes()/60,today=WEEK[i]||{d:'امروز',closed:false};
  const closed=!!today.closed,open=!closed&&h>=o&&h<c;
  const formatHour=value=>{const hour=Math.floor(value),minute=Math.round((value-hour)*60);return P(String(hour).padStart(2,'0')+':'+String(minute).padStart(2,'0'));};
  $('#openDot').classList.toggle('off',!open);
  $('#openTxt').textContent=open?`الان بازیم · تا ساعت ${formatHour(c)}`:closed?'امروز تعطیلیم':`الان بسته‌ایم · از ساعت ${formatHour(HOURS[h<o?i:(i+1)%7][0])} منتظرتیم`;
  $('#hours').innerHTML=WEEK.map((w,k)=>`<li class="${k===i?'today':''}"><span>${w.d}${k===i?' (امروز)':''}</span><span>${w.closed?'تعطیل':formatHour(HOURS[k][0])+' تا '+formatHour(HOURS[k][1])}</span></li>`).join('');
  $('#colDay').textContent=today.d;$('#colDish').textContent=today.dish||'از منوی همکار انتخاب کن';$('#colEmo').textContent=today.e||'🍽️';
  const items=['🍲 امروز استثنائاً آش مامان‌پز با قلم؛ تعداد محدود، زود بیا!',closed?'🧺 امروز مجموعه تعطیل است':`🛍️ ناهار همکار ${today.d}: ${today.dish||'از منوی همکار انتخاب کن'} با ۱۵٪ تخفیف`,'📱 سر میز QR رو اسکن کن و مستقیم سفارش بده','🗓️ رزرو آنلاین میز فعاله','🍒 لاته‌ی گیلاس جدید رسید'];
  const one=items.map(t=>`<span>${t}</span>`).join('');$('#ticker').innerHTML=one+one;
}

/* ================= TODAY SPECIAL: PORTIONS + COUNTDOWN ================= */
const portions={total:Math.max(1,Number(SPECIAL?.stock_quantity)||1),left:SPECIAL?.stock_quantity===null||SPECIAL?.stock_quantity===undefined?null:Number(SPECIAL.stock_quantity)};
function renderPortions(){
  if(!SPECIAL){$$('[data-portion-sold]').forEach(e=>e.textContent='پیشنهاد ویژه از منو انتخاب نشده');$$('[data-portion-left]').forEach(e=>e.textContent='برای امروز پیشنهاد ویژه فعال نیست');$$('[data-portion-txt]').forEach(e=>e.textContent='محصول ویژه در داشبورد تنظیم نشده');$$('[data-portion-bar]').forEach(e=>e.style.width='0%');return;}
  const left=SPECIAL.stock_quantity;const tracked=left!==null&&left!==undefined;const total=tracked?Math.max(1,left):1;
  $$('[data-portion-sold]').forEach(e=>e.textContent=tracked?'موجودی ثبت‌شده در انبار':'موجودی هنگام ثبت سفارش بررسی می‌شود');
  $$('[data-portion-left]').forEach(e=>e.textContent=tracked?`${P(left)} عدد موجود`:'موجودی آنلاین');
  $$('[data-portion-txt]').forEach(e=>e.textContent=tracked?`${P(left)} عدد موجود`:'موجودی هنگام ثبت سفارش بررسی می‌شود');
  $$('[data-portion-bar]').forEach(e=>e.style.width=tracked?'100%':'0%');
}// Inventory is server-owned; the client never decrements stock optimistically.
function cdTarget(){const n=new Date(),t=new Date(n);t.setHours(13,30,0,0);if(t<=n)t.setDate(t.getDate()+1);return t}
let target=cdTarget();
function tickCd(){let d=target-new Date();if(d<=0){target=cdTarget();d=target-new Date()}
  const z=v=>P(String(v).padStart(2,'0'));
  $$('[data-cd]').forEach(el=>{$('.h',el).textContent=z(Math.floor(d/36e5));$('.m',el).textContent=z(Math.floor(d%36e5/6e4));$('.s',el).textContent=z(Math.floor(d%6e4/1e3))})}
setInterval(tickCd,1000);

/* portion modal */
let pc=1,pTime=null;
$('#pTimes').innerHTML=['12:00','12:30','13:00','13:30'].map(t=>`<button type="button" class="chip" data-pt="${t}">${P(t)}</button>`).join('');

/* ================= MENU CARDS ================= */
const favs=new Set();
function card(m){return `<article class="mcard rv tilt" style="--bg:${hueOf(m)}"><div class="img">${foodImage(m)}${m.tags.length?`<div class="tags">${m.tags.map(t=>`<i>${esc(t)}</i>`).join('')}</div>`:''}<button type="button" class="fav ${favs.has(m.id)?'on':''}" data-fav="${m.id}" aria-label="علاقه‌مندی">${favs.has(m.id)?'♥':'♡'}</button></div><div class="body"><h3>${esc(m.name)}</h3><p>${esc(m.desc)}</p>${m.options?.length ? `<label class="product-options"><span>افزودنی‌ها (چند انتخاب)</span><select multiple data-product-options>${m.options.map(option=>`<option value="${Number(option.id)}">${esc(option.name)} (+${T(option.price)})</option>`).join('')}</select></label>` : ''}<div class="row"><b>${T(m.price)}</b><small>${esc((CATS.find(c=>c[0]===m.cat)||[null,"منو"])[1])}</small></div><div data-cart-control="${m.id}">${qtyHTML(m.id)}</div></div></article>`}
function renderFeat(){$('#featGrid').innerHTML=MENU.slice(0,8).map(card).join('')}
let mCat='all',mQ='';
$('#mChips').innerHTML=CATS.map(([k,v])=>`<button class="chip ${k==='all'?'on':''}" data-mcat="${k}">${v}</button>`).join('');
function renderMenu(){
  const q=mQ.trim();
  const list=ALL.filter(m=>(mCat==='all'||(mCat==='special'?m.special:m.cat===mCat))&&(!q||(m.name+m.desc+m.tags.join(' ')).includes(q)));
  $('#menuGrid').innerHTML=list.length?list.map(card).join(''):`<div class="empty" style="grid-column:1/-1"><div>🥲</div>چیزی پیدا نشد؛ یه کلمه‌ی دیگه امتحان کن</div>`;
  observe();
}
$('#mSearch').addEventListener('input',e=>{mQ=e.target.value;renderMenu()});

/* ================= COLLEAGUE PAGE ================= */
let stamps=Math.max(0,Math.min(10,Number(SITE.loyalty_stamps)||0)),colTime='13:00';
function renderStamps(){$('#stamps').innerHTML=Array.from({length:10},(_,i)=>`<i class="${i<stamps?'f':''}">${i<stamps?'🍒':(i===9?'🎁':'')}</i>`).join('');$('#stampTxt').textContent=`${P(stamps)} از ۱۰ مهر`}
function renderWeek(){
  const today=pIdx(new Date()),items=Array.isArray(SITE.colleague_products)?SITE.colleague_products:[];
  $('#week').innerHTML=WEEK.map((day,index)=>`<div class="day ${index===today?'today':''} ${day.closed?'closed':''}"><h4>${day.d}${index===today?' · امروز':''}</h4><div class="e">${day.e||'🍽️'}</div><p>${day.dish}</p><small>${day.closed?'—':T(Math.round(Number(day.price||0)*.85/1000)*1000)}</small></div>`).join('');
  $('#colDishSel').innerHTML=items.map(item=>`<option value="${item.id}">${item.name} · ${T(item.price)}</option>`).join('');
  const submit=$('#colForm button[type="submit"]');if(submit)submit.disabled=!items.length;
  $('#colTimes').innerHTML=['12:30','13:00','13:30','14:00'].map(t=>`<button type="button" class="chip ${t===colTime?'on':''}" data-ct="${t}">${P(t)}</button>`).join('');
}let colleagueOrderKey=null;
$('#colForm').addEventListener('submit',async e=>{
  e.preventDefault();const form=e.currentTarget,fields=new FormData(form),button=form.querySelector('button[type="submit"]');
  const productId=Number(fields.get('dish'));const quantity=Number(String(fields.get('cnt')||'1').replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
  const phone=String(fields.get('phone')||'').trim();if(!productId)return toast('غذای فعال ناهار همکار را انتخاب کن.');if(!validPhone(phone))return toast('شماره موبایل معتبر وارد کن.');
  const payload={order_context:'colleague',items:[{product_id:productId,quantity}],customer_name:String(fields.get('name')||'').trim(),customer_phone:phone,customer_note:'واحد: '+String(fields.get('unit')||'').trim()+' | زمان تحویل: '+colTime,payment_preference:'at_counter',idempotency_key:colleagueOrderKey||(globalThis.crypto?.randomUUID?.().replaceAll('-','')||('lunch'+Date.now().toString(36)+Math.random().toString(36).slice(2,20)))};
  if(!payload.customer_name||!String(fields.get('unit')||'').trim())return toast('نام و شماره واحد را کامل کن.');colleagueOrderKey=payload.idempotency_key;
  if(button){button.disabled=true;button.textContent='در حال ثبت سفارش…';}
  try{const response=await fetch(window.GIL_ENDPOINTS?.order||'/online-orders',{method:'POST',credentials:'same-origin',headers:{Accept:'application/json','Content-Type':'application/json','X-CSRF-TOKEN':window.GIL_ENDPOINTS?.csrf||document.querySelector('meta[name="csrf-token"]')?.content||'','Idempotency-Key':colleagueOrderKey},body:JSON.stringify(payload)});const result=await response.json().catch(()=>({}));if(!response.ok)throw new Error(result?.errors?Object.values(result.errors).flat().find(Boolean):(result?.message||'ثبت سفارش ناهار انجام نشد.'));colleagueOrderKey=null;done('سفارش ناهار ثبت شد 🛵','سفارش برای بررسی و آماده‌سازی به آشپزخانه ارسال شد.',result?.data?.number||'');}
  catch(error){toast(error.message||'خطا در ثبت سفارش');}finally{if(button){button.disabled=false;button.textContent='ثبت سفارش و ارسال تا دم واحد 🛵';}}
});

/* ================= RESERVE ================= */
const RZ={date:null,dateTxt:'',time:null,ppl:2,area:'any'};
const savedReservation=globalThis.window?.GIL_RESERVATION_DRAFT||{};
if(savedReservation.starts_at){const savedStart=new Date(savedReservation.starts_at);if(!Number.isNaN(savedStart.getTime())){RZ.date=savedStart.toDateString();RZ.dateTxt=new Intl.DateTimeFormat('fa-IR-u-ca-persian',{weekday:'long',day:'numeric',month:'long'}).format(savedStart);RZ.time=savedStart.toTimeString().slice(0,5);RZ.ppl=Number(savedReservation.party_size)||2;}}
const AREAS=[['window','🪟','کنار پنجره','نور صبح، دید پاساژ'],['cozy','🛋️','گوشه‌ی دنج','مبل نرم، آروم'],['any','🍒','فرقی نمی‌کنه','هرجا خالی بود']];
const TIMES=['08:30','09:00','09:30','10:00','10:30','11:00','12:00','13:00','16:00','17:00','18:00','19:00','20:00','20:30','21:00'];
function renderReserve(){
  const wd=new Intl.DateTimeFormat('fa-IR-u-ca-persian',{weekday:'long'}),dm=new Intl.DateTimeFormat('fa-IR-u-ca-persian',{day:'numeric',month:'long'});
  const base=RZ.date?new Date(RZ.date):new Date();
  $('#rDates').innerHTML=Array.from({length:8},(_,i)=>{const d=new Date(base);d.setDate(d.getDate()+i);const k=d.toDateString();return `<button type="button" class="dchip ${RZ.date===k?'on':''}" data-rd="${k}" data-txt="${i===0?'امروز':i===1?'فردا':wd.format(d)} ${dm.format(d)}"><b>${i===0?'امروز':i===1?'فردا':wd.format(d)}</b><small>${dm.format(d)}</small></button>`}).join('');
  renderTimes();
  $('#rAreas').innerHTML=AREAS.map(([k,e,t,s])=>`<button type="button" class="area ${RZ.area===k?'on':''}" data-ra="${k}"><div class="e">${e}</div><b>${t}</b><small>${s}</small></button>`).join('');
  renderSummary();
}
function renderTimes(){
  const seed=RZ.date?new Date(RZ.date).getDate():0,isToday=RZ.date===new Date().toDateString(),nowH=new Date().getHours()+new Date().getMinutes()/60;
  $('#rTimes').innerHTML=RZ.date?TIMES.map((t,i)=>{const [h,m]=t.split(':').map(Number);const past=isToday&&h+m/60<=nowH;return `<button type="button" class="chip ${RZ.time===t?'on':''}" data-rt="${t}" ${past?'disabled':''}>${P(t)}</button>`}).join(''):'<p class="muted">اول روز رو انتخاب کن 👆</p>';
}
function renderSummary(){
  const set=(id,v,empty)=>{const e=$('#'+id);e.textContent=v||'انتخاب نشده';e.classList.toggle('e',!v&&empty)};
  set('sDate',RZ.dateTxt,1);set('sTime',RZ.time&&P(RZ.time),1);
  $('#sPpl').textContent=$('#rPpl').textContent=`${P(RZ.ppl)} نفر`;
  $('#sArea').textContent=AREAS.find(a=>a[0]===RZ.area)[2];
}
let reservationIdempotencyKey=null;
$('#rSubmit').addEventListener('click',async()=>{
  if(!RZ.date)return toast('روز رو انتخاب کن 🗓️');if(!RZ.time)return toast('ساعت رو انتخاب کن ⏰');
  if(!$('#rName').value.trim())return toast('اسمت رو بنویس 🙂');if(!validPhone($('#rPhone').value))return toast('شماره موبایل درست نیست');
  const start=new Date(RZ.date);const parts=RZ.time.split(':').map(Number);start.setHours(parts[0],parts[1],0,0);
  if(Number.isNaN(start.getTime())||start<=new Date())return toast('زمان رزرو باید در آینده باشد.');
  const occasion=$('#rOcc')?.value||'بدون مناسبت';const purpose=occasion.includes('تولد')?'birthday':occasion.includes('سالگرد')?'private_event':occasion.includes('جلسه کاری')?'consultation':'table';
  const payload={party_size:RZ.ppl,starts_at:start.toISOString(),duration_minutes:120,purpose,occasion_name:occasion==='بدون مناسبت'?null:occasion,estimated_budget:null,notes:'محل پیشنهادی: '+(AREAS.find(area=>area[0]===RZ.area)?.[2]||'فرقی نمی‌کند'),email:null,idempotency_key:reservationIdempotencyKey||(globalThis.crypto?.randomUUID?.().replaceAll('-','')||('reserve'+Date.now().toString(36)+Math.random().toString(36).slice(2,20)))};
  reservationIdempotencyKey=payload.idempotency_key;const button=$('#rSubmit');button.disabled=true;button.textContent='در حال ثبت درخواست…';
  try{
    const guest=!window.GIL_AUTHENTICATED;const endpoint=guest?(window.GIL_ENDPOINTS?.reservationDraft||'/reserve/draft'):(window.GIL_ENDPOINTS?.reservation||'/reserve');
    const response=await fetch(endpoint,{method:'POST',credentials:'same-origin',headers:{Accept:'application/json','Content-Type':'application/json','X-CSRF-TOKEN':window.GIL_ENDPOINTS?.csrf||document.querySelector('meta[name="csrf-token"]')?.content||''},body:JSON.stringify(payload)});
    if(guest&&response.redirected){window.location.assign(response.url);return;}
    const result=await response.json().catch(()=>({}));
    if(!response.ok)throw new Error(result?.errors?Object.values(result.errors).flat().find(Boolean):(result?.message||'ثبت درخواست رزرو انجام نشد.'));
    reservationIdempotencyKey=null;button.disabled=false;button.textContent='تأیید و ثبت رزرو';done('درخواست رزرو ثبت شد 🍒','درخواستت در پنل مجموعه ثبت شد و پس از بررسی ظرفیت اطلاع‌رسانی می‌شود.',result?.data?.reference||'');
  }catch(error){button.disabled=false;button.textContent='ارسال دوباره با همان درخواست';toast(error.message||'خطا در ثبت رزرو');}
});
/* ================= TABLE (QR) ================= */
const cart={},cartOptions={};let tableNo=7,tCat='all';
$('#tSel').innerHTML=Array.from({length:12},(_,i)=>`<option value="${i+1}">میز ${P(i+1)}</option>`).join('');
$('#tSel').addEventListener('change',e=>location.hash='#table?t='+e.target.value);
async function initTable(){
  const qr=globalThis.window?.GIL_QR_TABLE;
  if(!qr){$('#tList').innerHTML='<div class="empty">برای سفارش حضوری، منوی QR اختصاصی میز را اسکن کن.</div>';$('.demo-note')?.remove();return;}
  tableNo=Number(qr.id)||0;$('#tNo').textContent=qr.name||('میز '+P(tableNo));$$('.tN').forEach(e=>e.textContent=qr.name||P(tableNo));$('.demo-note')?.remove();
  try {
    const response=await fetch(qr.dataEndpoint,{headers:{Accept:'application/json'},credentials:'same-origin'});
    if(!response.ok) throw new Error('دریافت منوی میز انجام نشد.');
    const payload=await response.json(), data=payload.data||{};
    MENU.splice(0,MENU.length,...(data.categories||[]).flatMap(category=>(category.products||[]).map(product=>({id:Number(product.id),cat:String(category.id),name:product.name,desc:product.description||'',price:Number(product.base_price||0),e:'🍽️',tags:[],image_url:product.image_url||null,options:product.options||[],stock_quantity:product.stock_quantity??null,special:String(category.name||'').includes('ویژه')}))));
    SPECIAL=MENU.find(item=>item.special)||null;
    CATS.splice(0,CATS.length,['all','همه'],['special','🔥 ویژه امروز'],...(data.categories||[]).filter(category=>!String(category.name||'').includes('ویژه')).map(category=>[String(category.id),category.name]));
    if(globalThis.window?.GIL_QR_TABLE){globalThis.window.GIL_QR_TABLE.id=Number(data.table?.id||qr.id);globalThis.window.GIL_QR_TABLE.name=data.table?.name||qr.name;}
    if(data.settings?.currency_label && globalThis.window) globalThis.window.GIL_CURRENCY=data.settings.currency_label;
    $('#tTabs').innerHTML=CATS.map(([k,v])=>'<button class="chip '+(k===tCat?'on':'')+'" data-tcat="'+k+'">'+v+'</button>').join('');
    renderTList();updateBar();
    const specialBlock=$('.t-special');
    if(specialBlock){specialBlock.hidden=!SPECIAL;if(SPECIAL){const title=specialBlock.querySelector('b');if(title)title.textContent=SPECIAL.name;}}
  } catch(error){$('#tList').innerHTML='<div class="empty">'+(error.message||'منوی میز در دسترس نیست.')+'</div>';}
}
function qtyHTML(id){const q=cart[id]||0;return q?`<div class="qty"><button type="button" data-sub="${id}" aria-label="کاهش تعداد">−</button><b>${P(q)}</b><button type="button" data-add="${id}" aria-label="افزایش تعداد">+</button></div>`:`<button type="button" class="addb" data-add="${id}">+ افزودن</button>`}
function renderTList(){
  if(!window.GIL_QR_TABLE)return;
  const groups=CATS.filter(c=>c[0]!=='all'&&(tCat==='all'||c[0]===tCat));
  $('#tList').innerHTML=groups.map(([k,v])=>`<div class="tgroup"><h3>${v}</h3>${ALL.filter(m=>k==='special'?m.special:m.cat===k).map(m=>`<div class="titem ${cart[m.id]?'has':''}"><div class="ti-e" style="--bg:${hueOf(m)}">${foodImage(m)}</div><div class="ti-b"><h4>${esc(m.name)}</h4><p>${esc(m.desc)}</p><b>${T(m.price)}</b></div>${qtyHTML(m.id)}</div>`).join('')}</div>`).join('');
  const specialBlock=$('.t-special');if(specialBlock)specialBlock.hidden=!SPECIAL;else if(!SPECIAL){}
}
function cartItems(){return Object.entries(cart).filter(([,q])=>q>0).map(([id,q])=>({...ALL.find(m=>m.id==id),q,options:cartOptions[id]||[]})).filter(item=>item.id)}
function updateBar(bump){const it=cartItems(),n=it.reduce((a,b)=>a+b.q,0),t=it.reduce((a,b)=>a+b.q*(b.price+(b.options||[]).reduce((sum,option)=>sum+Number(option.price||0),0)),0);
  $('#cartbar').classList.toggle('show',n>0);document.body.classList.toggle('has-cart',n>0);$('#cartbar').inert=!n;$$('[data-cart-control]').forEach(el=>{el.innerHTML=qtyHTML(Number(el.dataset.cartControl));});$('#cbCount').textContent=P(n);$('#cbTotal').textContent=T(t);
  if(bump){const c=$('#cbCount');c.classList.remove('bump');void c.offsetWidth;c.classList.add('bump')}}
let pendingOrderKey=null, submitting=false;
const cartDraft={};
function renderCart(){
  for(const id of ['cNote','cName','cPhone']){const field=$('#'+id);if(field)cartDraft[id]=field.value;}
  const it=cartItems();
  if(!it.length){$('#cartBody').innerHTML='<div class="empty"><div>🧺</div>سبدت خالیه</div>';return;}
  const t=it.reduce((a,b)=>a+(Number(b.price||0)+(b.options||[]).reduce((sum,option)=>sum+Number(option.price||0),0))*b.q,0);
  let html=it.map(m=>'<div class="cline"><div class="l"><div class="cart-food">'+foodImage(m)+'</div><div><b>'+esc(m.name)+'</b><br><small class="muted">'+T(m.price+(m.options||[]).reduce((sum,option)=>sum+Number(option.price||0),0))+'</small><br><small class="muted">'+(m.options||[]).map(option=>esc(option.name)).join('، ')+'</small></div></div>'+qtyHTML(m.id)+'</div>').join('');
  html+='<textarea class="inp" id="cNote" placeholder="توضیح برای آشپزخونه" style="margin-top:14px;min-height:70px"></textarea>';
  if(!window.GIL_QR_TABLE){html+='<label class="f">نام و نام خانوادگی<input class="inp" id="cName" autocomplete="name" required></label><label class="f">شماره موبایل<input class="inp" id="cPhone" inputmode="tel" autocomplete="tel" required></label>';}
  html+='<div class="ctotal"><span>جمع کل تقریبی</span><span>'+T(t)+'</span></div><button class="btn btn-p" style="width:100%" id="cSubmit">ثبت سفارش 🍒</button>';
  $('#cartBody').innerHTML=html;for(const id of ['cNote','cName','cPhone']){const field=$('#'+id);if(field)field.value=cartDraft[id]||'';}
}
async function submitOrder(){
  if(submitting)return;
  const items=cartItems().filter(item=>item&&Number.isInteger(Number(item.id))).map(item=>({product_id:Number(item.id),quantity:Number(item.q),options:(item.options||[]).map(option=>({id:Number(option.id)}))}));
  if(!items.length)return toast('سبد خرید خالی است.');
  const qr=window.GIL_QR_TABLE;
  if(!qr&&(!$('#cName')?.value.trim()||!$('#cPhone')?.value.trim()))return toast('نام و شماره موبایل را وارد کن.');
  const payload={items,discount:0,payment_preference:'at_counter',customer_note:$('#cNote')?.value.trim()||null,idempotency_key:pendingOrderKey||(globalThis.crypto?.randomUUID?.().replaceAll('-','')||('gil'+Date.now().toString(36)+Math.random().toString(36).slice(2,20)))};
  if(qr){payload.channel='dine_in';payload.restaurant_table_id=Number(qr.id);}else{payload.channel='takeaway';payload.customer_name=$('#cName').value.trim();payload.customer_phone=$('#cPhone').value.trim();}
  pendingOrderKey=payload.idempotency_key;submitting=true;
  const button=$('#cSubmit');if(button){button.disabled=true;button.textContent='در حال ثبت سفارش…';}
  try{
    const response=await fetch(qr?qr.orderEndpoint:(window.GIL_ENDPOINTS?.order||'/online-orders'),{method:'POST',credentials:'same-origin',headers:{Accept:'application/json','Content-Type':'application/json','X-CSRF-TOKEN':window.GIL_ENDPOINTS?.csrf||document.querySelector('meta[name="csrf-token"]')?.content||'','Idempotency-Key':pendingOrderKey},body:JSON.stringify(payload)});
    const result=await response.json().catch(()=>({}));
    if(!response.ok){const validation=result?.errors?Object.values(result.errors).flat().find(Boolean):null;throw new Error(validation||result?.message||'ثبت سفارش انجام نشد.');}
    const order=result?.data||{};Object.keys(cart).forEach(key=>{delete cart[key];delete cartOptions[key];});pendingOrderKey=null;for(const key of Object.keys(cartDraft))delete cartDraft[key];renderTList();renderFeat();renderMenu();updateBar();
    $('#cartBody').innerHTML='<div class="empty"><div>✓</div><b>سفارش با موفقیت ثبت شد.</b><p>شماره سفارش: '+esc(order.number||'ثبت‌شده')+'</p></div><button class="btn btn-g" style="width:100%" data-close>بازگشت</button>';
  }catch(error){if(button){button.disabled=false;button.textContent='ارسال دوباره با همان سفارش';}toast(error.message||'خطا در ثبت سفارش');}finally{submitting=false;}
}
/* ================= GLOBAL CLICKS ================= */
document.addEventListener('click',e=>{
  const g=s=>e.target.closest(s);let b;
  if(e.target.classList.contains('modal'))return closeM(e.target);
  if(b=g('[data-close]'))return closeM(b);
  if(b=g('[data-open]')){if(b.dataset.open==='mCart')renderCart();return openM(b.dataset.open)}
  if(b=g('[data-fav]')){const id=+b.dataset.fav;favs.has(id)?favs.delete(id):favs.add(id);b.classList.toggle('on');b.textContent=favs.has(id)?'♥':'♡';if(favs.has(id))toast('به علاقه‌مندی‌ها اضافه شد 💗');return}
  if(b=g('[data-mcat]')){mCat=b.dataset.mcat;$$('[data-mcat]').forEach(c=>c.classList.toggle('on',c===b));return renderMenu()}
  if(b=g('[data-tcat]')){tCat=b.dataset.tcat;$$('[data-tcat]').forEach(c=>c.classList.toggle('on',c===b));return renderTList()}
  if(b=g('[data-add], [data-special-add]')){e.preventDefault();if(submitting)return;const id=b.hasAttribute('data-special-add')?SPECIAL?.id:Number(b.dataset.add);const product=ALL.find(item=>item.id===id);if(!product)return toast('محصول در دسترس نیست.');if(product.stock_quantity!=null&&(cart[id]||0)>=Number(product.stock_quantity))return toast('موجودی کافی نیست.');const root=b.closest('.mcard,.titem');const selects=root?[...root.querySelectorAll('[data-product-options]')]:[];if(selects.length){const selected=selects.flatMap(select=>[...select.selectedOptions].map(option=>Number(option.value)));const options=(product.options||[]).filter(option=>selected.includes(Number(option.id)));if(cart[id]&&JSON.stringify(options.map(o=>o.id))!==JSON.stringify((cartOptions[id]||[]).map(o=>o.id)))return toast('برای تغییر افزودنی‌ها ابتدا این محصول را از سبد حذف کنید.');cartOptions[id]=options;}cart[id]=(cart[id]||0)+1;pendingOrderKey=null;renderTList();updateBar(true);if($('#mCart').classList.contains('open'))renderCart();else toast('به سبد سفارش اضافه شد');return}
  if(b=g('[data-sub]')){e.preventDefault();if(submitting)return;const id=Number(b.dataset.sub);cart[id]=Math.max(0,(cart[id]||0)-1);if(!cart[id])delete cartOptions[id];pendingOrderKey=null;renderTList();updateBar();if($('#mCart').classList.contains('open'))renderCart();return}
  if(b=g('#cSubmit'))return submitOrder();
  if(b=g('[data-act]')){const qr=globalThis.window?.GIL_QR_TABLE;if(!qr?.serviceRequestEndpoint)return toast('برای ارسال درخواست، منوی QR واقعی میز را اسکن کن.');const type=b.dataset.act==='waiter'?'waiter':'bill';const key=globalThis.crypto?.randomUUID?.().replaceAll('-','')||('table'+Date.now().toString(36)+Math.random().toString(36).slice(2,20));b.disabled=true;fetch(qr.serviceRequestEndpoint,{method:'POST',credentials:'same-origin',headers:{Accept:'application/json','Content-Type':'application/json','X-CSRF-TOKEN':window.GIL_ENDPOINTS?.csrf||document.querySelector('meta[name="csrf-token"]')?.content||''},body:JSON.stringify({type,idempotency_key:key})}).then(async response=>{const result=await response.json().catch(()=>({}));if(!response.ok)throw new Error(result?.message||'ثبت درخواست انجام نشد.');toast(type==='waiter'?'درخواست حضور گارسون ثبت شد.':'درخواست صورتحساب ثبت شد.');}).catch(error=>toast(error.message||'خطا در ارسال درخواست')).finally(()=>{b.disabled=false;});return;}
  if(b=g('[data-pc]')){pc=Math.min(Math.max(1,pc+ +b.dataset.pc),Math.min(4,portions.left||1));$('#pcVal').textContent=`${P(pc)} پرس`;return}
  if(b=g('[data-pt]')){pTime=b.dataset.pt;$$('[data-pt]').forEach(c=>c.classList.toggle('on',c===b));return}
  if(b=g('#pSubmit')){if(!SPECIAL)return toast('این پیشنهاد هنوز به محصول فعال داشبورد متصل نشده است.');if(!pTime)return toast('زمان تحویل را انتخاب کن.');if(!$('#pName').value.trim())return toast('اسمت رو بنویس 🙂');if(!validPhone($('#pPhone').value))return toast('شماره موبایل درست نیست');if(SPECIAL.stock_quantity!==null&&pc>Number(SPECIAL.stock_quantity))return toast('موجودی این محصول کافی نیست.');const key=globalThis.crypto?.randomUUID?.().replaceAll('-','')||('special'+Date.now().toString(36)+Math.random().toString(36).slice(2,20));const payload={items:[{product_id:Number(SPECIAL.id),quantity:pc}],customer_name:$('#pName').value.trim(),customer_phone:$('#pPhone').value.trim(),customer_note:'درخواست سفارش ویژه · زمان تحویل: '+pTime,payment_preference:'at_counter',idempotency_key:key};b.disabled=true;fetch(window.GIL_ENDPOINTS?.order||'/online-orders',{method:'POST',credentials:'same-origin',headers:{Accept:'application/json','Content-Type':'application/json','X-CSRF-TOKEN':window.GIL_ENDPOINTS?.csrf||document.querySelector('meta[name="csrf-token"]')?.content||'','Idempotency-Key':key},body:JSON.stringify(payload)}).then(async response=>{const result=await response.json().catch(()=>({}));if(!response.ok)throw new Error(result?.errors?Object.values(result.errors).flat().find(Boolean):(result?.message||'ثبت سفارش ویژه انجام نشد.'));done('سفارش ویژه ثبت شد 🍲','سفارش برای بررسی و آماده‌سازی به آشپزخانه ارسال شد.',result?.data?.number||'');pc=1;$('#pcVal').textContent='۱ پرس';}).catch(error=>toast(error.message||'خطا در ثبت سفارش')).finally(()=>{b.disabled=false;});return;}
  if(b=g('[data-ct]')){colTime=b.dataset.ct;$$('[data-ct]').forEach(c=>c.classList.toggle('on',c===b));return}
  if(b=g('[data-rd]')){RZ.date=b.dataset.rd;RZ.dateTxt=b.dataset.txt;RZ.time=null;$$('[data-rd]').forEach(c=>c.classList.toggle('on',c===b));renderTimes();return renderSummary()}
  if(b=g('[data-rt]')){RZ.time=b.dataset.rt;$$('[data-rt]').forEach(c=>c.classList.toggle('on',c===b));return renderSummary()}
  if(b=g('[data-ppl]')){RZ.ppl=Math.min(12,Math.max(1,RZ.ppl+ +b.dataset.ppl));return renderSummary()}
  if(b=g('[data-ra]')){RZ.area=b.dataset.ra;$$('[data-ra]').forEach(c=>c.classList.toggle('on',c===b));return renderSummary()}
});
$('#contactForm').addEventListener('submit',async e=>{e.preventDefault();const form=e.currentTarget,button=form.querySelector('button[type="submit"]');const payload=Object.fromEntries(new FormData(form).entries());if(button){button.disabled=true;button.textContent='در حال ارسال…';}try{const response=await fetch(window.GIL_ENDPOINTS?.contact||'/contact',{method:'POST',credentials:'same-origin',headers:{Accept:'application/json','Content-Type':'application/json','X-CSRF-TOKEN':window.GIL_ENDPOINTS?.csrf||document.querySelector('meta[name="csrf-token"]')?.content||''},body:JSON.stringify(payload)});const result=await response.json().catch(()=>({}));if(!response.ok)throw new Error(result?.errors?Object.values(result.errors).flat().find(Boolean):(result?.message||'ارسال پیام انجام نشد.'));form.reset();toast('پیامت با موفقیت برای مجموعه ثبت شد 💌');}catch(error){toast(error.message||'خطا در ارسال پیام');}finally{if(button){button.disabled=false;button.textContent='ارسال پیام';}}});
addEventListener('keydown',e=>{if(e.key==='Escape')$$('.modal.open').forEach(m=>m.classList.remove('open'))});

/* ================= ROUTER ================= */
const PAGES=['home','menu','specials','reserve','table','about','auth','account'];
function route(){
  if(location.hash.startsWith('#customer-') && document.body.dataset.initialPage==='account'){ $$('.page').forEach(p=>p.classList.toggle('on',p.dataset.page==='account')); document.getElementById(location.hash.slice(1))?.scrollIntoView(); return; }
  let h=(location.hash.slice(1)||document.body.dataset.initialPage||'home').split('?')[0];if(!PAGES.includes(h))h=document.body.dataset.initialPage||'home';
  $$('.modal.open').forEach(m=>m.classList.remove('open'));
  $$('.page').forEach(p=>p.classList.toggle('on',p.dataset.page===h));
  $$('[data-nav]').forEach(a=>a.classList.toggle('active',a.dataset.nav===h));
  document.body.classList.toggle('is-table',h==='table');
  if(h==='table')void initTable();
  if(h==='specials')renderWeek();
  globalThis.window?.scrollTo?.({top:0,behavior:'instant'});
  requestAnimationFrame(observe);
}
addEventListener('hashchange',route);

function applyMedia(){
  const media=globalThis.window?.GIL_MEDIA||{};
  const bindings={home_hero:['.hero-vis','hero'],home_special:['.special .bowl',null],home_colleague:['.colleague .emo',null],home_bento_qr:['.bento .b1',null],home_bento_reservation:['.bento .b2','home_reservation_banner'],home_bento_homemade:['.bento .bx:nth-child(3)','home_tile_story'],home_bento_colleague:['.bento .bx:nth-child(4)',null],specials_loyalty:['.lcard','home_tile_story'],specials_weekly:['.week',null],about_story:['.story','story_main'],about_gallery_1:['.gal .gt:nth-child(1)','gallery_1'],about_gallery_2:['.gal .gt:nth-child(2)','gallery_2'],about_gallery_3:['.gal .gt:nth-child(3)','gallery_3'],about_gallery_4:['.gal .gt:nth-child(4)','gallery_4'],table_special:['.t-special',null],menu_cover:['.page[data-page="menu"] .phead',null],reservation_cover:['.page[data-page="reserve"] .phead',null]};
  Object.entries(bindings).forEach(([slot,[selector,fallback]])=>{const asset=media[slot]||(fallback?media[fallback]:null),target=document.querySelector(selector);if(!asset?.url||!target)return;target.style.backgroundImage='linear-gradient(180deg,rgba(30,20,20,.12),rgba(30,20,20,.30)),url('+JSON.stringify(asset.url)+')';target.style.backgroundSize='contain';target.style.backgroundRepeat='no-repeat';target.style.backgroundPosition='center';target.dataset.mediaSlot=slot;});
}
/* ================= INIT ================= */
(function init(){
  applyMedia();if($('#openDot') && HOURS.length === 7)initStatus();if(SPECIAL){const special=document.querySelector('.special');if(special){special.querySelector('h2').textContent=SPECIAL.name;special.querySelector('p').textContent=SPECIAL.desc||'';const price=special.querySelector('.price-tag');if(price){price.textContent=T(SPECIAL.price);}}const tableSpecial=document.querySelector('.t-special b');if(tableSpecial)tableSpecial.textContent=SPECIAL.name;}else{const holdButton=document.querySelector('.special [data-open="mPortion"]');if(holdButton)holdButton.disabled=true;const tableAdd=document.querySelector('.t-special [data-special-add]');if(tableAdd)tableAdd.disabled=true;}if(SPECIAL&&$('[data-portion-left]'))renderPortions();tickCd();renderFeat();renderMenu();renderStamps();renderReserve();
  $('#revs').innerHTML=REVIEWS.length?REVIEWS.map(r=>`<div class="rev"><div class="st">${'★'.repeat(Math.max(1,Math.min(5,Number(r.rating)||5)))}</div><p>«${r.t}»</p><div class="who"><span class="av">${r.e}</span><div>${r.n}<br><small class="muted" style="font-weight:500">${r.w}</small></div></div></div>`).join(''):'<div class="empty">هنوز بازخورد تأییدشده‌ای برای نمایش ثبت نشده است.</div>';
  // QR تزئینی
  const N=15,f=(x,y)=>(x<4&&y<4)||(x>10&&y<4)||(x<4&&y>10);
  $('#qr').innerHTML=Array.from({length:N*N},(_,i)=>{const x=i%N,y=Math.floor(i/N);const k=f(x,y)?((x%11===0||x%11===3||y%11===0||y%11===3)||((x%11===1||x%11===2)&&(y%11===1||y%11===2))):Math.random()<.45;return `<i class="${k?'k':''}"></i>`}).join('');
  updateBar();route();
})();
