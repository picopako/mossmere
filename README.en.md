# Mossmere · PICO Full Space Edition

[简体中文](README.md) · **English** · [Upstream manual](README.upstream.md)

Mossmere is a living fantasy miniature. Watch its residents, follow its sky whales or visit the inn and the Sunless Sea. This adaptation adds a stereoscopic tabletop view for PICO Space Pro without replacing the original browser game.

- **Full Space:** open the game in a compatible headset browser over HTTPS or localhost. Return to the town overview, then choose **Enter PICO Full Space**. Look down to find your parchment Keeper’s Atlas. Point with a tracked hand or controller, then pinch or pull the trigger. Orbit, bring the town closer, restore the overview, pause or resume time, or spend favour on the original Harvest and Ward blessings. You can also look at **Exit** for 1.5 seconds without using your hands, or use the system exit. Town management, interiors and story replays remain in the regular browser mode.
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

Deploy the built `dist/` from the root of the `gh-pages` branch in GitHub Pages.

## Thanks and licensing

Thank you to **Ethan Mollick** ([@emollick](https://x.com/emollick)) for creating and sharing [Mossmere](https://github.com/emollick/mossmere) under the MIT License. Play the [original game](https://emollick.github.io/mossmere/). This adaptation is based on upstream `2215ef6` and preserves the [original copyright and license](LICENSE) and [font, Three.js and Lucide notices](public/third-party-notices.txt).
