# 🚀 DEPLOY NOW - 立即部署

## ⏱️ 5分钟快速部署指南

### 第1步：编辑 worker.ts (2分钟)

打开 `/server/worker.ts`，在第15行 `if (url.pathname.startsWith('/api/'))` 之前插入：

```typescript
// Add these 8 lines BEFORE the /api/ check
if (url.pathname === '/products' || url.pathname === '/products/') {
  response = await env.ASSETS.fetch(new Request(new URL('/products.html', url)));
} else if (url.pathname === '/admin' || url.pathname === '/admin/') {
  if (!user) return Response.redirect(new URL('/login', url), 302);
  response = await env.ASSETS.fetch(new Request(new URL('/admin-dashboard.html', url)));
} else if (url.pathname.startsWith('/api/')) {
```

**记住:** 保留现有的 `/api/` 检查，只是在它之前添加新代码。

### 第2步：部署 (1分钟)

```bash
cd /Users/m4/Desktop/Lacquera-website-v40
wrangler deploy
```

### 第3步：验证 (2分钟)

访问这两个 URL 验证：

1. **产品页**: `https://lacqueras.com/products`
   - ✅ 应显示 12 个产品的网格
   - ✅ 应能点击产品打开配置器
   - ✅ 应显示实时价格计算

2. **管理后台**: `https://lacqueras.com/admin`
   - ✅ 应重定向到登录页（如未登录）
   - ✅ 登录后显示仪表板

---

## ✅ 部署检查清单

- [ ] 编辑 worker.ts（添加两个路由）
- [ ] 运行 `wrangler deploy`
- [ ] 访问 `/products` 验证加载
- [ ] 点击产品，选择尺寸/纸张/工艺
- [ ] 验证价格实时计算
- [ ] 访问 `/admin`，验证登录重定向
- [ ] 登录后，查看仪表板

---

## 🎯 部署后立即可用的功能

✅ **客户可以:**
- 浏览 12 种产品
- 按分类过滤（商务卡片、营销物料、标签贴纸）
- 配置自定义订单（尺寸、纸张、工艺）
- 看到实时价格
- 接触客服聊天

✅ **管理员可以:**
- 查看仪表板 KPI
- 管理产品和尺寸
- 管理纸张和工艺
- 创建和跟踪订单
- 查看客户消息

---

## 📊 已包含的数据

### 产品 (12)
- A6、Square、DL、A5 明信片
- 320g、640g 商务卡
- PVC 会员卡、刮刮卡
- 传单、折页、画册、信封
- 标签、贴纸

### 纸张 (12)
- 8 种高级纹理纸
- 2 种铜版卡纸
- 2 种特殊纸

### 工艺 (11)
- 覆膜（哑膜、亮膜、星光膜）
- 烫印（热烫、镭射）
- 立体（UV、冷烫）
- 模切（圆角、异形）

### 定价
- 基础: $34-44 USD
- 纸张加价: 0%
- 工艺加价: +20% 到 +50%
- 数量折扣: 10%-25%

---

## ⚠️ 部署注意事项

1. **认证** - 管理员路由已保护，需有效的 session cookie
2. **CORS** - 所有 POST 请求检查 Origin，确保来自同域
3. **速率限制** - 每分钟限制 120 个请求（防止滥用）
4. **数据库** - 迁移自动运行，创建所有表

---

## 🔧 如果出现问题

### 问题：404 错误访问 /products
**解决:** 确认 worker.ts 中的路由已正确添加

### 问题：管理后台无法登录
**解决:** 验证认证系统正常工作（已存在的系统）

### 问题：产品价格不计算
**解决:** 打开浏览器控制台，检查是否有 JavaScript 错误

### 问题：订单创建失败
**解决:** 验证 admin 认证，检查所有必填字段

---

## 📞 支持文档

有问题？查看：

| 文档 | 内容 |
|------|------|
| `QUICK-START.md` | 详细设置指南 |
| `API-REFERENCE.md` | 所有 API 端点 |
| `IMPLEMENTATION-STATUS.md` | 技术细节 |

---

## 🎉 完成！

部署完成后，您的 Lacquera 网站将具有：

✅ 专业的产品展示系统
✅ 完整的管理后台
✅ 实时价格计算
✅ 订单管理工作流
✅ 安全的认证和授权

**生产就绪。准备好了吗？** 🚀

---

**部署时间**: 5-10 分钟
**难度等级**: ⭐ 非常简单
**技术知识**: 仅需基本 TypeScript/Web 知识

立即开始: `wrangler deploy` 🚀
