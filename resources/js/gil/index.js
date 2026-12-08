import "../jalali-picker.js";
import {createInbox} from "./notifications.js";
import {showReceipt, receiptHistory} from "./receipt.js";
import {moduleIcon} from "./page-design.js";
import {openCrud} from "./crud/dialog.js";
import {renderPage as home} from "./pages/home.js";
import {renderPage as pos} from "./pages/pos.js";
import {renderPage as floor} from "./pages/floor.js";
import {renderPage as ordersPage} from "./pages/orders.js";
import {renderPage as menu} from "./pages/menu.js";
import {renderPage as inventory} from "./pages/inventory.js";
import {renderPage as reports} from "./pages/reports.js";
import {renderPage as online} from "./pages/online.js";
import {renderPage as settingsPage} from "./pages/settings.js";
import {escapeText} from "./data.js";
import { readData } from './data.js';
import { bindGilActions } from './bridge.js';
import { openImageCropper } from './media-cropper.js';
const root=typeof document !== 'undefined' ? document.querySelector('[data-gil-root]') : null;
if(root) start(root).catch(error=>{console.error('GIL initialization failed',error);document.getElementById('main').textContent='خطا در بارگذاری پیشخوان';});
async function start(root){
const preview=root.dataset.preview==='1';
const data=readData(preview ? (await import('./demo/fixtures.js')).fixture : JSON.parse(document.getElementById('gil-data').textContent));
bindGilActions(root, data);
const inbox=createInbox({root,preview});
new MutationObserver(records=>{if(records.some(r=>Array.from(r.addedNodes).some(n=>n.nodeType===1&&(n.matches?.("[data-inbox-count]")||n.querySelector?.("[data-inbox-count]")))))inbox.sync()}).observe(root,{childList:true,subtree:true});
const {CATS,M,TB,LOW,HRS,INV,RC,RES,ONL,metrics,qrImages,tableRequests=[]}=data;
let orders=data.orders;const AV=data.AV;
const fa=n=>Number(n).toLocaleString('fa-IR'),$=s=>document.querySelector(s);
const IC={online:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',chart:'<path d="M5 20V11M12 20V4M19 20v-6"/>',home:'<path d="M3 11l9-7 9 7M5 10v10h14V10"/>',pos:'<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>',ord:'<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"/>',floor:'<rect x="4" y="4" width="7" height="7" rx="1"/><circle cx="16.5" cy="7.5" r="3.5"/><rect x="4" y="13" width="16" height="7" rx="1"/>',menu:'<path d="M4 6h16M4 12h16M4 18h10"/>',box:'<path d="M3 8l9-5 9 5v8l-9 5-9-5zM3 8l9 5 9-5M12 13v8"/>',bell:'<path d="M6 17V11a6 6 0 0112 0v6l1.5 2h-15zM10 21h4"/>',moon:'<path d="M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z"/>'};
const svg=p=>`<svg viewBox="0 0 24 24" aria-hidden="true">${IC[p]}</svg>`;
const NAV=[['home','امروز'],['pos','صندوق'],['ord','سفارش‌ها'],['online','آنلاین'],['floor','میزها'],['menu','منو'],['box','انبار'],['chart','گزارش'],['settings','تنظیمات']];
const STG=[['جدید','var(--blue)','شروع کنید'],['در آشپزخانه','var(--amber)','آماده است'],['آماده سرو','var(--leaf)','تحویل شد']];
let page='home',cat=0,cart={},table=0,disc=0,pay='card',oid=1042;
const toast=t=>{const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),1900)};
let notificationCursor=Math.max(0,Number(metrics.notificationCursor||0)),knownLow=new Set(),lowInitialized=false,alertAudio=null;
function playAlert(){
 try{
  if(localStorage.getItem('gil-alert-sound-enabled')!=='1')return;
  const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
  alertAudio=alertAudio||new Audio();if(alertAudio.state==='suspended')alertAudio.resume();
  const oscillator=alertAudio.createOscillator(),gain=alertAudio.createGain();
  oscillator.type='sine';oscillator.frequency.setValueAtTime(880,alertAudio.currentTime);
  gain.gain.setValueAtTime(0.0001,alertAudio.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.18,alertAudio.currentTime+0.025);
  gain.gain.exponentialRampToValueAtTime(0.0001,alertAudio.currentTime+0.42);
  oscillator.connect(gain);gain.connect(alertAudio.destination);oscillator.start();oscillator.stop(alertAudio.currentTime+0.44);
 }catch(error){console.debug('GIL alert audio unavailable',error)}
}
function browserNotice(title,body,tag){
 if('Notification'in window&&Notification.permission==='granted'){
  const notice=new Notification(title,{body,tag,renotify:false});
  notice.onclick=()=>{window.focus();window.location.hash='ord';notice.close()};
 }else toast(body);
}
async function pollPanelNotifications(){
 if(preview)return;
 try{
  const response=await fetch('/admin/api/notifications?after_order_id='+notificationCursor,{credentials:'same-origin',headers:{Accept:'application/json'}});
  if(!response.ok)return;
  const payload=await response.json(),result=payload?.data||payload;
  const newOrders=Array.isArray(result.orders)?result.orders:[];
  const lowRows=Array.isArray(result.low_stock)?result.low_stock:[];
  if(newOrders.length){
   notificationCursor=Math.max(notificationCursor,...newOrders.map(order=>Number(order.id)||0));
   playAlert();
   for(const order of newOrders.slice(0,8)){
    const label=order.table||order.customer_name||'سفارش جدید';
    browserNotice('سفارش جدید · #'+(order.number||order.id),label+' · '+(order.items||'')+' · '+Number(order.total||0).toLocaleString('fa-IR')+' تومان','gil-order-'+order.id);
   }
  }else notificationCursor=Math.max(notificationCursor,Number(result.next_order_id)||0);
  const currentLow=new Set(lowRows.map(item=>String(item.id)));
  const newlyLow=lowInitialized?lowRows.filter(item=>!knownLow.has(String(item.id))):[];
  if(newlyLow.length){
   playAlert();
   for(const item of newlyLow.slice(0,8)){
    browserNotice('هشدار کمبود موجودی',item.name+' · موجودی '+item.stock_quantity+' '+item.unit+' (حداقل '+item.low_stock_threshold+')','gil-stock-'+item.id);
   }
  }
  knownLow=currentLow;lowInitialized=true;
 }catch(error){console.debug('GIL notification polling failed',error)}
}
if(!preview && typeof window !== 'undefined'){
 pollPanelNotifications();
 const notificationTimer=window.setInterval(pollPanelNotifications,7000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)pollPanelNotifications()});
 window.addEventListener('gil:alerts-enabled',playAlert);
 window.addEventListener('gil:order-created',event=>{
  const order=event.detail?.order||{};
  playAlert();
  browserNotice('سفارش جدید · #'+(order.number||order.id||''),(order.items||[]).map(item=>(item.quantity||1)+'× '+(item.name||'')).join('، ')+' · '+Number(order.total||0).toLocaleString('fa-IR')+' تومان','gil-order-'+(order.id||'checkout'));
 });
}
const bar=(t,s,x='')=>`<div class="bar">${moduleIcon(page)}<div><h1>${t}</h1><div class="sub">${s}</div></div><div class="grow"></div>${x}<input class="find" placeholder="جستجوی شماره سفارش، موبایل یا میز" aria-label="جستجو"><button class="ib" data-notifications="1" aria-label="اعلان‌ها">${svg('bell')}<b data-inbox-count hidden></b></button><button class="ib" data-theme-toggle="1" aria-label="تغییر تم">${svg('moon')}</button></div>`;
function area(){const w=100,h=40,mx=Math.max(1,...HRS),p=HRS.map((v,i)=>[i/Math.max(1,HRS.length-1)*w,h-4-v/mx*(h-12)]),l=p.map(a=>a.join(',')).join(' ');return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><polygon points="0,${h} ${l} ${w},${h}" fill="rgba(255,255,255,.14)"/><polyline points="${l}" fill="none" stroke="#fff" stroke-width="1.6" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>`}
const tk=o=>{const c=o.m>15?'var(--cherry)':STG[o.s][1];return `<button class="tk" style="--c:${c}" data-adv="${o.id}"><div class="t">${o.t}<span>#${fa(o.id)}</span></div><div class="it">${o.i}</div><span class="go">${fa(o.m)} دقیقه · ${STG[o.s][2]}</span></button>`};
const V=Object.freeze(Object.assign(Object.create(null),{home,pos,floor,ord:ordersPage,menu,box:inventory,chart:reports,online,settings:settingsPage}));
const requestedPage=new URLSearchParams(location.search).get('page');
if(Object.hasOwn(V,requestedPage))page=requestedPage;
const calc=()=>{const sub=Object.entries(cart).reduce((a,[i,q])=>a+M[i][2]*q,0),dc=Math.round(sub*disc/100),tx=Math.round((sub-dc)*metrics.taxRate/100);return{sub,dc,tx,tot:sub-dc+tx}};
const orderPages={all:1,live0:1,live1:1,live2:1};
let of=0,sel=1,it=0,dish=0;
const rc=i=>(RC[i]||[]).reduce((a,[k,q])=>a+q*(INV[k]?.[4]||0),0),mg=i=>!(RC[i]||[]).length?0:Math.round((1-rc(i)/Math.max(1,M[i][2]))*100),mc=p=>p>=70?'':p>=55?'a':'c';
const am=(k,q)=>{const u=INV[k][1];return u=='کیلو'?fa(Math.round(q*1000))+' گرم':u=='لیتر'?fa(Math.round(q*1000))+' میلی‌لیتر':fa(q)+' '+u};
const amt=o=>o.amt ?? (preview?(o.id%7+3)*52000:0),sg=['b','a','']; 
function qr(s,z=148){const url=qrImages[String(s)];return url?`<img class="qr" width="${z}" height="${z}" style="width:${z}px;height:${z}px" src="${url}" alt="QR میز">`:`<span class="qr qr-placeholder" style="width:${z}px;height:${z}px">QR آماده نیست</span>`;}
const seg=(a,k,v)=>`<div class="seg">${a.map((t,i)=>`<button type="button" data-${k}="${i}" aria-pressed="${v==i}">${t}</button>`).join('')}</div>`;
const FL=TB.map((t,i)=>({n:i+1,x:15+i%5*17.5,y:Math.min(90,30+Math.floor(i/5)*34),s:i%3,k:[2,4,4,2,6,4,2,4,6,2][i]||4,...data.layout[i]})),SH=[['50%',64,64],['16px',64,64],['16px',116,60]],st=n=>TB[n-1]||['free'];let ed=0,dg=null;
const PAL=['#B3203F','#B9770E','#2F5F9E','#2C7A58','#7A4FA3','#C9622B','#5B6B77'],dl=v=>v[5]?Math.floor(v[2]/(v[5]/30)):99,RT=metrics.reservationHours,SL=metrics.popularity;
const dn=(P,c)=>{let o=0;const C=2*Math.PI*40,t=P.reduce((a,p)=>a+p[1],0);return `<svg viewBox="0 0 100 100" style="width:150px;flex:none"><circle cx="50" cy="50" r="40" fill="none" stroke="var(--line)" stroke-width="14"/>${P.map((p,i)=>{const l=p[1]/Math.max(1,t)*C,e=`<circle cx="50" cy="50" r="40" fill="none" stroke="${PAL[i]}" stroke-width="14" stroke-dasharray="${Math.max(0,l-1.5)} ${C}" stroke-dashoffset="${-o}" transform="rotate(-90 50 50)"/>`;o+=l;return e}).join('')}<text x="50" y="49" text-anchor="middle" font-size="9" font-weight="800" fill="currentColor">${c[0]}</text><text x="50" y="60" text-anchor="middle" font-size="5.5" fill="#86747A">${c[1]}</text></svg>`};
const lw=v=>v[2]<v[3],tube=v=>{const p=Math.min(100,v[3]?v[2]/(v[3]*2)*100:100);return `<div><div class="tube"><i style="height:${p}%;background:${lw(v)?'linear-gradient(var(--cherry),#8E1733)':'linear-gradient(var(--leaf),#1F5C42)'}"></i><u></u></div><b>${v[0]}</b><span class="m">${fa(v[2])} ${v[1]}</span><span class="chip ${lw(v)?'c':''}" style="font-size:11.5px">${dl(v)>60?'کافی':fa(dl(v))+' روز'}</span></div>`};
const FORM=`<section class="sec"><h2 class="h">افزودن ماده اولیه<small>واحد و مقدار را خودتان تعیین کنید</small></h2><div class="frm"><div><label>نام</label><input class="in" id="fn"></div><div><label>واحد</label><select class="in" id="fu"><option>کیلو<option>گرم<option>لیتر<option>عدد<option>بسته</select></div><div><label>موجودی</label><input class="in" id="fq" type="number"></div><div><label>حداقل هشدار</label><input class="in" id="fm" type="number"></div><div><label>قیمت واحد</label><input class="in" id="fp" type="number"></div><button class="btn pri" data-addi="1">افزودن</button></div></section>`;
const lowv=()=>`<section class="sec"><h2 class="h">رو به اتمام<small>${fa(LOW.length)} ماده</small></h2><div class="tg" style="grid-template-columns:repeat(3,1fr)">${LOW.map(s=>`<div><div class="tube" style="height:84px"><i style="height:${s[2]*1.4}%;background:linear-gradient(var(--cherry),#8E1733)"></i></div><b style="font-size:12.5px">${s[0]}</b><span class="m">${s[1]}</span></div>`).join('')}</div></section>`,pod=()=>{const P=metrics.popular;return `<section class="sec"><h2 class="h">پرفروش‌ها</h2><div class="pod">${P.map((p,i)=>`<div><b>${p[0]}</b><div class="m">${fa(p[1])} عدد</div><i style="height:${p[2]}px">${fa([2,1,3][i])}</i></div>`).join('')}</div></section>`},rtl=()=>`<div class="m" style="display:flex;justify-content:space-between;margin-bottom:4px"><span>۱۸</span><span>۱۹</span><span>۲۰</span><span>۲۱</span><span>۲۲</span></div>${RES.map((r,i)=>`<div class="tr"><div class="rb ${r[4]?'ok':''}" style="inset-inline-start:${((RT[i]||18)-18)/5*100}%;width:${Math.min(1.5,22-(RT[i]||18))/5*100+(i==2?6:0)}%"><b>${r[1]}</b>${r[2]} · ${fa(r[3])} نفر${r[4]?'':`<button type="button" class="btn sm" data-rs="${i}">تأیید</button>`}</div></div>`).join('')}`;
let acc=preview || Boolean(data.accepting);const OS=['جدید','در حال آماده‌سازی','آماده ارسال','در مسیر'],ON=['شروع آماده‌سازی','آماده است','ارسال با پیک','تحویل شد'];
const ocard=o=>{const n=o.st==0;return `<article class="oc2 ${n?'new':''} ${n&&!acc?'off':''}"><div class="row"><b>#${fa(o.id)}</b><span class="chip b">${o.ch}</span><span class="chip ${o.tp=='پیک'?'a':''}">${o.tp}</span><span style="flex:1"></span>${n?`<div class="ring" style="--p:${o.t/90*100};--rc:var(--cherry)"><b data-cd="${o.id}">${fa(o.t)}</b></div>`:`<b>${fa(o.amt)}</b>`}</div><div class="m">${o.a}${o.d?' · '+fa(o.d)+' کیلومتر':''}</div><div>${o.i}</div>${n?`<div class="row" style="flex-wrap:wrap"><span class="m">پذیرش با زمان آماده‌سازی:</span><button class="btn sm pri" data-oacc="${o.id}">پذیرش سفارش</button><button class="btn sm" data-orej="${o.id}">رد</button></div>`:`<div class="stp">${[1,2,3].map(i=>`<i class="${i<=o.st?'on':''}" style="--c:var(--amber)"></i>`).join('')}<span class="m">${OS[o.st]}</span><span style="flex:1"></span><button class="btn sm pri" data-onx="${o.id}">${ON[o.st]}</button></div>`}</article>`};

const actions=['adv','av','rs','pr','addi','go','open','oacc','orej','onx','product-new','settings-save','settings-logo','settings-media','settings-media-delete','settings-logo-delete','shift-open','shift-close','cash-movement'];
function emit(action,payload){root.dispatchEvent(new CustomEvent('gil:action',{bubbles:true,detail:{action,payload}}));}
$('#main').addEventListener('click',e=>{
 const b=e.target.closest('button,[data-rs]');if(!b)return;
 if(b.hasAttribute('data-crud')){e.stopImmediatePropagation();const [entity,mode='create',key]=b.dataset.crud.split(':');const index=key===undefined?null:Number(key);const options={categories:CATS.slice(1).map((v,i)=>[data.categoryIds[i],v]),products:M.map((v,i)=>[data.productIds[i],v[0]]),ingredients:INV.map((v,i)=>[data.ingredientIds[i],v[0]]),ingredientUnits:Object.fromEntries(INV.map((v,i)=>[data.ingredientIds[i],[v[1],v[7],v[8]]])),tables:FL.map(v=>[data.tableIds[v.n-1],v.name||'میز '+v.n])};const decode=v=>{const t=document.createElement('textarea');t.innerHTML=String(v??'');return t.value};let values={};if(entity==='product'&&M[index]&&index!==null){const v=M[index];values={name:decode(v[0]),category:data.categoryIds[v[1]-1],price:v[2],available:AV[index]};}if(entity==='ingredient'&&INV[index]&&index!==null){const v=INV[index];values={name:decode(v[0]),unit:decode(v[1]),quantity:v[2],minimum:v[3],cost:v[4],use_unit:v[7]||'',use_ratio:v[8]||1};}if(entity==='table'&&index!==null){const t=FL.find(v=>v.n===index);if(t)values={name:decode(t.name),capacity:t.k,shape:['گرد','مربع','بلند'][t.s],status:({free:'خالی',busy:'مشغول',res:'رزرو'})[st(t.n)[0]]};}if(entity==='recipe'&&index!==null)values={product:data.productIds[index],lines:(RC[index]||[]).map(([ingredient,quantity])=>({ingredient:data.ingredientIds[ingredient],quantity}))};if(entity==='reservation'&&index!==null&&RES[index]){const r=RES[index];values={customer:decode(r[2]),phone:decode(r[6]),guests:r[3],status:r[4]?'تأیید شده':'در انتظار',table:r[5]||'',date:r[7],time:r[8],duration:r[9]||90,note:decode(r[10])};}openCrud({entity,mode,index,values,options,emit,preview});return;}
 if(b.hasAttribute('data-receipt-history')){document.dispatchEvent(new CustomEvent("gil:archive"));return;}
 if(b.hasAttribute('data-theme-toggle')){theme();return;}
 if(b.hasAttribute('data-notifications')){inbox.open();return;}
 if(b.hasAttribute('data-table-pos')){table=Number(b.dataset.tablePos);go('pos');return;}
 if(b.hasAttribute('data-recipe')){dish=Number(b.dataset.recipe);it=1;go('box');return;}
 if(!preview){const action=actions.find(a=>b.hasAttribute('data-'+a));if(action){e.stopImmediatePropagation();const value=b.getAttribute('data-'+action);if(action==='go'&&!Object.keys(cart).length)return toast('سفارش خالی است');if(action==='go')b.disabled=true;emit(action,{value,target:b.dataset.target,cart:{...cart},table,discount:disc,payment:pay,ingredient:action==='addi'?Object.fromEntries(['fn','fu','fq','fm','fp'].map(k=>[k,document.getElementById(k)?.value])):undefined,
settings:action==='settings-save'?{
 name:$('#setting-name')?.value?.trim(),phone:$('#setting-phone')?.value?.trim()||null,address:$('#setting-address')?.value?.trim()||null,
 currency_label:$('#setting-currency')?.value,tax_basis_points:Math.round(Number($('#setting-tax')?.value||0)*100),
 service_basis_points:Math.round(Number($('#setting-service')?.value||0)*100),receipt_footer:$('#setting-footer')?.value||null,
 paper_width:Number($('#setting-paper')?.value||80),customer_menu_enabled:!!$('#setting-customer-menu')?.checked,
 online_orders_enabled:!!$('#setting-online-orders')?.checked,
 homepage_content:{
 business_hours:Array.from({length:7},(_,i)=>({open:document.querySelector(`[data-hours-open="${i}"]`)?.value||'08:00',close:document.querySelector(`[data-hours-close="${i}"]`)?.value||'22:00',closed:!!document.querySelector(`[data-hours-closed="${i}"]`)?.checked})),
 weekly_menu:Array.from({length:7},(_,i)=>({dish:document.querySelector(`[data-week-dish="${i}"]`)?.value?.trim()||'',e:document.querySelector(`[data-week-emoji="${i}"]`)?.value?.trim()||'🍽️',price:Number(document.querySelector(`[data-week-price="${i}"]`)?.value||0),closed:!!document.querySelector(`[data-week-closed="${i}"]`)?.checked}))
}
}:undefined,
logo:action==='settings-logo-delete'?{id:Number(b.getAttribute('data-settings-logo-delete'))}:action==='settings-logo'?{image:$('#setting-logo-file')?.files?.[0],alt_text:$('#setting-logo-alt')?.value||''}:undefined,
media:action==='settings-media-delete'?{id:Number(b.getAttribute('data-settings-media-id'))}:action==='settings-media'?{slot:b.getAttribute('data-settings-media'),image:document.querySelector(`[data-media-file="${b.getAttribute('data-settings-media')}"]`)?.files?.[0],alt_text:document.querySelector(`[data-media-alt="${b.getAttribute('data-settings-media')}"]`)?.value||''}:undefined,
shift:action==='shift-open'?{opening_cash:$('#shift-opening-cash')?.value,cashier_name:$('#shift-cashier-name')?.value}:action==='shift-close'?{counted_cash:$('#shift-counted-cash')?.value}:action==='cash-movement'?{direction:$('#cash-movement-direction')?.value,amount:$('#cash-movement-amount')?.value,reason:$('#cash-movement-reason')?.value}:undefined,selectedTable:sel});return;}}
 if(b.hasAttribute('data-ed')&&ed&&!preview)emit('layout-save',{tables:FL.map(t=>({...t})),fixtures:data.fixtures});
 if(b.hasAttribute('data-product-new'))emit('product-new',{});
},true);
$('#main').addEventListener('change',async e=>{const input=e.target.closest('[data-media-file]');if(!input?.files?.[0])return;const source=input.files[0];if(!source.type.startsWith('image/')){input.value='';return toast('فقط فایل تصویر انتخاب کن');}try{const cropped=await openImageCropper(source,input.dataset.mediaFile);if(!cropped){input.value='';return;}const transfer=new DataTransfer();transfer.items.add(cropped);input.files=transfer.files;const preview=document.querySelector('[data-media-preview="'+input.dataset.mediaFile+'"]');if(preview){const url=URL.createObjectURL(cropped);preview.innerHTML='<img alt="پیش‌نمایش تصویر برش‌خورده" src="'+url+'">';}}catch(error){input.value='';toast(error.message||'ویرایش تصویر انجام نشد');}});
$('#main').addEventListener('dragover',e=>{const zone=e.target.closest('[data-media-dropzone]');if(!zone)return;e.preventDefault();zone.classList.add('is-dragging');});
$('#main').addEventListener('dragleave',e=>{const zone=e.target.closest('[data-media-dropzone]');if(zone&&!zone.contains(e.relatedTarget))zone.classList.remove('is-dragging');});
$('#main').addEventListener('drop',e=>{const zone=e.target.closest('[data-media-dropzone]');if(!zone)return;e.preventDefault();zone.classList.remove('is-dragging');const file=e.dataTransfer?.files?.[0];if(!file||!file.type.startsWith('image/'))return toast('یک فایل تصویر معتبر رها کن');const input=zone.querySelector('[data-media-file]');if(!input)return;const transfer=new DataTransfer();transfer.items.add(file);input.files=transfer.files;input.dispatchEvent(new Event('change',{bubbles:true}));});
$('#main').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('.find'))emit('search',{query:e.target.value});});
$('#main').addEventListener('pointercancel',()=>{dg=null;render()});
$('#main').addEventListener('click',e=>{const g=s=>e.target.closest(s);let x;
 if(x=g('[data-order-page]')){const [key,value]=x.dataset.orderPage.split(':');if(Object.hasOwn(orderPages,key))orderPages[key]=Math.max(1,Number(value)||1);}else if(x=g('[data-of]')){of=+x.dataset.of;orderPages.all=1;e.preventDefault();}else if(x=g('[data-sel]'))sel=+x.dataset.sel;else if(x=g('[data-it]'))it=+x.dataset.it;else if(x=g('[data-dish]'))dish=+x.dataset.dish;else if(x=g('[data-av]'))AV[x.dataset.av]=!AV[x.dataset.av];else if(x=g('[data-rs]'))RES[x.dataset.rs][4]=1;else if(x=g('[data-pr]')){toast(x.dataset.pr);return}
 else if(g('[data-addi]')){const v=k=>$('#'+k).value;if(!v('fn').trim()||['fq','fm','fp'].some(k=>!Number.isFinite(Number(v(k)))||Number(v(k))<0))return toast('نام ماده را وارد کنید');INV.push([escapeText(v('fn')),escapeText(v('fu')),+v('fq')||0,+v('fm')||0,+v('fp')||0,0,0]);toast('ماده به انبار اضافه شد')}else return;render()});
