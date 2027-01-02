// What still has to be entered as a purchase, for the orders of one time range. No I/O here.
// stock: [{sku,name,qty}]  sells: [{sku,name,qty,at,inv,state}]  buys: [{sku,name,qty}]  times: 'YYYY-MM-DDTHH:MM' (Bangladesh time)
function calc({stock,sells,buys,from,to}){
  const S=new Map(stock.map(x=>[x.sku,x])),P=new Map();
  const get=(sku,name)=>{let p=P.get(sku);if(!p)P.set(sku,p={sku,name:(S.get(sku)||{}).name||name,ordered:0,after:0,bought:0});return p};
  const orders=new Set();
  for(const r of sells){ // state: 'count' = to be entered now, 'new' = in the stock but not bought yet, anything else is left out
    if(r.state==='new'||(r.state==='count'&&r.at>to))get(r.sku,r.name).after+=r.qty;
    else if(r.state==='count'&&r.at>=from){get(r.sku,r.name).ordered+=r.qty;orders.add(r.inv)}}
  for(const r of buys)get(r.sku,r.name).bought+=r.qty;
  for(const x of stock)if(x.qty<0)get(x.sku,x.name);
  const rows=[],old=[],extra=[];
  for(const p of P.values()){
    const s=S.get(p.sku);
    // shortage without the newer orders: those goods are not bought yet
    const short=s?Math.max(0,-(s.qty+p.after)):0,left=Math.min(p.ordered,short);
    const o={sku:p.sku,name:p.name,stock:s?s.qty:null,ordered:p.ordered,after:p.after,bought:p.bought,left};
    if(p.ordered)rows.push(o);else if(p.bought)extra.push(o);
    if(short>left)old.push({...o,left:short-left})}
  return{orders:orders.size,rows,old,extra}}
// '01/01/2027 12:31 AM' -> '2027-01-01T00:31'
function when(s){const m=/^(\d\d)\/(\d\d)\/(\d{4})(?: (\d\d):(\d\d) ([AP])M)?$/.exec(String(s).trim());if(!m)throw Error('date: '+s);
  const h=m[4]?(+m[4]%12)+(m[6]==='P'?12:0):0;return`${m[3]}-${m[2]}-${m[1]}T${String(h).padStart(2,'0')}:${m[5]||'00'}`}
// The shop dates a merged invoice at the time of the merge. Give it back the time of the newest order merged into it: that order is
// deleted, but invoice numbers run in order, so the closest smaller number still there tells when it was made.
// sells: [{inv,at,merged:[old numbers]}]; first: time to use when nothing that old was read
function unmerge(sells,first){
  const t=[...new Map(sells.filter(x=>!x.merged).map(x=>[+x.inv,x.at]))].filter(x=>x[0]).sort((a,b)=>a[0]-b[0]);
  return sells.map(x=>{if(!x.merged)return x;const n=Math.max(...x.merged);let at=first;for(const [i,a] of t){if(i>n)break;at=a}return{...x,at:at<x.at?at:x.at}})}
module.exports={calc,when,unmerge};
