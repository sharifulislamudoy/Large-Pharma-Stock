// Browser versions of the three services app.js uses: storage, file download, voice.
// Stock is saved in localStorage first (works offline), then synced with /api/items.
{
const PRE='lp-item:',subs=[];
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{throw{code:'quota_exceeded'}}};
const all=()=>{const docs=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k.startsWith(PRE)){const v=get(k);if(v)docs.push({id:k.slice(PRE.length),data:()=>v})}}return{docs,metadata:{fromCache:false}}};
const tell=()=>subs.forEach(f=>f(all()));
const Q='lp-queue',PIN='lp-pin',REV='lp-rev';
const queue=id=>{const q=get(Q,{});q[id]=1;put(Q,q)};
const db={
  doc:path=>({set:async d=>{const id=path.split('/')[1],k=PRE+id;put(k,LP.stamp(get(k,null),d,Date.now()));queue(id);sync()}}),
  collection:()=>({onSnapshot:f=>{subs.push(f);setTimeout(()=>f(all()),0)}})};
addEventListener('storage',e=>{if(!e.key||e.key.startsWith(PRE))tell()}); // another tab changed the stock

/* ---- sync with the server ---- */
let running=false,again=false,off=false;
const say=t=>{const e=document.getElementById('net');if(e)e.textContent=t};
const wait=()=>Object.keys(get(Q,{})).length;
// take server records in; the merge keeps anything typed here meanwhile
function take(items){let n=0;for(const id in items){const k=PRE+id,o=localStorage.getItem(k),v=JSON.stringify(LP.merge(o?JSON.parse(o):null,items[id]));if(v!==o){localStorage.setItem(k,v);n++}}if(n)tell()}
async function call(path,opt={}){
  const r=await fetch('api/items'+path,{...opt,headers:{'content-type':'application/json','x-pin':encodeURIComponent(get(PIN,''))},signal:AbortSignal.timeout(20000)});
  if(!r.ok)throw{status:r.status};return r.json()}
async function sync(){
  if(running){again=true;return}
  if(off)return;
  if(!get(PIN,'')){say(wait()?'শুধু এই ফোনে সেভ, কোড দিন':'কোড দিন');return}
  running=true;
  try{
    for(let ids;(ids=Object.keys(get(Q,{})).slice(0,100)).length;){
      const items={},sent={};for(const id of ids){sent[id]=localStorage.getItem(PRE+id);if(sent[id])items[id]=JSON.parse(sent[id])}
      const r=await call('',{method:'POST',body:JSON.stringify({items})});
      const q=get(Q,{});for(const id of ids)if(localStorage.getItem(PRE+id)===sent[id])delete q[id];put(Q,q);take(r.items)}
    const r=await call('?since='+Math.max(0,get(REV,0)-50));take(r.items);put(REV,Math.max(get(REV,0),r.rev));say('সব ফোনে সেভ আছে')
  }catch(e){
    if(e.status===401){localStorage.removeItem(PIN);say('কোড ভুল');ask('কোড মেলেনি, আবার দিন।')}
    else if(e.status===404||e.status===503){off=true;say('শুধু এই ফোনে সেভ')}
    else say(wait()?wait()+'টা পাঠানো বাকি, নেট এলে যাবে':'নেট নেই')}
  running=false;if(again){again=false;sync()}}
function ask(m){const d=document.getElementById('dK');document.getElementById('kE').textContent=m||'';if(!d.open)d.showModal()}
setInterval(()=>document.hidden||sync(),10000);
addEventListener('online',()=>sync());document.addEventListener('visibilitychange',()=>document.hidden||sync());
const downloads={save:async({filename,data})=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data]));a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),10000)}};
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
function voice(){let rec=null,on=false,P=()=>{},F=()=>{},S=()=>{};
  return{onPartial:f=>P=f,onFinal:f=>F=f,onState:f=>S=f,active:()=>on,stop:async()=>rec?.stop(),
    start:()=>new Promise((ok,no)=>{rec=new SR();rec.lang='bn-BD';rec.interimResults=true;
      rec.onstart=()=>{on=true;S({state:'listening'});ok()};
      rec.onresult=e=>{const r=e.results[e.results.length-1],text=r[0].transcript;r.isFinal?F({text}):P({text})};
      rec.onerror=e=>no({code:e.error==='not-allowed'?'not_granted':'upstream_error'});
      rec.onend=()=>{on=false;S({state:'idle'})};
      try{rec.start()}catch{no({code:'upstream_error'})}})}}
window.claude={use:async n=>n==='db'?db:n==='downloads'?downloads:n==='dictation'&&SR?voice():null};
navigator.storage?.persist?.().catch(()=>{});
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});

addEventListener('DOMContentLoaded',()=>{
  const $=i=>document.getElementById(i);
  $('net').onclick=()=>ask();
  $('kX').onclick=()=>$('dK').close();
  $('kF').onsubmit=e=>{e.preventDefault();const v=$('kI').value.trim();if(!v)return;put(PIN,v);put(REV,0);off=false;$('kI').value='';$('dK').close();say('মিলিয়ে দেখা হচ্ছে…');sync()};
  if(!get(PIN,''))ask();
  sync();
  $('bkS').onclick=()=>{const o={};for(const d of all().docs)o[d.id]=d.data();
    downloads.save({filename:`stock-backup-${new Date().toLocaleDateString('en-CA')}.json`,data:JSON.stringify({app:'large-pharma-stock',items:o})})};
  $('bkR').onclick=()=>$('bkF').click();
  // restore merges the backup into what is here; nothing present is lost
  $('bkF').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
    try{const b=JSON.parse(await f.text());if(b.app!=='large-pharma-stock'||!b.items)throw 0;let n=0;
      for(const id in b.items){const v=b.items[id];if(!LP.valid(id,v))continue;const k=PRE+id;put(k,LP.merge(get(k,null),v));queue(id);n++}
      sync();
      tell();$('xS').textContent=n+'টা প্রোডাক্ট ব্যাকআপ থেকে এসেছে।'}
    catch{$('xS').textContent='এই ফাইলটা সঠিক ব্যাকআপ না।'}}});
}
