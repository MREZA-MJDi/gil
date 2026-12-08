export const escapeText = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=(v,max=1e12)=>Math.min(max,Math.max(0,Number.isFinite(Number(v))?Number(v):0));
const integer=(v,max)=>Math.floor(num(v,max));
const list=v=>Array.isArray(v)?v.slice(0,5000):[];
const text=escapeText;
export function readData(raw={}){
 const CATS=list(raw.CATS).map(text);if(!CATS.length)CATS.push('همه');
 const M=list(raw.M).map(v=>[
  text(v[0]),integer(v[1],CATS.length-1),num(v[2]),
  typeof v[3]==='string'&&/^https?:\/\//i.test(v[3])?text(v[3]):'',
  v[4]!==false,v[5]===null||v[5]===undefined?null:integer(v[5],Number.MAX_SAFE_INTEGER),
  text(v[6]||'عدد')
 ]);
 const INV=list(raw.INV).map(v=>[text(v[0]),text(v[1]),Number(v[2])||0,...Array.from({length:4},(_,i)=>num(v[i+3])),text(v[7]),num(v[8])||1]);
 const RC=M.map((_,i)=>list(raw.RC?.[i]).filter(v=>Number.isInteger(v[0])&&v[0]>=0&&v[0]<INV.length).map(v=>[v[0],num(v[1])]));
 const metrics={};const m=raw.metrics||{};
 for(const k of ['sales','average','rating','onlineSales','onlineCount','deliveryTime','taxRate','nextNumber','notificationCursor','minimumOrder'])metrics[k]=num(m[k]);
 for(const k of ['channels','weekly','payments','popularity','reservationHours','couriers','deliveryFees'])metrics[k]=list(m[k]).map(v=>num(v));
 for(const [k,n] of Object.entries({channels:3,weekly:7,payments:3,couriers:2,deliveryFees:3}))while(metrics[k].length<n)metrics[k].push(0);
 metrics.snappfoodOrderUrl=String(m.snappfoodOrderUrl??'');metrics.snappfoodCount=num(m.snappfoodCount);
 metrics.waterfall=Array.from({length:6},(_,i)=>Math.max(-1e12,Math.min(1e12,Number(m.waterfall?.[i])||0)));
 metrics.popular=list(m.popular).map(v=>[text(v[0]),num(v[1]),num(v[2],120)]);
 metrics.heatmap=list(m.heatmap).map(row=>list(row).map(v=>num(v,1)));
 const qrImages=Object.create(null);
 for(const [k,v] of Object.entries(raw.qrImages||{})){
  if(/^\d+$/.test(k)&&typeof v==='string'&&/^https:\/\/api\.qrserver\.com\/v1\/create-qr-code\/\?size=300x300&data=[A-Za-z0-9%._~+:-]+$/.test(v))qrImages[k]=text(v);
 }
 const qrUrls=list(raw.qrUrls).map(v=>String(v||'')).filter(v=>/^\/menu\/[A-Za-z0-9]+$/.test(v));
 const layout=list(raw.layout).map(v=>({name:text(v.name),image:typeof v.image==='string'&&/^https?:\/\//i.test(v.image)?text(v.image):'',count:num(v.count),total:num(v.total),x:num(v.x,100),y:num(v.y,100),s:integer(v.s,2),k:Math.max(1,integer(v.k,100))}));
 const rawSettings=raw.settings&&typeof raw.settings==='object'?raw.settings:{};
 const settings={
  name:text(rawSettings.name),phone:text(rawSettings.phone),address:text(rawSettings.address),
  currency_label:text(rawSettings.currency_label||'تومان'),currency_locked:rawSettings.currency_locked===true,
  tax_basis_points:integer(rawSettings.tax_basis_points,10000),service_basis_points:integer(rawSettings.service_basis_points,10000),
  receipt_footer:text(rawSettings.receipt_footer),paper_width:integer(rawSettings.paper_width,80),
  customer_menu_enabled:rawSettings.customer_menu_enabled===true,online_orders_enabled:rawSettings.online_orders_enabled===true,
  brand_logo_url:typeof rawSettings.brand_logo_url==='string'&&/^\/(?![\/\\])[^\s<>"'\\]*$/.test(rawSettings.brand_logo_url)?text(rawSettings.brand_logo_url):'',
  media_assets:rawSettings.media_assets&&typeof rawSettings.media_assets==='object'?rawSettings.media_assets:{},
 };
 const rawShift=raw.cashShift&&typeof raw.cashShift==='object'?raw.cashShift:null;
 const cashShift=rawShift?{
  id:integer(rawShift.id,Number.MAX_SAFE_INTEGER),cashier_name:text(rawShift.cashier_name),
  opening_cash:integer(rawShift.opening_cash,Number.MAX_SAFE_INTEGER),
  cash_in_total:integer(rawShift.cash_in_total,Number.MAX_SAFE_INTEGER),
  cash_out_total:integer(rawShift.cash_out_total,Number.MAX_SAFE_INTEGER),
  expected_cash:integer(rawShift.expected_cash,Number.MAX_SAFE_INTEGER),
  movements:list(rawShift.movements).map(v=>({
   direction:v.direction==='out'?'out':'in',type:text(v.type),amount:integer(v.amount,Number.MAX_SAFE_INTEGER),
   reason:text(v.reason),occurred_at:text(v.occurred_at)
  }))
 }:null;
 return {fixtures:Object.fromEntries(Object.entries({counter:{x:21,y:7},entrance:{x:91,y:93}}).map(([k,v])=>[k,{x:num(raw.fixtures?.[k]?.x??v.x,100),y:num(raw.fixtures?.[k]?.y??v.y,100)}])),layout,qrUrls,settings,cashShift,CATS,categoryIds:list(raw.categoryIds).map(v=>integer(v,Number.MAX_SAFE_INTEGER)),productIds:list(raw.productIds).map(v=>integer(v,Number.MAX_SAFE_INTEGER)),tableIds:list(raw.tableIds).map(v=>integer(v,Number.MAX_SAFE_INTEGER)),ingredientIds:list(raw.ingredientIds).map(v=>integer(v,Number.MAX_SAFE_INTEGER)),reservationIds:list(raw.reservationIds).map(v=>integer(v,Number.MAX_SAFE_INTEGER)),M,INV,RC,metrics,qrImages,accepting:raw.accepting===true,AV:M.map((_,i)=>raw.AV?.[i]!==false),TB:list(raw.TB).map(v=>[['free','busy','res','inactive'].includes(v[0])?v[0]:'free',num(v[1])]),LOW:list(raw.LOW).map(v=>[text(v[0]),text(v[1]),num(v[2],70)]),HRS:list(raw.HRS).map(v=>num(v)),RES:list(raw.RES).map(v=>[text(v[0]),text(v[1]),text(v[2]),integer(v[3],1000),Boolean(v[4]),integer(v[5],Number.MAX_SAFE_INTEGER),text(v[6]),text(v[7]),text(v[8]),integer(v[9],360),text(v[10])]),orders:list(raw.orders).map(o=>({id:integer(o.id,Number.MAX_SAFE_INTEGER),table_id:integer(o.table_id,Number.MAX_SAFE_INTEGER),t:text(o.t),status:['new','confirmed','preparing','ready'].includes(o.status)?o.status:null,created_at:integer(o.created_at,Number.MAX_SAFE_INTEGER),daily_number:integer(o.daily_number,Number.MAX_SAFE_INTEGER),m:num(o.m),s:integer(o.s,2),i:text(o.i),amt:o.amt==null?undefined:num(o.amt)})),ONL:list(raw.ONL).map(o=>({id:integer(o.id,Number.MAX_SAFE_INTEGER),ch:text(o.ch),tp:text(o.tp),a:text(o.a),d:num(o.d,1000),i:text(o.i),amt:num(o.amt),daily_number:integer(o.daily_number,Number.MAX_SAFE_INTEGER),number:text(o.number),status:text(o.status),st:integer(o.st,4),t:integer(o.t,86400)}))};
}
