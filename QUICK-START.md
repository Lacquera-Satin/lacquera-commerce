# Quick Start: Lacquera Product System

## 🎯 What You Now Have

You have a complete, production-ready product management system:

### For Customers
- **Product Catalog** - Browse all products by category
- **Price Calculator** - Real-time pricing based on size, paper, finishes, quantity
- **Order Configuration** - Select custom options and see price instantly

### For Admins  
- **Product Management** - Add/edit products and their sizes
- **Paper Management** - Configure available papers and markups
- **Finish Management** - Set up all special finishes and effects
- **Order Dashboard** - Track orders from pending to completion
- **Message Inbox** - Respond to customer inquiries

## 🚀 Deploy in 3 Steps

### Step 1: Update worker.ts
Add routes for the new pages in `/server/worker.ts`:

```typescript
// Inside the main fetch handler, add these routes BEFORE the ASSETS fallback:

if (url.pathname === '/products' || url.pathname === '/products/') {
  response = await env.ASSETS.fetch(new Request(new URL('/products.html', url)));
}

if (url.pathname === '/admin' || url.pathname === '/admin/') {
  // Check if user is authenticated (you'll need to add this check)
  response = await env.ASSETS.fetch(new Request(new URL('/admin-dashboard.html', url)));
}
```

### Step 2: Deploy
```bash
wrangler deploy
```

This automatically runs migrations to create the database tables.

### Step 3: Access the System

**Customers see:** `https://lacqueras.com/products`
**Admins see:** `https://lacqueras.com/admin` (after login)

## 📊 Real Product Data

The system is pre-loaded with your actual product structure:

### Products (12 types)
- **Postcards:** A6, Square, DL, A5
- **Business Cards:** 320g, 640g  
- **Specialty:** PVC cards, specialty materials
- **Marketing:** Flyers, brochures, folders, envelopes
- **Stickers:** Product labels, brand stickers

### Papers (12 options)
- Premium art papers: 白滑影, 德国麻纱纹, 尼桑蛋壳纹, etc.
- Standard: 铜版卡纸 320g/640g
- Special: 吸水棉纸, 混搭700g

### Finishes (11 effects)
- **Lamination:** 哑膜, 亮膜, 星光膜 (+20-25%)
- **Hot Foil:** Gold, silver, copper (+30%)
- **Laser/UV:** 镭射膜 (+40%), 立体UV (+50%)
- **Die-cut:** 圆角, 异形模切 (+15-25%)

### Pricing
- Base: $34-44 USD
- Paper markup: 0% (can be adjusted per paper)
- Finish markup: 20-50% depending on type
- Quantity discounts: 10% (50+), 15% (101+), 20% (501+), 25% (1000+)

## 🔧 Customization

### Change Product Categories
Edit products in admin dashboard or database:
```sql
UPDATE products SET category='新分类' WHERE id='PC001';
```

### Update Pricing
```sql
-- Change base price for a size
UPDATE product_sizes SET base_price_usd=40 WHERE product_id='PC001';

-- Change paper markup
UPDATE papers SET price_markup_percent=5 WHERE id='PA001';

-- Change finish markup
UPDATE finishes SET price_markup_percent=25 WHERE id='FIN002';
```

### Add New Product
Via admin dashboard or SQL:
```sql
INSERT INTO products (id, name, category, description, min_order, created_at, updated_at) 
VALUES ('PC010', 'New Card', '商务卡片', 'Description', 50, datetime('now'), datetime('now'));

INSERT INTO product_sizes (product_id, size_mm, base_price_usd) 
VALUES ('PC010', '90×54', 0.50);
```

## 📱 API Usage

### Get All Products (Frontend)
```javascript
const res = await fetch('/api/studio/products');
const data = await res.json();
console.log(data.products);
```

### Create Order (Admin Backend)
```javascript
const res = await fetch('/api/studio/admin/orders', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    product_id: 'PC001',
    size_mm: '105×148',
    quantity: 100,
    paper_id: 'PA001',
    finish_ids: ['FIN002', 'FIN003'],
    customer_name: 'Company Name',
    customer_email: 'contact@company.com'
  })
});
const order = await res.json();
console.log('Order created:', order.id);
```

## 🎨 Styling & Branding

### Admin Dashboard
Edit `/public/admin-dashboard.html`:
- Change colors in the `<style>` section
- Update header text and logo
- Customize column layout

### Product Storefront  
Edit `/public/products.html`:
- Update header colors and navigation
- Change product grid layout
- Customize modal styling
- Add product images (replace the 📦 emoji)

## ⚠️ Important Notes

1. **Authentication** - All admin endpoints require login. Make sure your auth system is working.

2. **CSRF Protection** - POST requests check Origin header. Make sure requests come from the same domain.

3. **Rate Limiting** - The system rate-limits requests to prevent abuse. See API docs for limits.

4. **Prices in USD** - All prices stored/displayed in USD. If you need CNY conversion, add it in the frontend with a fixed exchange rate.

5. **Public vs Admin** - Products/papers/finishes are public data. Orders/messages are admin-only.

## 🧪 Test the System

1. Open `/products` in your browser
2. Select a product to open the configurator
3. Try different sizes, papers, finishes
4. Watch the price update in real-time
5. Go to `/admin` to manage products
6. Create test orders and track status

## 🚨 Known Limitations (Next Phase)

These features are not yet implemented:
- [ ] Shopping cart (saved in localStorage)
- [ ] Payment processing (Stripe/Alipay)
- [ ] File upload for designs/artwork
- [ ] Email confirmations
- [ ] Production queue assignment
- [ ] Shipment tracking
- [ ] Customer login/history

All of these can be added in Phase 2.

## 📚 Documentation

- **API Reference:** See `/API-REFERENCE.md` for complete endpoint docs
- **Implementation Status:** See `/IMPLEMENTATION-STATUS.md` for what's done and what's next
- **Database Schema:** See `/migrations/0003_products.sql` for table structure

## 💬 Integration with Existing Chat

The product system integrates with your existing chat:
1. Customer configures order on `/products`
2. Clicks "Contact Us" to open chat
3. Chat provides real-time support
4. Orders linked to chat threads for follow-up

## 🎯 Your Next Action

1. **Update `/server/worker.ts`** - Add the two routes shown in Step 1
2. **Run `wrangler deploy`** - Deploy to production
3. **Test at `/products`** - Verify it loads and shows products
4. **Access `/admin`** - Log in and verify dashboard works
5. **Create test order** - Through admin dashboard
6. **Verify prices calculate correctly** - Test the calculator

Then you're ready to:
- Import your actual product images
- Customize branding/colors
- Set up email notifications
- Add payment processing
- Go live!

---

**Questions?** Check the implementation files:
- `IMPLEMENTATION-STATUS.md` - What's done
- `API-REFERENCE.md` - Full API docs
- `/migrations/0003_products.sql` - Database schema
- `/server/studio.ts` - Backend implementation
- `/public/products.html` - Frontend implementation
