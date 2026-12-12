# Mossmere · 苔泽镇（PICO 全空间版）

**简体中文** · [English](README.en.md) · [原版说明](README.upstream.md)

一座会成长的微缩奇幻城镇。镜头近距离观察居民，也可追随空中巨鲸、漫游客栈和地下海。本版新增 PICO Space Pro 全空间鸟瞰桌景，原版玩法仍可在普通浏览器中使用。

- **全空间**：在支持 immersive-vr 的头显浏览器中，以 HTTPS 或 localhost 打开本作。回到小镇总览，点击「进入 PICO 全空间」。低头找到羊皮纸风格的「镇守者图册」，用手指捏合或手柄扳机确认。图册可转动、靠近和恢复桌景，暂停或继续小镇时间，以及消耗恩惠发动原版的丰收或守护赐福。也可凝视「退出」1.5 秒，或使用系统退出。空间模式不提供全部桌面交互：进入建筑、回放、修改镇务等请回普通模式处理。
- **普通模式**：拖动环视，滚轮或双指缩放，按住 Shift 拖动平移，点击居民或建筑查看。场景选择与镇务功能和原版一致。退出全空间保留同一份小镇状态以及桌面视角。
- **性能**：在 XR 中以头显帧循环更新一次世界，复用现有 3D 场景进行双目渲染；关闭桌面光学后处理和动态阴影，将 XR 缓冲区设为参考线尺寸的 66%，运行时支持时启用固定注视点降采样（不读取眼动）；支持 90 Hz 时主动请求该档。桌面界面的更新降至 XR 中每秒最多 4 次，小镇与头部姿态仍随头显回调。退出后显示本次有效区间的平均帧率、P95 帧间隔和 ≥50 ms 次数；暂停与遮挡不计入。不上传统计。90 fps（约 11.1 ms／帧）是目标，未在 PICO 真机验证，不代表合成器显示帧数。

![新版空间图册贴图，非头显截图](docs/keeper-atlas.webp)

## 本地开发

```sh
npm ci
npm test
npm run dev
npm run build
```

发布时，将本地构建的 `dist/` 放在 `gh-pages` 分支根目录，在 GitHub Pages 中选用该分支。

## 致谢与许可

感谢 **Ethan Mollick**（[@emollick](https://x.com/emollick)）创作并以 MIT 许可证分享 [Mossmere](https://github.com/emollick/mossmere)，也可访问[原版游戏](https://emollick.github.io/mossmere/)。改造基于上游 `2215ef6`。原版权声明保留在 [LICENSE](LICENSE)，字体、Three.js 与 Lucide 的声明见 [third-party-notices.txt](public/third-party-notices.txt)。
