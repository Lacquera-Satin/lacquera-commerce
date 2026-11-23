# Lacquera API Documentation

## Public Endpoints (No Authentication Required)

### Get All Products
```
GET /api/studio/products
```
**Response:**
```json
{
  "products": [
    {
      "id": "PC001",
      "name": "A6 明信片",
      "category": "商务卡片",
      "subcategory": "明信片",
      "description": "标准A6尺寸(105×148mm)经典国际通用明信片",
      "min_order": 50
    }
  ]
}
```

### Get Product Details with Sizes
```
GET /api/studio/products/{productId}
```
**Example:** `GET /api/studio/products/PC001`

**Response:**
```json
{
  "product": {
    "id": "PC001",
    "name": "A6 明信片",
    "category": "商务卡片",
    "subcategory": "明信片",
    "description": "标准A6尺寸(105×148mm)经典国际通用明信片",
    "min_order": 50
  },
  "sizes": [
    {
      "id": 1,
      "size_mm": "105×148",
      "size_inch": "4.13×5.83",
      "base_price_usd": 34
    }
  ]
}
```

### Get All Papers
```
GET /api/studio/papers
```
**Response:**
```json
{
  "papers": [
    {
      "id": "PA001",
      "name": "白滑影(冰白)",
      "gsm": 350,
      "material_type": "艺术纸",
      "surface_finish": "光滑",
      "price_markup_percent": 0
    },
    {
      "id": "PA002",
      "name": "德国经典麻纱纹",
      "gsm": 350,
      "material_type": "艺术纸",
      "surface_finish": "纹理",
      "price_markup_percent": 0
    }
  ]
}
```

### Get All Finishes
```
GET /api/studio/finishes
```
**Response:**
```json
{
  "finishes": [
    {
      "id": "FIN001",
      "name": "基础印刷",
      "category": "基础",
      "price_markup_percent": 0,
      "production_days": 2
    },
    {
      "id": "FIN002",
      "name": "哑膜",
      "category": "覆膜",
      "price_markup_percent": 20,
      "production_days": 2
    }
  ]
}
```

---

## Admin Endpoints (Requires Authentication)

### Product Management

#### List Products (Admin)
```
GET /api/studio/admin/products
```
**Response includes:** full product details with size counts

#### Create Product
```
POST /api/studio/admin/products
```
**Request Body:**
```json
{
  "id": "PC009",
  "name": "New Product",
  "category": "商务卡片",
  "subcategory": "新分类",
  "description": "Product description",
  "minOrder": 50
}
```

#### Update Product
```
POST /api/studio/admin/products/{productId}
```
**Request Body (all fields optional):**
```json
{
  "name": "Updated Name",
  "category": "新分类",
  "description": "New description",
  "minOrder": 100,
  "active": true
}
```

#### Get Product with Sizes (Admin)
```
GET /api/studio/admin/products/{productId}
```

#### Add Product Size
```
POST /api/studio/admin/products/{productId}/sizes
```
**Request Body:**
```json
{
  "size_mm": "210×297",
  "size_inch": "8.27×11.69",
  "base_price_usd": 50
}
```

### Paper Management

#### List Papers
```
GET /api/studio/admin/papers
```

#### Add Paper
```
POST /api/studio/admin/papers
```
**Request Body:**
```json
{
  "id": "PA013",
  "name": "新纸张",
  "gsm": 350,
  "material_type": "艺术纸",
  "surface_finish": "纹理",
  "price_markup_percent": 5,
  "notes": "Optional notes",
  "suitable_for": "Card products"
}
```

### Finish Management

#### List Finishes
```
GET /api/studio/admin/finishes
```

#### Add Finish
```
POST /api/studio/admin/finishes
```
**Request Body:**
```json
{
  "id": "FIN012",
  "name": "新效果",
  "description": "新的特殊工艺",
  "category": "特殊效果",
  "price_markup_percent": 35,
  "production_days": 3,
  "notes": "Optional notes"
}
```

### Order Management

#### List Orders
```
GET /api/studio/admin/orders?status=pending&before=TIMESTAMP
```
**Query Parameters:**
- `status`: "all", "pending", "confirmed", "production", "completed" (default: "all")
- `before`: Unix timestamp for pagination (default: now)

**Response:**
```json
{
  "orders": [
    {
      "id": "uuid",
      "customer_name": "John Doe",
      "customer_email": "john@example.com",
      "product_id": "PC001",
      "size_mm": "105×148",
      "quantity": 100,
      "paper_id": "PA001",
      "finish_ids": "[\"FIN002\", \"FIN003\"]",
      "total_price_usd": 5140.80,
      "status": "pending",
      "created_at": 1234567890000,
      "updated_at": 1234567890000
    }
  ]
}
```

