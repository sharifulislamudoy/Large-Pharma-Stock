// Read-only access to the shop's admin site: signs in and reads its stock, sales and purchase lists. Nothing is ever written there,
// and no customer details are passed on.
// Env: APP_PIN (same code for every page), SHOP_URL, SHOP_USER, SHOP_PASS
const {createHash,timingSafeEqual}=require('crypto');
const {when,unmerge}=require('../pending-calc.js');
const hash=s=>createHash('sha256').update(String(s)).digest();
const pin=r=>{try{return decodeURIComponent(r.headers['x-pin']||'')}catch{return ''}};
const fail=(code,m)=>Object.assign(Error(m||code),{code});
let jar={},signing=null,blockedUntil=0;const cache=new Map();
async function raw(path,opt={}){
  const r=await fetch(process.env.SHOP_URL.replace(/\/+$/,'')+path,{redirect:'manual',signal:AbortSignal.timeout(20000),...opt,headers:{...opt.headers,cookie:Object.entries(jar).map(([k,v])=>k+'='+v).join('; ')}});
  for(const c of r.headers.getSetCookie()){const p=c.split(';')[0],i=p.indexOf('=');jar[p.slice(0,i)]=p.slice(i+1)}
  return r}
async function signIn(){
  if(Date.now()<blockedUntil)throw fail('login');
  jar={};const page=await (await raw('/devz_cart/login')).text(),t=/name="_token" value="([^"]+)"/.exec(page);
  if(!t)throw fail('site','no login form');
  const r=await raw('/devz_cart/login',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({_token:t[1],username:process.env.SHOP_USER,password:process.env.SHOP_PASS})});
  // a wrong password must not be tried again on every refresh: the site could lock the account
  if(r.status!==302||/login/.test(r.headers.get('location')||'')){blockedUntil=Date.now()+10*60e3;throw fail('login')}}
const once=()=>signing||(signing=signIn().finally(()=>signing=null));
async function json(path){
  if(!Object.keys(jar).length)await once();
  for(let i=0;;i++){const r=await raw(path,{headers:{'x-requested-with':'XMLHttpRequest',accept:'application/json'}});
    if(r.ok)try{return await r.json()}catch{throw fail('site','not JSON')}
    if(i||![302,401,419].includes(r.status))throw fail('site','HTTP '+r.status);
    await once()}}
// every open phone shares one read of the site
function keep(key,ms,load){const c=cache.get(key);if(c&&Date.now()-c.t<ms)return c.p;const p=load();cache.set(key,{t:Date.now(),p});p.catch(()=>{if((cache.get(key)||{}).p===p)cache.delete(key)});if(cache.size>30)cache.delete(cache.keys().next().value);return p}
const num=h=>{const m=/data-orig-value="(-?[\d.]+)"/.exec(h);if(!m)throw fail('site','no quantity');return+m[1]};
const text=h=>String(h).replace(/<[^>]*>/g,'').trim();
const report=async(name,a,b)=>{const j=await json(`/reports/${name}?draw=1&start=0&length=-1&start_date=${a}&end_date=${b}`);if(!Array.isArray(j.data)||j.data.length!==j.recordsFiltered)throw fail('site',name+' incomplete');return j.data};
const stock=()=>keep('stock',8000,async()=>{const j=await json('/products/list?term=');if(!Array.isArray(j)||!j.length)throw fail('site','no products');return j.filter(x=>+x.enable_stock===1).map(x=>({sku:String(x.sub_sku),name:x.name.trim(),qty:+x.qty_available,price:+x.selling_price}))});
const mergedFrom=t=>{const m=/Merged from orders:\s*([\d,\s]+)/.exec((t||{}).additional_notes||'');const n=m&&m[1].split(',').map(Number).filter(Boolean);return n&&n.length?n:null};
// shipping status on the site: only Processing and Shipped are counted; new orders (Pending, On Hold, In Review) are not bought yet
const STATE={8:'count',2:'count',0:'new',14:'new',16:'new',6:'cancelled'};
const sells=(a,b)=>keep('s'+a+b,20000,async()=>unmerge((await report('product-sell-report',a,b)).map(x=>({sku:String(x.sub_sku),name:x.product_name.trim(),qty:num(x.sell_qty),at:when(x.transaction_date),inv:text(x.invoice_no),merged:mergedFrom(x.transaction),state:STATE[(x.transaction||{}).shipping_status]||'done'})),a+'T00:00'));
const buys=(a,b)=>keep('b'+a+b,8000,async()=>(await report('product-purchase-report',a,b)).map(x=>({sku:String(x.sub_sku),name:x.product_name.trim(),qty:num(x.purchase_qty)})));
// runs f for a GET with the right access code; f returns [status, body]
const page=f=>async(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  const e=process.env;
  if(!e.APP_PIN||e.APP_PIN.length<8||!e.SHOP_URL||!e.SHOP_USER||!e.SHOP_PASS)return res.status(503).json({error:'setup'});
  if(req.method!=='GET'){res.setHeader('Allow','GET');return res.status(405).json({error:'method'})}
  if(!timingSafeEqual(hash(pin(req)),hash(e.APP_PIN))){await new Promise(r=>setTimeout(r,600));return res.status(401).json({error:'pin'})}
  try{const [s,b]=await f(req.query);return res.status(s).json(b)}
  catch(x){console.error(x.code||'',x.message);return res.status(x.code==='login'?424:502).json({error:x.code==='login'?'login':'site'})}};
module.exports={stock,sells,buys,page};
