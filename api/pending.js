// GET /api/pending?from=2027-01-01T12:00&to=2027-01-02T12:00  (Bangladesh time): what is still to be entered as purchases
const {stock,sells,buys,page}=require('../lib/shop.js');
const {calc}=require('../pending-calc.js');
const ok=s=>/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(s)&&!isNaN(Date.parse(s+'Z'));
module.exports=page(async({from,to})=>{
  if(!ok(from)||!ok(to)||from>=to||Date.parse(to+'Z')-Date.parse(from+'Z')>31*864e5)return[400,{error:'range'}];
  const a=from.slice(0,10),b=new Date(Date.now()+30*36e5).toISOString().slice(0,10); // up to tomorrow: later orders matter too
  const [st,se,bu]=await Promise.all([stock(),sells(a,b),buys(a,b)]);
  return[200,{at:Date.now(),...calc({stock:st,sells:se,buys:bu,from,to})}]});
