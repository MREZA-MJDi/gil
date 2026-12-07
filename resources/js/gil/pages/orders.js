export function renderPage(context) {
const {fa,bar,area,tk,STG,orders,TB,lowv,pod,calc,M,CATS,cat,cart,table,disc,pay,FL,SH,st,sel,ed,qr,rtl,amt,of,AV,mg,dish,it,INV,RC,RES,lw,tube,FORM,rc,am,PAL,dl,dn,seg,SL,ONL,acc,ocard,metrics,preview}=context;
const V={};
V.ord=()=>{const f=orders.filter(o=>!of||o.s==of-1);return bar('سفارش‌ها','نوار رنگی هر سفارش مرحله فعلی آن است',seg(['همه','جدید','آشپزخانه','آماده'],'of',of))+f.map(o=>`<article class="oc" style="--c:${STG[o.s][1]}"><div class="oid">#${fa(o.id)}</div><div><b>${o.t}</b><div class="m">${o.i}</div><div class="stp">${STG.map((x,i)=>`<i class="${i<=o.s?'on':''}"></i>`).join('')}<span class="m">${STG[o.s][0]} · ${fa(o.m)} دقیقه</span></div></div><div class="oam">${fa(amt(o))}<small>تومان</small></div><div class="oac"><button class="btn sm" data-pr="چاپ برگه آشپزخانه #${fa(o.id)}">چاپ</button><button class="btn pri sm" data-adv="${o.id}">${STG[o.s][2]}</button></div></article>`).join('')||'<div class="m">سفارشی نیست</div>'};

return V.ord();
}
