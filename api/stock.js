// GET /api/stock: every active product with the shop's stock right now, minus included -> {at, p:[[sku, name, quantity, price]]}
const {stock,page}=require('../lib/shop.js');
module.exports=page(async()=>[200,{at:Date.now(),p:(await stock()).map(x=>[x.sku,x.name,x.qty,x.price])}]);
