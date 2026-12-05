import { request, data, list } from './client.js';
import { element as el, button, panel, pageHeader, empty, badge, number } from './components.js';

export async function posPage(root, context) {
    const { signal, currency, selectProduct, showCheckout, showShift, navigate }=context;
    const [productsResult,categoriesResult,tablesResult,shiftResult]=await Promise.all([
        request('/products?per_page=100&available=1',{signal}),request('/categories?per_page=100',{signal}),
        request('/tables?per_page=100',{signal}),request('/cash-shift',{signal}),
    ]); if(signal.aborted)return;
    const products=list(productsResult).filter(p=>p.stock_quantity == null || Number(p.stock_quantity)>0), categories=list(categoriesResult).filter(c=>c.is_active), tables=list(tablesResult), shift=data(shiftResult);
    const cart=new Map();let category='all',query='';
    const title=pageHeader('صندوق فروش','انتخاب محصولات، ثبت سفارش و دریافت وجه',button(shift?.status==='open'?'مدیریت شیفت باز':'باز کردن شیفت',()=>showShift(shift),'mg-button mg-button--primary'),button('سفارش‌ها',()=>navigate('orders')));
    const shiftState=el('div',{className:'mg-pos-shift'},badge(shift?.status==='open'?'شیفت باز است':'شیفت بسته است',shift?.status==='open'?'success':'warning'),el('span',{text:shift?.status==='open'?`مسئول: ${shift.cashier_name || shift.opener?.name || 'کاربر پنل'}`:'برای ثبت دریافت نقدی، ابتدا شیفت را باز کنید.'}));
    const search=el('input',{attrs:{type:'search',placeholder:'جست‌وجوی محصول','aria-label':'جست‌وجوی محصول'}}),tabs=el('div',{className:'mg-tabs'}),productsGrid=el('div',{className:'mg-pos-products'});
    const catalog=panel('انتخاب محصول',el('div',{className:'mg-pos-filter'},search,tabs),productsGrid);
    const orderLines=el('div',{className:'mg-pos-lines'}),summary=el('div',{className:'mg-pos-summary'});
    const tableSelect=el('select',{attrs:{'aria-label':'انتخاب محل سفارش'}},el('option',{text:'بیرون‌بر',attrs:{value:''}}),...tables.filter(t=>t.is_active).map(t=>el('option',{text:t.name,attrs:{value:t.id}})));
    const cartPanel=panel('سفارش جاری',el('div',{className:'mg-pos-cart-body'},tableSelect,orderLines,summary));
    root.replaceChildren(title,shiftState,el('div',{className:'mg-pos-layout'},catalog,cartPanel));
    search.addEventListener('input',()=>{query=search.value.trim();renderProducts();});
    function renderTabs(){tabs.replaceChildren(...[['all','همه'],...categories.map(c=>[String(c.id),c.name])].map(([id,label])=>button(label,()=>{category=id;renderTabs();renderProducts();},`mg-tab${category===id?' is-active':''}`)));}
    function renderProducts(){const matching=products.filter(p=>(category==='all'||String(p.category_id)===category)&&(!query||p.name.includes(query)));productsGrid.replaceChildren(...(matching.length?matching.map(product=>button('',()=>selectProduct(product, selection=>{const key=`${product.id}:${(selection.options||[]).map(o=>o.id).sort((a,b)=>a-b).join(',')}`;const old=cart.get(key);cart.set(key,{...selection,key,product,quantity:(old?.quantity||0)+(selection.quantity||1)});renderCart();}),'mg-pos-product')):[empty('محصولی پیدا نشد.')]));
        matching.forEach((product,index)=>{const card=productsGrid.children[index];if(card?.tagName==='BUTTON'){const visual=product.image_url?el('img',{className:'mg-pos-art',attrs:{src:product.image_url,alt:'',loading:'lazy'}}):el('span',{className:'mg-pos-art-placeholder',text:'☕','attrs':{'aria-hidden':'true'}});card.append(visual,el('strong',{text:product.name}),el('span',{text:`${number(product.base_price)} ${currency()}`}));}});}
    function renderCart(){const items=[...cart.values()];orderLines.replaceChildren(...(items.length?items.map(item=>el('div',{className:'mg-pos-line'},el('div',{},el('strong',{text:item.product.name}),el('small',{text:(item.options||[]).map(o=>o.name).join('، ')||'بدون افزودنی'})),el('div',{className:'mg-pos-quantity'},button('−',()=>{item.quantity--;if(item.quantity<1)cart.delete(item.key);renderCart();}),el('span',{text:number(item.quantity)}),button('+',()=>{item.quantity=Math.min(100,item.quantity+1);renderCart();})))):[empty('برای شروع، محصولی را انتخاب کنید.')]));
        const subtotal=items.reduce((sum,item)=>sum+item.quantity*(Number(item.product.base_price)+(item.options||[]).reduce((n,o)=>n+Number(o.price||0),0)),0);
        const checkout=button('ادامه و ثبت سفارش',()=>showCheckout({items,tableId:tableSelect.value || null,shift,onSuccess:()=>{cart.clear();renderCart();}}),'mg-button mg-button--primary');checkout.disabled=!items.length;
        summary.replaceChildren(el('div',{},el('span',{text:'جمع اقلام'}),el('strong',{text:`${number(subtotal)} ${currency()}`})),el('small',{text:'مالیات و مبلغ نهایی در مرحله ثبت محاسبه می‌شود.'}),checkout);}
    renderTabs();renderProducts();renderCart();
}
