# Ecommerce Store

**Frontend:** `public/` folder (index.html, style.css, app.js)
**Backend:** `server.js` (Node.js REST API, port 3003)

## Run karne ka tareeqa
1. Is folder mein terminal kholein
2. Likhein: `node server.js`
3. Browser mein kholein: http://localhost:3003

Koi `npm install` nahi chahiye. Sirf Node.js (v18+) hona chahiye — agar `node` command na chale to nodejs.org se install kar lein.
Server band karne ke liye terminal mein Ctrl + C dabain.

## Features
- 15 products, 4 categories, PKR prices, ratings, stock
- Search, category filter, price/rating sort
- Cart: add/remove, quantity, subtotal + delivery (Rs. 5,000+ par free)
- Checkout se order banta hai, stock automatically kam hota hai
- Order confirmation with order ID, recent orders list
- Data `data.json` mein save hota hai (auto-create hota hai)
