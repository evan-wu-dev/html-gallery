# HTML Gallery · 单页作品集

[浏览在线作品集](https://html.gameapi.cloud/) · [添加作品](CONTRIBUTING.md)

一组可以单独保存的网页。每件作品都装在一个 HTML 文件里，样式、脚本和作品所需的素材已内嵌。下载后直接用浏览器打开，无需安装依赖或连接网络。

## 作品

<!-- gallery:start -->

### 001 · [湖畔圣诞](https://html.gameapi.cloud/pages/christmas-lake/)

雪橇飞过月亮，金色灯带环绕圣诞树。轻点湖面，送一颗星到树顶，点亮雪山上的烟花。

[![湖畔圣诞预览](pages/christmas-lake/preview.jpg)](https://html.gameapi.cloud/pages/christmas-lake/)

[打开作品](https://html.gameapi.cloud/pages/christmas-lake/) · [使用说明](pages/christmas-lake/README.md) · [查看 HTML](pages/christmas-lake/index.html) · 1.19 MB

<!-- gallery:end -->

## 使用

- **在线体验**　点击作品名或预览图打开页面。
- **离线保存**　在[作品集](https://html.gameapi.cloud/)中选择「下载 HTML」。也可以在 GitHub 打开对应的 `index.html`，点击 **Download raw file**。
- **在本地浏览全部作品**　克隆仓库，双击根目录的 `index.html`。单独分享一件作品时，只需复制它的 HTML 文件。

## 仓库结构

```text
html-gallery/
├── index.html              作品集首页
├── gallery.json            收录顺序、标题和简介
├── pages/
│   └── christmas-lake/
│       ├── index.html      可独立运行的作品
│       ├── preview.jpg     作品集封面
│       └── README.md       交互、兼容性与素材说明
├── scripts/
│   ├── gallery.mjs         生成首页并校验作品目录
│   └── layout.html         首页模板
└── CONTRIBUTING.md         新增作品约定
```

只有更新作品集首页时需要 Node.js。已收录的 HTML 文件可以直接打开。
