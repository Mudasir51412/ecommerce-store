const http=require('node:http');const fs=require('node:fs');const path=require('node:path');
const PORT=process.env.PORT||3003;const PUBLIC=path.join(__dirname,'public');const DATA_FILE=path.join(__dirname,'data.json');
function p(id,name,category,price,oldPrice,rating,stock,desc,color){return{id,name,category,price,oldPrice,rating,stock,desc,color};}
const seed={products:[
 p(1,'Wireless Earbuds Pro','Electronics',4999,7999,4.6,25,'Bluetooth 5.3, 30-hour case, clear calls','#0e7490'),
 p(2,'Smart Watch Series 5','Electronics',8999,12999,4.5,18,'AMOLED display, heart-rate & sleep tracking','#1d4ed8'),
 p(3,'Mechanical Keyboard','Electronics',6499,8999,4.8,12,'Hot-swap switches, RGB backlight','#334155'),
 p(4,'USB-C Fast Charger 65W','Electronics',2499,3499,4.7,60,'Charges laptop and phone together','#b45309'),
 p(5,'Cotton Kurta — Navy','Fashion',3499,4999,4.4,30,'Premium cotton, stitched, sizes S–XL','#1e3a8a'),
 p(6,'Running Shoes','Fashion',7499,9999,4.6,20,'Lightweight mesh, cushioned sole','#dc2626'),
 p(7,'Leather Wallet','Fashion',1999,2999,4.5,45,'Genuine leather, RFID-safe pockets','#92400e'),
 p(8,'Denim Jacket','Fashion',5499,7499,4.3,15,'Classic fit washed denim','#2563eb'),
 p(9,'Non-Stick Cookware Set','Home & Living',11999,15999,4.7,10,'10-piece set, induction friendly','#065f46'),
 p(10,'LED Desk Lamp','Home & Living',2999,4299,4.5,35,'3 light modes, USB charging port','#ca8a04'),
 p(11,'Cotton Bedsheet King','Home & Living',3999,5499,4.4,28,'Soft cotton, 2 pillow covers','#7c3aed'),
 p(12,'Air Fryer 5L','Home & Living',14999,19999,4.8,8,'Oil-free cooking, digital touch panel','#0f766e'),
 p(13,'Organic Honey 500g','Grocery',1299,1699,4.9,50,'Pure raw honey, lab tested','#d97706'),
 p(14,'Premium Basmati Rice 5kg','Grocery',2199,2699,4.6,40,'Extra-long grain aged basmati','#15803d'),
 p(15,'Mixed Dry Fruits 500g','Grocery',1799,2299,4.7,33,'Almonds, cashews, raisins & pistachios','#9a3412')
],orders:[]};
function load(){if(!fs.existsSync(DATA_FILE))fs.writeFileSync(DATA_FILE,JSON.stringify(seed,null,2));
 try{return JSON.parse(fs.readFileSync(DATA_FILE,'utf8'));}catch{return structuredClone(seed);}}
function save(d){fs.writeFileSync(DATA_FILE,JSON.stringify(d,null,2));}
function sendJson(res,code,obj){res.writeHead(code,{'Content-Type':'application/json'});res.end(JSON.stringify(obj));}
function body(req){return new Promise((resolve,reject)=>{let s='';req.on('data',c=>{s+=c;if(s.length>1e6)req.destroy();});req.on('end',()=>{try{resolve(s?JSON.parse(s):{});}catch{reject(new Error('Invalid JSON'))}});});}
const types={'.html':'text/html','.css':'text/css','.js':'text/javascript'};

const server=http.createServer(async(req,res)=>{
 const url=new URL(req.url,`http://${req.headers.host}`);
 try{
  if(url.pathname==='/api/products'&&req.method==='GET'){
    let items=[...load().products];
    const q=(url.searchParams.get('search')||'').toLowerCase(), cat=url.searchParams.get('category'), sort=url.searchParams.get('sort');
    if(q)items=items.filter(x=>(x.name+' '+x.category+' '+x.desc).toLowerCase().includes(q));
    if(cat&&cat!=='All')items=items.filter(x=>x.category===cat);
    if(sort==='price-low')items.sort((a,b)=>a.price-b.price);
    if(sort==='price-high')items.sort((a,b)=>b.price-a.price);
    if(sort==='rating')items.sort((a,b)=>b.rating-a.rating);
    return sendJson(res,200,{products:items,categories:['All',...new Set(load().products.map(x=>x.category))]});
  }
  if(url.pathname==='/api/orders'&&req.method==='GET')return sendJson(res,200,{orders:load().orders});
  if(url.pathname==='/api/orders'&&req.method==='POST'){
    const b=await body(req);const{name,phone,address,city,items,payment='Cash on Delivery'}=b;
    if(!name||String(name).trim().length<2)return sendJson(res,400,{error:'Please enter your full name.'});
    if(!phone||String(phone).replace(/\D/g,'').length<10)return sendJson(res,400,{error:'Please enter a valid phone number.'});
    if(!address||String(address).trim().length<8)return sendJson(res,400,{error:'Please enter a complete delivery address.'});
    if(!city)return sendJson(res,400,{error:'Please enter your city.'});
    if(!Array.isArray(items)||!items.length)return sendJson(res,400,{error:'Your cart is empty.'});
    const data=load();const lines=[];let subtotal=0;
    for(const item of items){
      const prod=data.products.find(x=>x.id===Number(item.id));
      const qty=Number(item.qty);
      if(!prod)return sendJson(res,400,{error:'A product in your cart was not found.'});
      if(!Number.isInteger(qty)||qty<1)return sendJson(res,400,{error:`Invalid quantity for ${prod.name}.`});
      if(qty>prod.stock)return sendJson(res,409,{error:`Only ${prod.stock} left in stock for ${prod.name}.`});
      lines.push({id:prod.id,name:prod.name,price:prod.price,qty,lineTotal:prod.price*qty});
      subtotal+=prod.price*qty;
    }
    const delivery=subtotal>=5000?0:250;
    lines.forEach(l=>{data.products.find(x=>x.id===l.id).stock-=l.qty;});
    const order={id:'ORD-'+Math.floor(10000+Math.random()*90000),name:String(name).trim(),phone:String(phone).trim(),address:String(address).trim(),city:String(city).trim(),payment,items:lines,subtotal,delivery,total:subtotal+delivery,status:'Confirmed',createdAt:new Date().toISOString()};
    data.orders.unshift(order);save(data);
    return sendJson(res,201,{message:'Order placed successfully',order});
  }
  if(url.pathname.startsWith('/api/'))return sendJson(res,404,{error:'API route not found'});
  const file=url.pathname==='/'?'index.html':url.pathname.slice(1);const full=path.join(PUBLIC,file);
  if(!full.startsWith(PUBLIC)||!fs.existsSync(full)||fs.statSync(full).isDirectory()){res.writeHead(404);return res.end('Not found');}
  res.writeHead(200,{'Content-Type':types[path.extname(full)]||'application/octet-stream'});
  fs.createReadStream(full).pipe(res);
 }catch(e){sendJson(res,400,{error:e.message});}
});
server.listen(PORT,()=>console.log(`Ecommerce Store running at http://localhost:${PORT}`));
