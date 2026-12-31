// Stock count app. Saved data: one document per product, items/<id> =
// {e:[{i,q,t}], u, n?, c?, b?, del?}. e = quantities added; n/c/b = edited or new product; del = hidden.
{
const $=i=>document.getElementById(i);
let base=[],prods=[],byId={},items={},db=null,ready=false,tab='all',shown=60,cur=null,editing=null,preset='',dl=null,undoFn=null,toastT,issues=[],bad={};
const dirty={},busy={},KEY='lp-stock-pending';

/* ---------- search ---------- */
const BD={'০':'0','১':'1','২':'2','৩':'3','৪':'4','৫':'5','৬':'6','৭':'7','৮':'8','৯':'9'};
const digits=s=>String(s).replace(/[০-৯]/g,d=>BD[d]);
const BN={'ক':'k','খ':'k','গ':'g','ঘ':'g','ঙ':'n','ং':'n','চ':'c','ছ':'s','জ':'j','ঝ':'j','ঞ':'n','ট':'t','ঠ':'t','ড':'d','ঢ':'d','ণ':'n','ত':'t','থ':'t','দ':'d','ধ':'d','ন':'n','প':'p','ফ':'f','ব':'b','ভ':'b','ম':'m','য':'j','র':'r','ল':'l','শ':'s','ষ':'s','স':'s','হ':'h','ড়':'r','ঢ়':'r','য়':'y','ৎ':'t','া':'a','ি':'i','ী':'i','ু':'u','ূ':'u','ে':'e','ৈ':'oi','ো':'o','ৌ':'ou','অ':'o','আ':'a','ই':'i','ঈ':'i','উ':'u','ঊ':'u','এ':'e','ঐ':'oi','ও':'o','ঔ':'ou','ঋ':'ri','ৃ':'ri'};
const latin=s=>digits(s).normalize('NFC').replace(/ড়/g,'r').replace(/ঢ়/g,'r').replace(/য়/g,'y').replace(/্য/g,'').replace(/[\u0980-\u09ff]/g,c=>BN[c]||'');
const words=s=>latin(s).toLowerCase().match(/\d+(?:\.\d+)?|[a-z]+/g)||[];
// sound form: spellings that sound alike become the same
const sound=w=>w.replace(/ph/g,'f').replace(/ch|sh/g,m=>m=='ch'?'c':'s').replace(/c(?=[eiy])/g,'s').replace(/ck|c|q/g,'k').replace(/x/g,'ks').replace(/z|g/g,'j').replace(/v/g,'b').replace(/th/g,'t').replace(/(?!^)h/g,'').replace(/w/g,'').replace(/[eiy]+/g,'i').replace(/[ou]+/g,'u').replace(/(.)\1+/g,'$1');
const bones=s=>s[0]+s.slice(1).replace(/[aiu]/g,'');
const lev=(a,b)=>{let p=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){const r=[i];for(let j=1;j<=b.length;j++)r[j]=Math.min(p[j]+1,r[j-1]+1,p[j-1]+(a[i-1]!==b[j-1]));p=r}return p[b.length]};
const like=(a,b)=>1-lev(a,b)/Math.max(a.length,b.length,1);
const FORM=new Set(['tablet','tab','teblet','capsule','capsul','cap','syrup','syp','injection','inj','cream','ointment','suspension','drop','drops','pcs','mg','ml','gm'].concat(['টাবলেট','ট্যাবলেট','ক্যাপসুল','সিরাপ','ইনজেকশন','ক্রিম'].map(w=>latin(w))));
const squash=s=>s.toLowerCase().replace(/[^a-z0-9.]/g,'');
function index(p){p.w=words(p.n);p.s=squash(p.n);p.bs=squash(p.b);
  const t=p.w.filter(w=>/[a-z]/.test(w)&&!FORM.has(w)&&w.length>1).slice(0,5);
  p.k=t.concat(t.slice(1).map((w,i)=>t[i]+w)).map(sound).filter(Boolean).map(s=>[s,bones(s)]);return p}
