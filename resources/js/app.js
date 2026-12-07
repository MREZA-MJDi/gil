import '../css/app.css';

/* ================= DATA (در لاراول از API / Blade پر شود) ================= */
const MENU=[
 {id:1,cat:'breakfast',name:'املت گیلاسی',desc:'گوجه‌ی تازه، تخم‌مرغ محلی، نون سنگک داغ',price:185000,e:'🍳',tags:['پرفروش']},
 {id:2,cat:'breakfast',name:'صبحونه‌ی کامل خونه',desc:'پنیر لیقوان، گردو، کره، مربای آلبالو، عسل، چای',price:290000,e:'🧺',tags:['دو نفره']},
 {id:3,cat:'breakfast',name:'نیمرو با سوسیس دودی',desc:'دو تخم‌مرغ، سوسیس دودی، سیب‌زمینی سرخ‌شده',price:210000,e:'🍳',tags:[]},
 {id:4,cat:'breakfast',name:'عدسی گرم',desc:'با گلپر، آبلیمو و نون بربری تازه',price:120000,e:'🥣',tags:['گیاهی']},
 {id:5,cat:'brunch',name:'پنکیک گیلاس و خامه',desc:'پنکیک پفکی، سس گیلاس خونگی، خامه‌ی تازه',price:235000,e:'🥞',tags:['امضای ما']},
 {id:6,cat:'brunch',name:'تست آووکادو',desc:'نون مالت، آووکادو، تخم‌مرغ آب‌پز، کنجد',price:265000,e:'🥑',tags:['گیاهی']},
 {id:7,cat:'brunch',name:'کروسان مرغ و قارچ',desc:'کروسان کره‌ای، مرغ گریل، سس قارچ',price:240000,e:'🥐',tags:[]},
 {id:8,cat:'brunch',name:'شکشوکا',desc:'سس گوجه‌ی تند، تخم‌مرغ، فلفل دلمه، نون',price:220000,e:'🍅',tags:['تند']},
 {id:9,cat:'cake',name:'چیزکیک آلبالو',desc:'بیس بیسکوییتی، کرم پنیر، تاپینگ آلبالو',price:160000,e:'🍰',tags:['امضای ما']},
 {id:10,cat:'cake',name:'کیک شکلاتی خیس',desc:'شکلات تلخ، گاناش داغ، یه اسکوپ بستنی',price:170000,e:'🍫',tags:[]},
 {id:11,cat:'cake',name:'رول دارچینی',desc:'خمیر نرم، دارچین و کره‌ی قهوه‌ای',price:110000,e:'🥮',tags:['جدید']},
 {id:12,cat:'drinks',name:'لاته‌ی گیلاس',desc:'اسپرسو، شیر، سیروپ گیلاس خونگی',price:135000,e:'☕',tags:['جدید']},
 {id:13,cat:'drinks',name:'چای دارچین و هل',desc:'قوری دو نفره با نبات و خرما',price:95000,e:'🫖',tags:[]},
 {id:14,cat:'drinks',name:'اسموتی توت‌فرنگی-گیلاس',desc:'توت‌فرنگی، گیلاس، ماست یونانی',price:145000,e:'🥤',tags:['پرفروش']},
 {id:15,cat:'drinks',name:'شیرکاکائوی داغ',desc:'شکلات واقعی، مارشمالو',price:125000,e:'🍵',tags:[]}
];
const SPECIAL={id:99,cat:'special',name:'آش مامان‌پز با قلم',desc:'کشک محلی، نعناداغ، پیازداغ · تعداد محدود',price:145000,e:'🍲',tags:['فقط امروز']};
const ALL=[SPECIAL,...MENU];
const CATS=[['all','همه'],['special','🔥 ویژه امروز'],['breakfast','صبحونه'],['brunch','برانچ'],['cake','کیک و دسر'],['drinks','نوشیدنی']];
const WEEK=[ // شنبه ... جمعه
 {d:'شنبه',dish:'عدس‌پلو با کشمش',e:'🍛',price:165000},
 {d:'یکشنبه',dish:'ماکارونی خونگی',e:'🍝',price:150000},
 {d:'دوشنبه',dish:'کتلت مامان‌پز',e:'🥙',price:155000},
 {d:'سه‌شنبه',dish:'قیمه با سیب‌زمینی',e:'🍛',price:175000},
 {d:'چهارشنبه',dish:'لوبیاپلو',e:'🍲',price:160000},
 {d:'پنج‌شنبه',dish:'کوکوسبزی و شیرازی',e:'🥗',price:145000},
 {d:'جمعه',dish:'تعطیل؛ فقط برانچ خونوادگی',e:'🧺',price:0,closed:true}
];
const HOURS=[[8,22],[8,22],[8,22],[8,22],[8,22],[8,22],[9,23]];
const REVIEWS=[
 {n:'نگار',w:'همکار پاساژ',t:'ناهار همکارش نجاتم داده! هر روز داغ میارن دم مغازه.',e:'👩‍💼'},
 {n:'امید',w:'مهمون صبحونه',t:'پنکیک گیلاسش واقعاً امضای این‌جاست. فضا هم خیلی دنجه.',e:'🧑'},
 {n:'مهسا',w:'تولد دوستم',t:'رزرو آنلاین خیلی راحت بود، میز کنار پنجره رو هم برامون نگه داشتن.',e:'👩'},
 {n:'رضا',w:'مهمون عصرونه',t:'با QR سفارش دادم، چند دقیقه بعد سر میز بود. عالی!',e:'👨'}
];
const HUES=['#FFE3E8','#FFF1D6','#E3F3E8','#EDE7FF','#FFE8DA','#E0F2FE'];

