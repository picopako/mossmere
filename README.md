# Mossmere · 苔泽镇（PICO 全空间版）

**简体中文** · [English](README.en.md) · [原版说明](README.upstream.md)

一座会成长的微缩奇幻城镇。镜头近距离观察居民，也可追随空中巨鲸、漫游客栈和地下海。本版新增 PICO Space Pro 全空间鸟瞰桌景，原版玩法仍可在普通浏览器中使用。

- **全空间**：在兼容的头显浏览器中经 HTTPS 打开，回到小镇总览后选择「进入 PICO 全空间」。低头找到「镇守者图册」。若浏览器提供系统注视捏合射线，可注视按钮后捏合；否则用手指向后捏合，手柄扳机仅作备用。手部追踪有腕部数据时，可在转向格上捏住并横拖旋转。无需键盘即可调整视角、暂停/继续、切换 1×/2×/4×/12×、查看居民/粮食/金币、发动原版丰收或守护赐福。对准「退出」停留 1.5 秒的备用操作跟随**头部方向**，不是眼动。室内探索、回放等仍须返回普通模式。PICO 真机的系统注视捏合、手势映射及人机体验待验收。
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

静态产物在 `dist/`，用相对路径加载资源，可部署到 GitHub Pages 仓库子路径。发布时，在仓库的 Settings → Pages 中选择 GitHub Actions 作为来源，然后推送到 main 或手动运行部署工作流。使用 USB 调试时，可用 `adb reverse tcp:3000 tcp:3000` 在头显访问 `http://localhost:3000`（须获得该设备调试授权）。

## 致谢与许可

感谢 **Ethan Mollick**（[@emollick](https://x.com/emollick)）创作并以 MIT 许可证分享 [Mossmere](https://github.com/emollick/mossmere)，也可访问[原版游戏](https://emollick.github.io/mossmere/)。改造基于上游 `2215ef6`。原版权声明保留在 [LICENSE](LICENSE)，字体、Three.js 与 Lucide 的声明见 [third-party-notices.txt](public/third-party-notices.txt)。
