# 离线字体

字体文件来自 Google Fonts，按 SIL Open Font License 1.1 分发。构建时将 WOFF2 字形子集和对应许可证写入各自的 HTML。CSS 中的 Park Sans、Park Serif 和 Park Clock 为页面内的字体别名。

| 原始字体 | 用途 | 许可证 |
| --- | --- | --- |
| [Noto Sans SC](https://github.com/google/fonts/tree/main/ofl/notosanssc) | 首页、播放器与对话框使用 ui.woff2，独立页的「场景馆」使用 controls.woff2 | [OFL](NotoSansSC-OFL.txt) |
| [Noto Serif SC](https://github.com/google/fonts/tree/main/ofl/notoserifsc) | 品牌与场景标题使用 titles.woff2，跨年画布使用 clock.woff2 | [OFL](NotoSerifSC-OFL.txt) |

湖畔圣诞保留自带的独立控件，其 Noto Sans SC 子集和许可证已包含在该作品的 HTML 中。

## 更新字形

通常直接运行 `node scripts/gallery.mjs` 即可。若要把新文案纳入字体子集，在 Python 环境安装 `fonttools[woff]`，从上表下载两份可变字体。随后在仓库根目录执行以下命令。按实际下载位置调整文件路径。

```sh
python3 scripts/fonts/subset.py 'NotoSansSC[wght].ttf' 'NotoSerifSC[wght].ttf'
node scripts/gallery.mjs
node scripts/gallery.mjs --check
```

脚本从场景目录数据、页面模板和界面脚本中收集字形。若更新独立页的导航文字或跨年祝福，也要同步调整脚本中用于这两处的字符表。保留上游许可与版权声明。
