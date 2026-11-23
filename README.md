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

## 后台首次启用

打开 `https://lacqueras.com/admin/login/`，输入网站所有者邮箱、单独提供的一次性启用码和自设密码（至少 16 个字符）。成功后启用码立即失效。此操作必须由网站所有者本人完成。启用后可在 `/studio/` 查看询价、回复客户消息与管理联系方式。

## 核对

```sh
npm run check
npm run build
npm run test
```

测试仅使用本地临时数据。更新网页内容和图片后，记得重新部署；GitHub 保存源码，并不会自行让正式网站更新。