function nav(){$('#rail').innerHTML='<div class="logo">گ</div>'+NAV.map(n=>`<button data-p="${n[0]}" ${n[0]==page?'aria-current="page"':''}>${moduleIcon(n[0])}${n[1]}</button>`).join('')}
function pageContext(){return {fa,bar,area,tk,STG,orders,TB,lowv,pod,calc,M,CATS,cat,cart,table,disc,pay,FL,SH,st,sel,ed,qr,rtl,amt,of,AV,mg,dish,it,INV,RC,RES,lw,tube,FORM,rc,am,PAL,dl,dn,seg,SL,ONL,acc,ocard,metrics,orderPages,tableRequests,fixtures:data.fixtures,tableIds:data.tableIds,settings:data.settings,cashShift:data.cashShift,preview};}
function render(){$('#main').dataset.module=page;$('#main').innerHTML=V[page](pageContext());nav();}
function refreshPosPanels(){
 if(page!=='pos')return render();
 const search=document.querySelector('[data-pos-search]')?.value||'';
 const holder=document.createElement('div');holder.innerHTML=V.pos(pageContext());
 const fresh=holder.querySelector('.pos-register'),current=document.querySelector('.pos-register');
 if(!fresh||!current)return render();
 const catalog=fresh.querySelector('.pos-catalog-panel'),checkout=fresh.querySelector('.pos-checkout-panel');
 current.querySelector('.pos-catalog-panel')?.replaceWith(catalog);
 current.querySelector('.pos-checkout-panel')?.replaceWith(checkout);
 const input=document.querySelector('[data-pos-search]');
 if(input){input.value=search;const query=search.trim().toLocaleLowerCase('fa-IR');const cards=[...document.querySelectorAll('[data-pos-item]')];cards.forEach(card=>{card.hidden=Boolean(query)&&!String(card.dataset.posName||'').includes(query)});const empty=document.querySelector('[data-pos-no-results]');if(empty)empty.hidden=!query||cards.some(card=>!card.hidden);}
}
function go(p){page=p;location.hash=p;render();scrollTo(0,0)}
function theme(){const d=document.documentElement,dk=d.dataset.theme?d.dataset.theme=='dark':matchMedia('(prefers-color-scheme:dark)').matches;d.dataset.theme=dk?'light':'dark'}
$('#rail').onclick=e=>{const b=e.target.closest('[data-p]');if(!b)return;V[b.dataset.p]?go(b.dataset.p):toast('این بخش هم با همین اجزا ساخته می‌شود')};
$('#main').addEventListener('input',e=>{
 if(!e.target.matches('[data-pos-search]'))return;
 const query=String(e.target.value||'').trim().toLocaleLowerCase('fa-IR');
 const cards=[...document.querySelectorAll('[data-pos-item]')];
 cards.forEach(card=>{
  const name=String(card.dataset.posName||'');
  card.hidden=Boolean(query)&&!name.includes(query);
 });
 const empty=document.querySelector('[data-pos-no-results]');
 if(empty)empty.hidden=!query||cards.some(card=>!card.hidden);
});
$('#main').onclick=e=>{const g=s=>e.target.closest(s);let x;
 if(x=g('[data-adv]')){if(!preview)return;const o=orders.find(v=>v.id==x.dataset.adv);if(!o)return;if(o.s==2)orders=orders.filter(v=>v!=o);else{o.s++;o.m=0}}
 else if(x=g('[data-cat]'))cat=+x.dataset.cat;
 else if(x=g('[data-add]'))cart[x.dataset.add]=(cart[x.dataset.add]||0)+1;
 else if(x=g('[data-q]')){const[i,d]=x.dataset.q.split(':');cart[i]+=+d;if(cart[i]<1)delete cart[i]}
 else if(x=g('[data-tb]'))table=+x.dataset.tb;
 else if(x=g('[data-dc]'))disc=+x.dataset.dc;
 else if(x=g('[data-pay]'))pay=x.dataset.pay;
 else if(x=g('[data-clr]'))cart={};
 else if(x=g('[data-go]')){const k=Object.keys(cart);if(!k.length){toast('سفارش خالی است');return}orders.unshift({id:++oid,t:table?'میز '+fa(table):'بیرون‌بر',m:0,s:0,i:k.map(i=>fa(cart[i])+'× '+M[i][0]).join('، ')});cart={};disc=0;toast('سفارش ثبت شد و به آشپزخانه رفت')}
 else return;if(page==='pos')refreshPosPanels();else render()};
