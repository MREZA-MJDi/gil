// Server-owned inbox. Never infer unread counts from business metrics.
export function createInbox({root,preview=false}) {
 const endpoint=root.dataset.notificationInbox;
 let count=null, busy=false, page=1, filter='all', dialog=null, timer=null;
 const fa=n=>Number(n).toLocaleString('fa-IR');
 const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};
 const button=(text,fn)=>{const b=el('button',text,'inbox-button');b.type='button';b.addEventListener('click',fn);return b};
 function sync(){root.querySelectorAll('[data-inbox-count]').forEach(b=>{b.hidden=count===null||count===0;b.textContent=count===null?'':count>99?'۹۹+':fa(count);b.parentElement.setAttribute('aria-label',count===null?'اعلان‌ها؛ تعداد نامشخص':`اعلان‌ها، ${fa(count)} خوانده‌نشده`);});}
 async function request(path='',method='GET'){
  if(preview||!endpoint)throw Error('مرکز اعلان‌ها به سرور متصل نیست.');
  const r=await fetch(endpoint+path,{method,credentials:'same-origin',cache:'no-store',headers:{Accept:'application/json','X-CSRF-TOKEN':document.querySelector('meta[name="csrf-token"]')?.content||''}});
  if(!r.ok)throw Error(r.status===401||r.status===419?'نشست شما منقضی شده است.':'ارتباط با مرکز اعلان‌ها برقرار نشد.');
  const data=await r.json();if(!Number.isSafeInteger(data.unread_count)||data.unread_count<0)throw Error('پاسخ مرکز اعلان‌ها معتبر نیست.');
  count=data.unread_count;sync();return data;
 }
 async function refresh(){if(busy||preview||document.hidden||dialog?.open)return;busy=true;try{await request('/count')}catch{count=null;sync()}finally{busy=false}}
 async function load(action){if(busy)return;busy=true;const body=dialog.querySelector('.inbox-body');body.replaceChildren(el('p','در حال دریافت اعلان‌ها…'));try{
  if(action)await request(action,'POST');
  const data=await request(`?filter=${filter}&page=${page}`);if(!Array.isArray(data.items))throw Error('فهرست اعلان‌ها معتبر نیست.');
  body.replaceChildren();if(!data.items.length)body.append(el('p','اعلانی در این بخش وجود ندارد.','inbox-empty'));
  for(const item of data.items){const row=el('article',null,'inbox-row'+(item.read_at?'':' is-unread'));const title=el('strong',item.title||'اعلان');const detail=el('p',item.body||'');const date=el('small',item.created_at_label||'');row.append(title,detail,date);if(!item.read_at&&typeof item.id==='string'&&/^[a-zA-Z0-9-]+$/.test(item.id))row.append(button('خوانده شد',()=>load('/'+encodeURIComponent(item.id)+'/read')));if(['home','ord','online','floor','box','pos','menu','chart','settings'].includes(item.page)){row.append(button('مشاهده بخش',()=>{dialog.close();location.hash=item.page}));}body.append(row);}
  const nav=el('div',null,'inbox-nav');const prev=button('قبلی',()=>{page--;load()});prev.disabled=page<=1;const next=button('بعدی',()=>{page++;load()});next.disabled=!data.has_more;nav.append(prev,el('span',fa(page)),next);body.append(nav);
 }catch(e){body.replaceChildren(el('p',e.message),button('تلاش مجدد',()=>load()));}finally{busy=false}}
 function open(){if(dialog?.open)return;dialog=el('dialog',null,'gil-inbox');dialog.setAttribute('aria-label','مرکز اعلان‌ها');const head=el('header',null,'inbox-head');head.append(el('h2','مرکز اعلان‌ها'),button('بستن',()=>dialog.close()));const tabs=el('div',null,'inbox-tabs');for(const [key,label] of [['all','همه'],['unread','خوانده‌نشده']]){const b=button(label,()=>{if(busy)return;filter=key;page=1;for(const t of tabs.querySelectorAll('[data-filter]'))t.setAttribute('aria-pressed',String(t.dataset.filter===key));load()});b.dataset.filter=key;b.setAttribute('aria-pressed',String(filter===key));tabs.append(b)}tabs.append(button('خواندن همه',()=>{if(!busy){page=1;load('/read-all')}}));dialog.append(head,tabs,el('section',null,'inbox-body'));dialog.addEventListener('close',()=>{dialog.remove();dialog=null;refresh();root.querySelector('[data-notifications]')?.focus()},{once:true});document.body.append(dialog);dialog.showModal();if(busy){dialog.querySelector('.inbox-body').append(button('دریافت اعلان‌ها',()=>load()))}else load();}
 if(!preview){timer=setInterval(refresh,15000);document.addEventListener('visibilitychange',refresh);window.addEventListener('pagehide',()=>clearInterval(timer),{once:true});refresh();}
 return {open,sync};
}
