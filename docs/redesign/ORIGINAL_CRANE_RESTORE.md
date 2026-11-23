# 原版三维纸鹤恢复说明（v38历史记录）

当前已按用户澄清改为逐部位铰链折动，顶点运动因此有意修改，见 [v39修正说明](CRANE_ARTICULATION_REVIEW.md)。

已按最新要求撤回压印开屏，恢复旧站的交互式三维纸鹤，继续只在本地与草稿PR，不发布正式站。网站内页、标志比例、半透明顶栏及用户中心预览保留。

## 找到的原始来源

Sites确认 cotton-and-press-studio.lacquera.chatgpt.site 对应原项目 appgprj_6ac75cc51d0c81919a9ff5ae36a39198，第14版。工作区原始源码与 Lacquera-source-v14.zip 中的 paper-engine.js 完全一致，SHA256为57a8bec4ed1397be254aff8c382a703a92fce3f8d8d9c4242b3eb6fe61599556。旧站实际加载的脚本版本为paper-engine.js?v=10、intro-motion.js?v=10。

本次直接保留原有WebGL顶点/片元着色器、七片三维折面、网格、法线、纸纹、自然起伏、鼠标阻尼、光源与相机公式。三组GPU核心代码的哈希与原始文件一致，见original-crane-provenance.json。没有用平面SVG替代正常的三维渲染。

## 恢复的体验

- 原版自然起伏、折面转角与随鼠标变化的光影。
- 原版深蓝渐变、A world, unfolded. 和CLICK TO UNFOLD，保持全英文。
- 恢复原版点击展开为卡片，约3秒后衔接当前首页；保留Skip、Escape和重播，不添加飞向聊天入口。
- 开屏画布独立于已移除的旧材质展台；退出后停止渲染，重播复用同一个画布。
- 减少动态效果时显示静态纸鹤，激活后直接进入；不支持WebGL时使用现有纸鹤SVG后备。显卡上下文丢失后重播也保留后备，不会变成空白。
- 脚本不可用时，HTML中的首页保持可访问，不被隐藏开屏锁住。

## 主要文件

public/original-crane.js：找回的原始渲染核心与当前开屏的挂载/暂停适配。
public/intro-motion.js、public/intro-motion.css、snippets/opening-crane.html：原版场景、输入、展开、跳过与重播。
scripts/build-showroom.py、scripts/build-redesign.py：在正确源模板中生成，保留原版开屏提示，避免被统一文案替换覆盖。

## 验证

32项Node测试和7项项目流程断言通过。包含真实渲染驱动的光源/相机变化、自然起伏、静态减少动效、上下文丢失与重播、原始GPU核心哈希，以及控制器输入/展开/跳过/重播/焦点/后台释放。
500组聊天检查、20项本地询价/聊天/管理员检查、80旧路由全部锚点/字段/链接保护、3份政策正文、9份业务/后台/设置保护、85页SEO/Schema/英文检查通过。完整7步生成链运行两次，136个文本资产一致。TypeScript及Worker干运行构建通过。

浏览器实际显示renderer=webgl，没有控制台错误；观察了左右鼠标位置、自然动作、点击展开进入首页、指针重播/跳过及Tab/Escape；重播后仍只有一个画布。320/390/768/1440实际宽度都无溢出、Skip可见。截图和v38-crane-audit.json已保存。独立只读审阅12项重点检查通过，无Critical/Important/Minor问题。

预览：http://127.0.0.1:8795/
草稿PR：https://github.com/Lacquera-Satin/lacquera-website/pull/1
正式站未合并、未部署；没有修改DNS、真实客户数据或业务定价。