/* ================= HELPERS ================= */
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const P=s=>String(s).replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]);
const T=n=>Number(n).toLocaleString('fa-IR')+' تومان';
const pIdx=d=>(d.getDay()+1)%7; // ایندکس روز هفته‌ی شمسی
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
if(matchMedia('(pointer:fine)').matches){
  document.addEventListener('pointermove',e=>{const c=e.target.closest('.tilt');if(!c)return;const r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;c.style.transition='transform .1s,box-shadow .3s';c.style.transform=`perspective(800px) rotateX(${-y*8}deg) rotateY(${x*10}deg) translateY(-4px)`});
  document.addEventListener('pointerout',e=>{const c=e.target.closest('.tilt');if(c&&!c.contains(e.relatedTarget)){c.style.transition='';c.style.transform=''}});
}
addEventListener('scroll',()=>$('#hdr').classList.toggle('sc',scrollY>10),{passive:true});

/* ================= OPEN STATUS / TICKER / HOURS ================= */
function initStatus(){
  const n=new Date(),i=pIdx(n),[o,c]=HOURS[i],h=n.getHours()+n.getMinutes()/60,open=h>=o&&h<c;
  $('#openDot').classList.toggle('off',!open);
  $('#openTxt').textContent=open?`الان بازیم · تا ساعت ${P(c)}`:`الان بسته‌ایم · از ساعت ${P(HOURS[h<o?i:(i+1)%7][0])} صبح منتظرتیم`;
  $('#hours').innerHTML=WEEK.map((w,k)=>`<li class="${k===i?'today':''}"><span>${w.d}${k===i?' (امروز)':''}</span><span>${P(HOURS[k][0])} تا ${P(HOURS[k][1])}</span></li>`).join('');
  const today=WEEK[i];
  $('#colDay').textContent=today.d;$('#colDish').textContent=today.dish;$('#colEmo').textContent=today.e;
  const items=['🍲 امروز استثنائاً آش مامان‌پز با قلم؛ تعداد محدود، زود بیا!',today.closed?'🧺 جمعه‌ها برانچ خونوادگی داریم':`🛍️ ناهار همکار ${today.d}: ${today.dish} با ۱۵٪ تخفیف`,'📱 سر میز QR رو اسکن کن و مستقیم سفارش بده','🗓️ رزرو آنلاین میز فعاله','🍒 لاته‌ی گیلاس جدید رسید'];
  const one=items.map(t=>`<span>${t}</span>`).join('');$('#ticker').innerHTML=one+one;
}

