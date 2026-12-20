# 手部关键点识别

[场景馆的手势模块](../../scripts/hands.js)按需加载本目录。它根据一只手的 21 个三维关键点估算手指伸展和指尖间距。张开接近 1，握拳或指尖聚拢接近 0，未识别到手返回 `null`。所有模型与运行文件均由本站提供，推理在浏览器内执行。摄像头权限与视频流由播放器管理。

## 文件来源

- [MediaPipe Tasks Vision 0.10.21](https://registry.npmjs.org/@mediapipe/tasks-vision/-/tasks-vision-0.10.21.tgz)（The MediaPipe Authors）提供 `vision_bundle.mjs`、`wasm/vision_wasm_internal.js` 和 `wasm/vision_wasm_internal.wasm`。为兼容静态服务器的 MIME 配置，ES 模块文件扩展名改为 `.js`，文件内容保持原样。
- [Hand Landmarker Full FP16 v1](https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task)（Google）含掌心检测和手部关键点两个模型。可查阅[模型卡](https://huggingface.co/litert-community/MediaPipe-HandLandmarker-Full)和[任务文档](https://developers.google.com/edge/mediapipe/solutions/vision/hand_landmarker?tab=Web)。
- 两者的许可为 [Apache License 2.0](LICENSE)。本目录附有 [MediaPipe 上游许可证](https://github.com/google-ai-edge/mediapipe/blob/master/LICENSE)。

## 部署

保留文件名与目录结构，使用 HTTPS 访问。按需启用时浏览器需支持 WebAssembly SIMD 和摄像头访问。采用 CPU 推理，仅打包 SIMD 版运行库。建议服务端为 JS、WASM 和模型提供 gzip 压缩，四个运行文件的压缩传输量合计约 8.8 MB。

原始文件的 SHA-256 校验值如下。

```text
40f4123dfcd75cfa58add046919cc6f52fde66f009ff582997c09ba54c6ba27c  vision_bundle.js
4a97e2520ba506c680ecd6ba6acfb146888afa0e2746d57f205352bc6ebb82eb  vision_wasm_internal.js
f00ec4731faa23b3e714d00e88d4d10e2df5c0a427d3a2b4ae6e3526fdd14ef7  vision_wasm_internal.wasm
fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1  hand_landmarker.task
```
