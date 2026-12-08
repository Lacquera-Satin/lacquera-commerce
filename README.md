# Lacquera 漆域网站

正式网站：[lacqueras.com](https://lacqueras.com/)。网站部署在 Cloudflare Workers，图片和网页由 Workers Assets 提供，询价与聊天记录保存在 Cloudflare D1。此文件夹是可编辑的源码；`public/` 包含页面、样式、脚本和图片，`server/` 包含后台与 API，`migrations/` 包含数据库结构。

## 本地预览

需要 Node.js 22.13 或更新版本。在此目录执行：

```sh
npm install
npm run dev
```

浏览器打开 `http://127.0.0.1:8788/`。后台为 `/admin/login/`。本地需要 `.dev.vars` 才能测试首次启用；此文件不得上传到 GitHub。

Studio 的隔离数据库预览、工作流和迁移注意事项见 [后台说明](docs/studio-admin.md)。

## 内容更新

现有页面在 `public/`。产品、价格和案例的源数据分别在 `catalog.json`、`print-prices.json`、`retail-prices.json`、`case-studies.json` 和 `brand-experience.json`。修改源数据后运行 `npm run content` 生成相关页面，再运行 `npm run check`、`npm run test`。图片保留在 `public/` 内，整站部署时一起上传。

首页 `#moments` 的六张展示图与 `/cases/` 精选作品共用 `case-studies.json` 中标记 `homepage` 的案例；图片 ID、说明、尺寸与文件路径来自 `scripts/work-photos.json`，也供 `/work/` 图片档案复用。新图片保存在 `public/images/selected-work/`，同一照片不重复建立案例或档案记录，其他位置仍使用的旧素材不删除。

## 不干胶分类与素材

分类、页面预选参数和分组导航来自 `public/shop/sticker-experience.json`；仍使用 `public/shop/catalog.json` 与现有报价引擎，不另建价格。所有贴纸产品仅保留主图与放大查看，不显示场景缩略图、场景标题或浏览说明；材质按钮仍切换匹配的场景或材质样本并更改订单材质。缺失的精确棉纸照片明确标示；牛皮洒金未列价，只提供咨询，不以其他材料价格购买。共享贴纸导航只展示前四组，右侧使用 `public/images/navigation-stickers-honey.jpg`；“By paper”和“By use”不在桌面或移动导航中展示，对应产品页面仍保留在完整分类和产品目录中。

原始素材保持只读。完整逐文件清单在 `content/sticker-source-audit.json`，列出复用、重复、排除原因及源文件校验值。需要重新导入时，在隔离 Python 环境安装 Pillow，再执行 `python scripts/audit-sticker-source.py /path/to/originals`；已存在的 WebP 保留复用，新增图片不放大。带竞品标识的四张图不使用，也不裁掉标识；CARD 尺寸示意图不作为贴纸规格。

页面生成顺序：`python3 scripts/build-sticker-pages.py` → `python3 scripts/build-product-directory.py` → `python3 scripts/build-regions.py --only /stickers-and-labels/ --only /products/` → `python3 scripts/site_navigation.py --include-regions`。局部区域生成保留其他商品的页面、价格与 SEO，不触发全站价格内容重建。应在其他产品页面生成器之后执行，避免覆盖分类页面。使用本地预览执行 `STICKER_TEST_URL=http://127.0.0.1:8788 PLAYWRIGHT_CHANNEL=chrome node scripts/verify-sticker-artwork.mjs`；脚本不创建订单。

## 发布

Cloudflare Worker 名称：`lacquera-studio`；D1 数据库：`lacquera-studio-db`。域名 `lacqueras.com` 与 `www.lacqueras.com` 已绑定到此 Worker，`www` 会转到不带 `www` 的正式地址。Cloudflare 账户所有者可以在本目录执行 `npm run deploy` 发布更新。首次本地执行 Wrangler 时需要登录自己的 Cloudflare 账户；Cloudflare 控制台中的 Worker、D1 和域名所有权始终属于该账户。

`ADMIN_EMAIL` 在 `wrangler.jsonc` 中设为网站所有者邮箱。`ADMIN_SETUP_HASH` 与 `ADMIN_SETUP_EXPIRES` 是一次性后台启用信息，必须作为 Cloudflare Secret 保存。正式网站已经配置好这两项。不要将启用码、后台密码、客户询价记录、`.dev.vars` 或 `private/` 提交到 GitHub。

客户账户与管理员账户独立，默认关闭。启用前须先备份并确认 D1 迁移 `0045_customer_accounts.sql` 已安全应用，配置经 Resend 验证的 `CUSTOMER_EMAIL_FROM` 和 `RESEND_API_KEY`，并用实际收件箱验证注册和密码重置邮件的投递及链接。只有验证通过后才设置 `CUSTOMER_ACCOUNTS_ENABLED=true`；不要仅凭模拟邮件测试启用生产账户。客户登录后创建的订单和请求会关联到账号；旧记录须由客户使用原浏览器显式关联，不能凭邮箱自动认领。账户页面可用 `python3 scripts/build-customer-account.py` 单独生成。

经用户授权，Workers Free 上新设置或重置的客户密码采用 PBKDF2-SHA256、100000 次迭代及独立的 256 位随机盐，密码至少 8 个字符，最多 256 个 UTF-8 字节，不强制字符组合。每条记录保存算法和迭代数；`0046_customer_password_algorithm.sql` 给既有记录补充算法，不修改哈希或迭代数。100000 是生产 Web Crypto 的上限，比先前 310000 次约减少 68% 的单次猜测计算成本，不等同于相同安全强度；邮箱验证、限流和身份隔离仍必须保留。先前 310000 次哈希保留标准兼容路径，不自动降低其参数；当前生产重新开放前已确认没有已验证的旧参数账号。将来若存在此类账号，免费计算预算仍需单独验证，不可声称兼容算法即保证预算可用。

## 后台首次启用

打开 `https://lacqueras.com/admin/login/`，输入网站所有者邮箱、单独提供的一次性启用码和自设密码（至少 16 个字符）。成功后启用码立即失效。此操作必须由网站所有者本人完成。启用后可在 `/studio/` 查看询价、回复客户消息与管理联系方式。

## 核对

```sh
npm run check
npm run build
npm run test
```

测试仅使用本地临时数据。更新网页内容和图片后，记得重新部署；GitHub 保存源码，并不会自行让正式网站更新。