/* ================= TODAY SPECIAL: PORTIONS + COUNTDOWN ================= */
const portions={total:40,left:14};
function renderPortions(flash){
  const sold=portions.total-portions.left;
  $$('[data-portion-sold]').forEach(e=>e.textContent=`${P(sold)} از ${P(portions.total)} پرس رفته`);
  $$('[data-portion-left]').forEach(e=>{e.textContent=portions.left>0?`${P(portions.left)} پرس مونده!`:'تموم شد 😢';if(flash){e.classList.remove('flash');void e.offsetWidth;e.classList.add('flash')}});
  $$('[data-portion-txt]').forEach(e=>e.textContent=portions.left>0?`فقط ${P(portions.left)} پرس مونده`:'تموم شد، فردا زودتر بیا');
  $$('[data-portion-bar]').forEach(e=>e.style.width=(sold/portions.total*100)+'%');
}
setInterval(()=>{if(portions.left>4&&Math.random()<.5){portions.left--;renderPortions(true)}},18000);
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
function card(m){return `<article class="mcard tilt rv" style="--bg:${hueOf(m)}"><div class="img"><span>${m.e}</span>${m.tags.length?`<div class="tags">${m.tags.map(t=>`<i>${t}</i>`).join('')}</div>`:''}<button class="fav ${favs.has(m.id)?'on':''}" data-fav="${m.id}" aria-label="علاقه‌مندی">${favs.has(m.id)?'♥':'♡'}</button></div><div class="body"><h3>${m.name}</h3><p>${m.desc}</p><div class="row"><b>${T(m.price)}</b><small>${CATS.find(c=>c[0]===m.cat)[1]}</small></div></div></article>`}
function renderFeat(){$('#featGrid').innerHTML=[5,1,9,12,6,14,2,8].map(id=>card(ALL.find(m=>m.id===id))).join('')}
let mCat='all',mQ='';
$('#mChips').innerHTML=CATS.map(([k,v])=>`<button class="chip ${k==='all'?'on':''}" data-mcat="${k}">${v}</button>`).join('');
function renderMenu(){
  const q=mQ.trim();
  const list=ALL.filter(m=>(mCat==='all'||m.cat===mCat)&&(!q||(m.name+m.desc+m.tags.join(' ')).includes(q)));
  $('#menuGrid').innerHTML=list.length?list.map(card).join(''):`<div class="empty" style="grid-column:1/-1"><div>🥲</div>چیزی پیدا نشد؛ یه کلمه‌ی دیگه امتحان کن</div>`;
  observe();
}
$('#mSearch').addEventListener('input',e=>{mQ=e.target.value;renderMenu()});

/* ================= COLLEAGUE PAGE ================= */
let stamps=6,colTime='13:00';
function renderStamps(){$('#stamps').innerHTML=Array.from({length:10},(_,i)=>`<i class="${i<stamps?'f':''}">${i<stamps?'🍒':(i===9?'🎁':'')}</i>`).join('');$('#stampTxt').textContent=`${P(stamps)} از ۱۰ مهر`}
function renderWeek(){
  const ti=pIdx(new Date());
  $('#week').innerHTML=WEEK.map((w,i)=>`<div class="day ${i===ti?'today':''} ${w.closed?'closed':''}"><h4>${w.d}${i===ti?' · امروز':''}</h4><div class="e">${w.e}</div><p>${w.dish}</p><small>${w.closed?'—':T(Math.round(w.price*.85/1000)*1000)}</small></div>`).join('');
  $('#colDishSel').innerHTML=WEEK.filter(w=>!w.closed).map((w,i)=>`<option ${WEEK.indexOf(w)===ti?'selected':''}>${w.dish} (${w.d})</option>`).join('');
  $('#colTimes').innerHTML=['12:30','13:00','13:30','14:00'].map(t=>`<button type="button" class="chip ${t===colTime?'on':''}" data-ct="${t}">${P(t)}</button>`).join('');
  setTimeout(()=>{const t=$('.day.today');if(t)t.parentNode.scrollLeft=t.offsetLeft-t.parentNode.offsetLeft-20},300);
}
$('#colForm').addEventListener('submit',e=>{e.preventDefault();const f=new FormData(e.target);
  stamps=stamps>=10?1:stamps+1;renderStamps();
  done('سفارش ناهارت ثبت شد 🛵',`${f.get('dish')} · ساعت ${P(colTime)} دم ${f.get('unit')}`,genCode('HM'));e.target.reset();renderWeek()});

