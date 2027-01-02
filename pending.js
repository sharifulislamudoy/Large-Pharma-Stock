// Live list of purchases still to be entered. Reads /api/pending again every few seconds while the page is on screen.
{
const {$,get,put,say,poll}=window.LPLive,fmt=n=>(+n).toLocaleString('bn-BD');
// times are always Bangladesh time, whatever the phone is set to
const bd=ms=>new Date(ms+6*36e5).toISOString().slice(0,16);
const today=bd(Date.now()).slice(0,10),day=864e5;
const saved=get('lp-range',null);
const range=saved&&saved.day===today?saved:{from:bd(Date.now()-day).slice(0,10)+'T12:00',to:today+'T12:00'};
$('a').value=range.from;$('b').value=range.to;
let last=null,prev=null;
function row(x,kind,fresh){const li=document.createElement('li'),d=document.createElement('div'),s=document.createElement('strong'),m=document.createElement('small'),b=document.createElement('b'),u=document.createElement('span');
  s.textContent=x.name;
  m.textContent=(x.ordered?`অর্ডার ${fmt(x.ordered)} · `:'')+(x.after?`পরের অর্ডার ${fmt(x.after)} · `:'')+(x.bought?`এন্ট্রি ${fmt(x.bought)} · `:'')+(x.stock==null?'বন্ধ প্রোডাক্ট, স্টক জানা যায়নি':`স্টক ${fmt(x.stock)}`);
  b.textContent=x.stock==null?'?':fmt(kind==='left'||kind==='old'?x.left:x.bought);u.textContent=kind==='left'||kind==='old'?'বাকি':'এন্ট্রি';b.append(u);
  if(kind==='done')li.className='ok';if(fresh)li.classList.add('new');d.append(s,m);li.append(d,b);return li}
function draw(){if(!last)return;const q=$('q').value.toLowerCase().replace(/[^a-z0-9]/g,''),hit=x=>!q||x.name.toLowerCase().replace(/[^a-z0-9]/g,'').includes(q),by=(p,r)=>p.name.localeCompare(r.name,'en',{numeric:true});
  const left=last.rows.filter(x=>x.left>0).sort(by),unknown=last.rows.filter(x=>x.stock==null),done=last.rows.filter(x=>x.left<=0&&x.bought>0&&x.stock!=null).sort(by);
  const fresh=new Set(prev?done.filter(x=>prev.has(x.sku)).map(x=>x.sku):[]);done.sort((p,r)=>fresh.has(r.sku)-fresh.has(p.sku));
  const fill=(id,l,kind,none)=>{const s=l.filter(hit);$(id).replaceChildren(...s.map(x=>row(x,kind,fresh.has(x.sku))));if(!s.length){const p=document.createElement('p');p.className='none';p.textContent=q&&l.length?'এই নামে কিছু নেই।':none;$(id).append(p)}};
  const boxes=left.reduce((a,x)=>a+x.left,0),need=left.length+done.length;
  $('n').textContent=fmt(left.length);$('nl').textContent=left.length||!last.rows.length?'প্রোডাক্টের এন্ট্রি বাকি':'বাকি নেই, সব এন্ট্রি হয়েছে';
  $('sub').textContent=`মোট ${fmt(boxes)} বক্স · ${fmt(last.orders)}টা অর্ডার · এন্ট্রি হয়েছে ${fmt(done.length)}টা`;
  $('since').hidden=!last.since;
  $('fill').style.width=(need?done.length/need*100:0)+'%';
  fill('left',left.concat(unknown),'left',last.rows.length?'সব এন্ট্রি হয়ে গেছে।':'এই সময়ে কোনো অর্ডার নেই।');fill('done',done,'done','এখনো কিছু নেই।');fill('extra',last.extra.slice().sort(by),'extra','কিছু নেই।');fill('old',last.old.slice().sort((p,r)=>r.left-p.left),'old','কিছু নেই।');
  $('cD').textContent=`(${fmt(done.length)})`;$('cE').textContent=`(${fmt(last.extra.length)})`;$('cO').textContent=`(${fmt(last.old.length)})`}
const live=poll(()=>'api/pending?'+new URLSearchParams({from:range.from,to:range.to}),10000,j=>{prev=last?new Set(last.rows.filter(x=>x.left>0).map(x=>x.sku)):null;last=j;draw()});
$('f').onsubmit=e=>{e.preventDefault();range.from=$('a').value.slice(0,16);range.to=$('b').value.slice(0,16);if(range.from>=range.to){say('শেষের সময় শুরুর পরে হতে হবে।',true);return}
  put('lp-range',{...range,day:today});last=prev=null;$('n').textContent='–';$('sub').textContent='';for(const i of ['left','done','extra','old'])$(i).replaceChildren();live.restart()};
$('q').oninput=draw;
}
