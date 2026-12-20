# 添加一件独立场景

## 文件约定

每件作品位于 `pages/<slug>/`。目录名用英文小写、数字和连字符，例如 `christmas-lake`。发布后保留目录名，已有分享链接会用到它。

| 文件 | 内容 |
| --- | --- |
| `index.html` | 单独复制到空目录后也能离线打开，内嵌 CSS、脚本、图像和音频等运行资源。 |
| `preview.jpg` | 16∶9 的真实画面，推荐 1600 × 900。去掉浏览器边框和可能暴露隐私的元数据。 |
| `README.md` | 标题、预览、在线入口、互动方式、兼容性和素材来源。 |

只提交适合公开分享的内容。工作底稿、录屏、环境配置、部署凭据和个人信息留在本地。首页只加载压缩的缩略图，原始场景在进入时载入。

## 接入场景馆

场景应自动开始播放，默认静音，自行处理画面触摸并支持横竖屏切换。上、下边缘各 15% 的单指横滑用于切换。双指张合、滑杆和摄像头共用一个连续的张开程度。0 为收拢，1 为完全展开，中间状态可停留、可逆。场景只负责根据数值绘制，不需要访问摄像头。

```js
window.addEventListener('scene:action', () => playEffect());
window.addEventListener('scene:sound', event => setSoundEnabled(event.detail));
window.addEventListener('scene:openness', event => setOpenness(event.detail));
```

声音参数为布尔值。关声后请释放或暂停音频，页面隐藏时暂停渲染。新作品的独立播放按钮由生成器写入 `standalone:start` 与 `standalone:end` 之间，场景馆播放时由外层统一控制。首件作品湖畔圣诞保留自己的离线控件。

## 更新目录

1. 在根目录 `gallery.json` 数组末尾追加一项，顺序决定作品编号。用 `closed` 和 `open` 描述张合的两端。可选字段 `featured` 为 true 时加入顶部精选，`hero` 可以指定宽幅封面路径。

   ```json
   {
     "slug": "winter-sky",
     "title": "冬夜星空",
     "category": "自然",
     "description": "用指尖连起一片冬夜星座。",
     "hint": "轻点连起星星",
     "closed": "星点",
     "open": "星座"
   }
   ```

2. 在 `assets/` 中保存同名 WebP 缩略图，并将完全展开的画面保存为 `assets/open-<slug>.webp`。再用 Node.js 18 或更高版本生成并检查目录。下面的例子使用 cwebp。

   ```sh
   cwebp -resize 640 360 -q 85 pages/winter-sky/preview.jpg -o assets/winter-sky.webp
   node scripts/gallery.mjs
   node scripts/gallery.mjs --check
   ```

3. 通过本地 HTTP 服务检查封面、按钮、横滑、返回和下载。另将下载文件移到空目录，断网打开，测试音效、触摸和横竖屏。脚本检查文件结构和生成结果，浏览器测试单独进行。
4. 核对从 0 到 1 再回到 0 的画面，测试半开停留和双指手势。一起提交作品目录、缩略图、`gallery.json`、生成的 `index.html` 和 `README.md`。

更新界面时编辑 `scripts/layout.html`、`scripts/gallery.css`、`scripts/ui.js`、`scripts/player.js`、`scripts/input.js` 和 `scripts/start.js`。作者入口单独配置在 `scripts/site.json`。生成器会覆盖首页和 README 中标记的目录部分。

新标题和文案如果出现字体子集以外的字，浏览器会用设备字体显示。可以按[字体说明](scripts/fonts/README.md)更新字形后再生成目录。

`scripts/spread.js` 处理独立页双指和方向键输入，平滑后发送事件。湖畔圣诞在自己的源工程中嵌入同一段代码。若更新张合逻辑，需先同步该页。部署时一并发布 `scripts/hands.js` 和 [assets/hands](assets/hands/README.md) 中的本地运行文件及许可。

## 更新作者二维码

`scripts/site.json` 中的 `douyin` 是可复制的数字账号，`xiaohongshu` 是公开主页网址。默认用抖音号生成用户搜索码。核实抖音公开主页后可添加 `douyinProfile` 字段，使用含作者标识的完整主页网址。请避开指向访客自己的 `/user/self`。

仅在变更目标地址时需要安装二维码生成工具。常规构建直接使用 `scripts/qr/` 下的 SVG，并把两张码嵌入首页。发布前请从页面截图解码，核对两张码与相应链接。

```sh
npm install --no-save --no-package-lock qrcode@1.5.4
node scripts/gallery.mjs --update-qr
node scripts/gallery.mjs --check
```
