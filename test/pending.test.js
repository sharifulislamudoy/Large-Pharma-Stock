const test=require('node:test'),eq=require('node:assert').deepStrictEqual;const {calc,when,unmerge}=require('../pending-calc.js');
const R={from:'2027-01-01T12:00',to:'2027-01-02T12:00'};
const s=(sku,qty,at,o)=>({sku,name:sku,qty,at,inv:'i'+at,state:'count',...o}),k=(sku,qty)=>({sku,name:sku,qty}),run=x=>calc({stock:[],sells:[],buys:[],...R,...x}),left=(r,sku)=>(r.rows.find(x=>x.sku===sku)||{}).left;
const IN='2027-01-01T20:00',AFTER='2027-01-02T13:00',BEFORE='2027-01-01T11:59';
test('nothing entered: all ordered boxes are left',()=>eq(left(run({stock:[k('a',-5)],sells:[s('a',5,IN)]}),'a'),5));
test('fully entered',()=>eq(left(run({stock:[k('a',0)],sells:[s('a',8,IN)],buys:[k('a',8)]}),'a'),0));
test('part from stock, part entered',()=>eq(left(run({stock:[k('a',-1)],sells:[s('a',6,IN)],buys:[k('a',3)]}),'a'),1));
test('orders after the range do not count as missing',()=>{const r=run({stock:[k('a',-4)],sells:[s('a',3,IN),s('a',4,AFTER)],buys:[k('a',3)]});eq(left(r,'a'),0);eq(r.old,[])});
test('older minus is shown apart',()=>{const r=run({stock:[k('a',-12)],sells:[s('a',2,IN)]});eq(left(r,'a'),2);eq(r.old[0].left,10)});
test('older minus without an order in the range',()=>{const r=run({stock:[k('a',-7)]});eq(r.rows,[]);eq(r.old[0].left,7)});
test('cancelled and earlier orders are ignored',()=>{const r=run({stock:[k('a',0)],sells:[s('a',2,IN,{state:'cancelled'}),s('a',1,BEFORE)]});eq(r.rows,[]);eq(r.orders,0)});
test('entered without an order',()=>eq(run({stock:[k('b',4)],buys:[k('b',4)]}).extra.map(x=>[x.sku,x.bought]),[['b',4]]));
test('edges of the range belong to it',()=>eq(run({stock:[k('a',-2)],sells:[s('a',1,R.from),s('a',1,R.to)]}).rows[0].ordered,2));
test('12-hour clock',()=>eq(['01/01/2027 12:31 AM','01/01/2027 12:26 PM','31/12/2026 11:56 PM','15/12/2026'].map(when),['2027-01-01T00:31','2027-01-01T12:26','2026-12-31T23:56','2026-12-15T00:00']));
test('a merged invoice counts at the time of its newest old order',()=>{
  const x=unmerge([{inv:'10',at:'2027-01-01T10:00'},{inv:'12',at:'2027-01-01T12:00'},{inv:'20',at:'2027-01-02T09:00'},{inv:'30',at:'2027-01-02T13:00',merged:[9,13]},{inv:'31',at:'2027-01-02T13:01',merged:[3,4]}],'2027-01-01T00:00');
  eq(x.slice(3).map(y=>y.at),['2027-01-01T12:00','2027-01-01T00:00']);eq(x[2].at,'2027-01-02T09:00')});
test('delivered orders are not counted; what they still lack is an older minus',()=>{const r=run({stock:[k('a',-3)],sells:[s('a',1,IN,{state:'done'}),s('a',2,IN)]});eq([r.rows[0].ordered,left(r,'a'),r.old[0].left,r.orders],[2,2,1,1])});
test('a new order still pending is not asked for yet',()=>{const r=run({stock:[k('a',-5)],sells:[s('a',2,IN),s('a',3,IN,{state:'new'})]});eq([left(r,'a'),r.rows[0].after,r.old],[2,3,[]])});