addEventListener('hashchange',()=>{const p=location.hash.slice(1);if(Object.hasOwn(V,p)&&p!=page){page=p;render()}});
if(Object.hasOwn(V,location.hash.slice(1)))page=location.hash.slice(1);
$('#main').addEventListener('pointerdown',e=>{const el=e.target.closest('[data-dr]');if(!ed||!el)return;dg={n:el.dataset.dr,el,r:$('#cv').getBoundingClientRect()};el.setPointerCapture(e.pointerId)});
$('#main').addEventListener('pointermove',e=>{if(!dg)return;const c=(v,m)=>Math.min(m,Math.max(5,Math.round(v/2.5)*2.5)),t=data.fixtures[dg.n]||FL.find(x=>x.n==dg.n);if(!t)return;const hx=dg.el.offsetWidth/dg.r.width*50,hy=dg.el.offsetHeight/dg.r.height*50;t.x=Math.max(hx,Math.min(100-hx,c((e.clientX-dg.r.left)/dg.r.width*100,100)));t.y=Math.max(hy,Math.min(100-hy,c((e.clientY-dg.r.top)/dg.r.height*100,100)));dg.el.style.left=t.x+'%';dg.el.style.top=t.y+'%'});
$('#main').addEventListener('pointerup',()=>{if(dg){if(!data.fixtures[dg.n])sel=Number(dg.n);dg=null;render()}});
$('#main').addEventListener('click',e=>{const g=s=>e.target.closest(s),T=FL.find(t=>t.n==sel);let x;
 if(g('[data-ed]'))ed=!ed;else if(g('[data-addt]')){const n=Math.max(0,...FL.map(t=>t.n))+1;FL.push({n,x:50,y:50,s:1,k:4});sel=n;ed=1}else if(g('[data-delt]')&&FL.length>1){FL.splice(FL.indexOf(T),1);sel=FL[0].n}else if(x=g('[data-seat]'))T.k=Math.max(1,T.k+ +x.dataset.seat);else if(x=g('[data-shape]'))T.s=+x.dataset.shape;else return;render()});