/* ================= RESERVE ================= */
const RZ={date:null,dateTxt:'',time:null,ppl:2,area:'any'};
const AREAS=[['window','🪟','کنار پنجره','نور صبح، دید پاساژ'],['cozy','🛋️','گوشه‌ی دنج','مبل نرم، آروم'],['any','🍒','فرقی نمی‌کنه','هرجا خالی بود']];
const TIMES=['08:30','09:00','09:30','10:00','10:30','11:00','12:00','13:00','16:00','17:00','18:00','19:00','20:00','20:30','21:00'];
function renderReserve(){
  const wd=new Intl.DateTimeFormat('fa-IR-u-ca-persian',{weekday:'long'}),dm=new Intl.DateTimeFormat('fa-IR-u-ca-persian',{day:'numeric',month:'long'});
  $('#rDates').innerHTML=Array.from({length:8},(_,i)=>{const d=new Date();d.setDate(d.getDate()+i);const k=d.toDateString();return `<button type="button" class="dchip ${RZ.date===k?'on':''}" data-rd="${k}" data-txt="${i===0?'امروز':i===1?'فردا':wd.format(d)} ${dm.format(d)}"><b>${i===0?'امروز':i===1?'فردا':wd.format(d)}</b><small>${dm.format(d)}</small></button>`}).join('');
  renderTimes();
  $('#rAreas').innerHTML=AREAS.map(([k,e,t,s])=>`<button type="button" class="area ${RZ.area===k?'on':''}" data-ra="${k}"><div class="e">${e}</div><b>${t}</b><small>${s}</small></button>`).join('');
  renderSummary();
}
function renderTimes(){
  const seed=RZ.date?new Date(RZ.date).getDate():0,isToday=RZ.date===new Date().toDateString(),nowH=new Date().getHours()+new Date().getMinutes()/60;
  $('#rTimes').innerHTML=RZ.date?TIMES.map((t,i)=>{const [h,m]=t.split(':').map(Number);const past=isToday&&h+m/60<=nowH;const full=(seed+i)%5===0;return `<button type="button" class="chip ${RZ.time===t?'on':''}" data-rt="${t}" ${past||full?'disabled':''} title="${full?'پر شده':''}">${P(t)}</button>`}).join(''):'<p class="muted">اول روز رو انتخاب کن 👆</p>';
}
function renderSummary(){
  const set=(id,v,empty)=>{const e=$('#'+id);e.textContent=v||'انتخاب نشده';e.classList.toggle('e',!v&&empty)};
  set('sDate',RZ.dateTxt,1);set('sTime',RZ.time&&P(RZ.time),1);
  $('#sPpl').textContent=$('#rPpl').textContent=`${P(RZ.ppl)} نفر`;
  $('#sArea').textContent=AREAS.find(a=>a[0]===RZ.area)[2];
}
$('#rSubmit').addEventListener('click',()=>{
  if(!RZ.date)return toast('روز رو انتخاب کن 🗓️');if(!RZ.time)return toast('ساعت رو انتخاب کن ⏰');
  if(!$('#rName').value.trim())return toast('اسمت رو بنویس 🙂');if(!validPhone($('#rPhone').value))return toast('شماره موبایل درست نیست');
  done('میزت رزرو شد! 🎉',`${RZ.dateTxt} · ساعت ${P(RZ.time)} · ${P(RZ.ppl)} نفر · ${AREAS.find(a=>a[0]===RZ.area)[2]}`,genCode('GL'));
});

/* ================= TABLE (QR) ================= */
const cart={};let tableNo=7,tCat='all';
$('#tSel').innerHTML=Array.from({length:12},(_,i)=>`<option value="${i+1}">میز ${P(i+1)}</option>`).join('');
$('#tSel').addEventListener('change',e=>location.hash='#table?t='+e.target.value);
function initTable(){const q=new URLSearchParams(location.hash.split('?')[1]||'');tableNo=parseInt(q.get('t'))||7;$('#tSel').value=tableNo;$('#tNo').textContent=P(tableNo);$$('.tN').forEach(e=>e.textContent=P(tableNo));
  $('#tTabs').innerHTML=CATS.map(([k,v])=>`<button class="chip ${k===tCat?'on':''}" data-tcat="${k}">${v}</button>`).join('');renderTList();updateBar()}
