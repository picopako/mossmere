# Mossmere · PICO Full Space Edition

[简体中文](README.md) · **English** · [Upstream manual](README.upstream.md)

Mossmere is a living fantasy miniature. Watch its residents, follow its sky whales or visit the inn and the Sunless Sea. This adaptation adds a stereoscopic tabletop view for PICO Space Pro without replacing the original browser game.

- **Full Space:** enter from the town overview. The Atlas starts hidden. Raise an open, upward-facing palm and hold it still until the one-second ring fills. Aim at a button for one second to activate it; look off the entire board for one second to hide it. The gaps between tiles still count as inside. **Exit Full Space** brings you back to the same town. Dwell uses the runtime’s continuous ray if exposed, otherwise head aim; a WebXR gaze ray does not guarantee eye tracking. If hands are not tracked, look down for a small fallback tab. Pinch and controller fallback are still available. Interiors and replays remain in windowed mode; this interaction is not yet rechecked on physical PICO hardware.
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
