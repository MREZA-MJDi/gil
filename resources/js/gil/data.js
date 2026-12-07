export const escapeText = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=(v,max=1e12)=>Math.min(max,Math.max(0,Number.isFinite(Number(v))?Number(v):0));
const integer=(v,max)=>Math.floor(num(v,max));
const list=v=>Array.isArray(v)?v.slice(0,5000):[];
const text=escapeText;
export function readData(raw={}){
 const CATS=list(raw.CATS).map(text);if(!CATS.length)CATS.push('همه');
 const M=list(raw.M).map(v=>[text(v[0]),integer(v[1],Math.min(4,CATS.length-1)),num(v[2])]);
 const INV=list(raw.INV).map(v=>[text(v[0]),text(v[1]),...Array.from({length:5},(_,i)=>num(v[i+2]))]);
 const RC=M.map((_,i)=>list(raw.RC?.[i]).filter(v=>Number.isInteger(v[0])&&v[0]>=0&&v[0]<INV.length).map(v=>[v[0],num(v[1])]));
 const metrics={};const m=raw.metrics||{};
 for(const k of ['sales','average','rating','onlineSales','onlineCount','deliveryTime','taxRate','nextNumber','minimumOrder'])metrics[k]=num(m[k]);
 for(const k of ['channels','weekly','payments','popularity','reservationHours','couriers','deliveryFees'])metrics[k]=list(m[k]).map(v=>num(v));
 for(const [k,n] of Object.entries({channels:3,weekly:7,payments:3,couriers:2,deliveryFees:3}))while(metrics[k].length<n)metrics[k].push(0);
 metrics.waterfall=Array.from({length:6},(_,i)=>Math.max(-1e12,Math.min(1e12,Number(m.waterfall?.[i])||0)));
 metrics.popular=list(m.popular).map(v=>[text(v[0]),num(v[1]),num(v[2],120)]);
 metrics.heatmap=list(m.heatmap).map(row=>list(row).map(v=>num(v,1)));
 const qrImages=Object.create(null);for(const [k,v] of Object.entries(raw.qrImages||{})){if(/^\d+$/.test(k)&&typeof v==='string'&&/^\/(?![\/\\])[^\s<>"'\\]*$/.test(v))qrImages[k]=text(v);}
 const layout=list(raw.layout).map(v=>({x:num(v.x,95),y:num(v.y,92),s:integer(v.s,2),k:Math.max(1,integer(v.k,100))}));
 return {layout,CATS,M,INV,RC,metrics,qrImages,accepting:raw.accepting===true,AV:M.map((_,i)=>raw.AV?.[i]!==false),TB:list(raw.TB).map(v=>[['free','busy','res'].includes(v[0])?v[0]:'free',num(v[1])]),LOW:list(raw.LOW).map(v=>[text(v[0]),text(v[1]),num(v[2],70)]),HRS:list(raw.HRS).map(v=>num(v)),RES:list(raw.RES).map(v=>[text(v[0]),text(v[1]),text(v[2]),integer(v[3],1000),Boolean(v[4])]),orders:list(raw.orders).map(o=>({id:integer(o.id,Number.MAX_SAFE_INTEGER),t:text(o.t),m:num(o.m),s:integer(o.s,2),i:text(o.i),amt:o.amt==null?undefined:num(o.amt)})),ONL:list(raw.ONL).map(o=>({id:integer(o.id,Number.MAX_SAFE_INTEGER),ch:text(o.ch),tp:text(o.tp),a:text(o.a),d:num(o.d,1000),i:text(o.i),amt:num(o.amt),st:integer(o.st,3),t:integer(o.t,86400)}))};
}
