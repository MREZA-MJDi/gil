export function renderPage(context) {
const {fa,bar,area,tk,STG,orders,TB,lowv,pod,calc,M,CATS,cat,cart,table,disc,pay,FL,SH,st,sel,ed,qr,rtl,amt,of,AV,mg,dish,it,INV,RC,RES,lw,tube,FORM,rc,am,PAL,dl,dn,seg,SL,ONL,acc,ocard,metrics,preview}=context;
const V={};
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

V.menu=()=>bar('منو و محصولات',fa(AV.filter(Boolean).length)+' از '+fa(M.length)+' محصول فعال','<button class="btn pri" data-crud="product:create">محصول جدید</button><button class="btn" data-crud="category:manage">دسته‌بندی‌ها</button>')+`<div class="mg">${M.map((m,i)=>`<div id="gil-menu-product-${i}" tabindex="-1" class="mc k${m[1]} ${AV[i]?'':'off'}"><div class="art">${m[3]?`<img src="${m[3]}" alt="${m[0]}" loading="lazy">`:m[0][0]}</div><div class="bd"><div><b>${m[0]}</b><div class="m">${CATS[m[1]]}</div></div><div class="row"><b style="flex:1">${fa(m[2])}<small class="m"> تومان</small></b><div class="ring" style="--p:${mg(i)};--rc:var(--${mg(i)>=70?'leaf':mg(i)>=55?'amber':'cherry'})"><b>${fa(mg(i))}٪</b></div></div><div class="row"><button class="sw" data-av="${i}" aria-pressed="${AV[i]}" aria-label="موجود"></button><span class="m" style="flex:1">${AV[i]?'موجود':'ناموجود'}</span><button class="btn sm" data-recipe="${i}">رسپی</button></div><div class="crud-tools"><button class="btn sm" data-crud="product:edit:${i}">ویرایش</button><button class="btn sm" data-crud="product:delete:${i}">حذف</button></div></div></div>`).join('')}</div>`;
const oldM=V.menu;V.menu=()=>{const Q=[['ستاره','var(--leaf-s)','var(--leaf)'],['معما','var(--blue-s)','var(--blue)'],['پرمصرف کم‌سود','var(--amber-s)','var(--amber)'],['ضعیف','var(--cherry-s)','var(--cherry)']],pos=['top','top','bottom','bottom'];
const q=`<section class="sec" style="margin:0 0 20px"><h2 class="h">مهندسی منو<small>محبوبیت × حاشیه سود</small></h2><div class="qd">${[1,0,3,2].map(i=>`<div style="background:${Q[i][1]};color:${Q[i][2]};text-align:${i==0||i==3?'right':'left'};align-self:${pos[i]=='top'?'start':'end'}">${Q[i][0]}</div>`).join('')}${M.map((m,i)=>{const x=Math.min(94,Math.max(6,(SL[i]||0)/20*100)),y=Math.min(90,Math.max(10,100-(mg(i)-20)/70*100)),c=x>=50?(y<=50?Q[0][2]:Q[3][2]):(y<=50?Q[1][2]:Q[3][2]);const cc=x>=50?(y<=50?Q[0][2]:Q[2][2]):(y<=50?Q[1][2]:Q[3][2]);return `<a class="menu-quadrant-marker" href="#menu" data-menu-target="${i}" style="left:${x}%;top:${y}%;background:${cc}" title="${esc(m[0])} · ${fa(SL[i])} فروش · ${fa(mg(i))}٪ سود" aria-label="مشاهده ${esc(m[0])}"><span>${esc(m[0][0])}</span>${m[3]?`<img src="${esc(m[3])}" alt="" loading="lazy">`:''}</a>`}).join('')}</div></section>`;return oldM().replace('<div class="mg">',q+'<div class="mg">')};

return V.menu();
}

// Delegated navigation survives dashboard rerenders without duplicate listeners.
document.addEventListener('click',event=>{
 const marker=event.target.closest?.('[data-menu-target]');
 if(!marker)return;
 const card=document.getElementById('gil-menu-product-'+marker.dataset.menuTarget);
 if(!card)return;
 event.preventDefault();
 document.querySelectorAll('.menu-product-target').forEach(el=>el.classList.remove('menu-product-target'));
 card.classList.add('menu-product-target');
 card.focus({preventScroll:true});
 card.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'center'});
 setTimeout(()=>card.classList.remove('menu-product-target'),2200);
});