function search(q,pool){
  const t=words(q);if(!t.length)return pool;const out=[];
  for(const p of pool){let sc=0,ok=true;
    for(const w of t){
      const at=p.w.indexOf(w);
      if(at>=0)sc+=at<2?10:8;
      else if(p.w.some(x=>x.startsWith(w)))sc+=/\d/.test(w)?2:7;
      else if(p.s.includes(w))sc+=3;else if(p.bs.includes(w))sc+=2;else{ok=false;break}}
    if(ok)out.push([sc-p.w.length*.05,p])}
  const j=squash(latin(q));
  if(j.length>3&&t.length>1)for(const p of pool)if(p.s.includes(j)&&!out.some(o=>o[1]===p))out.push([9,p]);
  if(out.length<4){
    const al=t.filter(w=>/[a-z]/.test(w)&&!FORM.has(w)),nu=t.filter(w=>/\d/.test(w)),seen=new Set(out.map(o=>o[1]));
    const qs=al.concat(al.length>1?[al.join('')]:[]).map(sound).filter(Boolean).map(s=>[s,bones(s)]);
    if(qs.length){const f=[];
      for(const p of pool){if(seen.has(p))continue;
        const m=qs.map(a=>{let b=0;for(const k of p.k)b=Math.max(b,.6*like(a[1],k[1])+.4*like(a[0],k[0]));return b});
        const one=m.slice(0,al.length),v=Math.max(one.reduce((a,b)=>a+b,0)/al.length,al.length>1?m[al.length]:0);
        if(v>=.62)f.push([v-3+nu.filter(n=>p.w.includes(n)).length*.15,p])}
      f.sort((a,b)=>b[0]-a[0]);out.push(...f.slice(0,25))}}
  return out.sort((a,b)=>b[0]-a[0]).map(o=>o[1])}
// "napa 500 stock 20" -> search "napa 500", quantity 20
function split(q){const m=digits(q).match(/^(.+?)\s+(?:stock|add|jog|স্টক|যোগ|এড|অ্যাড)\s*(\d{1,6})\s*$/i);return m?[m[1],m[2]]:[q,'']}

/* ---------- data ---------- */
const CATS=['MEDICINE','OTC','SURGICALS','EYE DROPS','HERBAL & UNANI','CONDOMS','Injectables','DIABETES CARE','SOAP & SHAMPOO','Update Campaign'];
// order everywhere: category, then company A-Z (no company last), then product name
const rank=c=>{const i=CATS.indexOf(c);return i<0?99:i};
const order=(a,b)=>rank(a.c)-rank(b.c)||a.c.localeCompare(b.c)||!a.b-!b.b||a.b.localeCompare(b.b)||a.n.localeCompare(b.n,'en',{numeric:true});
// issues.json rows: [product id, type, message, suggested value, value when flagged]. Gone once that value is changed.
const FIELD={brand:'b',cat:'c',dup:'n'};
function check(){bad={};for(const [id,type,msg,to,was] of issues){const p=byId[id];
  if(!p||p[FIELD[type]]!==was)continue;(bad[id]=bad[id]||[]).push({type,msg,to})}
  $('tBad').textContent='সমস্যা '+fmt(Object.keys(bad).length)}
const total=id=>(items[id]?.e||[]).reduce((a,x)=>a+x.q,0);
const now=()=>Date.now(),uid=()=>now().toString(36)+Math.random().toString(36).slice(2,6);
const fmt=n=>n.toLocaleString('en-IN');
const time=t=>new Date(t).toLocaleString('en-GB',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});
function rebuild(){
  prods=[];byId={};
  const put=p=>{prods.push(p);byId[p.id]=p};
  for(const p of base){const o=items[p.id];if(o?.del)continue;put(o&&o.n!=null?index({...p,n:String(o.n),c:String(o.c||''),b:String(o.b||'')}):p)}
  for(const id in items){const o=items[id];if(id[0]==='n'&&!o.del)put(index({id,n:String(o.n||''),c:String(o.c||''),b:String(o.b||''),x:0}))}
  prods.sort(order);check();
  const cos=[...new Set(prods.map(p=>p.b).filter(Boolean))].sort((a,b)=>a.localeCompare(b)),v=$('co').value;
  $('co').replaceChildren(new Option('সব কোম্পানি',''),...cos.map(c=>new Option(c,c)),new Option('কোম্পানি নেই','-'));$('co').value=v;if($('co').selectedIndex<0)$('co').value='';
  const cts=[...new Set(prods.map(p=>p.c).filter(Boolean))].sort((a,b)=>rank(a)-rank(b)),w=$('ct').value;
  $('ct').replaceChildren(new Option('সব ক্যাটাগরি',''),...cts.map(c=>new Option(c,c)));$('ct').value=w;if($('ct').selectedIndex<0)$('ct').value='';
  $('cos').replaceChildren(...cos.map(c=>new Option(c)))}
