// Live stock page: shows the shop's own stock exactly as it is, minus included. Nothing is stored or changed here.
{
const {$,get,put,clock,poll}=window.LPLive,{index,search}=window.LPSearch,fmt=n=>(+n).toLocaleString('en-IN',{maximumFractionDigits:2});
let cat={c:[],b:[],p:{}},prods=[],old=null,shown=60,tab='all';
const moved=new Map(); // sku -> {d: change since this page was opened, t: when it last changed}
const v=get('lp-view',{});if(v.sort)$('so').value=v.sort;if(['in','minus','all'].includes(v.tab))tab=v.tab;
const byName=(a,b)=>a.n.localeCompare(b.n,'en',{numeric:true}),last=x=>x||'\uffff';
const SORT={name:byName,low:(a,b)=>a.q-b.q||byName(a,b),high:(a,b)=>b.q-a.q||byName(a,b),new:(a,b)=>(moved.get(b.id)?.t||0)-(moved.get(a.id)?.t||0)||byName(a,b),
  co:(a,b)=>last(a.b).localeCompare(last(b.b))||byName(a,b),ct:(a,b)=>last(a.c).localeCompare(last(b.c))||last(a.b).localeCompare(last(b.b))||byName(a,b)};
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
function row(p){const li=el('li',p.q<0?'minus':p.q?'':'zero'),d=el('div'),m=moved.get(p.id),b=el('b','',fmt(p.q));
  d.append(el('strong','',p.n),el('small','',[p.b||'কোম্পানি জানা নেই',p.c,'৳'+fmt(p.r)].filter(Boolean).join(' · ')));
  if(m){d.append(el('br'),el('em',m.d<0?'dn':'',`${m.d>0?'+':''}${fmt(m.d)} · ${clock(m.t)}`));if(Date.now()-m.t<3000)li.classList.add('new')}
  b.append(el('span','','বক্স'));li.append(d,b);return li}
function options(id,all,vals){const s=$(id),was=s.value;s.replaceChildren(new Option(all,''),...vals.map(x=>new Option(x,x)));s.value=was;if(s.selectedIndex<0)s.value=''}
function draw(){if(!old)return;
  const n={in:0,minus:0,all:prods.length};let boxes=0;for(const p of prods){if(p.q>0)n.in++;if(p.q<0)n.minus++}
  $('nI').textContent=fmt(n.in);$('nM').textContent=fmt(n.minus);$('nA').textContent=fmt(n.all);
  for(const b of $('tabs').children)b.setAttribute('aria-pressed',b.dataset.t===tab);
  const ct=$('ct').value,co=$('co').value,q=$('q').value;
  let r=prods.filter(p=>(tab==='all'||(tab==='in'?p.q>0:p.q<0))&&(!ct||p.c===ct)&&(!co||p.b===co));
  r=q.trim()?search(q,r):r.sort(SORT[$('so').value]||byName);for(const p of r)boxes+=p.q;
  $('list').replaceChildren(...r.slice(0,shown).map(row));$('more').hidden=r.length<=shown;
  $('note').textContent=r.length?`${fmt(r.length)}টা প্রোডাক্ট, মোট ${fmt(boxes)} বক্স`:'এখানে কিছু নেই।'}
function take(j){const now=Date.now(),next=new Map();
  prods=j.p.map(([id,n,q,r])=>{const k=cat.p[id],p=index({id,n,q,r,c:k?cat.c[k[0]]:'',b:k?cat.b[k[1]]:''});next.set(id,q);
    if(old&&old.has(id)&&old.get(id)!==q)moved.set(id,{d:(moved.get(id)?.d||0)+q-old.get(id),t:now});return p});
  for(const [id,m] of moved)if(!m.d)moved.delete(id);
  if(!old){options('ct','সব ক্যাটাগরি',[...new Set(prods.map(p=>p.c).filter(Boolean))].sort());options('co','সব কোম্পানি',[...new Set(prods.map(p=>p.b).filter(Boolean))].sort((a,b)=>a.localeCompare(b)))}
  old=next;draw()}
const again=()=>{shown=60;draw()};
$('q').oninput=again;$('ct').onchange=$('co').onchange=again;$('so').onchange=()=>{put('lp-view',{sort:$('so').value,tab});again()};
$('tabs').onclick=e=>{const b=e.target.closest('button');if(!b)return;tab=b.dataset.t;put('lp-view',{sort:$('so').value,tab});again()};
$('more').onclick=()=>{shown+=100;draw()};
fetch('shop-catalog.json').then(r=>r.json()).then(j=>cat=j).catch(()=>{}).finally(()=>poll(()=>'api/stock',10000,take));
}