#### Create Order
```
POST /api/studio/admin/orders
```
**Request Body:**
```json
{
  "product_id": "PC001",
  "size_mm": "105×148",
  "quantity": 100,
  "paper_id": "PA001",
  "finish_ids": ["FIN002", "FIN003"],
  "customer_name": "Company Name",
  "customer_email": "contact@company.com"
}
```

---

## Pricing Calculation

### Client-Side Implementation

The frontend calculates prices dynamically as the customer configures their order:

```javascript
function calculatePrice(basePrice, quantity, paperMarkup, finishMarkups) {
  // Start with base price
  let price = basePrice;
  
  // Apply paper markup (additive percentage)
  price *= (1 + paperMarkup / 100);
  
  // Apply finish markups (multiplicative)
  for (const finishMarkup of finishMarkups) {
    price *= (1 + finishMarkup / 100);
  }
  
  // Apply quantity discount
  let discount = 0;
  if (quantity >= 1000) discount = 0.25;
  else if (quantity >= 501) discount = 0.20;
  else if (quantity >= 101) discount = 0.15;
  else if (quantity >= 50) discount = 0.10;
  
  // Final calculation
  return price * quantity * (1 - discount);
}
```

### Example Price Breakdown

**Product:** A6 Postcard (PC001)
- Base price per unit: $34
- Quantity: 100 units
- Paper: 白滑影 (0% markup)
- Finishes: 哑膜 (+20%), 热烫 (+30%)

**Calculation:**
1. Base: $34
2. Paper markup: $34 × (1 + 0%) = $34
3. Finish multiplier: (1 + 0.20) × (1 + 0.30) = 1.2 × 1.3 = 1.56
4. After finishes: $34 × 1.56 = $53.04
5. Quantity: $53.04 × 100 = $5,304
6. Discount (100 units = 10% off): $5,304 × 0.9 = **$4,773.60**

---

## Error Responses

All errors follow this format:

```json
{
  "error": "Error message describing what went wrong"
}
```

### Common Status Codes

- `200 OK` - Successful request
- `201 Created` - Resource successfully created
- `400 Bad Request` - Invalid request data
- `401 Unauthorized` - Authentication required or failed
- `403 Forbidden` - Permission denied (CSRF or origin mismatch)
- `404 Not Found` - Resource not found
- `405 Method Not Allowed` - HTTP method not supported for this endpoint
- `409 Conflict` - Resource already exists or constraint violation
- `413 Payload Too Large` - Request body too large
- `415 Unsupported Media Type` - Content-Type is not application/json
- `429 Too Many Requests` - Rate limit exceeded
- `503 Service Unavailable` - Database unavailable

---

## Rate Limiting

- **Per IP:** 120 requests per minute
- **Per thread:** 30 messages per minute
- **New sessions:** 20 per hour
- **New order threads:** 10 per 24 hours

---

## Authentication

All admin endpoints require authentication via the existing auth system:
1. User logs in at `/login`
2. Admin session cookie is set (HttpOnly, SameSite=Strict)
3. Admin endpoints check session validity
4. CSRF protection via Origin header validation

---

## Webhook Events (Future)

Reserved for future implementation:
- `order.created` - New order placed
- `order.status_changed` - Order status updated
- `order.ready_to_ship` - Order completed production
- `payment.completed` - Payment processed

---

## Data Formats

### Timestamps
- Unix milliseconds (e.g., 1699450800000)
- Use `Date.now()` in JavaScript to get current timestamp

### Currency
- USD (stored as `base_price_usd`, `total_price_usd`)
- Format: IEEE 754 floating-point (e.g., 34.99)

### Finish IDs (JSON Array)
- Stored as JSON string in database: `"[\"FIN001\", \"FIN002\"]"`
- Parse with `JSON.parse()` in JavaScript

### Category Names
- Chinese: 商务卡片, 营销物料, 标签贴纸
- English slugs: business-cards, marketing, stickers

---

## Testing

### Public API Test
```bash
curl https://lacqueras.com/api/studio/products
```

### Create Order (Admin)
```bash
curl -X POST https://lacqueras.com/api/studio/admin/orders \
  -H "Content-Type: application/json" \
  -d '{
    "product_id": "PC001",
    "size_mm": "105×148",
    "quantity": 100,
    "paper_id": "PA001",
    "finish_ids": ["FIN002"],
    "customer_name": "Test Customer",
    "customer_email": "test@example.com"
  }'
```

**Note:** Admin endpoints require valid session cookie.