const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(dirty))}catch{}};
function status(err){$('save').textContent=err||(Object.keys(dirty).length?'সেভ হচ্ছে…':ready?'সব সেভ আছে':'ডেটা লোড হচ্ছে…')}
function commit(id,doc){doc.u=now();items[id]=doc;dirty[id]=doc;keep();status();pump(id)}
async function pump(id){
  if(busy[id]||!db||!dirty[id])return;busy[id]=true;const d=dirty[id];let bad='';
  try{await db.doc('items/'+id).set(d);if(dirty[id]===d)delete dirty[id];keep()}
  catch(e){bad=e?.code==='quota_exceeded'?'জায়গা শেষ, সেভ হয়নি':e?.code==='invalid_argument'?'এই অ্যাকাউন্ট থেকে সেভ করা যাচ্ছে না':'সেভ হয়নি, নেট এলে আবার চেষ্টা হবে'}
  busy[id]=false;status(bad);
  if(dirty[id])setTimeout(()=>pump(id),bad?5000:0)}
const copy=id=>{const d=JSON.parse(JSON.stringify(items[id]||{}));d.e=d.e||[];return d};

/* ---------- list ---------- */
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
function row(p){const li=el('li'),b=el('button','row'),s=el('span'),t=total(p.id);b.dataset.id=p.id;
  s.append(el('strong','',p.n),el('small','',[p.b||'কোম্পানি নেই',p.c,p.x?'Inactive':''].filter(Boolean).join(' · ')));
  if(bad[p.id])s.append(el('em','',bad[p.id].map(x=>x.msg+(x.to?' → '+x.to:'')).join('। ')));
  b.append(s,t?el('b','',fmt(t)):el('i','','যোগ'));li.append(b);return li}
function draw(){
  const [q,n]=split($('q').value);preset=n;$('clr').hidden=!$('q').value;
  const co=$('co').value;let pool=prods;
  if(co)pool=pool.filter(p=>co==='-'?!p.b:p.b===co);
  const ct=$('ct').value;if(ct)pool=pool.filter(p=>p.c===ct);
  if(tab==='in')pool=pool.filter(p=>total(p.id)>0);if(tab==='bad')pool=pool.filter(p=>bad[p.id]);
  const r=search(q,pool);
  const out=[];let g='';
  for(const p of r.slice(0,shown)){const h=(p.c||'ক্যাটাগরি নেই')+' · '+(p.b||'কোম্পানি নেই');if(!q.trim()&&h!==g){g=h;out.push(el('li','grp',h))}out.push(row(p))}
  $('list').replaceChildren(...out);$('more').hidden=r.length<=shown;
  if(base.length)$('note').textContent=r.length?fmt(r.length)+'টা প্রোডাক্ট':q.trim()?'এই নামে কিছু পাওয়া যায়নি। “নতুন প্রোডাক্ট” চেপে যোগ করতে পারেন।':tab==='bad'?'কোনো সমস্যা বাকি নেই।':tab==='in'?'এখনো কোনো স্টক যোগ হয়নি। “সব প্রোডাক্ট” থেকে শুরু করুন।':'এখানে কোনো প্রোডাক্ট নেই।';
  nums()}
function nums(){let a=0,b=0;for(const p of prods){const t=total(p.id);if(t>0){a++;b+=t}}$('n1').textContent=fmt(a);$('n2').textContent=fmt(b);window.LPCarton?.draw()}
function toast(t,u){clearTimeout(toastT);$('tT').textContent=t;undoFn=u||null;$('tU').hidden=!u;$('toast').hidden=false;toastT=setTimeout(()=>$('toast').hidden=true,6000)}

/* ---------- stock window ---------- */
function sheet(){const p=byId[cur];if(!p)return;
  $('sN').textContent=p.n;$('sM').textContent=[p.b||'কোম্পানি নেই',p.c].filter(Boolean).join(' · ');$('sT').textContent=fmt(total(cur));
  $('fix').replaceChildren(...(bad[cur]||[]).map(x=>{const d=el('div');d.append(el('span','',x.msg));if(x.to){const b=el('button','',x.to+' করুন');b.dataset.t=x.type;b.dataset.v=x.to;d.append(b)}return d}));
  $('hist').replaceChildren(...[...(items[cur]?.e||[])].reverse().map(x=>{const li=el('li'),i=el('input'),d=el('button','bad','ডিলিট');
    i.value=x.q;i.inputMode='numeric';i.dataset.e=x.i;i.setAttribute('aria-label','পরিমাণ ঠিক করুন');d.dataset.x=x.i;li.append(el('span','',time(x.t)+(window.LPCarton?.label(x.i)||'')),i,d);return li}));
  $('sA').disabled=!ready;$('sE').textContent=ready?'':'আগের ডেটা লোড হলে যোগ করা যাবে।'}