function qtyHTML(id){const q=cart[id]||0;return q?`<div class="qty"><button data-sub="${id}">−</button><b>${P(q)}</b><button data-add="${id}">+</button></div>`:`<button class="addb" data-add="${id}">+ افزودن</button>`}
function renderTList(){
  const groups=CATS.filter(c=>c[0]!=='all'&&(tCat==='all'||c[0]===tCat));
  $('#tList').innerHTML=groups.map(([k,v])=>`<div class="tgroup"><h3>${v}</h3>${ALL.filter(m=>m.cat===k).map(m=>`<div class="titem ${cart[m.id]?'has':''}"><div class="ti-e" style="--bg:${hueOf(m)}">${m.e}</div><div class="ti-b"><h4>${m.name}</h4><p>${m.desc}</p><b>${T(m.price)}</b></div>${qtyHTML(m.id)}</div>`).join('')}</div>`).join('');
  const sp=$('.t-special .addb, .t-special .qty');if(sp)sp.outerHTML=qtyHTML(99);
}
function cartItems(){return Object.entries(cart).filter(([,q])=>q>0).map(([id,q])=>({...ALL.find(m=>m.id==id),q}))}
function updateBar(bump){const it=cartItems(),n=it.reduce((a,b)=>a+b.q,0),t=it.reduce((a,b)=>a+b.q*b.price,0);
  $('#cartbar').classList.toggle('show',n>0);$('#cbCount').textContent=P(n);$('#cbTotal').textContent=T(t);
  if(bump){const c=$('#cbCount');c.classList.remove('bump');void c.offsetWidth;c.classList.add('bump')}}
function renderCart(){const it=cartItems();
  if(!it.length){$('#cartBody').innerHTML='<div class="empty"><div>🧺</div>سبدت خالیه</div>';return}
  const t=it.reduce((a,b)=>a+b.q*b.price,0);
  $('#cartBody').innerHTML=it.map(m=>`<div class="cline"><div class="l"><span>${m.e}</span><div><b>${m.name}</b><br><small class="muted">${T(m.price)}</small></div></div>${qtyHTML(m.id)}</div>`).join('')+
  `<textarea class="inp" id="cNote" placeholder="توضیح برای آشپزخونه (مثلاً: بدون پیاز، چای کم‌رنگ)" style="margin-top:14px;min-height:70px"></textarea>
   <div class="ctotal"><span>جمع کل</span><span>${T(t)}</span></div>
   <button class="btn btn-p" style="width:100%" id="cSubmit">ثبت سفارش برای میز ${P(tableNo)} 🍒</button>`;
}
function submitOrder(){
  const steps=[['📝','سفارش ثبت شد','همین الان'],['👩‍🍳','آشپزخونه تأیید کرد','سفارش رو دیدیم'],['🔥','در حال آماده‌سازی','داره داغ میشه…'],['🍽️','سرو سر میز','نوش جان!']];
  $('#cartBody').innerHTML=`<p class="muted">کد سفارش: <b style="color:var(--cherry)">${genCode('T'+tableNo)}</b></p><ul class="track">${steps.map(s=>`<li><i>${s[0]}</i><div><b>${s[1]}</b><small>${s[2]}</small></div></li>`).join('')}</ul><button class="btn btn-g" style="width:100%" data-close>برگشت به منو</button>`;
  Object.keys(cart).forEach(k=>delete cart[k]);renderTList();updateBar();confetti();
  const lis=$$('#cartBody .track li');let k=0;
  const step=()=>{lis.forEach((l,i)=>{l.classList.toggle('done',i<k);l.classList.toggle('now',i===k)});if(k<lis.length){k++;setTimeout(step,2200)}};step();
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
  if(b=g('[data-add]')){const id=+b.dataset.add;if(id===99&&(cart[99]||0)>=portions.left)return toast('بیشتر از این آش نمونده 😅');cart[id]=(cart[id]||0)+1;renderTList();updateBar(true);if($('#mCart').classList.contains('open'))renderCart();return}
  if(b=g('[data-sub]')){const id=+b.dataset.sub;cart[id]=Math.max(0,(cart[id]||0)-1);renderTList();updateBar();if($('#mCart').classList.contains('open'))renderCart();return}
  if(b=g('#cSubmit'))return submitOrder();
  if(b=g('[data-act]'))return toast(b.dataset.act==='waiter'?`🙋‍♀️ گارسون داره میاد سر میز ${P(tableNo)}`:'🧾 صورتحساب رو براتون میاریم');
  if(b=g('[data-pc]')){pc=Math.min(Math.max(1,pc+ +b.dataset.pc),Math.min(4,portions.left||1));$('#pcVal').textContent=`${P(pc)} پرس`;return}
  if(b=g('[data-pt]')){pTime=b.dataset.pt;$$('[data-pt]').forEach(c=>c.classList.toggle('on',c===b));return}
  if(b=g('#pSubmit')){
    if(portions.left<=0)return toast('امروز تموم شد 😢 فردا زودتر بیا');
    if(!pTime)return toast('بگو کِی میای ⏰');if(!$('#pName').value.trim())return toast('اسمت رو بنویس 🙂');if(!validPhone($('#pPhone').value))return toast('شماره موبایل درست نیست');
    portions.left=Math.max(0,portions.left-pc);renderPortions(true);
    done('آشت کنار گذاشته شد 🍲',`${P(pc)} پرس به اسم ${$('#pName').value.trim()} تا ساعت ${P(pTime)}`,genCode('ASH'));pc=1;$('#pcVal').textContent='۱ پرس';return}
  if(b=g('[data-ct]')){colTime=b.dataset.ct;$$('[data-ct]').forEach(c=>c.classList.toggle('on',c===b));return}
  if(b=g('[data-rd]')){RZ.date=b.dataset.rd;RZ.dateTxt=b.dataset.txt;RZ.time=null;$$('[data-rd]').forEach(c=>c.classList.toggle('on',c===b));renderTimes();return renderSummary()}
  if(b=g('[data-rt]')){RZ.time=b.dataset.rt;$$('[data-rt]').forEach(c=>c.classList.toggle('on',c===b));return renderSummary()}
  if(b=g('[data-ppl]')){RZ.ppl=Math.min(12,Math.max(1,RZ.ppl+ +b.dataset.ppl));return renderSummary()}
  if(b=g('[data-ra]')){RZ.area=b.dataset.ra;$$('[data-ra]').forEach(c=>c.classList.toggle('on',c===b));return renderSummary()}
});
$('#contactForm').addEventListener('submit',e=>{e.preventDefault();e.target.reset();toast('پیامت رسید، ممنون 💌')});
addEventListener('keydown',e=>{if(e.key==='Escape')$$('.modal.open').forEach(m=>m.classList.remove('open'))});

