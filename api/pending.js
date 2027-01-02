// GET /api/pending?from=2027-01-01T12:00&to=2027-01-02T12:00  (Bangladesh time): what is still to be entered as purchases
const {stock,sells,buys,page}=require('../lib/shop.js');
const {calc}=require('../pending-calc.js');
// The shop's stock was set to zero and counted again at this time. Older orders are not in today's stock, so they are left out;
// what was still owed from them shows up as an older minus.
const STOCK_START='2027-01-01T12:27';
const ok=s=>/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(s)&&!isNaN(Date.parse(s+'Z'));
module.exports=page(async({from,to})=>{
  if(!ok(from)||!ok(to)||from>=to||Date.parse(to+'Z')-Date.parse(from+'Z')>31*864e5)return[400,{error:'range'}];
  const a=from.slice(0,10),b=new Date(Date.now()+30*36e5).toISOString().slice(0,10); // up to tomorrow: later orders matter too
  const [st,se,bu]=await Promise.all([stock(),sells(a,b),buys(a,b)]);
  return[200,{at:Date.now(),since:from<STOCK_START?STOCK_START:null,...calc({stock:st,sells:se.filter(x=>x.at>=STOCK_START),buys:bu,from,to})}]});