function open(id,v){cur=id;$('qty').value=v||'';sheet();if(!$('dS').open)$('dS').showModal();$('qty').focus()}
const num=v=>{const s=digits(v).trim();return /^\d{1,7}$/.test(s)?+s:NaN};
function addStock(){const q=num($('qty').value),id=cur;
  if(!ready)return;if(!(q>0)){$('sE').textContent='১ বা তার বেশি সংখ্যা লিখুন।';$('qty').focus();return}
  const d=copy(id),was=total(id),i=uid();d.e.push({i,q,t:now()});commit(id,d);$('dS').close();
  toast(`${byId[id].n}: ${was?fmt(was)+' + '+fmt(q)+' = ':''}${fmt(was+q)}`,()=>{const c=copy(id);c.e=c.e.filter(x=>x.i!==i);commit(id,c)});
  draw();$('q').focus();$('q').select()}

/* ---------- product window ---------- */
$('pC').replaceChildren(...CATS.map(c=>new Option(c,c)));
function form(id){editing=id;const p=byId[id];$('pH').textContent=p?'প্রোডাক্ট এডিট':'নতুন প্রোডাক্ট';
  $('pN').value=p?p.n:tab==='all'?split($('q').value)[0].trim():'';$('pB').value=p?p.b:$('co').value.replace(/^-$/,'');$('pC').value=p&&CATS.includes(p.c)?p.c:'MEDICINE';
  $('pE').textContent='';$('dP').showModal();$('pN').focus()}

