# 🚀 Lacquera 网站部署指南

## 前置条件

您需要在本地机器上安装：
- Node.js 22.13.0+ (https://nodejs.org)
- Git 
- Cloudflare 账号（用于部署）

## 部署步骤

### 第 1 步：验证 Node.js 安装

```bash
node --version
npm --version
```

应该看到类似输出：
```
v22.13.0
9.x.x
```

### 第 2 步：进入项目目录

```bash
cd /Users/m4/Desktop/Lacquera-website-v40
```

### 第 3 步：安装依赖

```bash
npm install
```

这将安装所有必要的包，包括 wrangler。

### 第 4 步：部署到 Cloudflare Workers

```bash
npm run deploy
```

输出应该看起来像这样：
```
⛅ wrangler 4.92.0
✨ Built successfully
🌎 Uploading to Cloudflare Workers...
✨ Deployed to https://lacqueras.com/
```

部署通常需要 2-5 分钟。

### 第 5 步：验证部署

部署完成后，在浏览器中访问：

#### 客户产品页面
```
https://lacqueras.com/products
```

应该看到：
- ✅ 12 个产品显示为网格
- ✅ 5 个分类过滤选项
- ✅ 点击产品打开配置模态框
- ✅ 可选择尺寸、纸张、工艺
- ✅ 实时价格计算

#### 管理员后台
```
https://lacqueras.com/admin
```

应该看到：
- ✅ 登录表单
- ✅ 输入您的管理员邮箱和密码
- ✅ 登录后显示仪表板

### 登录后的管理功能

在管理员后台，您可以：

**📦 产品管理**
- 查看所有 12 个产品
- 创建新产品
- 编辑产品信息
- 管理产品尺寸和价格

**📄 纸张管理**
- 查看 12 种纸张选项
- 添加新的纸张类型
- 调整纸张价格加成

**✨ 工艺管理**
- 查看 11 种工艺效果
- 添加新的工艺选项
- 配置生产时间

**📦 订单管理**
- 查看所有客户订单
- 按状态过滤（待确认、生产中、完成）
- 跟踪订单详情

**💬 消息收件箱**
- 查看客户消息
- 回复消息
- 标记已读/未读

---

## 🆘 常见问题

### Q: 部署失败，显示 "wrangler: command not found"
**A:** 运行 `npm install` 后重试。确保全局和本地 npm 都正确安装。

### Q: 部署成功但页面显示"Not found"
**A:** 等待 5-10 分钟，Cloudflare 需要时间传播到全球节点。

### Q: 产品页面加载但没有数据显示
**A:** 检查浏览器开发者工具 (F12) 的 Console 标签，查看是否有 API 错误。数据库可能需要运行迁移。

### Q: 管理员登录失败
**A:** 确保使用正确的管理员邮箱（在 wrangler.jsonc 中配置的）。

---

## 📚 项目结构

```
/migrations/0003_products.sql     ← 数据库迁移（自动运行）
/server/worker.ts                 ← 路由配置
/server/studio.ts                 ← API 实现
/public/products.html             ← 客户页面
/public/admin-dashboard.html      ← 管理后台
/wrangler.jsonc                   ← Cloudflare 配置
```

---

## 🔍 验证数据已正确导入

部署完成后，访问 API 端点验证：

```bash
# 查看所有产品
curl https://lacqueras.com/api/studio/products

# 查看所有纸张
curl https://lacqueras.com/api/studio/papers

# 查看所有工艺
curl https://lacqueras.com/api/studio/finishes
```

应该返回 JSON 数据。

---

## 🎯 后续步骤

部署完成后，您可以：

1. **自定义品牌**
   - 修改 HTML 中的颜色和样式
   - 添加产品图片
   - 自定义文案

2. **配置邮件通知**
   - 设置订单确认邮件
   - 配置客户通知

3. **测试完整流程**
   - 客户浏览产品
   - 配置并计算价格
   - 创建订单
   - 管理员管理订单

---

## ✅ 部署检查清单

- [ ] Node.js 已安装
- [ ] `npm install` 成功运行
- [ ] `npm run deploy` 完成
- [ ] 访问 /products 看到产品
- [ ] 访问 /admin 看到登录表单
- [ ] 可以成功登录
- [ ] 可以看到产品、纸张、工艺数据

---

## 💬 需要帮助？

如果遇到任何问题，请检查：

1. **Console 输出** - 查看具体的错误信息
2. **浏览器开发者工具** - 检查 Network 标签中的 API 调用
3. **Cloudflare Dashboard** - 检查 Workers 日志

---

**准备好了吗？现在就运行：**

```bash
cd /Users/m4/Desktop/Lacquera-website-v40
npm install && npm run deploy
```

🚀 Let's go!
