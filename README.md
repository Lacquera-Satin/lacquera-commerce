# Lacquera 漆域网站

正式网站：[lacqueras.com](https://lacqueras.com/)。网站部署在 Cloudflare Workers，图片和网页由 Workers Assets 提供，询价与聊天记录保存在 Cloudflare D1。此文件夹是可编辑的源码；`public/` 包含页面、样式、脚本和图片，`server/` 包含后台与 API，`migrations/` 包含数据库结构。

## 本地预览

需要 Node.js 22.13 或更新版本。在此目录执行：

```sh
npm install
npm run dev
```

浏览器打开 `http://127.0.0.1:8788/`。后台为 `/admin/login/`。本地需要 `.dev.vars` 才能测试首次启用；此文件不得上传到 GitHub。

## 内容更新

现有页面在 `public/`。产品、价格和案例的源数据分别在 `catalog.json`、`print-prices.json`、`retail-prices.json`、`case-studies.json` 和 `brand-experience.json`。修改源数据后运行 `npm run content` 生成相关页面，再运行 `npm run check`、`npm run test`。图片保留在 `public/` 内，整站部署时一起上传。

## 发布

Cloudflare Worker 名称：`lacquera-studio`；D1 数据库：`lacquera-studio-db`。域名 `lacqueras.com` 与 `www.lacqueras.com` 已绑定到此 Worker，`www` 会转到不带 `www` 的正式地址。Cloudflare 账户所有者可以在本目录执行 `npm run deploy` 发布更新。首次本地执行 Wrangler 时需要登录自己的 Cloudflare 账户；Cloudflare 控制台中的 Worker、D1 和域名所有权始终属于该账户。

`ADMIN_EMAIL` 在 `wrangler.jsonc` 中设为网站所有者邮箱。`ADMIN_SETUP_HASH` 与 `ADMIN_SETUP_EXPIRES` 是一次性后台启用信息，必须作为 Cloudflare Secret 保存。正式网站已经配置好这两项。不要将启用码、后台密码、客户询价记录、`.dev.vars` 或 `private/` 提交到 GitHub。

客户账户与管理员账户独立，默认关闭。启用前须先备份并确认 D1 迁移 `0045_customer_accounts.sql` 已安全应用，配置经 Resend 验证的 `CUSTOMER_EMAIL_FROM` 和 `RESEND_API_KEY`，并用实际收件箱验证注册和密码重置邮件的投递及链接。只有验证通过后才设置 `CUSTOMER_ACCOUNTS_ENABLED=true`；不要仅凭模拟邮件测试启用生产账户。客户登录后创建的订单和请求会关联到账号；旧记录须由客户使用原浏览器显式关联，不能凭邮箱自动认领。账户页面可用 `python3 scripts/build-customer-account.py` 单独生成。

客户密码保持 PBKDF2-SHA256 的 310000 次迭代，使用标准实现避开生产 Web Crypto 的 100000 次上限。此实现需要 Workers 付费计算方案及足够的 CPU 预算；Free 方案会拒绝 CPU 预算配置，不能通过降低密码强度来绕过。当前客户入口已暂停；重新启用前须确认方案支持、设置 `limits.cpu_ms`，并在生产实际验证密码设置和登录。本地成功不能替代生产验证。

## 后台首次启用

打开 `https://lacqueras.com/admin/login/`，输入网站所有者邮箱、单独提供的一次性启用码和自设密码（至少 16 个字符）。成功后启用码立即失效。此操作必须由网站所有者本人完成。启用后可在 `/studio/` 查看询价、回复客户消息与管理联系方式。

## 核对

```sh
npm run check
npm run build
npm run test
```

测试仅使用本地临时数据。更新网页内容和图片后，记得重新部署；GitHub 保存源码，并不会自行让正式网站更新。
