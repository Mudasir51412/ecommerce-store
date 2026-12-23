const $=id=>document.getElementById(id);
const rs=n=>'Rs. '+Number(n).toLocaleString('en-PK');
let products=[];let cart=JSON.parse(localStorage.getItem('shopkartCart')||'[]');

async function loadProducts(){
  const params=new URLSearchParams({search:$('search').value,category:$('category').value,sort:$('sort').value});
  const r=await fetch('/api/products?'+params);const d=await r.json();products=d.products;
  if($('category').options.length===1)$('category').innerHTML=d.categories.map(c=>`<option>${c}</option>`).join('');
  $('products').innerHTML=products.length?products.map(p=>`<article class="card">
    <div class="thumb" style="background:${p.color}">${p.name.split(' ').slice(0,2).map(w=>w[0]).join('')}</div>
    <div class="body"><span class="cat">${p.category}</span><h3>${p.name}</h3><p class="desc">${p.desc}</p>
    <div class="meta">★ ${p.rating} &nbsp;•&nbsp; ${p.stock>0?p.stock+' in stock':'<b style="color:#c62828">Out of stock</b>'}</div>
    <div><span class="price">${rs(p.price)}</span><span class="old">${rs(p.oldPrice)}</span></div>
    <button class="primary" ${p.stock===0?'disabled':''} onclick="addToCart(${p.id})">${p.stock===0?'Out of Stock':'Add to Cart'}</button></div></article>`).join('')
    :'<p>No products match your search.</p>';
}
function saveCart(){localStorage.setItem('shopkartCart',JSON.stringify(cart));renderCart();}
function addToCart(id){const line=cart.find(x=>x.id===id);line?line.qty++:cart.push({id,qty:1});saveCart();toggleCart(true);}
function changeQty(id,delta){const line=cart.find(x=>x.id===id);if(!line)return;line.qty+=delta;if(line.qty<1)cart=cart.filter(x=>x.id!==id);saveCart();}
function removeLine(id){cart=cart.filter(x=>x.id!==id);saveCart();}
async function renderCart(){
  // Refresh product names/prices from API catalogue
  const all=(await (await fetch('/api/products')).json()).products;
  const lines=cart.map(l=>({...l,product:all.find(p=>p.id===l.id)})).filter(l=>l.product);
  $('cartCount').textContent=lines.reduce((a,l)=>a+l.qty,0);
  $('cartItems').innerHTML=lines.length?lines.map(l=>`<div class="cartLine"><div><b>${l.product.name}</b><br><span class="meta">${rs(l.product.price)} each</span>
    <div class="qty"><button onclick="changeQty(${l.id},-1)">−</button> ${l.qty} <button onclick="changeQty(${l.id},1)">+</button>
    <button onclick="removeLine(${l.id})" style="width:auto;border-radius:999px;padding:0 10px">Remove</button></div></div><b>${rs(l.product.price*l.qty)}</b></div>`).join('')
    :'<p>Your cart is empty. Add a product to get started.</p>';
  const subtotal=lines.reduce((a,l)=>a+l.product.price*l.qty,0);const delivery=subtotal===0||subtotal>=5000?0:250;
  $('cartTotals').innerHTML=lines.length?`<div class="totals">Subtotal: <b>${rs(subtotal)}</b><br>Delivery: <b>${delivery===0?'FREE':rs(delivery)}</b><br>Total: <b>${rs(subtotal+delivery)}</b></div>`:'';
}
function toggleCart(forceOpen){
  const open=forceOpen===true?true:!$('cartDrawer').classList.contains('open');
  $('cartDrawer').classList.toggle('open',open);$('overlay').classList.toggle('show',open);
}
async function loadOrders(){
  const d=await (await fetch('/api/orders')).json();
  $('orders').innerHTML=d.orders.length?d.orders.slice(0,8).map(o=>`<div class="order"><b>${o.id}</b> — ${o.name}, ${o.city} • <b>${rs(o.total)}</b> • ${o.status}<br><span class="meta">${o.items.map(i=>i.name+' × '+i.qty).join(', ')} • ${new Date(o.createdAt).toLocaleString()}</span></div>`).join('')
  :'<p class="meta">No orders yet. Place your first order from the cart.</p>';
}
$('checkoutForm').onsubmit=async e=>{
  e.preventDefault();
  if(!cart.length){$('message').innerHTML='<div class="error">Your cart is empty.</div>';return;}
  const payload={...Object.fromEntries(new FormData(e.target)),items:cart};
  const r=await fetch('/api/orders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
  const d=await r.json();
  if(!r.ok){$('message').innerHTML=`<div class="error">${d.error}</div>`;return;}
  $('message').innerHTML=`<div class="success"><b>Order confirmed!</b><br>Order ID: <b>${d.order.id}</b><br>Total: <b>${rs(d.order.total)}</b> (${d.order.payment})<br>Delivery to ${d.order.address}, ${d.order.city}. Thank you for shopping with ShopKart.</div>`;
  cart=[];saveCart();e.target.reset();loadProducts();loadOrders();
};
['search','category','sort'].forEach(id=>$(id).addEventListener('input',loadProducts));
loadProducts();renderCart();loadOrders();
