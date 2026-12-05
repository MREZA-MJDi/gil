import './operations.css';
import { request, data } from './client.js';
import { overview } from './overview.js';
import { mountOperations } from './operations.js';
import { element as el } from './components.js';

const pages=[['overview','📊','داشبورد'],['pos','🧾','صندوق'],['tables','🪑','میزها'],['orders','👨‍🍳','سفارش‌ها'],['reservations','📅','رزرو']];

export async function mountManagement(host) {
    let active='overview', dispose=()=>{}, controller=new AbortController();
    const app=el('div',{className:'mg-shell',attrs:{dir:'rtl'}}),nav=el('nav',{className:'mg-rail',attrs:{'aria-label':'بخش‌های پنل'}}),main=el('main',{className:'mg-workspace'});
    const brand=el('b',{text:'پنل'});nav.append(brand);app.append(nav,main);host.replaceChildren(app);
    try {const settings=data(await request('/settings'));if(settings?.name)brand.textContent=settings.name;}catch{/* Page requests report connection errors. */}
    function renderNav(){nav.querySelectorAll('button').forEach(x=>x.remove());for(const [id,icon,label] of pages){const btn=el('button',{className:`mg-rail-item${active===id?' is-active':''}`,attrs:{type:'button','aria-current':active===id?'page':null}},el('span',{text:icon,attrs:{'aria-hidden':'true'}}),el('small',{text:label}));btn.onclick=()=>navigate(id);nav.append(btn);}}
    function navigate(id){if(!pages.some(([key])=>key===id))return;active=id;dispose();controller.abort();controller=new AbortController();renderNav();if(id==='overview'){main.textContent='در حال دریافت اطلاعات…';overview(main,navigate,controller.signal).catch(e=>{if(e.name!=='AbortError')main.textContent=e.message;});dispose=()=>{};}else dispose=mountOperations(main,id,navigate);}
    navigate(active);return ()=>{dispose();controller.abort();host.replaceChildren();};
}
