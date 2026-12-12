# Mossmere · PICO Full Space Edition

[简体中文](README.md) · **English** · [Upstream manual](README.upstream.md)

Mossmere is a living fantasy miniature. Watch its residents, follow its sky whales or visit the inn and the Sunless Sea. This adaptation adds a stereoscopic tabletop view for PICO Space Pro without replacing the original browser game.

- **Full Space:** open the game over HTTPS in a compatible headset browser, return to the town overview, and choose **Enter PICO Full Space**. Look down to find the Keeper’s Atlas. If the browser exposes a system gaze-and-pinch ray, look at a tile and pinch; otherwise point and pinch with a tracked hand. Controller triggers are a fallback. With tracked wrist poses, pinch a turn tile and drag sideways to orbit. Change the view, pause/play, select 1×/2×/4×/12×, check population/food/gold, and cast the original Harvest and Ward blessings without a keyboard. The no-pinch Exit fallback uses **head direction** for a 1.5-second dwell, not eye tracking. Interiors and story replays still use the normal browser view. PICO hardware validation of runtime gaze+pinch, gestures and comfort is pending.
- **Regular mode:** drag to orbit, scroll or pinch to zoom, Shift-drag to pan, and select residents or buildings with a click. Exiting XR preserves the same town state and your desktop camera view.
- **Performance:** the headset drives the XR frame loop. The world advances once per frame, not per eye. XR renders the existing 3D scene directly, without the desktop optical post-processing or dynamic shadows, at 66% of recommended linear buffer size, with fixed foveation where supported (no eye-tracking data). Requests 90 Hz when advertised by the runtime. In XR, the desktop mirror UI refreshes at most four times per second; the scene and head pose still follow the headset frame loop. The end-of-session readout reports local callback FPS, P95 interval and intervals ≥50 ms, excluding pause and occlusion; no telemetry is sent. 90 fps (~11.1 ms per frame) is a target, not a verified headset or compositor result.

![Keeper’s Atlas texture rendered in Chromium, not a headset capture](docs/keeper-atlas.webp)

## Development

```sh
npm ci
npm test
npm run dev
npm run build
```

Deploy the generated `dist/` to a GitHub Pages repository subpath. Assets use relative URLs. Set Settings → Pages → Source to GitHub Actions, then push to main or run the Pages workflow manually. To test a local dev server over USB with a developer-authorized headset, run `adb reverse tcp:3000 tcp:3000` and open `http://localhost:3000` in its browser.

## Thanks and licensing

Thank you to **Ethan Mollick** ([@emollick](https://x.com/emollick)) for creating and sharing [Mossmere](https://github.com/emollick/mossmere) under the MIT License. Play the [original game](https://emollick.github.io/mossmere/). This adaptation is based on upstream `2215ef6` and preserves the [original copyright and license](LICENSE) and [font, Three.js and Lucide notices](public/third-party-notices.txt).