$('#main').addEventListener('click',e=>{const g=s=>e.target.closest(s);let x,o;
 if(g('[data-open]'))acc=!acc;else if(x=g('[data-oacc]')){const[i,m]=x.dataset.oacc.split(':');if(!acc)return toast('پذیرش سفارش آنلاین بسته است');o=ONL.find(v=>v.id==i);o.st=1;toast('پذیرفته شد · آماده در '+fa(m)+' دقیقه')}else if(x=g('[data-orej]'))ONL.splice(ONL.findIndex(v=>v.id==x.dataset.orej),1);else if(x=g('[data-onx]')){o=ONL.find(v=>v.id==x.dataset.onx);if(o.st==3||(o.st==2&&o.tp!='پیک'))ONL.splice(ONL.indexOf(o),1);else o.st++}else return;render()});
if(preview)setInterval(()=>{ONL.forEach(o=>{if(!o.st&&acc&&o.t>0)o.t--});document.querySelectorAll('[data-cd]').forEach(e=>{const o=ONL.find(v=>v.id==e.dataset.cd);if(o){e.textContent=fa(o.t);e.parentElement.style.setProperty('--p',o.t/90*100)}})},1000);

if(typeof window !== 'undefined') window.addEventListener('gil:checkout-complete',event=>{
 const order=event.detail?.order||{};
 if(!preview)showReceipt(order,data.settings,table);
 const items=Array.isArray(order.items)?order.items:[];
 const label=items.map(item=>fa(item.quantity||1)+'× '+(item.product?.name||item.name||'محصول')).join('، ');
 orders.unshift({id:Number(order.id),table_id:Number(order.restaurant_table_id||data.tableIds[table-1]||0),daily_number:Number(order.daily_number),t:order.table?.name||order.table_name||(table?'میز '+fa(table):'بیرون‌بر'),m:0,s:0,i:label||'سفارش جدید'});
 cart={};disc=0;
 if(page==='pos')refreshPosPanels();
});

render();
}