/* ---------- export ---------- */
const stock=()=>prods.filter(p=>total(p.id)>0); // prods is already in order
const lib=()=>window.ExcelJS?Promise.resolve():new Promise((ok,no)=>{const s=el('script');s.src='exceljs.min.js';s.onload=ok;s.onerror=no;document.head.append(s)});
async function book(){await lib();const r=stock(),wb=new ExcelJS.Workbook(),ws=wb.addWorksheet('Stock',{views:[{state:'frozen',ySplit:1}],pageSetup:{paperSize:9,fitToPage:true,fitToWidth:1,fitToHeight:0,printTitlesRow:'1:1'}});
  ws.columns=[['SL',6],['Product Name',46],['Category',18],['Company',34],['Stock',10]].map(([header,width])=>({header,width}));
  r.forEach((p,i)=>ws.addRow([i+1,p.n,p.c,p.b,total(p.id)]));
  const z=ws.addRow(['','Total','','',{formula:`SUM(E2:E${r.length+1})`,result:r.reduce((a,p)=>a+total(p.id),0)}]);
  const bd={style:'thin',color:{argb:'FF999999'}};
  ws.eachRow(w=>w.eachCell({includeEmpty:true},c=>{c.font={name:'Arial',size:10};c.border={top:bd,left:bd,bottom:bd,right:bd}}));
  for(const w of [ws.getRow(1),z])w.eachCell({includeEmpty:true},c=>{c.font={name:'Arial',size:10,bold:true};c.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FFE3E9FF'}}});
  // below the stock: every product with a suspected brand/category problem, in stock or not
  const fx=prods.filter(p=>bad[p.id]);
  if(fx.length){ws.addRow([]);const t=ws.addRow(['','Products to check (brand / category problem)']);t.eachCell(c=>c.font={name:'Arial',size:11,bold:true});
    ws.getColumn(6).width=60;ws.getColumn(7).width=30;
    const hd=ws.addRow(['SL','Product Name','Category','Company','Stock','Problem','Suggested']);
    fx.forEach((p,i)=>ws.addRow([i+1,p.n,p.c,p.b,total(p.id),bad[p.id].map(x=>x.msg).join('; '),bad[p.id].map(x=>x.to).filter(Boolean).join('; ')]));
    for(let i=hd.number;i<=ws.rowCount;i++)for(let j=1;j<=7;j++){const c=ws.getRow(i).getCell(j);c.font={name:'Arial',size:10,bold:i===hd.number};c.border={top:bd,left:bd,bottom:bd,right:bd};if(i===hd.number)c.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FFFFE9D6'}}}}
  ws.autoFilter=`A1:E${r.length+1}`;return wb.xlsx.writeBuffer()}
const day=()=>{const d=new Date(),z=n=>String(n).padStart(2,'0');return `${d.getFullYear()}-${z(d.getMonth()+1)}-${z(d.getDate())}`};

/* ---------- events ---------- */
$('q').oninput=()=>{shown=60;draw()};$('clr').onclick=()=>{$('q').value='';shown=60;draw();$('q').focus()};
$('co').onchange=()=>{shown=60;draw()};
$('ct').onchange=()=>{shown=60;draw()};
$('tBad').onclick=()=>setTab('bad');
$('fix').onclick=e=>{const v=e.target.dataset.v;if(!v||!ready)return;const p=byId[cur],d=copy(cur);d.n=p.n;d.c=p.c;d.b=p.b;d[FIELD[e.target.dataset.t]]=v;commit(cur,d);rebuild();sheet();draw()};
const setTab=t=>{tab=t;shown=60;$('tBad').setAttribute('aria-pressed',t==='bad');$('tAll').setAttribute('aria-pressed',t==='all');$('tIn').setAttribute('aria-pressed',t==='in');draw()};
$('tAll').onclick=()=>setTab('all');$('tIn').onclick=()=>setTab('in');
$('more').onclick=()=>{shown+=100;draw()};
$('list').onclick=e=>{const b=e.target.closest('.row');if(b)open(b.dataset.id,preset)};
$('quick').replaceChildren(...[1,5,10,50,100].map(n=>{const b=el('button','','+'+n);b.type='button';b.onclick=()=>{$('qty').value=(num($('qty').value)||0)+n;$('sE').textContent=''};return b}));
$('sF').onsubmit=e=>{e.preventDefault();addStock()};$('sX').onclick=()=>$('dS').close();
$('hist').onclick=e=>{const i=e.target.dataset.x;if(!i||!ready)return;const id=cur,old=copy(id),d=copy(id);d.e=d.e.filter(x=>x.i!==i);commit(id,d);sheet();draw()};
$('hist').onchange=e=>{const i=e.target.dataset.e;if(!i||!ready)return;const q=num(e.target.value);if(!(q>0)){$('sE').textContent='১ বা তার বেশি সংখ্যা লিখুন। বাদ দিতে “ডিলিট” চাপুন।';sheetKeep();return}
  const d=copy(cur);d.e.find(x=>x.i===i).q=q;commit(cur,d);sheet();draw()};
function sheetKeep(){const m=$('sE').textContent;sheet();$('sE').textContent=m}
$('sEd').onclick=()=>{if(!ready)return;$('dS').close();form(cur)};
$('sDel').onclick=()=>{if(!ready)return;const id=cur,n=byId[id].n,d=copy(id);d.del=true;commit(id,d);$('dS').close();rebuild();draw();
  toast(n+' ডিলিট হয়েছে',()=>{const c=copy(id);delete c.del;commit(id,c);rebuild()})};
$('new').onclick=()=>{if(ready)form(null);else toast('ডেটা লোড হওয়া পর্যন্ত অপেক্ষা করুন')};$('pX').onclick=()=>$('dP').close();
$('pF').onsubmit=e=>{e.preventDefault();const n=$('pN').value.trim();if(!n){$('pE').textContent='নাম লিখুন।';return}
  const id=editing||'n'+uid(),d=copy(id);d.n=n;d.b=$('pB').value.trim();d.c=$('pC').value;commit(id,d);$('dP').close();rebuild();draw();if(!editing)open(id,preset);else toast('সেভ হয়েছে')};
$('tU').onclick=()=>{undoFn?.();$('toast').hidden=true;draw()};
$('xl').onclick=()=>{const n=stock().length;$('xM').textContent=n?fmt(n)+'টা প্রোডাক্ট, শুধু যেগুলোর স্টক আছে। নিচে আলাদা করে '+fmt(Object.keys(bad).length)+'টা সমস্যার প্রোডাক্ট থাকবে।':'এখনো কোনো স্টক যোগ হয়নি।';$('xD').disabled=$('xC').disabled=!n;$('xD').hidden=!dl;$('dX').showModal();lib().catch(()=>{})};
$('xX').onclick=()=>$('dX').close();
$('xD').onclick=async()=>{$('xD').disabled=true;$('xS').textContent='Excel তৈরি হচ্ছে…';
  try{const data=await book();await dl.save({filename:`Large Pharma Stock ${day()}.xlsx`,data});$('xS').textContent='Excel তৈরি হয়েছে।'}
  catch(e){$('xS').textContent=e?.code==='declined'?'ডাউনলোড বাতিল হয়েছে।':'এখানে ডাউনলোড হলো না। Chrome-এ খুলে চেষ্টা করুন, অথবা তালিকা কপি করুন।'}
  $('xD').disabled=false};
$('xC').onclick=()=>{const t=[['SL','Product Name','Category','Company','Stock'],...stock().map((p,i)=>[i+1,p.n,p.c,p.b,total(p.id)])].map(r=>r.join('\t')).join('\n');
  navigator.clipboard.writeText(t).then(()=>$('xS').textContent='কপি হয়েছে। Excel বা Google Sheets-এ paste করুন।',()=>$('xS').textContent='কপি করা গেল না।')};

/* ---------- start ---------- */
const hot=window.claude?.hot;
function restore(d){d=d||{};if(d.q)$('q').value=d.q;if(d.tab&&d.tab!=='all')setTab(d.tab);if(base.length)draw();if(d.cur&&byId[d.cur])open(d.cur,d.qty)}
async function start(){
  try{const r=await fetch('products.json');if(!r.ok)throw 0;base=(await r.json()).map(([id,n,c,b,x])=>index({id,n,c,b,x}));
    issues=await fetch('issues.json').then(r=>r.json()).catch(()=>[])}
  catch{$('note').textContent='প্রোডাক্টের তালিকা আসেনি। নেট দেখে পেজটা আবার খুলুন।';return}
  rebuild();draw();
  hot?.snapshot?.(()=>({q:$('q').value,tab,cur:$('dS').open?cur:null,qty:$('qty').value}));
  if(hot?.ready)hot.ready(restore);else restore(hot?.data);
  const use=n=>window.claude?.use?window.claude.use(n).catch(()=>null):Promise.resolve(null);
  use('downloads').then(d=>dl=d);use('dictation').then(voice);
  db=await use('db');
  if(!db){status('এই ব্রাউজারে সেভ করা যাচ্ছে না।');return}
  const slow=setTimeout(()=>status('নেট ধীর, আগের ডেটা এখনো আসেনি'),10000);
  db.collection('items').onSnapshot(s=>{
    const live=!s.metadata.fromCache;
    if(live||!ready){const next={};for(const d of s.docs)next[d.id]=d.data();Object.assign(next,dirty);items=next}
    if(live&&!ready){clearTimeout(slow);ready=true;
      let p={};try{p=JSON.parse(localStorage.getItem(KEY))||{}}catch{}
      for(const id in p)if(!dirty[id]&&(p[id].u||0)>(items[id]?.u||0)){items[id]=dirty[id]=p[id];pump(id)}}
    status();rebuild();draw();
    if($('dS').open&&!$('hist').contains(document.activeElement)){if(byId[cur])sheet();else $('dS').close()}
  },()=>{clearTimeout(slow);ready=false;status('ডেটার সংযোগ কেটে গেছে। পেজটা আবার খুলুন।')})}
function voice(d){if(!d)return;const m=$('mic');m.hidden=false;let said='';
  const put=t=>{$('q').value=t.trim().replace(/[.,।?!]+$/,'');shown=60;draw()};
  d.onPartial(({text})=>{if(text)put(said+text)});
  d.onFinal(({text})=>{said+=text;put(said);d.stop()});
  d.onState(({state,reason})=>{const on=state!=='idle';m.classList.toggle('on',on);m.textContent=on?'থামুন':'বলুন';if(reason==='unavailable')m.hidden=true});
  m.onclick=()=>{if(d.active()){d.stop();return}said='';d.start({language:'en'}).catch(e=>{if(e.code==='not_granted')toast('মাইকের অনুমতি নেই। কিবোর্ডের মাইক ব্যবহার করতে পারেন।')})}}
window.LPApp={items:()=>items,prods:()=>prods,ready:()=>ready,commit,copy,draw,el,fmt,uid}; // used by carton.js
start();
}
