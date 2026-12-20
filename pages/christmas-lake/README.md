# 湖畔圣诞 · Merry Christmas

[场景馆播放](https://html.gameapi.cloud/#christmas-lake) · [圣诞直达](https://xmas.gameapi.cloud/) · [单文件 HTML](index.html) · [返回作品集](../../README.md)

[![金色光带环绕圣诞树，雪橇从月亮前掠过，冰湖倒映着灯火](preview.jpg)](https://xmas.gameapi.cloud/)

圣诞树、飘雪、湖面倒影和烟花会自动循环。适合横屏展示，车机上建议驻车时欣赏。下载 [index.html](index.html) 即可离线使用，预览图无需一起保存。

## 操作

| 触屏或鼠标 | 键盘 | 效果 |
| --- | --- | --- |
| 轻点画面 | 空格 | 星光飞向树顶，随后绽放烟花 |
| 左右拖动 | — | 旋转圣诞树 |
| 左下角扬声器 | M | 播放或关闭《平安夜》 |
| 右下角全屏按钮 | F | 进入或退出全屏 |

音乐默认关闭。按钮在约四秒后淡出，移动鼠标或轻点画面可再次显示。

## 实现与兼容性

- WebGL 绘制松针、挂饰、灯光和水面倒影。没有 WebGL 或持续帧率过低时，页面改用预渲染的树，保留动态灯光、飘雪、雪橇和烟花。此时树身不能拖动旋转。
- Canvas 2D 绘制树顶星、驯鹿、雪橇与空中的光点。Web Audio 实时合成音乐。
- 全屏功能取决于浏览器支持。页面无需摄像头、麦克风、账号或远程资源。
- 夜景底图和手写祝福由 AI 生成。树、灯光、雪橇和动画由程序绘制。视觉灵感来自 [WebGPU Toys · Christmas](https://webgpu.toys/christmas/) 和[鎏金星河](https://github.com/scsunchen/particle-xmas-tree)。

## 手掌张合

松针和灯珠随手掌展开，化作旋转的星云。收拢时，星光重新聚成圣诞树。

在[场景馆](https://html.gameapi.cloud/#christmas-lake)点「手势」可看演示或主动开启摄像头。触屏上双指张合、键盘上按 ↑ 和 ↓ 也可调节，独立文件离线可用。