/* ================= ROUTER ================= */
const PAGES=['home','menu','specials','reserve','table','about'];
function route(){
  let h=(location.hash.slice(1)||'home').split('?')[0];if(!PAGES.includes(h))h='home';
  $$('.modal.open').forEach(m=>m.classList.remove('open'));
  $$('.page').forEach(p=>p.classList.toggle('on',p.dataset.page===h));
  $$('[data-nav]').forEach(a=>a.classList.toggle('active',a.dataset.nav===h));
  document.body.classList.toggle('is-table',h==='table');
  if(h==='table')initTable();
  if(h==='specials')renderWeek();
  window.scrollTo({top:0,behavior:'instant'});
  requestAnimationFrame(observe);
}
addEventListener('hashchange',route);

/* ================= INIT ================= */
(function init(){
  initStatus();renderPortions();tickCd();renderFeat();renderMenu();renderStamps();renderReserve();
  $('#revs').innerHTML=REVIEWS.map(r=>`<div class="rev"><div class="st">★★★★★</div><p>«${r.t}»</p><div class="who"><span class="av">${r.e}</span><div>${r.n}<br><small class="muted" style="font-weight:500">${r.w}</small></div></div></div>`).join('');
  // QR تزئینی
  const N=15,f=(x,y)=>(x<4&&y<4)||(x>10&&y<4)||(x<4&&y>10);
  $('#qr').innerHTML=Array.from({length:N*N},(_,i)=>{const x=i%N,y=Math.floor(i/N);const k=f(x,y)?((x%11===0||x%11===3||y%11===0||y%11===3)||((x%11===1||x%11===2)&&(y%11===1||y%11===2))):Math.random()<.45;return `<i class="${k?'k':''}"></i>`}).join('');
  route();
})();
