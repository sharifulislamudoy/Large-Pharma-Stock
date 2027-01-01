// What still has to be entered as a purchase, for the orders of one time range. No I/O here.
// stock: [{sku,name,qty}]  sells: [{sku,name,qty,at,cancelled,inv}]  buys: [{sku,name,qty}]  times: 'YYYY-MM-DDTHH:MM' (Bangladesh time)
function calc({stock,sells,buys,from,to}){
  const S=new Map(stock.map(x=>[x.sku,x])),P=new Map();
  const get=(sku,name)=>{let p=P.get(sku);if(!p)P.set(sku,p={sku,name:(S.get(sku)||{}).name||name,ordered:0,after:0,bought:0});return p};
  const orders=new Set();
  for(const r of sells){if(r.cancelled||r.at<from)continue;const p=get(r.sku,r.name);if(r.at>to)p.after+=r.qty;else{p.ordered+=r.qty;orders.add(r.inv)}}
  for(const r of buys)get(r.sku,r.name).bought+=r.qty;
  for(const x of stock)if(x.qty<0)get(x.sku,x.name);
  const rows=[],old=[],extra=[];
  for(const p of P.values()){
    const s=S.get(p.sku);
    // shortage without the orders that came after the range: those goods are not bought yet
    const short=s?Math.max(0,-(s.qty+p.after)):0,left=Math.min(p.ordered,short);
    const o={sku:p.sku,name:p.name,stock:s?s.qty:null,ordered:p.ordered,bought:p.bought,left};
    if(p.ordered)rows.push(o);else if(p.bought)extra.push(o);
    if(short>left)old.push({...o,left:short-left})}
  return{orders:orders.size,rows,old,extra}}
// '01/01/2027 12:31 AM' -> '2027-01-01T00:31'
function when(s){const m=/^(\d\d)\/(\d\d)\/(\d{4})(?: (\d\d):(\d\d) ([AP])M)?$/.exec(String(s).trim());if(!m)throw Error('date: '+s);
  const h=m[4]?(+m[4]%12)+(m[6]==='P'?12:0):0;return`${m[3]}-${m[2]}-${m[1]}T${String(h).padStart(2,'0')}:${m[5]||'00'}`}
module.exports={calc,when};
